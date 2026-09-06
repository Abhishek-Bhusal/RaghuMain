const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const {
  getDashboardAnalytics,
  getMonthlySales
} = require('../controllers/analyticsController');

const router = express.Router();

router.get('/dashboard', protect, admin, getDashboardAnalytics);
router.get('/monthly-sales', protect, admin, getMonthlySales);

module.exports = router;
