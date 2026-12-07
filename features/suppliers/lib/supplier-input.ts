import { z } from 'zod';

function optionalText(maximumLength: number) {
  return z
    .string()
    .trim()
    .max(maximumLength)
    .transform((value) => value || null);
}

const optionalEmailSchema = z
  .string()
  .trim()
  .max(254, 'Email address cannot exceed 254 characters.')
  .refine(
    (value) => value === '' || z.string().email().safeParse(value).success,
    {
      message: 'Enter a valid email address.',
    },
  )
  .transform((value) => (value ? value.toLowerCase() : null));

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(30, 'Phone number cannot exceed 30 characters.')
  .refine((value) => value === '' || /^[0-9+().\-\s]{7,30}$/.test(value), {
    message:
      'Enter a valid phone number using numbers, spaces, parentheses, hyphens, or a leading plus sign.',
  })
  .transform((value) => value || null);

export const supplierInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Supplier name must contain at least 2 characters.')
    .max(120, 'Supplier name cannot exceed 120 characters.'),

  email: optionalEmailSchema,

  phone: optionalPhoneSchema,

  address: optionalText(200),

  city: optionalText(100),
});

export type SupplierInput = z.infer<typeof supplierInputSchema>;
