import { z } from 'zod';

const moneyPattern = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;

export const productInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Product name must contain at least 2 characters.')
    .max(120, 'Product name cannot exceed 120 characters.'),

  sku: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .pipe(
      z
        .string()
        .min(2, 'SKU must contain at least 2 characters.')
        .max(40, 'SKU cannot exceed 40 characters.')
        .regex(
          /^[A-Z0-9][A-Z0-9_-]*$/,
          'Use only letters, numbers, hyphens, and underscores.',
        ),
    ),

  description: z
    .string()
    .trim()
    .max(500, 'Product description cannot exceed 500 characters.')
    .transform((value) => value || null),

  unitCost: z
    .string()
    .trim()
    .regex(
      moneyPattern,
      'Enter a valid unit cost with up to 10 whole digits and 2 decimal places.',
    ),

  sellingPrice: z
    .string()
    .trim()
    .refine((value) => value === '' || moneyPattern.test(value), {
      message:
        'Enter a valid selling price with up to 10 whole digits and 2 decimal places.',
    })
    .transform((value) => value || null),

  categoryId: z.string().uuid('Select a valid product category.'),
});

export type ProductInput = z.infer<typeof productInputSchema>;
