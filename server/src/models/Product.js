import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true }, options: [{ type: String, trim: true }] },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 1 },
    mrp: { type: Number, min: 0 }, // optional "original" price shown struck through
    images: { type: [String], validate: (v) => v.length > 0, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    variants: [variantSchema],
    status: { type: String, enum: ['active', 'draft'], default: 'active', index: true },
    featured: { type: Boolean, default: false },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
