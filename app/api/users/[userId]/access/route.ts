import { NextResponse } from 'next/server';
import { z } from 'zod';
import { UserRole } from '@/app/generated/prisma/enums';
import { updateUserAccess } from '@/features/users/server/update-user-access';
import { authorizeApiRequest } from '@/lib/auth-guard';

const userIdSchema = z.string().uuid();

const updateUserAccessSchema = z.discriminatedUnion('operation', [
  z.object({
    operation: z.literal('change-role'),
    role: z.enum([UserRole.ADMIN, UserRole.MANAGER, UserRole.VIEWER]),
  }),
  z.object({
    operation: z.literal('set-active'),
    isActive: z.boolean(),
  }),
]);

function getFailureStatus(
  code:
    | 'self-change'
    | 'user-not-found'
    | 'last-active-admin'
    | 'concurrent-update',
): number {
  if (code === 'user-not-found') {
    return 404;
  }

  if (code === 'last-active-admin' || code === 'concurrent-update') {
    return 409;
  }

  return 400;
}

export async function PATCH(
  request: Request,
  {
    params,
  }: {
    params: Promise<{
      userId: string;
    }>;
  },
) {
  const authorization = await authorizeApiRequest('users:manage');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to manage users.'
            : 'You do not have permission to manage users.',
      },
      {
        status: authorization.status,
      },
    );
  }

  const { userId } = await params;
  const parsedUserId = userIdSchema.safeParse(userId);

  if (!parsedUserId.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid user.',
      },
      { status: 400 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: 'Request body must be valid JSON.',
      },
      { status: 400 },
    );
  }

  const parsedBody = updateUserAccessSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid user-access change.',
      },
      { status: 400 },
    );
  }

  try {
    const result = await updateUserAccess(
      authorization.session.user.id,
      parsedUserId.data,
      parsedBody.data,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    return NextResponse.json({
      success: true,
      message:
        parsedBody.data.operation === 'change-role'
          ? 'The user role was updated.'
          : parsedBody.data.isActive
            ? 'The user account was reactivated.'
            : 'The user account was deactivated.',
      user: result.user,
    });
  } catch (error) {
    console.error('User access update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update this user’s access. Please try again.',
      },
      { status: 500 },
    );
  }
}
