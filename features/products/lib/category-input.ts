import { z } from 'zod';

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Category name must contain at least 2 characters.')
    .max(80, 'Category name cannot exceed 80 characters.'),

  description: z
    .string()
    .trim()
    .max(300, 'Category description cannot exceed 300 characters.')
    .transform((value) => value || null),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;
