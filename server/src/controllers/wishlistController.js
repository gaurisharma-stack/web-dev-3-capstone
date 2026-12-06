import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getOrCreate = async (userId) => (await Wishlist.findOne({ user: userId })) || new Wishlist({ user: userId, products: [] });

const respond = async (wl, res) => {
  await wl.populate({ path: 'products', match: { status: 'active' }, select: 'name slug price mrp images stock ratingAvg ratingCount' });
  const items = wl.products.filter(Boolean);
  res.json({ items, ids: items.map((p) => String(p._id)) });
};

// GET /api/wishlist
export const getWishlist = asyncHandler(async (req, res) => respond(await getOrCreate(req.user._id), res));

// POST /api/wishlist/:productId - idempotent add
export const addToWishlist = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId, status: 'active' }))) throw new ApiError(404, 'Product not found');
  const wl = await getOrCreate(req.user._id);
  if (!wl.products.some((p) => p.equals(req.params.productId))) wl.products.push(req.params.productId);
  await wl.save();
  await respond(wl, res);
});

// DELETE /api/wishlist/:productId
export const removeFromWishlist = asyncHandler(async (req, res) => {
  const wl = await getOrCreate(req.user._id);
  wl.products = wl.products.filter((p) => !p.equals(req.params.productId));
  await wl.save();
  await respond(wl, res);
});
