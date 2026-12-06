import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, paginate } from '../utils/helpers.js';

// GET /api/admin/stats - numbers for the dashboard
export const stats = asyncHandler(async (_req, res) => {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6);

  const [revenueAgg, orderCount, customers, products, statusAgg, dailyAgg, lowStock, recent, top] = await Promise.all([
    Order.aggregate([{ $match: { orderStatus: { $ne: 'Cancelled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Order.aggregate([{ $group: { _id: '$orderStatus', n: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]),
    Product.find({ stock: { $lte: 5 } }).sort('stock').limit(6).select('name stock status').lean(),
    Order.find().sort('-createdAt').limit(5).populate('user', 'name').lean(),
    Product.find({ soldCount: { $gt: 0 } }).sort('-soldCount').limit(5).select('name soldCount images').lean(),
  ]);

  const byDay = Object.fromEntries(dailyAgg.map((d) => [d._id, d]));
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return { date: key, revenue: byDay[key]?.revenue || 0, orders: byDay[key]?.orders || 0 };
  });

  res.json({
    revenue: revenueAgg[0]?.total || 0,
    orders: orderCount,
    customers,
    products,
    ordersByStatus: Object.fromEntries(statusAgg.map((s) => [s._id, s.n])),
    last7,
    lowStock,
    recentOrders: recent,
    topProducts: top,
  });
});

// GET /api/admin/users
export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 15 });
  const filter = {};
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).slice(0, 60)), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

// PATCH /api/admin/users/:id/active - activate / deactivate (cannot deactivate yourself or other admins)
export const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(403, 'Admin accounts cannot be deactivated here');
  user.isActive = !user.isActive;
  await user.save();
  res.json({ user });
});
