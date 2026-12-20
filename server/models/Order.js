import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productId: String,
    name: String,
    variant: { type: mongoose.Schema.Types.Mixed, default: {} },
    quantity: Number,
    price: Number,
    mrp: Number,
    image: String,
    imageFit: String,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    requestId: { type: String, index: true },
    items: [orderItemSchema],
    totals: {
      totalMrp: Number,
      subtotal: Number,
      productDiscount: Number,
      couponCode: String,
      couponDiscount: Number,
      deliveryFee: Number,
      payable: Number,
      totalSavings: Number,
    },
    address: { type: mongoose.Schema.Types.Mixed, default: {} },
    payment: {
      method: String,
      label: String,
    },
    status: { type: String, default: 'confirmed' },
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
