const { z } = require('zod');

const binaryFlagSchema = z.union([z.literal(0), z.literal(1)], {
  message: 'Must be 0 or 1',
});

const createCategorySchema = z.preprocess(
  (input) => {
    if (!input || typeof input !== 'object') return input;
    return {
      ...input,
      display_order: input.display_order ?? input.displayOrder,
    };
  },
  z.object({
    name: z
      .string({ message: 'Name is required' })
      .trim()
      .min(3, 'Name must be at least 3 characters')
      .max(100, 'Name must be at most 100 characters'),
    description: z
      .string()
      .trim()
      .max(1000, 'Description must be at most 1000 characters')
      .nullable()
      .optional(),
    display_order: z
      .number({ message: 'display_order must be a number and cannot be empty' })
      .int('display_order must be an integer')
      .min(0, 'display_order must be >= 0'),
    is_active: binaryFlagSchema.optional().default(1),
    is_deleted: binaryFlagSchema.optional().default(0),
  })
);

module.exports = {
  createCategorySchema,
};
