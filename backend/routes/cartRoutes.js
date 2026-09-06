const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart
} = require('../controllers/cartController');
const validate = require('../middleware/validateMiddleware');
const { cartItemSchema } = require('../validators/cartValidators');

const router = express.Router();

router.route('/')
  .get(protect, getCart)
  .post(protect, validate(cartItemSchema), addCartItem)
  .put(protect, validate(cartItemSchema), updateCartItem)
  .delete(protect, clearCart);
router.route('/:productId').delete(protect, removeCartItem);

module.exports = router;
