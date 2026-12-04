const { z } = require('zod');

// Số điện thoại Ba Lan theo chuẩn E.164: +48 + 9 chữ số (chữ số đầu khác 0), VD: +48501100201
const POLISH_PHONE_REGEX = /^\+48[1-9]\d{8}$/;

const binaryFlagSchema = z.union([z.literal(0), z.literal(1)], {
  message: 'Must be 0 or 1',
});

const staffBaseFields = {
  name: z
    .string({ message: 'Name is required' })
    .trim()
    .min(3, 'Name must be at least 3 characters')
    .max(100, 'Name must be at most 100 characters'),
  phone: z
    .string({ message: 'Phone is required' })
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => POLISH_PHONE_REGEX.test(val), {
      message: 'Phone must be a valid Polish phone number (e.g. +48501234567)',
    }),
  bio: z
    .string()
    .trim()
    .max(1000, 'Bio must be at most 1000 characters')
    .nullable()
    .optional(),
  image: z.string().trim().nullable().optional(),
  is_active: binaryFlagSchema.optional().default(1),
  is_deleted: binaryFlagSchema.optional().default(0),
};

const createStaffSchema = z.object(staffBaseFields);

const updateStaffSchema = z
  .object({
    name: staffBaseFields.name.optional(),
    phone: staffBaseFields.phone.optional(),
    bio: staffBaseFields.bio,
    image: staffBaseFields.image,
    is_active: binaryFlagSchema.optional(),
    is_deleted: binaryFlagSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const workingHourItemSchema = z
  .object({
    day_of_week: z
      .number({ message: 'day_of_week must be a number' })
      .int()
      .min(1, 'day_of_week must be between 1 and 7')
      .max(7, 'day_of_week must be between 1 and 7'),
    start_time: z.string().regex(TIME_HHMM_REGEX, 'start_time must be in HH:MM format'),
    end_time: z.string().regex(TIME_HHMM_REGEX, 'end_time must be in HH:MM format'),
  })
  .refine((item) => item.end_time > item.start_time, {
    message: 'end_time must be after start_time',
    path: ['end_time'],
  });

const updateStaffWorkingHoursSchema = z.object({
  working_hours: z.array(workingHourItemSchema).max(21),
});

const staffServiceItemSchema = z.object({
  service_id: z.number().int().min(1, 'service_id must be >= 1'),
  custom_price: z
    .number()
    .int('custom_price must be an integer (in grosze)')
    .min(1, 'custom_price must be >= 1')
    .max(1000000, 'custom_price must be <= 1000000')
    .nullable()
    .optional()
    .default(null),
});

const updateStaffServicesSchema = z.object({
  services: z.array(staffServiceItemSchema),
});

module.exports = {
  POLISH_PHONE_REGEX,
  createStaffSchema,
  updateStaffSchema,
  updateStaffWorkingHoursSchema,
  updateStaffServicesSchema,
};
