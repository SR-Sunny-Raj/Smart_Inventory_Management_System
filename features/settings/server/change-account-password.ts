import 'server-only';

import bcrypt from 'bcryptjs';
import type { AccountPasswordInput } from '@/features/settings/lib/account-settings-input';
import { prisma } from '@/lib/prisma';

export type ChangeAccountPasswordResult =
  | {
      success: true;
    }
  | {
      success: false;
      code:
        | 'user-not-found'
        | 'account-inactive'
        | 'demo-read-only'
        | 'password-unavailable'
        | 'current-password-invalid'
        | 'concurrent-update';
      message: string;
    };

export async function changeAccountPassword(
  userId: string,
  input: AccountPasswordInput,
): Promise<ChangeAccountPasswordResult> {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      isActive: true,
      isDemoAccount: true,
      passwordHash: true,
    },
  });

  if (!user) {
    return {
      success: false,
      code: 'user-not-found',
      message: 'Your account could not be found.',
    };
  }

  if (!user.isActive) {
    return {
      success: false,
      code: 'account-inactive',
      message: 'Your account is inactive.',
    };
  }

  if (user.isDemoAccount) {
    return {
      success: false,
      code: 'demo-read-only',
      message: 'Demo account passwords cannot be changed.',
    };
  }

  if (!user.passwordHash) {
    return {
      success: false,
      code: 'password-unavailable',
      message: 'This account does not currently have a password.',
    };
  }

  const currentPasswordMatches = await bcrypt.compare(
    input.currentPassword,
    user.passwordHash,
  );

  if (!currentPasswordMatches) {
    return {
      success: false,
      code: 'current-password-invalid',
      message: 'Current password is incorrect.',
    };
  }

  const newPasswordHash = await bcrypt.hash(input.newPassword, 12);

  const update = await prisma.user.updateMany({
    where: {
      id: user.id,
      isActive: true,
      isDemoAccount: false,
      passwordHash: user.passwordHash,
    },
    data: {
      passwordHash: newPasswordHash,
      sessionVersion: {
        increment: 1,
      },
    },
  });

  if (update.count !== 1) {
    return {
      success: false,
      code: 'concurrent-update',
      message:
        'Your account changed while the password was being updated. Refresh and try again.',
    };
  }

  return {
    success: true,
  };
}
