import mongoose from 'mongoose';

export const ORDER_STATUSES = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

// Orders store SNAPSHOTS of address and items so later edits to products/addresses never change history.
const itemSnapshot = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String,
    image: String,
    price: Number,
    quantity: Number,
    variant: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [itemSnapshot],
    addressSnapshot: {
      fullName: String, phone: String, line1: String, line2: String, city: String, state: String, pincode: String,
    },
    subtotal: Number,
    shipping: Number,
    tax: Number,
    total: Number,
    paymentMethod: { type: String, enum: ['COD', 'MOCK_CARD'], required: true },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
    orderStatus: { type: String, enum: ORDER_STATUSES, default: 'Placed', index: true },
    statusHistory: [{ status: String, at: { type: Date, default: Date.now }, _id: false }],
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
