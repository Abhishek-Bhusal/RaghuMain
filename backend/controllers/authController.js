const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const sendEmail = require('../utils/sendEmail');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const otp = generateOtp();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const userExists = await User.findOne({ email });
    if (userExists) {
      if (userExists.isVerified) {
        return res.status(400).json({ message: 'User already exists' });
      }

      userExists.name = name;
      userExists.password = hashedPassword;
      userExists.isVerified = false;
      userExists.otpCode = otp;
      userExists.otpExpiresAt = otpExpiresAt;
      await userExists.save();

      const message = `
        <h2>Welcome to WelthoPharma, ${name}!</h2>
        <p>You already have a pending account verification.</p>
        <p>Your verification OTP is: <strong>${otp}</strong></p>
        <p>This code expires in 10 minutes.</p>
      `;

      try {
        await sendEmail({
          email: userExists.email,
          subject: 'WelthoPharma - Verify Your Email',
          message
        });
      } catch (emailError) {
        return res.status(500).json({
          message: 'Verification email could not be sent. Please use Resend OTP on the verification page.'
        });
      }

      return res.status(200).json({
        message: 'Account already exists but is not verified. A new OTP has been sent to your email.',
        email: userExists.email
      });
    }

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      isVerified: false,
      otpCode: otp,
      otpExpiresAt
    });
    if (user) {
      const message = `
        <h2>Welcome to WelthoPharma, ${name}!</h2>
        <p>Thank you for registering on our platform.</p>
        <p>Your verification OTP is: <strong>${otp}</strong></p>
        <p>This code expires in 10 minutes.</p>
      `;

      try {
        await sendEmail({
          email: user.email,
          subject: 'Welcome to WelthoPharma - Verify Your Email',
          message
        });
      } catch (emailError) {
        await User.findByIdAndDelete(user._id);
        return res.status(500).json({
          message: 'Account created but OTP email could not be sent. Please try registering again.'
        });
      }

      res.status(201).json({
        message: 'Registration successful. Please verify your email with the OTP we sent.',
        email: user.email
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.password))) {
      if (user.isVerified === false) {
        return res.status(403).json({
          message: 'Please verify your email before logging in.',
          email: user.email
        });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: 'This account is already verified.',
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id)
      });
    }

    if (!user.otpCode || !user.otpExpiresAt) {
      return res.status(400).json({ message: 'OTP has expired. Please resend a new code.' });
    }

    if (new Date() > new Date(user.otpExpiresAt)) {
      return res.status(400).json({ message: 'OTP has expired. Please resend a new code.' });
    }

    if (user.otpCode !== String(otp).trim()) {
      return res.status(400).json({ message: 'Invalid OTP. Please try again.' });
    }

    user.isVerified = true;
    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'This account is already verified.' });
    }

    const otp = generateOtp();
    user.otpCode = otp;
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const message = `
      <h2>Verify Your WelthoPharma Account</h2>
      <p>Your new verification OTP is: <strong>${otp}</strong></p>
      <p>This code expires in 10 minutes.</p>
    `;

    await sendEmail({
      email: user.email,
      subject: 'WelthoPharma - New Verification OTP',
      message
    });

    res.json({ message: 'A new OTP has been sent to your email.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const otp = generateOtp();
    user.resetOtpCode = otp;
    user.resetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const message = `
      <h2>Reset Your WelthoPharma Password</h2>
      <p>Use this OTP to reset your password: <strong>${otp}</strong></p>
      <p>This code expires in 10 minutes.</p>
    `;

    await sendEmail({
      email: user.email,
      subject: 'WelthoPharma - Password Reset OTP',
      message
    });

    res.json({ message: 'Password reset OTP has been sent to your email.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: 'Email, OTP, and new password are required.' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (!user.resetOtpCode || !user.resetOtpExpiresAt) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    if (new Date() > new Date(user.resetOtpExpiresAt)) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    if (user.resetOtpCode !== String(otp).trim()) {
      return res.status(400).json({ message: 'Invalid OTP. Please try again.' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetOtpCode = undefined;
    user.resetOtpExpiresAt = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSavedAddresses = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('addresses');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json(Array.isArray(user.addresses) ? user.addresses : []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const saveAddress = async (req, res) => {
  try {
    const {
      label = 'Address',
      fullName,
      street,
      city,
      state,
      postalCode,
      phone,
    } = req.body;

    if (!fullName || !street || !city || !state || !postalCode || !phone) {
      return res.status(400).json({ message: 'All address fields are required.' });
    }

    const normalizedPostalCode = String(postalCode).trim();
    if (!/^\d{6}$/.test(normalizedPostalCode)) {
      return res.status(400).json({ message: 'Postal code must be exactly 6 digits.' });
    }

    const normalizedPhone = String(phone).trim();
    if (!/^\d{10}$/.test(normalizedPhone)) {
      return res.status(400).json({ message: 'Phone number must be exactly 10 digits.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const newAddress = {
      label: String(label).trim() || 'Address',
      fullName: String(fullName).trim(),
      street: String(street).trim(),
      city: String(city).trim(),
      state: String(state).trim(),
      postalCode: normalizedPostalCode,
      phone: normalizedPhone,
    };

    user.addresses.push(newAddress);
    await user.save();

    res.status(201).json({
      message: 'Address saved successfully.',
      address: user.addresses[user.addresses.length - 1]
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const addressExists = user.addresses.id(addressId);
    if (!addressExists) {
      return res.status(404).json({ message: 'Address not found.' });
    }

    addressExists.deleteOne();
    await user.save();

    res.json({ message: 'Address deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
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
};
