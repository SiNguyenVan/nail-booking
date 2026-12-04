import { z } from 'zod'

const binaryFlagSchema = z.union([z.literal(0), z.literal(1)], {
  message: 'Giá trị chỉ được là 0 hoặc 1',
})

export const serviceSchema = z.object({
  category_id: z.number().int().min(1).nullable().optional(),
  name: z
    .string({ message: 'Tên dịch vụ không được để trống' })
    .trim()
    .min(3, 'Tên dịch vụ tối thiểu 3 ký tự')
    .max(100, 'Tên dịch vụ tối đa 100 ký tự'),
  description: z
    .string()
    .trim()
    .max(1000, 'Mô tả không quá 1000 ký tự')
    .nullable()
    .optional(),
  image: z.string().trim().nullable().optional(),
  price: z
    .number({ message: 'Giá phải là số' })
    .int('Giá phải là số nguyên')
    .min(1, 'Giá tối thiểu là 1')
    .max(1000000, 'Giá tối đa là 1000000'),
  duration: z
    .number({ message: 'Thời lượng phải là số' })
    .int('Thời lượng phải là số nguyên')
    .min(1, 'Thời lượng tối thiểu là 1 phút')
    .max(1440, 'Thời lượng tối đa là 1440 phút'),
  is_active: binaryFlagSchema.default(1),
  is_deleted: binaryFlagSchema.default(0),
})
