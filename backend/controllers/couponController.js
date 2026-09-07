const Coupon = require('../models/Coupon');

const getCoupons = async (req, res) => {
  try {
    res.json(await Coupon.find({}).sort({ createdAt: -1 }));
  } catch (error) {
    res.status(500).json({ message: 'Could not load coupons.' });
  }
};

const createCoupon = async (req, res) => {
  try {
    const data = {
      ...req.body,
      code: String(req.body.code).trim().toUpperCase()
    };
    const coupon = await Coupon.create(data);
    res.status(201).json(coupon);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'A coupon with this code already exists.' });
    res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : 'Could not create coupon.' });
  }
};

const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ message: 'Coupon not found.' });
    coupon.isActive = Boolean(req.body.isActive);
    res.json(await coupon.save());
  } catch (error) {
    res.status(500).json({ message: 'Could not update coupon.' });
  }
};

module.exports = { getCoupons, createCoupon, updateCoupon };
