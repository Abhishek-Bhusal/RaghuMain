const mongoose = require('mongoose');

const paymentItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 1 }
}, { _id: false });

const paymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  razorpayOrderId: { type: String, required: true, unique: true, index: true },
  razorpayPaymentId: { type: String, unique: true, sparse: true },
  amount: { type: Number, required: true, min: 1 },
  subtotalAmount: { type: Number, required: true, min: 0 },
  discountAmount: { type: Number, required: true, min: 0, default: 0 },
  couponCode: { type: String, trim: true },
  currency: { type: String, required: true, enum: ['INR'] },
  status: { type: String, enum: ['created', 'paid', 'failed', 'refunded'], default: 'created' },
  items: { type: [paymentItemSchema], required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  verifiedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
