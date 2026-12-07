import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import { prisma } from '@/lib/prisma';

export type UpdateWarehouseStatusResult =
  | {
      success: true;
      warehouse: {
        id: string;
        name: string;
        isActive: boolean;
      };
    }
  | {
      success: false;
      code:
        | 'warehouse-not-found'
        | 'last-active-warehouse'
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

export async function updateWarehouseStatus(
  warehouseId: string,
  isActive: boolean,
): Promise<UpdateWarehouseStatusResult> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const warehouse = await transaction.warehouse.findUnique({
          where: {
            id: warehouseId,
          },
          select: {
            id: true,
            name: true,
            isActive: true,
          },
        });

        if (!warehouse) {
          return {
            success: false,
            code: 'warehouse-not-found',
            message: 'The selected warehouse no longer exists.',
          };
        }

        if (warehouse.isActive === isActive) {
          return {
            success: true,
            warehouse,
          };
        }

        if (!isActive) {
          const activeWarehouseCount = await transaction.warehouse.count({
            where: {
              isActive: true,
            },
          });

          if (activeWarehouseCount <= 1) {
            return {
              success: false,
              code: 'last-active-warehouse',
              message: 'The final active warehouse cannot be deactivated.',
            };
          }
        }

        const updatedWarehouse = await transaction.warehouse.update({
          where: {
            id: warehouse.id,
          },
          data: {
            isActive,
          },
          select: {
            id: true,
            name: true,
            isActive: true,
          },
        });

        return {
          success: true,
          warehouse: updatedWarehouse,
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
          'Another administrator changed warehouse availability at the same time. Refresh and try again.',
      };
    }

    throw error;
  }
}
