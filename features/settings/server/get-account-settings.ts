import 'server-only';

import { requireAuth } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

export type AccountSettings = {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'VIEWER';
  isDemoAccount: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
};

export async function getAccountSettings(): Promise<AccountSettings | null> {
  const session = await requireAuth();

  const user = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isDemoAccount: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  });

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isDemoAccount: user.isDemoAccount,
    emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}
