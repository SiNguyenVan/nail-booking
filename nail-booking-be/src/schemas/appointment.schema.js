const { z } = require('zod');
const { POLISH_PHONE_REGEX } = require('./staff.schema');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const updateAppointmentStatusSchema = z.object({
  status: z.enum(
    ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
    {
      message:
        'status must be one of PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED, NO_SHOW',
    }
  ),
  cancel_reason: z.string().trim().max(500).nullable().optional(),
});

const createAppointmentSchema = z.preprocess(
  (input) => {
    if (!input || typeof input !== 'object') return input;
    const rawStaff = input.staff_ids ?? input.staffIds ?? input.staffId;
    const staffIds = Array.isArray(rawStaff)
      ? rawStaff
      : rawStaff !== undefined && rawStaff !== null
        ? [rawStaff]
        : [];
    const rawServices = input.service_ids ?? input.serviceIds;
    const serviceIds = Array.isArray(rawServices) ? rawServices : [];

    return {
      ...input,
      staff_ids: staffIds,
      service_ids: serviceIds,
      customer_name: input.customer_name ?? input.customerName,
      customer_phone: input.customer_phone ?? input.customerPhone,
      customer_email: input.customer_email ?? input.customerEmail,
      start_at: input.start_at ?? input.startAt,
      note: input.note ?? input.notes,
    };
  },
  z
    .object({
      staff_ids: z
        .array(z.number().int().min(1, 'Each staff_id must be an integer >= 1'))
        .min(1, 'At least one staff member must be selected'),
      service_ids: z
        .array(z.number().int().min(1, 'Each service_id must be an integer >= 1'))
        .min(1, 'At least one service must be selected'),
      customer_name: z
        .string({ message: 'Customer name is required' })
        .trim()
        .min(3, 'Customer name must be at least 3 characters')
        .max(100, 'Customer name must be at most 100 characters'),
      customer_phone: z
        .string({ message: 'Customer phone is required' })
        .trim()
        .transform((val) => val.replace(/[\s-]/g, ''))
        .refine((val) => POLISH_PHONE_REGEX.test(val), {
          message: 'Customer phone must be a valid Polish phone number (e.g. +48501234567)',
        }),
      customer_email: z
        .string({ message: 'Customer email is required' })
        .trim()
        .email('Customer email must be a valid email address'),
      start_at: z.string().trim().optional(),
      date: z.string().regex(DATE_REGEX, 'date must be in YYYY-MM-DD format').optional(),
      time: z.string().regex(TIME_HHMM_REGEX, 'time must be in HH:MM format').optional(),
      note: z
        .string()
        .trim()
        .max(1000, 'Note must be at most 1000 characters')
        .nullable()
        .optional(),
    })
    .refine((data) => Boolean(data.start_at) || (Boolean(data.date) && Boolean(data.time)), {
      message: 'Either start_at or both date and time are required',
      path: ['start_at'],
    })
);

module.exports = {
  createAppointmentSchema,
  updateAppointmentStatusSchema,
};
