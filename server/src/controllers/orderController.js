import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Address from '../models/Address.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { computeTotals } from '../utils/pricing.js';
import { paginate } from '../utils/helpers.js';

const makeOrderNumber = () =>
  `KG-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

// Put stock back (used on failed payment, failed order creation and cancellations).
export const restoreStock = (items) =>
  Promise.all(items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, soldCount: -i.quantity } })));

// POST /api/orders - the checkout.
// 1) validate cart + address  2) atomically reserve stock  3) mock payment  4) create order  5) clear cart
// Stock is reserved with a conditional update ({stock >= qty}) so two shoppers can never buy the last item.
export const createOrder = asyncHandler(async (req, res) => {
  const { addressId, paymentMethod, simulate } = req.body;

  const address = await Address.findOne({ _id: addressId, user: req.user._id }).lean();
  if (!address) throw new ApiError(400, 'Choose a valid delivery address');

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) throw new ApiError(400, 'Your cart is empty');

  const problems = [];
  for (const i of cart.items) {
    if (!i.product || i.product.status !== 'active') problems.push('An item in your cart is no longer available');
    else if (i.product.stock < i.quantity) problems.push(`${i.product.name}: only ${i.product.stock} left in stock`);
  }
  if (problems.length) throw new ApiError(409, problems[0], problems);

  const reserved = [];
  try {
    for (const i of cart.items) {
      const r = await Product.updateOne(
        { _id: i.product._id, stock: { $gte: i.quantity }, status: 'active' },
        { $inc: { stock: -i.quantity, soldCount: i.quantity } }
      );
      if (r.modifiedCount !== 1) throw new ApiError(409, `${i.product.name} just went out of stock`);
      reserved.push({ product: i.product._id, quantity: i.quantity });
    }
  } catch (err) {
    await restoreStock(reserved);
    throw err;
  }

  // ---- MOCK PAYMENT (clearly a simulation: no card data is collected or stored) ----
  if (paymentMethod === 'MOCK_CARD' && simulate === 'fail') {
    await restoreStock(reserved);
    throw new ApiError(402, 'Test payment failed. Your cart is unchanged, so you can try again.');
  }

  const items = cart.items.map((i) => ({
    product: i.product._id, name: i.product.name, image: i.product.images[0],
    price: i.product.price, quantity: i.quantity, variant: i.variant,
  }));
  const totals = computeTotals(items.reduce((s, i) => s + i.price * i.quantity, 0));
  const { fullName, phone, line1, line2, city, state, pincode } = address;

  let order;
  try {
    order = await Order.create({
      orderNumber: makeOrderNumber(),
      user: req.user._id,
      items,
      addressSnapshot: { fullName, phone, line1, line2, city, state, pincode },
      ...totals,
      paymentMethod,
      paymentStatus: paymentMethod === 'MOCK_CARD' ? 'paid' : 'pending',
      orderStatus: 'Placed',
      statusHistory: [{ status: 'Placed' }],
    });
  } catch (err) {
    await restoreStock(reserved);
    throw err;
  }

  cart.items = [];
  await cart.save();
  res.status(201).json({ order });
});

// GET /api/orders - my orders
export const myOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 10 });
  const filter = { user: req.user._id };
  const [items, total] = await Promise.all([
    Order.find(filter).sort('-createdAt').skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

// GET /api/orders/:id - owner or admin only
export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email').lean();
  if (!order) throw new ApiError(404, 'Order not found');
  if (req.user.role !== 'admin' && String(order.user._id) !== String(req.user._id)) {
    throw new ApiError(404, 'Order not found'); // 404 (not 403) so order ids cannot be probed
  }
  res.json({ order });
});

// PATCH /api/orders/:id/cancel - customer can cancel only while still "Placed"
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.orderStatus !== 'Placed') throw new ApiError(409, 'This order can no longer be cancelled');
  await applyStatus(order, 'Cancelled');
  res.json({ order });
});

// ---- status machine, shared by customer cancel and admin updates ----
const NEXT = { Placed: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered'], Delivered: [], Cancelled: [] };
export const allowedNext = (status) => NEXT[status] || [];

async function applyStatus(order, status) {
  if (!allowedNext(order.orderStatus).includes(status)) {
    throw new ApiError(409, `An order that is ${order.orderStatus} cannot move to ${status}`);
  }
  order.orderStatus = status;
  order.statusHistory.push({ status });
  if (status === 'Cancelled') {
    await restoreStock(order.items);
    if (order.paymentStatus === 'paid') order.paymentStatus = 'refunded';
  }
  if (status === 'Delivered' && order.paymentMethod === 'COD') order.paymentStatus = 'paid';
  await order.save();
}

// GET /api/admin/orders
export const adminListOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 15 });
  const filter = {};
  if (['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].includes(req.query.status)) filter.orderStatus = req.query.status;
  if (req.query.q) filter.orderNumber = new RegExp(String(req.query.q).replace(/[^\w-]/g, ''), 'i');
  const [items, total] = await Promise.all([
    Order.find(filter).populate('user', 'name email').sort('-createdAt').skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ items: items.map((o) => ({ ...o, nextStatuses: allowedNext(o.orderStatus) })), total, page, pages: Math.ceil(total / limit) || 1 });
});

// PATCH /api/admin/orders/:id/status
export const adminUpdateStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  await applyStatus(order, req.body.status);
  res.json({ order });
});
