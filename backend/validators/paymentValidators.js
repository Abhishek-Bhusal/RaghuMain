const { z } = require('zod');

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid product ID');

const paymentItemSchema = z.object({
  productId: objectId,
  qty: z.coerce.number().int().min(1).max(100)
});

const createPaymentOrderSchema = z.object({
  items: z.array(paymentItemSchema).min(1).max(20),
  couponCode: z.string().trim().max(40).optional()
}).superRefine((data, context) => {
  const ids = data.items.map((item) => item.productId.toLowerCase());
  if (new Set(ids).size !== ids.length) {
    context.addIssue({ code: 'custom', path: ['items'], message: 'Duplicate product in cart' });
  }
});

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1)
});

module.exports = { createPaymentOrderSchema, verifyPaymentSchema };
