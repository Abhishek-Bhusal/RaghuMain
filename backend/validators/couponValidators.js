const { z } = require('zod');

const createCouponSchema = z.object({
  code: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9_-]+$/, 'Coupon code may contain only letters, numbers, hyphens, and underscores'),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.coerce.number().finite().positive(),
  minimumOrderAmount: z.coerce.number().finite().min(0).default(0),
  maximumDiscountAmount: z.coerce.number().finite().positive().optional(),
  startsAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date()
}).superRefine((data, context) => {
  if (data.discountType === 'percentage' && data.discountValue > 100) {
    context.addIssue({ code: 'custom', path: ['discountValue'], message: 'Percentage discount cannot exceed 100' });
  }
  if (data.startsAt && data.expiresAt <= data.startsAt) {
    context.addIssue({ code: 'custom', path: ['expiresAt'], message: 'Expiry must be after the start time' });
  }
  if (data.expiresAt <= new Date()) {
    context.addIssue({ code: 'custom', path: ['expiresAt'], message: 'Expiry must be in the future' });
  }
});

module.exports = { createCouponSchema };
