const express = require('express');
const {
  registerUser,
  loginUser,
  verifyOtp,
  resendOtp,
  requestPasswordReset,
  resetPassword,
  getUsers
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/verify-otp', verifyOtp);
router.post('/resend-otp', resendOtp);
router.post('/forgot-password', requestPasswordReset);
router.post('/reset-password', resetPassword);
router.get('/users', protect, admin, getUsers);

module.exports = router;
