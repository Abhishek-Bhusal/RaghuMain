const { z } = require('zod');

const email = z.string().trim().toLowerCase().email('Invalid email address');
const password = z.string()
  .min(8, 'Password must be at least 8 characters long')
  .max(64, 'Password must not exceed 64 characters')
  .regex(/\d/, 'Password must contain at least one number');
const otp = z.string().trim().regex(/^\d{6}$/, 'OTP must be exactly 6 digits');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(50),
  email,
  password
});

const loginSchema = z.object({ email, password: z.string().trim().min(1) });
const verifyOtpSchema = z.object({ email, otp });
const emailSchema = z.object({ email });
const resetPasswordSchema = z.object({ email, otp, newPassword: password });

const addressSchema = z.object({
  label: z.string().trim().max(50).optional(),
  fullName: z.string().trim().min(2).max(100),
  street: z.string().trim().min(2).max(200),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().regex(/^\d{6}$/, 'Postal code must be exactly 6 digits'),
  phone: z.string().trim().regex(/^\d{10}$/, 'Phone number must be exactly 10 digits')
});

module.exports = {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  emailSchema,
  resetPasswordSchema,
  addressSchema
};
