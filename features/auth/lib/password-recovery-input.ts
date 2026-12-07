import { z } from 'zod';
import { normalizeAccountEmail } from '@/features/auth/lib/account-email';

export const passwordResetRequestInputSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .transform(normalizeAccountEmail),
});

export const passwordResetInputSchema = z
  .object({
    token: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{43}$/, 'Password reset token is invalid.'),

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
  );

export type PasswordResetRequestInput = z.infer<
  typeof passwordResetRequestInputSchema
>;

export type PasswordResetInput = z.infer<typeof passwordResetInputSchema>;
