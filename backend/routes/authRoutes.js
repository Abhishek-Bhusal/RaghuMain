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
const loginLimiter = require('../middleware/loginLimiter');
const validate = require('../middleware/validateMiddleware');
const {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  emailSchema,
  resetPasswordSchema,
  addressSchema
} = require('../validators/authValidators');
const router = express.Router();

router.post('/register', validate(registerSchema), registerUser);
router.post('/login', loginLimiter, validate(loginSchema), loginUser);
router.post('/verify-otp', validate(verifyOtpSchema), verifyOtp);
router.post('/resend-otp', validate(emailSchema), resendOtp);
router.post('/forgot-password', validate(emailSchema), requestPasswordReset);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.route('/addresses').get(protect).post(protect, validate(addressSchema), saveAddress);
router.delete('/addresses/:addressId', protect, deleteAddress);
router.get('/users', protect, admin, getUsers);

module.exports = router;
