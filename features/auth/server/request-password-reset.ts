import 'server-only';

import type { PasswordResetRequestInput } from '@/features/auth/lib/password-recovery-input';
import {
  createPasswordResetToken,
  hashPasswordResetToken,
} from '@/features/auth/server/password-reset-token';
import { sendPasswordResetEmail } from '@/features/auth/server/send-password-reset-email';
import { prisma } from '@/lib/prisma';

export async function requestPasswordReset(
  input: PasswordResetRequestInput,
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      isActive: true,
      isDemoAccount: true,
      emailVerifiedAt: true,
    },
  });

  const isEligible =
    user !== null &&
    user.isActive &&
    !user.isDemoAccount &&
    user.emailVerifiedAt !== null &&
    user.passwordHash !== null;

  if (!isEligible || !user) {
    return;
  }

  const resetToken = await createPasswordResetToken(user.id);

  try {
    await sendPasswordResetEmail({
      recipientName: user.name,
      recipientEmail: user.email,
      token: resetToken.token,
    });
  } catch (error) {
    const tokenHash = hashPasswordResetToken(resetToken.token);

    await prisma.passwordResetToken.deleteMany({
      where: {
        userId: user.id,
        tokenHash,
      },
    });

    throw error;
  }
}
