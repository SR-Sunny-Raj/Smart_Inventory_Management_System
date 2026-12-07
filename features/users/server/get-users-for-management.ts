import 'server-only';

import type { UserRole } from '@/app/generated/prisma/enums';
import { requirePermission } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  isDemoAccount: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
  isCurrentUser: boolean;
};

export type UserManagementData = {
  users: ManagedUser[];
  currentUserId: string;
};

export async function getUsersForManagement(): Promise<UserManagementData> {
  const session = await requirePermission('users:manage');

  const users = await prisma.user.findMany({
    orderBy: [
      {
        createdAt: 'desc',
      },
      {
        name: 'asc',
      },
    ],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      isDemoAccount: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  });

  return {
    currentUserId: session.user.id,
    users: users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isDemoAccount: user.isDemoAccount,
      emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
      isCurrentUser: user.id === session.user.id,
    })),
  };
}
