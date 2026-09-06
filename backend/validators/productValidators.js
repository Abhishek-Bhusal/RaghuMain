const { z } = require('zod');

const price = z.coerce.number().finite().positive().max(1000000);
const stock = z.coerce.number().int().min(0).max(100000);

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(1).max(2000),
  price,
  category: z.string().trim().min(1).max(100),
  stock
});

const updateProductSchema = createProductSchema.partial();

module.exports = { createProductSchema, updateProductSchema };
