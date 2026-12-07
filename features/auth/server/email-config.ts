import 'server-only';

import { z } from 'zod';

const emailConfigSchema = z.object({
  appUrl: z
    .url()
    .refine((value) => ['http:', 'https:'].includes(new URL(value).protocol), {
      message: 'APP_URL must use HTTP or HTTPS.',
    }),
  smtpUser: z.email(),
  smtpAppPassword: z
    .string()
    .transform((value) => value.replaceAll(/\s/g, ''))
    .pipe(z.string().min(16)),
  emailFromName: z.string().trim().min(1).max(100),
});

export type EmailConfig = z.infer<typeof emailConfigSchema>;

export function getEmailConfig(): EmailConfig {
  const result = emailConfigSchema.safeParse({
    appUrl: process.env.APP_URL,
    smtpUser: process.env.SMTP_USER,
    smtpAppPassword: process.env.SMTP_APP_PASSWORD,
    emailFromName: process.env.EMAIL_FROM_NAME,
  });

  if (!result.success) {
    console.error(
      'Email configuration validation failed:',
      result.error.flatten().fieldErrors,
    );

    throw new Error('Email service is not configured correctly.');
  }

  return result.data;
}
