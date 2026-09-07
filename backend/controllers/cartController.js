const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

const isValidProductId = (id) => /^[0-9a-fA-F]{24}$/.test(id);

const formatCart = (cart) => ({
  items: cart.items
    .filter((item) => item.productId)
    .map((item) => ({
      productId: item.productId._id,
      name: item.productId.name,
      mrp: item.productId.mrp,
      price: item.productId.price,
      imageUrl: item.productId.imageUrl,
      qty: item.qty
    }))
});

const populateCart = (query) => query.populate('items.productId', 'name mrp price imageUrl stock');

const getOrCreateCart = async (userId) => {
  let cart = await populateCart(Cart.findOne({ userId }));
  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }
  return cart;
};

const getCart = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    res.json(formatCart(cart));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addCartItem = async (req, res) => {
  try {
    const { productId, qty = 1 } = req.body;
    const quantity = Number(qty);

    if (!isValidProductId(productId)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be a positive integer' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    if (quantity > product.stock) {
      return res.status(400).json({ message: `Only ${product.stock} units of ${product.name} are available` });
    }

    const cart = await Cart.findOneAndUpdate(
      { userId: req.user._id, 'items.productId': productId },
      { $set: { 'items.$.qty': quantity } },
      { new: true }
    );

    if (cart) {
      await cart.populate('items.productId', 'name mrp price imageUrl stock');
      return res.json(formatCart(cart));
    }

    const newCart = await Cart.findOneAndUpdate(
      { userId: req.user._id },
      { $push: { items: { productId, qty: quantity } } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    await newCart.populate('items.productId', 'name mrp price imageUrl stock');
    res.json(formatCart(newCart));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateCartItem = async (req, res) => {
  const { productId, qty } = req.body;

  if (!isValidProductId(productId)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  const quantity = Number(qty);
  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ message: 'Quantity must be a positive integer' });
  }

  try {
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    if (quantity > product.stock) {
      return res.status(400).json({ message: `Only ${product.stock} units of ${product.name} are available` });
    }

    const cart = await Cart.findOneAndUpdate(
      { userId: req.user._id, 'items.productId': productId },
      { $set: { 'items.$.qty': quantity } },
      { new: true }
    );

    if (!cart) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    await cart.populate('items.productId', 'name mrp price imageUrl stock');
    res.json(formatCart(cart));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const removeCartItem = async (req, res) => {
  if (!isValidProductId(req.params.productId)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  try {
    const cart = await Cart.findOneAndUpdate(
      { userId: req.user._id },
      { $pull: { items: { productId: new mongoose.Types.ObjectId(req.params.productId) } } },
      { new: true }
    );
    if (!cart) return res.json({ items: [] });

    await cart.populate('items.productId', 'name mrp price imageUrl stock');
    res.json(formatCart(cart));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const clearCart = async (req, res) => {
  try {
    await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { items: [] } }, { upsert: true });
    res.json({ items: [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getCart, addCartItem, updateCartItem, removeCartItem, clearCart };
