import 'server-only';

import nodemailer, { type Transporter } from 'nodemailer';
import {
  getEmailConfig,
  type EmailConfig,
} from '@/features/auth/server/email-config';

type SendAuthEmailInput = {
  recipientEmail: string;
  subject: string;
  html: string;
  text: string;
};

let transporter: Transporter | undefined;

function getTransporter(config: EmailConfig): Transporter {
  transporter ??= nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    disableFileAccess: true,
    disableUrlAccess: true,
    auth: {
      user: config.smtpUser,
      pass: config.smtpAppPassword,
    },
  });

  return transporter;
}

export async function sendAuthEmail({
  recipientEmail,
  subject,
  html,
  text,
}: SendAuthEmailInput): Promise<void> {
  const config = getEmailConfig();
  const emailTransporter = getTransporter(config);

  const delivery = await emailTransporter.sendMail({
    from: {
      name: config.emailFromName,
      address: config.smtpUser,
    },
    to: {
      name: '',
      address: recipientEmail,
    },
    subject,
    html,
    text,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  if (!delivery.accepted.includes(recipientEmail)) {
    throw new Error('Gmail SMTP did not accept the recipient address.');
  }
}
