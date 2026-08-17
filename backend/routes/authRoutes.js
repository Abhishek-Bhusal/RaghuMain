const express = require('express');
const {
  registerUser,
  loginUser,
  verifyOtp,
  resendOtp,
  requestPasswordReset,
  resetPassword,
  getSavedAddresses,
  saveAddress,
  deleteAddress,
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
router.route('/addresses').get(protect, getSavedAddresses).post(protect, saveAddress);
router.delete('/addresses/:addressId', protect, deleteAddress);
router.get('/users', protect, admin, getUsers);

module.exports = router;
