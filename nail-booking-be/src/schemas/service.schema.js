const { z } = require('zod');

const binaryFlagSchema = z.union([z.literal(0), z.literal(1)], {
  message: 'Must be 0 or 1',
});

const createServiceSchema = z.preprocess(
  (input) => {
    if (!input || typeof input !== 'object') return input;
    return {
      ...input,
      category_id: input.category_id ?? input.categoryId,
      duration: input.duration ?? input.duration_minutes ?? input.durationMinutes,
    };
  },
  z.object({
    category_id: z.number().int().min(1).nullable().optional(),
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
    image: z.string().trim().nullable().optional(),
    price: z
      .number({ message: 'Price must be a number' })
      .int('Price must be an integer')
      .min(1, 'Price must be at least 1')
      .max(1000000, 'Price must be at most 1000000'),
    duration: z
      .number({ message: 'Duration must be a number' })
      .int('Duration must be an integer')
      .min(1, 'Duration must be at least 1 minute')
      .max(1440, 'Duration must be at most 1440 minutes'),
    is_active: binaryFlagSchema.optional().default(1),
    is_deleted: binaryFlagSchema.optional().default(0),
  })
);

const serviceStaffItemSchema = z.object({
  staff_id: z.number().int().min(1, 'staff_id must be >= 1'),
  custom_price: z
    .number()
    .int('custom_price must be an integer (in grosze)')
    .min(1, 'custom_price must be >= 1')
    .max(1000000, 'custom_price must be <= 1000000')
    .nullable()
    .optional()
    .default(null),
});

const updateServiceStaffSchema = z.object({
  staff: z.array(serviceStaffItemSchema),
});

module.exports = {
  createServiceSchema,
  updateServiceStaffSchema,
};
