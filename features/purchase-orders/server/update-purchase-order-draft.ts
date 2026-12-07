import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import { PurchaseOrderStatus } from '@/app/generated/prisma/enums';
import type { PurchaseOrderDraftInput } from '@/features/purchase-orders/lib/purchase-order-draft-input';
import { prisma } from '@/lib/prisma';

export type UpdatePurchaseOrderDraftResult =
  | {
      success: true;
      purchaseOrder: {
        id: string;
        orderNumber: string;
        status: typeof PurchaseOrderStatus.DRAFT;
        updatedAt: string;
      };
    }
  | {
      success: false;
      code:
        | 'order-not-found'
        | 'order-not-draft'
        | 'warehouse-unavailable'
        | 'supplier-unavailable'
        | 'product-unavailable'
        | 'invalid-draft-state'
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

function parseExpectedDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  return new Date(`${value}T00:00:00.000Z`);
}

export async function updatePurchaseOrderDraft(
  purchaseOrderId: string,
  input: PurchaseOrderDraftInput,
): Promise<UpdatePurchaseOrderDraftResult> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const purchaseOrder = await transaction.purchaseOrder.findFirst({
          where: {
            id: purchaseOrderId,
            warehouseId: input.warehouseId,
          },
          select: {
            id: true,
            status: true,
            supplierId: true,
            warehouse: {
              select: {
                isActive: true,
              },
            },
            items: {
              select: {
                productId: true,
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

        if (purchaseOrder.status !== PurchaseOrderStatus.DRAFT) {
          return {
            success: false,
            code: 'order-not-draft',
            message: 'Only Draft purchase orders can be edited.',
          };
        }

        if (!purchaseOrder.warehouse.isActive) {
          return {
            success: false,
            code: 'warehouse-unavailable',
            message: 'The purchase order warehouse is no longer active.',
          };
        }

        if (purchaseOrder.items.some((item) => item.quantityReceived !== 0)) {
          return {
            success: false,
            code: 'invalid-draft-state',
            message:
              'This Draft contains received quantities and cannot be safely edited.',
          };
        }

        const existingProductIds = [
          ...new Set(purchaseOrder.items.map((item) => item.productId)),
        ];

        const requestedProductIds = input.items.map((item) => item.productId);

        const supplier = await transaction.supplier.findFirst({
          where: {
            id: input.supplierId,
            OR: [
              {
                isActive: true,
              },
              {
                id: purchaseOrder.supplierId,
              },
            ],
          },
          select: {
            id: true,
          },
        });

        const products = await transaction.product.findMany({
          where: {
            id: {
              in: requestedProductIds,
            },
            OR: [
              {
                isActive: true,
              },
              {
                id: {
                  in: existingProductIds,
                },
              },
            ],
          },
          select: {
            id: true,
          },
        });

        if (!supplier) {
          return {
            success: false,
            code: 'supplier-unavailable',
            message: 'The selected supplier does not exist or is inactive.',
          };
        }

        if (products.length !== requestedProductIds.length) {
          return {
            success: false,
            code: 'product-unavailable',
            message:
              'One or more selected products do not exist or are inactive.',
          };
        }

        const updatedPurchaseOrder = await transaction.purchaseOrder.update({
          where: {
            id: purchaseOrder.id,
          },
          data: {
            supplierId: supplier.id,
            expectedDate: parseExpectedDate(input.expectedDate),
            notes: input.notes,
            items: {
              deleteMany: {},
              create: input.items.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitCost: new Prisma.Decimal(item.unitCost),
              })),
            },
          },
          select: {
            id: true,
            orderNumber: true,
            status: true,
            updatedAt: true,
          },
        });

        return {
          success: true,
          purchaseOrder: {
            id: updatedPurchaseOrder.id,
            orderNumber: updatedPurchaseOrder.orderNumber,
            status: PurchaseOrderStatus.DRAFT,
            updatedAt: updatedPurchaseOrder.updatedAt.toISOString(),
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
          'The purchase order changed while it was being edited. Refresh and try again.',
      };
    }

    throw error;
  }
}
