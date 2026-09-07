const express = require('express');
const { getConfig, getOrderQuote, createOrder, verifyPayment } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createPaymentOrderSchema, verifyPaymentSchema } = require('../validators/paymentValidators');

const router = express.Router();

router.get('/config', getConfig);
router.post('/quote', protect, validate(createPaymentOrderSchema), getOrderQuote);
router.post('/order', protect, validate(createPaymentOrderSchema), createOrder);
router.post('/verify', protect, validate(verifyPaymentSchema), verifyPayment);

module.exports = router;
