import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import {
  UserRole,
  type UserRole as UserRoleType,
} from '@/app/generated/prisma/enums';
import { prisma } from '@/lib/prisma';

export type UserAccessUpdate =
  | {
      operation: 'change-role';
      role: UserRoleType;
    }
  | {
      operation: 'set-active';
      isActive: boolean;
    };

export type UpdateUserAccessResult =
  | {
      success: true;
      user: {
        id: string;
        role: UserRoleType;
        isActive: boolean;
      };
    }
  | {
      success: false;
      code:
        | 'self-change'
        | 'user-not-found'
        | 'last-active-admin'
        | 'concurrent-update';
      message: string;
    };

function isTransactionConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2034'
  );
}

export async function updateUserAccess(
  actorUserId: string,
  targetUserId: string,
  update: UserAccessUpdate,
): Promise<UpdateUserAccessResult> {
  if (actorUserId === targetUserId) {
    return {
      success: false,
      code: 'self-change',
      message:
        update.operation === 'change-role'
          ? 'You cannot change your own role.'
          : 'You cannot deactivate your own account.',
    };
  }

  try {
    return await prisma.$transaction(
      async (transaction) => {
        const targetUser = await transaction.user.findUnique({
          where: {
            id: targetUserId,
          },
          select: {
            id: true,
            role: true,
            isActive: true,
          },
        });

        if (!targetUser) {
          return {
            success: false,
            code: 'user-not-found',
            message: 'The selected user no longer exists.',
          };
        }

        const removesActiveAdministrator =
          targetUser.role === UserRole.ADMIN &&
          targetUser.isActive &&
          ((update.operation === 'change-role' &&
            update.role !== UserRole.ADMIN) ||
            (update.operation === 'set-active' && !update.isActive));

        if (removesActiveAdministrator) {
          const activeAdministratorCount = await transaction.user.count({
            where: {
              role: UserRole.ADMIN,
              isActive: true,
            },
          });

          if (activeAdministratorCount <= 1) {
            return {
              success: false,
              code: 'last-active-admin',
              message:
                'The final active administrator cannot be demoted or deactivated.',
            };
          }
        }

        const updatedUser = await transaction.user.update({
          where: {
            id: targetUser.id,
          },
          data:
            update.operation === 'change-role'
              ? {
                  role: update.role,
                }
              : {
                  isActive: update.isActive,
                },
          select: {
            id: true,
            role: true,
            isActive: true,
          },
        });

        return {
          success: true,
          user: updatedUser,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  } catch (error) {
    if (isTransactionConflict(error)) {
      return {
        success: false,
        code: 'concurrent-update',
        message:
          'Another administrator changed user access at the same time. Refresh and try again.',
      };
    }

    throw error;
  }
}
