const Coupon = require('../models/Coupon');

const getCouponDiscount = async (couponCode, subtotalAmount) => {
  if (!couponCode) return { coupon: null, discountAmount: 0 };

  const normalizedCode = String(couponCode).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalizedCode });
  const now = new Date();

  if (!coupon || !coupon.isActive || now < coupon.startsAt || now > coupon.expiresAt) {
    const error = new Error('This coupon is invalid or expired.');
    error.statusCode = 400;
    throw error;
  }
  if (subtotalAmount < coupon.minimumOrderAmount) {
    const error = new Error(`This coupon requires a minimum order of ₹${coupon.minimumOrderAmount.toFixed(2)}.`);
    error.statusCode = 400;
    throw error;
  }

  let discountAmount = coupon.discountType === 'percentage'
    ? subtotalAmount * (coupon.discountValue / 100)
    : coupon.discountValue;
  if (coupon.maximumDiscountAmount) {
    discountAmount = Math.min(discountAmount, coupon.maximumDiscountAmount);
  }
  discountAmount = Math.min(Math.max(discountAmount, 0), subtotalAmount);

  return { coupon, discountAmount: Math.round(discountAmount * 100) / 100 };
};

module.exports = { getCouponDiscount };
