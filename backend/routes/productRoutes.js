const express = require('express');
const { getProducts, getProductById, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const multer = require('multer');
const validate = require('../middleware/validateMiddleware');
const { createProductSchema, updateProductSchema } = require('../validators/productValidators');
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!allowedImageTypes.has(file.mimetype)) {
      return callback(new Error('Only JPEG, PNG, and WEBP images are allowed.'));
    }
    return callback(null, true);
  }
});

const uploadImage = (req, res, next) => upload.single('image')(req, res, (error) => {
  if (!error) return next();
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image must be 5MB or smaller.' });
  }
  return res.status(400).json({ message: error.message || 'Invalid image upload.' });
});

const router = express.Router();

router.route('/').get(getProducts).post(protect, admin, uploadImage, validate(createProductSchema), createProduct);
router.route('/:id').get(getProductById).put(protect, admin, uploadImage, validate(updateProductSchema), updateProduct).delete(protect, admin, deleteProduct);

module.exports = router;
