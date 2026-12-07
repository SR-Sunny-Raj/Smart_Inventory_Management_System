import { auth } from '@/auth';
import { UserRole } from '@/app/generated/prisma/enums';
import { redirect } from 'next/navigation';
import { hasPermission, type Permission } from '@/lib/permissions';

export async function requireAuth() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  return session;
}

export async function requireRole(...allowedRoles: UserRole[]) {
  const session = await requireAuth();

  if (!allowedRoles.includes(session.user.role)) {
    redirect('/dashboard');
  }

  return session;
}

export async function requirePermission(permission: Permission) {
  const session = await requireAuth();

  if (!hasPermission(session.user.role, permission)) {
    redirect('/dashboard');
  }

  return session;
}

export async function authorizeAuthenticatedApiRequest() {
  const session = await auth();

  if (!session?.user) {
    return {
      session: null,
      status: 401 as const,
    };
  }

  return {
    session,
    status: 200 as const,
  };
}

export async function authorizeApiRequest(permission: Permission) {
  const session = await auth();

  if (!session?.user) {
    return {
      session: null,
      status: 401 as const,
    };
  }

  if (!hasPermission(session.user.role, permission)) {
    return {
      session: null,
      status: 403 as const,
    };
  }

  return {
    session,
    status: 200 as const,
  };
}
