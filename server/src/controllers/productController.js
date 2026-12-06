import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, paginate, slugify } from '../utils/helpers.js';

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { ratingAvg: -1, ratingCount: -1 },
  popular: { soldCount: -1 },
};

// Builds the Mongo filter from query-string params. Everything is coerced to strings/numbers so
// users cannot inject Mongo operators through the URL.
async function buildFilter(q, { admin = false } = {}) {
  const filter = {};
  if (!admin) filter.status = 'active';
  else if (q.status === 'active' || q.status === 'draft') filter.status = q.status;

  if (q.q) {
    const rx = new RegExp(escapeRegex(String(q.q).slice(0, 60)), 'i');
    filter.$or = [{ name: rx }, { description: rx }];
  }
  if (q.category) {
    const key = String(q.category);
    const cat = /^[a-f\d]{24}$/i.test(key) ? { _id: key } : { slug: key };
    const found = await Category.findOne(cat).select('_id');
    filter.category = found ? found._id : null; // unknown category -> empty result
  }
  const min = Number(q.minPrice);
  const max = Number(q.maxPrice);
  if (!Number.isNaN(min) && q.minPrice !== undefined && q.minPrice !== '') filter.price = { ...filter.price, $gte: min };
  if (!Number.isNaN(max) && q.maxPrice !== undefined && q.maxPrice !== '') filter.price = { ...filter.price, $lte: max };
  if (q.inStock === 'true') filter.stock = { $gt: 0 };
  if (q.featured === 'true') filter.featured = true;
  return filter;
}

export async function runList(req, res, opts) {
  const filter = await buildFilter(req.query, opts);
  const { page, limit, skip } = paginate(req.query);
  const sort = SORTS[req.query.sort] || SORTS.newest;
  const [items, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort(sort).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
}

// GET /api/products (public)
export const listProducts = asyncHandler((req, res) => runList(req, res, { admin: false }));

// GET /api/products/:idOrSlug (public; drafts hidden)
export const getProduct = asyncHandler(async (req, res) => {
  const key = req.params.idOrSlug;
  const where = /^[a-f\d]{24}$/i.test(key) ? { _id: key } : { slug: key };
  const product = await Product.findOne({ ...where, status: 'active' }).populate('category', 'name slug').lean();
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ product });
});

async function uniqueSlug(name, ignoreId) {
  const base = slugify(name) || 'product';
  let slug = base;
  let i = 2;
  while (await Product.exists({ slug, ...(ignoreId && { _id: { $ne: ignoreId } }) })) slug = `${base}-${i++}`;
  return slug;
}

async function assertCategory(id) {
  if (!(await Category.exists({ _id: id }))) throw new ApiError(400, 'Selected category does not exist');
}

// ---- Admin ----
// GET /api/admin/products (includes drafts)
export const adminListProducts = asyncHandler((req, res) => runList(req, res, { admin: true }));

// GET /api/admin/products/:id
export const adminGetProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ product });
});

// POST /api/admin/products
export const createProduct = asyncHandler(async (req, res) => {
  await assertCategory(req.body.category);
  const product = await Product.create({ ...req.body, slug: await uniqueSlug(req.body.name) });
  res.status(201).json({ product });
});

// PUT /api/admin/products/:id
export const updateProduct = asyncHandler(async (req, res) => {
  await assertCategory(req.body.category);
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  if (req.body.name !== product.name) product.slug = await uniqueSlug(req.body.name, product._id);
  product.set(req.body);
  await product.save();
  res.json({ product });
});

// DELETE /api/admin/products/:id
// Past orders keep their own snapshot, so deleting a product never breaks order history.
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ message: 'Product deleted' });
});
