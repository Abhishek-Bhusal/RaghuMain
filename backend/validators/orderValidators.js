const { z } = require('zod');

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid product ID');

const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  street: z.string().trim().min(2).max(200),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().regex(/^\d{6}$/, 'Postal code must be exactly 6 digits'),
  phone: z.string().trim().regex(/^\d{10}$/, 'Phone number must be exactly 10 digits'),
  country: z.string().trim().min(2).max(100).optional()
});

const orderItemSchema = z.object({
  productId: objectId,
  qty: z.coerce.number().int().min(1).max(100)
});

const createOrderSchema = z.object({
  address: addressSchema,
  paymentId: z.string().trim().min(1),
  paymentMethod: z.enum(['Razorpay', 'COD']).optional(),
  couponCode: z.string().trim().max(40).optional(),
  items: z.array(orderItemSchema).min(1).max(20)
});

module.exports = { createOrderSchema };
