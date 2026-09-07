const Razorpay = require('razorpay');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const { buildPricedItems } = require('../services/pricingService');
const { getCouponDiscount } = require('../services/couponService');

const getRazorpayClient = () => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;

  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    const error = new Error('Razorpay credentials are not configured on the server.');
    error.statusCode = 503;
    throw error;
  }

  return new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
};

const getConfig = async (req, res) => {
  if (!process.env.RAZORPAY_KEY_ID) {
    return res.status(503).json({ message: 'Razorpay key ID is not configured.' });
  }

  res.json({ key: process.env.RAZORPAY_KEY_ID });
};

const getOrderQuote = async (req, res) => {
  try {
    const { subtotalAmount } = await buildPricedItems(req.body.items);
    const { coupon, discountAmount } = await getCouponDiscount(req.body.couponCode, subtotalAmount);
    if (subtotalAmount - discountAmount <= 0) {
      return res.status(400).json({ message: 'The order total must be greater than zero.' });
    }
    res.json({
      subtotalAmount,
      discountAmount,
      totalAmount: subtotalAmount - discountAmount,
      couponCode: coupon?.code || null
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : 'Could not calculate order total.' });
  }
};

const createOrder = async (req, res) => {
  try {
    const { pricedItems, subtotalAmount } = await buildPricedItems(req.body.items);
    const { coupon, discountAmount } = await getCouponDiscount(req.body.couponCode, subtotalAmount);
    const totalAmount = subtotalAmount - discountAmount;
    if (totalAmount <= 0) {
      return res.status(400).json({ message: 'The order total must be greater than zero.' });
    }
    const instance = getRazorpayClient();
    const razorpayOrder = await instance.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: 'INR',
      receipt: `receipt_${req.user._id}_${Date.now()}`
    });

    await Payment.create({
      userId: req.user._id,
      razorpayOrderId: razorpayOrder.id,
      amount: Math.round(totalAmount * 100),
      subtotalAmount,
      discountAmount,
      couponCode: coupon?.code,
      currency: 'INR',
      status: 'created',
      items: pricedItems
    });

    res.json({
      id: razorpayOrder.id,
      entity: razorpayOrder.entity,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      status: razorpayOrder.status,
      receipt: razorpayOrder.receipt
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : 'Failed to create payment order.' });
  }
};

const verifyPayment = async (req, res) => {
  try {
    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ message: 'Razorpay key secret is not configured.' });
    }

    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ message: 'Payment verification details are required.' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    const suppliedBuffer = Buffer.from(String(signature));
    const expectedBuffer = Buffer.from(expectedSignature);

    if (suppliedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)) {
      return res.status(400).json({ message: 'Invalid payment signature.' });
    }

    const payment = await Payment.findOne({ userId: req.user._id, razorpayOrderId: orderId });
    if (!payment) {
      return res.status(404).json({ message: 'Payment order not found.' });
    }
    if (payment.status !== 'created') {
      return res.status(409).json({ message: 'Payment has already been processed.' });
    }

    const razorpayPayment = await getRazorpayClient().payments.fetch(paymentId);
    if (
      razorpayPayment.order_id !== payment.razorpayOrderId ||
      Number(razorpayPayment.amount) !== payment.amount ||
      razorpayPayment.currency !== payment.currency ||
      razorpayPayment.status !== 'captured'
    ) {
      return res.status(400).json({ message: 'Payment details do not match the server order.' });
    }

    const updatedPayment = await Payment.findOneAndUpdate(
      { _id: payment._id, status: 'created' },
      { $set: { status: 'paid', razorpayPaymentId: paymentId, verifiedAt: new Date() } },
      { new: true }
    );
    if (!updatedPayment) {
      return res.status(409).json({ message: 'Payment has already been processed.' });
    }

    res.json({ message: 'Payment verified successfully', paymentId });
  } catch (error) {
    res.status(error.statusCode || 502).json({ message: error.statusCode ? error.message : 'Payment verification failed.' });
  }
};

module.exports = { getConfig, getOrderQuote, createOrder, verifyPayment, getRazorpayClient };
