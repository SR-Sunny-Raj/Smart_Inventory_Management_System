import { z } from 'zod';

function optionalText(maximumLength: number) {
  return z
    .string()
    .trim()
    .max(maximumLength)
    .transform((value) => value || null);
}

export const warehouseInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Warehouse name must contain at least 2 characters.')
    .max(100, 'Warehouse name cannot exceed 100 characters.'),

  code: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .pipe(
      z
        .string()
        .min(2, 'Warehouse code must contain at least 2 characters.')
        .max(20, 'Warehouse code cannot exceed 20 characters.')
        .regex(
          /^[A-Z0-9][A-Z0-9_-]*$/,
          'Use only letters, numbers, hyphens, and underscores.',
        ),
    ),

  address: optionalText(200),
  city: optionalText(100),
  state: optionalText(100),
  country: optionalText(100),
});

export type WarehouseInput = z.infer<typeof warehouseInputSchema>;
