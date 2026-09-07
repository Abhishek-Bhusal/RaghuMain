const express = require('express');
const { getCoupons, createCoupon, updateCoupon } = require('../controllers/couponController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createCouponSchema } = require('../validators/couponValidators');

const router = express.Router();
router.use(protect, admin);
router.route('/').get(getCoupons).post(validate(createCouponSchema), createCoupon);
router.patch('/:id', updateCoupon);

module.exports = router;
