const Product = require('../models/Product');

const isValidProductId = (id) => /^[0-9a-fA-F]{24}$/.test(id);

const buildPricedItems = async (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    const error = new Error('At least one product is required.');
    error.statusCode = 400;
    throw error;
  }

  const seenProductIds = new Set();
  const requestedItems = items.map((item) => {
    const productId = String(item?.productId || '');
    const qty = Number(item?.qty);

    if (!isValidProductId(productId)) {
      const error = new Error('Invalid product ID');
      error.statusCode = 400;
      throw error;
    }
    if (seenProductIds.has(productId)) {
      const error = new Error('Duplicate product in cart');
      error.statusCode = 400;
      throw error;
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      const error = new Error('Quantity must be a positive integer');
      error.statusCode = 400;
      throw error;
    }

    seenProductIds.add(productId);
    return { productId, qty };
  });

  const products = await Product.find({ _id: { $in: [...seenProductIds] } });
  const productMap = new Map(products.map((product) => [String(product._id), product]));

  const pricedItems = requestedItems.map(({ productId, qty }) => {
    const product = productMap.get(productId);
    if (!product) {
      const error = new Error('Product not found');
      error.statusCode = 404;
      throw error;
    }
    if (!Number.isFinite(product.price) || product.price <= 0) {
      const error = new Error(`Product ${product.name} has an invalid price`);
      error.statusCode = 400;
      throw error;
    }
    if (qty > product.stock) {
      const error = new Error(`Only ${product.stock} units of ${product.name} are available`);
      error.statusCode = 400;
      throw error;
    }

    return {
      productId: product._id,
      name: product.name,
      price: product.price,
      qty
    };
  });

  const subtotalAmount = pricedItems.reduce((total, item) => total + item.price * item.qty, 0);
  if (!Number.isFinite(subtotalAmount) || subtotalAmount <= 0) {
    const error = new Error('Cart total must be greater than zero');
    error.statusCode = 400;
    throw error;
  }
  return { pricedItems, subtotalAmount, totalAmount: subtotalAmount };
};

module.exports = { buildPricedItems };
