import { z } from 'zod'

const binaryFlagSchema = z.union([z.literal(0), z.literal(1)], {
  message: 'Giá trị chỉ được là 0 hoặc 1',
})

export const categorySchema = z.object({
  name: z
    .string({ message: 'Tên danh mục không được để trống' })
    .trim()
    .min(3, 'Tên danh mục tối thiểu 3 ký tự')
    .max(100, 'Tên danh mục tối đa 100 ký tự'),
  description: z
    .string()
    .trim()
    .max(1000, 'Mô tả không quá 1000 ký tự')
    .nullable()
    .optional(),
  display_order: z
    .number({ message: 'display_order phải là số và không được để trống' })
    .int('display_order phải là số nguyên')
    .min(0, 'display_order phải >= 0'),
  is_active: binaryFlagSchema.default(1),
  is_deleted: binaryFlagSchema.default(0),
})
