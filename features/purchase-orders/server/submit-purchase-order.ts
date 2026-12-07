import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import { PurchaseOrderStatus } from '@/app/generated/prisma/enums';
import { getIndiaDateOnly } from '@/features/purchase-orders/lib/purchase-order-draft-input';
import { prisma } from '@/lib/prisma';

export type SubmitPurchaseOrderResult =
  | {
      success: true;
      purchaseOrder: {
        id: string;
        orderNumber: string;
        status: typeof PurchaseOrderStatus.ORDERED;
        updatedAt: string;
      };
    }
  | {
      success: false;
      code:
        | 'order-not-found'
        | 'order-not-draft'
        | 'warehouse-unavailable'
        | 'order-empty'
        | 'invalid-items'
        | 'expected-date-past'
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

export async function submitPurchaseOrder(
  purchaseOrderId: string,
  warehouseId: string,
): Promise<SubmitPurchaseOrderResult> {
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
            expectedDate: true,
            warehouse: {
              select: {
                isActive: true,
              },
            },
            items: {
              select: {
                quantity: true,
                quantityReceived: true,
                unitCost: true,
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

        if (purchaseOrder.status !== PurchaseOrderStatus.DRAFT) {
          return {
            success: false,
            code: 'order-not-draft',
            message: 'Only Draft purchase orders can be submitted.',
          };
        }

        if (!purchaseOrder.warehouse.isActive) {
          return {
            success: false,
            code: 'warehouse-unavailable',
            message: 'The purchase order warehouse is no longer active.',
          };
        }

        if (purchaseOrder.items.length === 0) {
          return {
            success: false,
            code: 'order-empty',
            message:
              'Add at least one product before submitting the purchase order.',
          };
        }

        const hasInvalidItems = purchaseOrder.items.some(
          (item) =>
            item.quantity < 1 ||
            item.quantityReceived !== 0 ||
            item.unitCost.lessThanOrEqualTo(new Prisma.Decimal(0)),
        );

        if (hasInvalidItems) {
          return {
            success: false,
            code: 'invalid-items',
            message:
              'One or more order items contain an invalid quantity, received quantity, or unit cost.',
          };
        }

        const expectedDate =
          purchaseOrder.expectedDate?.toISOString().slice(0, 10) ?? null;

        if (expectedDate && expectedDate < getIndiaDateOnly()) {
          return {
            success: false,
            code: 'expected-date-past',
            message:
              'Update or remove the past expected delivery date before submitting the purchase order.',
          };
        }

        const transition = await transaction.purchaseOrder.updateMany({
          where: {
            id: purchaseOrder.id,
            warehouseId,
            status: PurchaseOrderStatus.DRAFT,
          },
          data: {
            status: PurchaseOrderStatus.ORDERED,
          },
        });

        if (transition.count !== 1) {
          return {
            success: false,
            code: 'concurrent-update',
            message:
              'The purchase order changed while it was being submitted. Refresh and try again.',
          };
        }

        const submittedPurchaseOrder =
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
            id: submittedPurchaseOrder.id,
            orderNumber: submittedPurchaseOrder.orderNumber,
            status: PurchaseOrderStatus.ORDERED,
            updatedAt: submittedPurchaseOrder.updatedAt.toISOString(),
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
          'The purchase order changed while it was being submitted. Refresh and try again.',
      };
    }

    throw error;
  }
}
