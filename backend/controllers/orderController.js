const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const sendEmail = require('../utils/sendEmail');

const addOrderItems = async (req, res) => {
  try {
    const { items, totalAmount, address, paymentId } = req.body;
    if (items && items.length === 0) {
      return res.status(400).json({ message: 'No order items' });
    }

    const normalizedPostalCode = String(address?.postalCode || '').trim();
    if (!/^\d{6}$/.test(normalizedPostalCode)) {
      return res.status(400).json({ message: 'Postal code must be exactly 6 digits.' });
    }

    const normalizedState = String(address?.state || '').trim();
    if (!normalizedState) {
      return res.status(400).json({ message: 'State is required.' });
    }

    const session = await mongoose.startSession();
    let createdOrder;

    try {
      await session.withTransaction(async () => {
        const productIds = items.map((item) => item.productId);
        const products = await Product.find({ _id: { $in: productIds } }).session(session);
        const productMap = new Map(products.map((product) => [String(product._id), product]));

        for (const item of items) {
          const product = productMap.get(String(item.productId));

          if (!product) {
            throw new Error(`Product not found for item ${item.productId}`);
          }

          if (item.qty <= 0) {
            throw new Error(`Invalid quantity for product ${product.name}`);
          }

          if (product.stock < item.qty) {
            throw new Error(`Not enough stock for ${product.name}. Only ${product.stock} left.`);
          }

          product.stock -= item.qty;
          await product.save({ session });
        }

        const order = new Order({
          userId: req.user._id,
          items,
          totalAmount,
          address: {
            ...address,
            state: normalizedState,
            postalCode: normalizedPostalCode
          },
          paymentId
        });

        createdOrder = await order.save({ session });
      });
    } finally {
      session.endSession();
    }

    // Send Order Confirmation Email
    const message = `
      <h2>Order Confirmation</h2>
      <p>Hello ${req.user.name},</p>
      <p>Your order has been successfully placed! Order ID: <strong>${createdOrder._id}</strong></p>
      <p>Total Amount Paid: ₹${Number(totalAmount).toFixed(2)}</p>
      <p>It will be shipped to: ${address.street}, ${address.city}, ${normalizedState}</p>
      <p>Contact: ${address.phone}</p>
      <p>Thank you for shopping with WelthoFharma!</p>
    `;

    try {
      await sendEmail({
        email: req.user.email,
        subject: 'WelthoFharma - Order Confirmation',
        message
      });
    } catch (emailError) {
      console.error(`Order confirmation email failed: ${emailError.message}`);
    }

    res.status(201).json(createdOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate('userId', 'id name email')
      .populate('items.productId', 'name imageUrl');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (order) {
      order.status = req.body.status || order.status;
      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addOrderItems, getMyOrders, getOrders, updateOrderStatus };
