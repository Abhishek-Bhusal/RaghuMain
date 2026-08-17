const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  label: { type: String, trim: true, default: 'Address' },
  fullName: { type: String, required: true },
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  postalCode: { type: String, required: true },
  phone: { type: String, required: true },
}, { _id: true, timestamps: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isVerified: { type: Boolean, default: true },
  otpCode: { type: String },
  otpExpiresAt: { type: Date },
  resetOtpCode: { type: String },
  resetOtpExpiresAt: { type: Date },
  addresses: { type: [addressSchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
