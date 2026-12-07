import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import {
  PurchaseOrderStatus,
  StockMovementType,
} from '@/app/generated/prisma/enums';
import type { PurchaseOrderReceiptInput } from '@/features/purchase-orders/lib/purchase-order-receipt-input';
import { prisma } from '@/lib/prisma';

const MAX_STOCK_QUANTITY = 2_147_483_647;

const DEFAULT_REORDER_LEVEL = 10;

export type ReceivePurchaseOrderResult =
  | {
      success: true;
      purchaseOrder: {
        id: string;
        orderNumber: string;
        status:
          | typeof PurchaseOrderStatus.PARTIALLY_RECEIVED
          | typeof PurchaseOrderStatus.RECEIVED;
        receivedAt: string | null;
        receivedNow: number;
        totalReceived: number;
        totalOrdered: number;
        totalRemaining: number;
        movementCount: number;
      };
    }
  | {
      success: false;
      code:
        | 'order-not-found'
        | 'order-not-receivable'
        | 'warehouse-unavailable'
        | 'item-not-found'
        | 'over-receipt'
        | 'invalid-order-state'
        | 'quantity-overflow'
        | 'concurrent-update';
      message: string;
    };

function isTransactionConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error.code === 'P2034' || error.code === 'P2002')
  );
}

export async function receivePurchaseOrder(
  actorUserId: string,
  purchaseOrderId: string,
  input: PurchaseOrderReceiptInput,
): Promise<ReceivePurchaseOrderResult> {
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
            orderNumber: true,
            status: true,
            warehouse: {
              select: {
                id: true,
                isActive: true,
              },
            },
            items: {
              orderBy: {
                createdAt: 'asc',
              },
              select: {
                id: true,
                productId: true,
                quantity: true,
                quantityReceived: true,
                product: {
                  select: {
                    name: true,
                    sku: true,
                  },
                },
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

        const isReceivable =
          purchaseOrder.status === PurchaseOrderStatus.ORDERED ||
          purchaseOrder.status === PurchaseOrderStatus.PARTIALLY_RECEIVED;

        if (!isReceivable) {
          return {
            success: false,
            code: 'order-not-receivable',
            message:
              'Only Ordered or Partially Received purchase orders can receive inventory.',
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
            code: 'invalid-order-state',
            message: 'This purchase order does not contain any line items.',
          };
        }

        const orderProductIds = purchaseOrder.items.map(
          (item) => item.productId,
        );

        if (new Set(orderProductIds).size !== orderProductIds.length) {
          return {
            success: false,
            code: 'invalid-order-state',
            message:
              'This purchase order contains duplicate product lines and cannot be received safely.',
          };
        }

        const hasInvalidOrderItem = purchaseOrder.items.some(
          (item) =>
            item.quantity < 1 ||
            item.quantityReceived < 0 ||
            item.quantityReceived > item.quantity,
        );

        if (hasInvalidOrderItem) {
          return {
            success: false,
            code: 'invalid-order-state',
            message:
              'One or more purchase order items contain invalid quantities.',
          };
        }

        const orderItemById = new Map(
          purchaseOrder.items.map((item) => [item.id, item]),
        );

        for (const receiptItem of input.items) {
          const orderItem = orderItemById.get(receiptItem.purchaseOrderItemId);

          if (!orderItem) {
            return {
              success: false,
              code: 'item-not-found',
              message:
                'One or more receipt lines do not belong to this purchase order.',
            };
          }

          const remainingQuantity =
            orderItem.quantity - orderItem.quantityReceived;

          if (receiptItem.quantity > remainingQuantity) {
            return {
              success: false,
              code: 'over-receipt',
              message: `${orderItem.product.name} (${orderItem.product.sku}) has only ${remainingQuantity.toLocaleString(
                'en-IN',
              )} units remaining to receive.`,
            };
          }
        }

        const requestedProductIds = input.items.map((receiptItem) => {
          const orderItem = orderItemById.get(receiptItem.purchaseOrderItemId);

          if (!orderItem) {
            throw new Error('Validated receipt item was not found.');
          }

          return orderItem.productId;
        });

        const existingStocks = await transaction.inventoryStock.findMany({
          where: {
            warehouseId: purchaseOrder.warehouse.id,
            productId: {
              in: requestedProductIds,
            },
          },
          select: {
            id: true,
            productId: true,
            quantity: true,
          },
        });

        const stockByProductId = new Map(
          existingStocks.map((stock) => [stock.productId, stock]),
        );

        for (const receiptItem of input.items) {
          const orderItem = orderItemById.get(receiptItem.purchaseOrderItemId);

          if (!orderItem) {
            throw new Error('Validated receipt item was not found.');
          }

          const currentStockQuantity =
            stockByProductId.get(orderItem.productId)?.quantity ?? 0;

          if (
            currentStockQuantity + receiptItem.quantity >
            MAX_STOCK_QUANTITY
          ) {
            return {
              success: false,
              code: 'quantity-overflow',
              message: `Receiving ${orderItem.product.name} would make the warehouse stock quantity too large.`,
            };
          }
        }

        for (const receiptItem of input.items) {
          const orderItem = orderItemById.get(receiptItem.purchaseOrderItemId);

          if (!orderItem) {
            throw new Error('Validated receipt item was not found.');
          }

          const stock = await transaction.inventoryStock.upsert({
            where: {
              productId_warehouseId: {
                productId: orderItem.productId,
                warehouseId: purchaseOrder.warehouse.id,
              },
            },
            create: {
              productId: orderItem.productId,
              warehouseId: purchaseOrder.warehouse.id,
              quantity: receiptItem.quantity,
              reorderLevel: DEFAULT_REORDER_LEVEL,
            },
            update: {
              quantity: {
                increment: receiptItem.quantity,
              },
            },
            select: {
              id: true,
            },
          });

          await transaction.purchaseOrderItem.update({
            where: {
              id: orderItem.id,
            },
            data: {
              quantityReceived: {
                increment: receiptItem.quantity,
              },
            },
          });

          await transaction.stockMovement.create({
            data: {
              inventoryStockId: stock.id,
              userId: actorUserId,
              purchaseOrderItemId: orderItem.id,
              type: StockMovementType.IN,
              quantity: receiptItem.quantity,
              reference: purchaseOrder.orderNumber,
              note: input.note,
            },
          });
        }

        const receivedNow = input.items.reduce(
          (total, item) => total + item.quantity,
          0,
        );

        const totalOrdered = purchaseOrder.items.reduce(
          (total, item) => total + item.quantity,
          0,
        );

        const receivedBefore = purchaseOrder.items.reduce(
          (total, item) => total + item.quantityReceived,
          0,
        );

        const totalReceived = receivedBefore + receivedNow;

        const totalRemaining = totalOrdered - totalReceived;

        const isComplete = totalRemaining === 0;

        const nextStatus = isComplete
          ? PurchaseOrderStatus.RECEIVED
          : PurchaseOrderStatus.PARTIALLY_RECEIVED;

        const receivedAt = isComplete ? new Date() : null;

        const transition = await transaction.purchaseOrder.updateMany({
          where: {
            id: purchaseOrder.id,
            warehouseId: purchaseOrder.warehouse.id,
            status: purchaseOrder.status,
          },
          data: {
            status: nextStatus,
            receivedAt,
          },
        });

        if (transition.count !== 1) {
          return {
            success: false,
            code: 'concurrent-update',
            message:
              'The purchase order changed while inventory was being received. Refresh and try again.',
          };
        }

        return {
          success: true,
          purchaseOrder: {
            id: purchaseOrder.id,
            orderNumber: purchaseOrder.orderNumber,
            status: nextStatus,
            receivedAt: receivedAt?.toISOString() ?? null,
            receivedNow,
            totalReceived,
            totalOrdered,
            totalRemaining,
            movementCount: input.items.length,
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
          'Another receipt or inventory operation changed this order at the same time. Refresh and try again.',
      };
    }

    throw error;
  }
}
