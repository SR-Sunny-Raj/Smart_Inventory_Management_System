import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import { PurchaseOrderStatus } from '@/app/generated/prisma/enums';
import type { PurchaseOrderDraftInput } from '@/features/purchase-orders/lib/purchase-order-draft-input';
import { generatePurchaseOrderNumber } from '@/features/purchase-orders/server/generate-purchase-order-number';
import { prisma } from '@/lib/prisma';

export type CreatePurchaseOrderDraftResult =
  | {
      success: true;
      purchaseOrder: {
        id: string;
        orderNumber: string;
        status: typeof PurchaseOrderStatus.DRAFT;
        orderDate: string;
        expectedDate: string | null;
        notes: string | null;
        totalAmount: string;
        supplier: {
          id: string;
          name: string;
        };
        warehouse: {
          id: string;
          name: string;
          code: string;
        };
        items: {
          id: string;
          product: {
            id: string;
            name: string;
            sku: string;
          };
          quantity: number;
          quantityReceived: number;
          unitCost: string;
          lineTotal: string;
        }[];
      };
    }
  | {
      success: false;
      code:
        | 'warehouse-unavailable'
        | 'supplier-unavailable'
        | 'product-unavailable'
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

export async function createPurchaseOrderDraft(
  actorUserId: string,
  input: PurchaseOrderDraftInput,
): Promise<CreatePurchaseOrderDraftResult> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const productIds = input.items.map((item) => item.productId);

        const warehouse = await transaction.warehouse.findFirst({
          where: {
            id: input.warehouseId,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            code: true,
          },
        });

        const supplier = await transaction.supplier.findFirst({
          where: {
            id: input.supplierId,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
          },
        });

        const products = await transaction.product.findMany({
          where: {
            id: {
              in: productIds,
            },
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            sku: true,
          },
        });

        if (!warehouse) {
          return {
            success: false,
            code: 'warehouse-unavailable',
            message: 'The selected warehouse does not exist or is inactive.',
          };
        }

        if (!supplier) {
          return {
            success: false,
            code: 'supplier-unavailable',
            message: 'The selected supplier does not exist or is inactive.',
          };
        }

        if (products.length !== productIds.length) {
          return {
            success: false,
            code: 'product-unavailable',
            message:
              'One or more selected products no longer exist or are inactive.',
          };
        }

        const orderNumber = await generatePurchaseOrderNumber(transaction);

        const purchaseOrder = await transaction.purchaseOrder.create({
          data: {
            orderNumber,
            supplierId: supplier.id,
            warehouseId: warehouse.id,
            createdById: actorUserId,
            status: PurchaseOrderStatus.DRAFT,
            expectedDate: parseExpectedDate(input.expectedDate),
            notes: input.notes,
            items: {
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
            orderDate: true,
            expectedDate: true,
            notes: true,
            supplier: {
              select: {
                id: true,
                name: true,
              },
            },
            warehouse: {
              select: {
                id: true,
                name: true,
                code: true,
              },
            },
            items: {
              orderBy: {
                createdAt: 'asc',
              },
              select: {
                id: true,
                quantity: true,
                quantityReceived: true,
                unitCost: true,
                product: {
                  select: {
                    id: true,
                    name: true,
                    sku: true,
                  },
                },
              },
            },
          },
        });

        let totalAmount = new Prisma.Decimal(0);

        const serializedItems = purchaseOrder.items.map((item) => {
          const lineTotal = item.unitCost.mul(item.quantity);

          totalAmount = totalAmount.plus(lineTotal);

          return {
            id: item.id,
            product: item.product,
            quantity: item.quantity,
            quantityReceived: item.quantityReceived,
            unitCost: item.unitCost.toFixed(2),
            lineTotal: lineTotal.toFixed(2),
          };
        });

        return {
          success: true,
          purchaseOrder: {
            id: purchaseOrder.id,
            orderNumber: purchaseOrder.orderNumber,
            status: PurchaseOrderStatus.DRAFT,
            orderDate: purchaseOrder.orderDate.toISOString(),
            expectedDate: purchaseOrder.expectedDate?.toISOString() ?? null,
            notes: purchaseOrder.notes,
            totalAmount: totalAmount.toFixed(2),
            supplier: purchaseOrder.supplier,
            warehouse: purchaseOrder.warehouse,
            items: serializedItems,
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
          'Supplier, warehouse, or product availability changed while the order was being created. Refresh and try again.',
      };
    }

    throw error;
  }
}
