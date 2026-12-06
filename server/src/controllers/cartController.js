import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { computeTotals } from '../utils/pricing.js';

const getOrCreate = async (userId) => (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });

// Variant label looks like "Size: M, Colour: Indigo". Every variant group on the product must be chosen.
export function validateVariant(product, label) {
  if (!product.variants?.length) return;
  const picked = Object.fromEntries(
    label.split(',').map((p) => p.split(':').map((s) => s.trim())).filter((p) => p.length === 2)
  );
  for (const v of product.variants) {
    if (!picked[v.name]) throw new ApiError(400, `Choose a ${v.name.toLowerCase()}`);
    if (!v.options.includes(picked[v.name])) throw new ApiError(400, `Invalid ${v.name.toLowerCase()} selected`);
  }
}

// Shapes the cart for the client: live prices, stock flags, totals. Drops items whose product vanished.
async function shape(cart) {
  await cart.populate('items.product', 'name slug price images stock status');
  const valid = cart.items.filter((i) => i.product && i.product.status === 'active');
  if (valid.length !== cart.items.length) {
    cart.items = valid;
    await cart.save();
  }
  const items = valid.map((i) => ({
    _id: i._id,
    quantity: i.quantity,
    variant: i.variant,
    product: {
      _id: i.product._id, name: i.product.name, slug: i.product.slug,
      price: i.product.price, image: i.product.images[0], stock: i.product.stock,
    },
    lineTotal: i.product.price * i.quantity,
    available: i.product.stock >= i.quantity,
  }));
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  return { items, count: items.reduce((s, i) => s + i.quantity, 0), ...computeTotals(subtotal) };
}

// GET /api/cart
export const getCart = asyncHandler(async (req, res) => res.json(await shape(await getOrCreate(req.user._id))));

// POST /api/cart/items
export const addItem = asyncHandler(async (req, res) => {
  const { productId, quantity, variant } = req.body;
  const product = await Product.findOne({ _id: productId, status: 'active' });
  if (!product) throw new ApiError(404, 'Product not found');
  if (product.stock < 1) throw new ApiError(409, 'This product is out of stock');
  validateVariant(product, variant);

  const cart = await getOrCreate(req.user._id);
  const existing = cart.items.find((i) => i.product.equals(product._id) && i.variant === variant);
  const newQty = (existing ? existing.quantity : 0) + quantity;
  if (newQty > product.stock) throw new ApiError(409, `Only ${product.stock} left in stock`);
  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: product._id, quantity, variant });
  await cart.save();
  res.status(201).json(await shape(cart));
});

// PATCH /api/cart/items/:itemId
export const updateItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Item not in cart');
  const product = await Product.findById(item.product);
  if (!product || product.status !== 'active') throw new ApiError(409, 'This product is no longer available');
  if (req.body.quantity > product.stock) throw new ApiError(409, `Only ${product.stock} left in stock`);
  item.quantity = req.body.quantity;
  await cart.save();
  res.json(await shape(cart));
});

// DELETE /api/cart/items/:itemId
export const removeItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Item not in cart');
  item.deleteOne();
  await cart.save();
  res.json(await shape(cart));
});

// DELETE /api/cart
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  cart.items = [];
  await cart.save();
  res.json(await shape(cart));
});
