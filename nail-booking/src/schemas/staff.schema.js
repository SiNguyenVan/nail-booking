import { z } from 'zod'

// Polski numer telefonu (E.164): +48 + 9 cyfr, np. +48501100201
export const POLISH_PHONE_REGEX = /^\+48[1-9]\d{8}$/

const binaryFlagSchema = z.union([z.literal(0), z.literal(1)], {
  message: 'Wartość musi wynosić 0 lub 1',
})

export const staffSchema = z.object({
  name: z
    .string({ message: 'Imię i nazwisko jest wymagane' })
    .trim()
    .min(3, 'Imię i nazwisko musi mieć co najmniej 3 znaki')
    .max(100, 'Imię i nazwisko może mieć maksymalnie 100 znaków'),
  phone: z
    .string({ message: 'Numer telefonu jest wymagany' })
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => POLISH_PHONE_REGEX.test(val), {
      message: 'Podaj poprawny polski numer telefonu (np. +48501234567)',
    }),
  bio: z
    .string()
    .trim()
    .max(1000, 'Opis może mieć maksymalnie 1000 znaków')
    .nullable()
    .optional(),
  image: z.string().trim().nullable().optional(),
  is_active: binaryFlagSchema.default(1),
  is_deleted: binaryFlagSchema.default(0),
})
