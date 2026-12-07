import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import {
  PurchaseOrderStatus,
  type PurchaseOrderStatus as PurchaseOrderStatusValue,
} from '@/app/generated/prisma/enums';
import { prisma } from '@/lib/prisma';

export type CancelPurchaseOrderResult =
  | {
      success: true;
      purchaseOrder: {
        id: string;
        orderNumber: string;
        previousStatus:
          | typeof PurchaseOrderStatus.DRAFT
          | typeof PurchaseOrderStatus.ORDERED;
        status: typeof PurchaseOrderStatus.CANCELLED;
        updatedAt: string;
      };
    }
  | {
      success: false;
      code:
        | 'order-not-found'
        | 'order-not-cancellable'
        | 'warehouse-unavailable'
        | 'order-has-receipts'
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

function isCancellableStatus(
  status: PurchaseOrderStatusValue,
): status is
  | typeof PurchaseOrderStatus.DRAFT
  | typeof PurchaseOrderStatus.ORDERED {
  return (
    status === PurchaseOrderStatus.DRAFT ||
    status === PurchaseOrderStatus.ORDERED
  );
}

export async function cancelPurchaseOrder(
  purchaseOrderId: string,
  warehouseId: string,
): Promise<CancelPurchaseOrderResult> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const purchaseOrder = await transaction.purchaseOrder.findFirst({
          where: {
            id: purchaseOrderId,
            warehouseId,
          },
          select: {
            id: true,
            orderNumber: true,
            status: true,
            warehouse: {
              select: {
                isActive: true,
              },
            },
            items: {
              select: {
                quantityReceived: true,
              },
            },
          },
        });

        if (!purchaseOrder) {
          return {
            success: false,
            code: 'order-not-found',
            message:
              'The purchase order could not be found in the selected warehouse.',
          };
        }

        if (!isCancellableStatus(purchaseOrder.status)) {
          return {
            success: false,
            code: 'order-not-cancellable',
            message: 'Only Draft or Ordered purchase orders can be cancelled.',
          };
        }

        if (!purchaseOrder.warehouse.isActive) {
          return {
            success: false,
            code: 'warehouse-unavailable',
            message: 'The purchase order warehouse is no longer active.',
          };
        }

        const hasReceivedQuantities = purchaseOrder.items.some(
          (item) => item.quantityReceived > 0,
        );

        if (hasReceivedQuantities) {
          return {
            success: false,
            code: 'order-has-receipts',
            message:
              'Purchase orders with received inventory cannot be cancelled.',
          };
        }

        const previousStatus = purchaseOrder.status;

        const transition = await transaction.purchaseOrder.updateMany({
          where: {
            id: purchaseOrder.id,
            warehouseId,
            status: {
              in: [PurchaseOrderStatus.DRAFT, PurchaseOrderStatus.ORDERED],
            },
          },
          data: {
            status: PurchaseOrderStatus.CANCELLED,
          },
        });

        if (transition.count !== 1) {
          return {
            success: false,
            code: 'concurrent-update',
            message:
              'The purchase order changed while it was being cancelled. Refresh and try again.',
          };
        }

        const cancelledPurchaseOrder =
          await transaction.purchaseOrder.findUniqueOrThrow({
            where: {
              id: purchaseOrder.id,
            },
            select: {
              id: true,
              orderNumber: true,
              updatedAt: true,
            },
          });

        return {
          success: true,
          purchaseOrder: {
            id: cancelledPurchaseOrder.id,
            orderNumber: cancelledPurchaseOrder.orderNumber,
            previousStatus,
            status: PurchaseOrderStatus.CANCELLED,
            updatedAt: cancelledPurchaseOrder.updatedAt.toISOString(),
          },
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
          'The purchase order changed while it was being cancelled. Refresh and try again.',
      };
    }

    throw error;
  }
}
