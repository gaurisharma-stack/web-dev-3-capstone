import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginate } from '../utils/helpers.js';

async function recalc(productId) {
  const [agg] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, n: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(productId, {
    ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0,
    ratingCount: agg ? agg.n : 0,
  });
}

// GET /api/products/:id/reviews (public)
export const listReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 10 });
  const filter = { product: req.params.id };
  const [items, total] = await Promise.all([
    Review.find(filter).populate('user', 'name').sort('-createdAt').skip(skip).limit(limit).lean(),
    Review.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

// POST /api/products/:id/reviews - only customers whose order containing the product was Delivered
export const addReview = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  const bought = await Order.exists({ user: req.user._id, orderStatus: 'Delivered', 'items.product': product._id });
  if (!bought) throw new ApiError(403, 'You can review a product after your order has been delivered');
  if (await Review.exists({ user: req.user._id, product: product._id })) {
    throw new ApiError(409, 'You have already reviewed this product');
  }
  const review = await Review.create({ ...req.body, user: req.user._id, product: product._id });
  await recalc(product._id);
  res.status(201).json({ review });
});

// DELETE /api/reviews/:id - author or admin
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  if (req.user.role !== 'admin' && !review.user.equals(req.user._id)) throw new ApiError(403, 'Not your review');
  await review.deleteOne();
  await recalc(review.product);
  res.json({ message: 'Review deleted' });
});
