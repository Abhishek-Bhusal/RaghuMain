const { z } = require('zod');

const cartItemSchema = z.object({
  productId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid product ID'),
  qty: z.coerce.number().int().min(1).max(100)
});

module.exports = { cartItemSchema };
