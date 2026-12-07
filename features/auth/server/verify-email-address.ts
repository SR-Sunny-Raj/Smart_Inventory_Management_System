import 'server-only';

import { prisma } from '@/lib/prisma';
import { hashEmailVerificationToken } from '@/features/auth/server/email-verification-token';

export type VerifyEmailAddressResult =
  | 'verified'
  | 'already-verified'
  | 'expired'
  | 'invalid';

export async function verifyEmailAddress(
  token: string,
): Promise<VerifyEmailAddressResult> {
  const tokenHash = hashEmailVerificationToken(token);
  const now = new Date();

  const verificationToken = await prisma.emailVerificationToken.findUnique({
    where: {
      tokenHash,
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      user: {
        select: {
          emailVerifiedAt: true,
          isDemoAccount: true,
        },
      },
    },
  });

  if (!verificationToken || verificationToken.user.isDemoAccount) {
    return 'invalid';
  }

  if (verificationToken.user.emailVerifiedAt) {
    await prisma.emailVerificationToken.deleteMany({
      where: {
        id: verificationToken.id,
      },
    });

    return 'already-verified';
  }

  if (verificationToken.expiresAt <= now) {
    await prisma.emailVerificationToken.deleteMany({
      where: {
        id: verificationToken.id,
      },
    });

    return 'expired';
  }

  return prisma.$transaction(async (transaction) => {
    const consumedToken = await transaction.emailVerificationToken.deleteMany({
      where: {
        id: verificationToken.id,
        tokenHash,
        expiresAt: {
          gt: now,
        },
      },
    });

    if (consumedToken.count !== 1) {
      return 'invalid';
    }

    await transaction.user.update({
      where: {
        id: verificationToken.userId,
      },
      data: {
        emailVerifiedAt: now,
      },
    });

    return 'verified';
  });
}
