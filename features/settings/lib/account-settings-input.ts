import { z } from 'zod';

export const accountProfileInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must contain at least 2 characters.')
    .max(100, 'Name cannot exceed 100 characters.'),
});

export const accountPasswordInputSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Enter your current password.')
      .max(72, 'Current password is too long.'),

    newPassword: z
      .string()
      .min(8, 'New password must contain at least 8 characters.')
      .max(72, 'New password cannot exceed 72 characters.'),

    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine(
    ({ newPassword, confirmPassword }) => newPassword === confirmPassword,
    {
      message: 'New passwords do not match.',
      path: ['confirmPassword'],
    },
  )
  .refine(
    ({ currentPassword, newPassword }) => currentPassword !== newPassword,
    {
      message: 'New password must be different from your current password.',
      path: ['newPassword'],
    },
  );

export type AccountProfileInput = z.infer<typeof accountProfileInputSchema>;

export type AccountPasswordInput = z.infer<typeof accountPasswordInputSchema>;
