import 'server-only';

import type { AccountProfileInput } from '@/features/settings/lib/account-settings-input';
import { prisma } from '@/lib/prisma';

export type UpdateAccountProfileResult =
  | {
      success: true;
      user: {
        id: string;
        name: string;
        email: string;
      };
    }
  | {
      success: false;
      code: 'user-not-found' | 'account-inactive' | 'demo-read-only';
      message: string;
    };

export async function updateAccountProfile(
  userId: string,
  input: AccountProfileInput,
): Promise<UpdateAccountProfileResult> {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      isActive: true,
      isDemoAccount: true,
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
      message: 'Demo account profile information is read-only.',
    };
  }

  const updatedUser = await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      name: input.name,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  return {
    success: true,
    user: updatedUser,
  };
}
