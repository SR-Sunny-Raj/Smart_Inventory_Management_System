import 'server-only';

import { getEmailConfig } from '@/features/auth/server/email-config';
import { escapeEmailHtml } from '@/features/auth/server/email-html';
import { sendAuthEmail } from '@/features/auth/server/send-auth-email';

type SendVerificationEmailInput = {
  recipientName: string;
  recipientEmail: string;
  token: string;
};

export async function sendVerificationEmail({
  recipientName,
  recipientEmail,
  token,
}: SendVerificationEmailInput): Promise<void> {
  const config = getEmailConfig();
  const verificationUrl = new URL('/verify-email', config.appUrl);

  verificationUrl.searchParams.set('token', token);

  const safeRecipientName = escapeEmailHtml(recipientName);

  const safeVerificationUrl = escapeEmailHtml(verificationUrl.toString());

  await sendAuthEmail({
    recipientEmail,
    subject: 'Verify your Smart Inventory account',
    html: `
      <div style="background:#f8fafc;padding:32px 16px;font-family:Arial,sans-serif;color:#0f172a;">
        <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
          <div style="margin-bottom:24px;">
            <div style="display:inline-block;background:#10b981;color:#ffffff;border-radius:10px;padding:10px 14px;font-weight:700;">
              Smart Inventory
            </div>
          </div>

          <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;">
            Verify your email address
          </h1>

          <p style="margin:0 0 16px;color:#475569;line-height:1.7;">
            Hi ${safeRecipientName},
          </p>

          <p style="margin:0 0 24px;color:#475569;line-height:1.7;">
            Confirm that this email address belongs to you to activate your
            Smart Inventory account. This link expires in one hour.
          </p>

          <a
            href="${safeVerificationUrl}"
            style="display:inline-block;background:#26332d;color:#ffffff;text-decoration:none;border-radius:10px;padding:12px 20px;font-weight:700;"
          >
            Verify email address
          </a>

          <p style="margin:24px 0 8px;color:#64748b;font-size:13px;line-height:1.6;">
            If the button does not work, copy and paste this URL into your browser:
          </p>

          <p style="margin:0;word-break:break-all;color:#047857;font-size:13px;line-height:1.6;">
            ${safeVerificationUrl}
          </p>

          <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;line-height:1.6;">
            If you did not create this account, you can safely ignore this email.
          </p>
        </div>
      </div>
    `,
    text: [
      `Hi ${recipientName},`,
      '',
      'Verify your email address to activate your Smart Inventory account.',
      'This verification link expires in one hour.',
      '',
      verificationUrl.toString(),
      '',
      'If you did not create this account, you can safely ignore this email.',
    ].join('\n'),
  });
}
