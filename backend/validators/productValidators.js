const { z } = require('zod');

const price = z.coerce.number().finite().positive().max(1000000);
const mrp = z.coerce.number().finite().positive().max(1000000);
const stock = z.coerce.number().int().min(0).max(100000);

const productFields = {
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(1).max(2000),
  mrp,
  price,
  category: z.string().trim().min(1).max(100),
  stock
};

const validatePriceRelationship = (data) => data.mrp === undefined || data.price === undefined || data.mrp >= data.price;
const priceRelationshipMessage = {
  message: 'MRP must be greater than or equal to selling price',
  path: ['mrp']
};

const createProductSchema = z.object(productFields).refine(validatePriceRelationship, priceRelationshipMessage);
const updateProductSchema = z.object(productFields).partial().refine(validatePriceRelationship, priceRelationshipMessage);


module.exports = { createProductSchema, updateProductSchema };
