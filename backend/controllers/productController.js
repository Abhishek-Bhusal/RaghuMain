const Product = require('../models/Product');
const cloudinary = require('../config/cloudinary');
const { Readable } = require('stream');
const logger = require('../utils/logger');

const isValidProductId = (id) => /^[0-9a-fA-F]{24}$/.test(id);
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const invalidImageError = () => {
  const error = new Error('Only JPEG, PNG, and WEBP images are allowed.');
  error.statusCode = 400;
  return error;
};

const validateImageSignature = async (file) => {
  if (!file || !file.buffer) return;

  const { fileTypeFromBuffer } = await import('file-type');
  const fileType = await fileTypeFromBuffer(file.buffer);
  if (!fileType || !allowedImageTypes.has(fileType.mime) || file.mimetype !== fileType.mime) {
    throw invalidImageError();
  }
};

const uploadProductImage = async (req) => {
  if (!req.file || !req.file.buffer) return null;
  await validateImageSignature(req.file);

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'products', resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        resolve({ imageUrl: result.secure_url, imagePublicId: result.public_id });
      }
    );

    Readable.from(req.file.buffer).pipe(uploadStream);
  });
};

const deleteCloudinaryImage = async (imagePublicId) => {
  if (!imagePublicId) return;

  try {
    await cloudinary.uploader.destroy(imagePublicId, { invalidate: true, resource_type: 'image' });
  } catch (error) {
    logger.error('Cloudinary image cleanup failed', { imagePublicId, error });
  }
};

const getProducts = async (req, res) => {
  try {
    const hasQuery = Object.keys(req.query).length > 0;
    if (!hasQuery) {
      return res.json(await Product.find({}));
    }

    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 10);
    const sortKey = String(req.query.sort || 'newest');
    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      priceAsc: { price: 1 },
      priceDesc: { price: -1 },
      nameAsc: { name: 1 },
      nameDesc: { name: -1 }
    };

    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ message: 'Page must be positive and limit must be between 1 and 100.' });
    }
    if (!sortOptions[sortKey]) {
      return res.status(400).json({ message: 'Invalid sort option.' });
    }

    const filter = {};
    if (req.query.category) filter.category = String(req.query.category).trim();

    const [products, totalProducts] = await Promise.all([
      Product.find(filter).sort(sortOptions[sortKey]).skip((page - 1) * limit).limit(limit),
      Product.countDocuments(filter)
    ]);
    const totalPages = Math.ceil(totalProducts / limit);

    res.json({
      products,
      pagination: {
        page,
        limit,
        totalProducts,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    logger.error('Product listing failed', { error });
    res.status(500).json({ message: 'Could not load products.' });
  }
};

const getProductById = async (req, res) => {
  if (!isValidProductId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) {
    logger.error('Product lookup failed', { error });
    res.status(500).json({ message: 'Could not load product.' });
  }
};

const createProduct = async (req, res) => {
  let image;
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Product image is required.' });
    }

    image = await uploadProductImage(req);
    const { name, description, mrp, price, category, stock } = req.body;
    const createdProduct = await Product.create({
      name, description, mrp, price, category, stock,
      imageUrl: image.imageUrl,
      imagePublicId: image.imagePublicId
    });
    res.status(201).json(createdProduct);
  } catch (error) {
    if (image?.imagePublicId) await deleteCloudinaryImage(image.imagePublicId);
    logger.error('Product creation failed', { error });
    res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : 'Could not create product.' });
  }
};

const updateProduct = async (req, res) => {
  if (!isValidProductId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  let newImage;
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const oldImagePublicId = product.imagePublicId;

    const { name, description, mrp, price, category, stock } = req.body;
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = price;
    if (mrp !== undefined) product.mrp = mrp;
    if (category !== undefined) product.category = category;
    if (stock !== undefined) product.stock = stock;

    if (req.file) {
      newImage = await uploadProductImage(req);
      product.imageUrl = newImage.imageUrl;
      product.imagePublicId = newImage.imagePublicId;
    }

    if (product.mrp !== undefined && product.mrp < product.price) {
      return res.status(400).json({ message: 'MRP must be greater than or equal to selling price.' });
    }

    const updatedProduct = await product.save();
    if (newImage && oldImagePublicId && oldImagePublicId !== newImage.imagePublicId) {
      await deleteCloudinaryImage(oldImagePublicId);
    }
    res.json(updatedProduct);
  } catch (error) {
    if (newImage?.imagePublicId) await deleteCloudinaryImage(newImage.imagePublicId);
    logger.error('Product update failed', { error });
    res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : 'Could not update product.' });
  }
};

const deleteProduct = async (req, res) => {
  if (!isValidProductId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    await product.deleteOne();
    await deleteCloudinaryImage(product.imagePublicId);
    res.json({ message: 'Product removed' });
  } catch (error) {
    logger.error('Product deletion failed', { error });
    res.status(500).json({ message: 'Could not remove product.' });
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
