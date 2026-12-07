import 'server-only';

import bcrypt from 'bcryptjs';
import type { PasswordResetInput } from '@/features/auth/lib/password-recovery-input';
import { hashPasswordResetToken } from '@/features/auth/server/password-reset-token';
import { prisma } from '@/lib/prisma';

export type ResetAccountPasswordResult =
  | {
      success: true;
    }
  | {
      success: false;
      code:
        | 'invalid-token'
        | 'expired-token'
        | 'password-reused'
        | 'concurrent-update';
      message: string;
    };

class PasswordResetConcurrentUpdateError extends Error {
  constructor() {
    super('Password reset account state changed.');

    this.name = 'PasswordResetConcurrentUpdateError';
  }
}

export async function resetAccountPassword(
  input: PasswordResetInput,
): Promise<ResetAccountPasswordResult> {
  const tokenHash = hashPasswordResetToken(input.token);

  const now = new Date();

  const resetToken = await prisma.passwordResetToken.findUnique({
    where: {
      tokenHash,
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      user: {
        select: {
          passwordHash: true,
          isActive: true,
          isDemoAccount: true,
          emailVerifiedAt: true,
        },
      },
    },
  });

  if (
    !resetToken ||
    !resetToken.user.isActive ||
    resetToken.user.isDemoAccount ||
    !resetToken.user.emailVerifiedAt ||
    !resetToken.user.passwordHash
  ) {
    return {
      success: false,
      code: 'invalid-token',
      message: 'This password reset link is invalid or has already been used.',
    };
  }

  if (resetToken.expiresAt <= now) {
    await prisma.passwordResetToken.deleteMany({
      where: {
        id: resetToken.id,
        tokenHash,
      },
    });

    return {
      success: false,
      code: 'expired-token',
      message: 'This password reset link has expired. Request a new one.',
    };
  }

  const reusesCurrentPassword = await bcrypt.compare(
    input.newPassword,
    resetToken.user.passwordHash,
  );

  if (reusesCurrentPassword) {
    return {
      success: false,
      code: 'password-reused',
      message: 'Choose a password different from your current password.',
    };
  }

  const newPasswordHash = await bcrypt.hash(input.newPassword, 12);

  try {
    return await prisma.$transaction(async (transaction) => {
      const consumedToken = await transaction.passwordResetToken.deleteMany({
        where: {
          id: resetToken.id,
          tokenHash,
          expiresAt: {
            gt: now,
          },
        },
      });

      if (consumedToken.count !== 1) {
        return {
          success: false,
          code: 'invalid-token',
          message:
            'This password reset link is invalid or has already been used.',
        };
      }

      const updatedUser = await transaction.user.updateMany({
        where: {
          id: resetToken.userId,
          isActive: true,
          isDemoAccount: false,
          passwordHash: resetToken.user.passwordHash,
        },
        data: {
          passwordHash: newPasswordHash,
          sessionVersion: {
            increment: 1,
          },
        },
      });

      if (updatedUser.count !== 1) {
        throw new PasswordResetConcurrentUpdateError();
      }

      return {
        success: true,
      };
    });
  } catch (error) {
    if (error instanceof PasswordResetConcurrentUpdateError) {
      return {
        success: false,
        code: 'concurrent-update',
        message:
          'Your account changed while the password was being reset. Request a new reset link.',
      };
    }

    throw error;
  }
}
