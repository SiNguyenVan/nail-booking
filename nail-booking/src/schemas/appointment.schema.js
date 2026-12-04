import { z } from 'zod'
import { POLISH_PHONE_REGEX } from './staff.schema'

export const appointmentSchema = z.object({
  staff_ids: z
    .array(z.number().int().min(1))
    .min(1, 'Wybierz co najmniej jedną stylistkę'),
  service_ids: z
    .array(z.number().int().min(1))
    .min(1, 'Wybierz co najmniej jedną usługę'),
  customer_name: z
    .string({ message: 'Imię i nazwisko jest wymagane' })
    .trim()
    .min(3, 'Imię i nazwisko musi mieć co najmniej 3 znaki')
    .max(100, 'Imię i nazwisko może mieć maksymalnie 100 znaków'),
  customer_phone: z
    .string({ message: 'Numer telefonu jest wymagany' })
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => POLISH_PHONE_REGEX.test(val), {
      message: 'Podaj poprawny polski numer telefonu (np. +48501234567)',
    }),
  customer_email: z
    .string({ message: 'Adres e-mail jest wymagany' })
    .trim()
    .email('Podaj poprawny adres e-mail'),
  note: z
    .string()
    .trim()
    .max(1000, 'Uwagi mogą mieć maksymalnie 1000 znaków')
    .nullable()
    .optional(),
})
