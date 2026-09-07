const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const sendEmail = require('../utils/sendEmail');
const { buildPricedItems } = require('../services/pricingService');
const { getCouponDiscount } = require('../services/couponService');
const { getRazorpayClient } = require('./paymentController');
const logger = require('../utils/logger');

const validateAddress = (address) => {
  const normalizedPostalCode = String(address?.postalCode || '').trim();
  const normalizedPhone = String(address?.phone || '').trim();
  const normalizedState = String(address?.state || '').trim();

  if (!address?.fullName || !address?.street || !address?.city || !normalizedState || !address?.phone) {
    const error = new Error('Complete delivery address is required.');
    error.statusCode = 400;
    throw error;
  }
  if (!/^\d{6}$/.test(normalizedPostalCode)) {
    const error = new Error('Postal code must be exactly 6 digits.');
    error.statusCode = 400;
    throw error;
  }
  if (!/^\d{10}$/.test(normalizedPhone)) {
    const error = new Error('Phone number must be exactly 10 digits.');
    error.statusCode = 400;
    throw error;
  }

  return { ...address, state: normalizedState, postalCode: normalizedPostalCode, phone: normalizedPhone };
};

const saveOrder = async ({ user, payment, address, paymentStatus, session }) => {
  const productIds = payment.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } }).session(session);
  const productMap = new Map(products.map((product) => [String(product._id), product]));

  for (const item of payment.items) {
    const product = productMap.get(String(item.productId));
    if (!product) {
      const error = new Error(`Product not found for item ${item.productId}`);
      error.statusCode = 400;
      throw error;
    }
    if (product.stock < item.qty) {
      const error = new Error(`Not enough stock for ${product.name}. Only ${product.stock} left.`);
      error.statusCode = 400;
      throw error;
    }
  }

  for (const item of payment.items) {
    const product = productMap.get(String(item.productId));
    product.stock -= item.qty;
    await product.save({ session });
  }

  const order = await Order.create([{
    userId: user._id,
    items: payment.items.map((item) => ({
      productId: item.productId,
      qty: item.qty,
      price: item.price
    })),
    totalAmount: payment.amount / 100,
    subtotalAmount: payment.subtotalAmount ?? payment.amount / 100,
    discountAmount: payment.discountAmount ?? 0,
    couponCode: payment.couponCode,
    address,
    paymentId: payment.razorpayPaymentId,
    razorpayOrderId: payment.razorpayOrderId,
    paymentStatus
  }], { session });

  return order[0];
};

const addOrderItems = async (req, res) => {
  let paymentToRefund;
  let paymentStatus = 'paid';

  try {
    const address = validateAddress(req.body.address);
    const paymentId = String(req.body.paymentId || '');
    let payment;

    if (paymentId.startsWith('bypass_txn_')) {
      if (process.env.NODE_ENV === 'production') {
        return res.status(400).json({ message: 'Test payments are disabled in production.' });
      }

      const { pricedItems, subtotalAmount } = await buildPricedItems(req.body.items);
      const { coupon, discountAmount } = await getCouponDiscount(req.body.couponCode, subtotalAmount);
      const totalAmount = subtotalAmount - discountAmount;
      if (totalAmount <= 0) {
        const error = new Error('The order total must be greater than zero.');
        error.statusCode = 400;
        throw error;
      }
      payment = {
        items: pricedItems,
        amount: Math.round(totalAmount * 100),
        subtotalAmount,
        discountAmount,
        couponCode: coupon?.code,
        razorpayPaymentId: paymentId,
        razorpayOrderId: undefined
      };
      paymentStatus = 'test';
    } else {
      if (!paymentId) {
        return res.status(400).json({ message: 'A verified payment is required.' });
      }

      payment = await Payment.findOne({
        userId: req.user._id,
        razorpayPaymentId: paymentId,
        status: 'paid'
      });
      if (!payment) {
        return res.status(400).json({ message: 'Payment has not been verified.' });
      }
      if (payment.orderId) {
        return res.status(409).json({ message: 'An order already exists for this payment.' });
      }
      paymentToRefund = payment;
    }

    const session = await mongoose.startSession();
    let createdOrder;
    try {
      await session.withTransaction(async () => {
        if (paymentStatus === 'paid') {
          const currentPayment = await Payment.findOneAndUpdate(
            { _id: payment._id, status: 'paid', orderId: { $exists: false } },
            { $set: { orderId: new mongoose.Types.ObjectId() } },
            { new: true, session }
          );
          if (!currentPayment) {
            const error = new Error('An order already exists for this payment.');
            error.statusCode = 409;
            throw error;
          }
          payment = currentPayment;
        }

        createdOrder = await saveOrder({ user: req.user, payment, address, paymentStatus, session });

        if (paymentStatus === 'paid') {
          payment.subtotalAmount = payment.subtotalAmount ?? payment.amount / 100;
          payment.discountAmount = payment.discountAmount ?? 0;
          payment.orderId = createdOrder._id;
          await payment.save({ session });
        }
      });
    } finally {
      await session.endSession();
    }

    try {
      await sendEmail({
        email: req.user.email,
        subject: 'WelthoPharma - Order Confirmation',
        message: `<h2>Order Confirmation</h2><p>Hello ${req.user.name},</p><p>Your order has been successfully placed. Order ID: <strong>${createdOrder._id}</strong></p><p>Total Amount Paid: ₹${Number(createdOrder.totalAmount).toFixed(2)}</p>`
      });
    } catch (emailError) {
      logger.error('Order confirmation email failed', { error: emailError });
    }

    res.status(201).json(createdOrder);
  } catch (error) {
    if (paymentToRefund && paymentStatus === 'paid') {
      try {
        await getRazorpayClient().payments.refund(paymentToRefund.razorpayPaymentId, {
          amount: paymentToRefund.amount
        });
        await Payment.updateOne(
          { _id: paymentToRefund._id, status: 'paid' },
          { $set: { status: 'refunded' } }
        );
      } catch (refundError) {
        logger.error('Payment refund failed', { error: refundError });
      }
    }
    res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : 'Could not create order.' });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Could not load orders.' });
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate('userId', 'id name email')
      .populate('items.productId', 'name imageUrl')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Could not load orders.' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (!['Pending', 'Shipped', 'Delivered'].includes(req.body.status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    order.status = req.body.status;
    res.json(await order.save());
  } catch (error) {
    res.status(500).json({ message: 'Could not update order status.' });
  }
};

module.exports = { addOrderItems, getMyOrders, getOrders, updateOrderStatus };
