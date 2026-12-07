import 'server-only';

import { getEmailConfig } from '@/features/auth/server/email-config';
import { escapeEmailHtml } from '@/features/auth/server/email-html';
import { sendAuthEmail } from '@/features/auth/server/send-auth-email';

type SendPasswordResetEmailInput = {
  recipientName: string;
  recipientEmail: string;
  token: string;
};

export async function sendPasswordResetEmail({
  recipientName,
  recipientEmail,
  token,
}: SendPasswordResetEmailInput): Promise<void> {
  const config = getEmailConfig();

  const resetUrl = new URL('/reset-password', config.appUrl);

  resetUrl.searchParams.set('token', token);

  const safeRecipientName = escapeEmailHtml(recipientName);

  const safeResetUrl = escapeEmailHtml(resetUrl.toString());

  await sendAuthEmail({
    recipientEmail,
    subject: 'Reset your Smart Inventory password',
    html: `
          <div style="background:#f8fafc;padding:32px 16px;font-family:Arial,sans-serif;color:#0f172a;">
            <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
              <div style="margin-bottom:24px;">
                <div style="display:inline-block;background:#10b981;color:#ffffff;border-radius:10px;padding:10px 14px;font-weight:700;">
                  Smart Inventory
                </div>
              </div>

              <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;">
                Reset your password
              </h1>

              <p style="margin:0 0 16px;color:#475569;line-height:1.7;">
                Hi ${safeRecipientName},
              </p>

              <p style="margin:0 0 24px;color:#475569;line-height:1.7;">
                We received a request to reset your Smart Inventory password.
                This link expires in one hour and can be used only once.
              </p>

              <a
                href="${safeResetUrl}"
                style="display:inline-block;background:#26332d;color:#ffffff;text-decoration:none;border-radius:10px;padding:12px 20px;font-weight:700;"
              >
                Reset password
              </a>

              <p style="margin:24px 0 8px;color:#64748b;font-size:13px;line-height:1.6;">
                If the button does not work, copy and paste this URL into your browser:
              </p>

              <p style="margin:0;word-break:break-all;color:#047857;font-size:13px;line-height:1.6;">
                ${safeResetUrl}
              </p>

              <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;line-height:1.6;">
                If you did not request a password reset, you can safely ignore
                this email. Your password will remain unchanged.
              </p>
            </div>
          </div>
        `,
    text: [
      `Hi ${recipientName},`,
      '',
      'We received a request to reset your Smart Inventory password.',
      'This reset link expires in one hour and can be used only once.',
      '',
      resetUrl.toString(),
      '',
      'If you did not request a password reset, you can safely ignore this email.',
    ].join('\n'),
  });
}
