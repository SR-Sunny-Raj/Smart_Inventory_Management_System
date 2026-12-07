import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import { StockMovementType } from '@/app/generated/prisma/enums';
import type { InventoryAdjustmentInput } from '@/features/inventory/lib/inventory-adjustment-input';
import { prisma } from '@/lib/prisma';

const MAX_STOCK_QUANTITY = 2_147_483_647;

export type AdjustWarehouseInventoryResult =
  | {
      success: true;
      stock: {
        id: string;
        productId: string;
        warehouseId: string;
        quantity: number;
        reorderLevel: number;
      };
      movement: {
        id: string;
        type: StockMovementType;
        quantity: number;
      } | null;
    }
  | {
      success: false;
      code:
        | 'product-not-found'
        | 'warehouse-unavailable'
        | 'inactive-product'
        | 'insufficient-stock'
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

export async function adjustWarehouseInventory(
  actorUserId: string,
  input: InventoryAdjustmentInput,
): Promise<AdjustWarehouseInventoryResult> {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const product = await transaction.product.findUnique({
          where: {
            id: input.productId,
          },
          select: {
            id: true,
            name: true,
            isActive: true,
          },
        });

        const warehouse = await transaction.warehouse.findFirst({
          where: {
            id: input.warehouseId,
            isActive: true,
          },
          select: {
            id: true,
          },
        });

        const existingStock = await transaction.inventoryStock.findUnique({
          where: {
            productId_warehouseId: {
              productId: input.productId,
              warehouseId: input.warehouseId,
            },
          },
          select: {
            id: true,
            quantity: true,
            reorderLevel: true,
          },
        });

        if (!product) {
          return {
            success: false,
            code: 'product-not-found',
            message: 'The selected product no longer exists.',
          };
        }

        if (!warehouse) {
          return {
            success: false,
            code: 'warehouse-unavailable',
            message: 'The selected warehouse does not exist or is inactive.',
          };
        }

        const currentQuantity = existingStock?.quantity ?? 0;

        let nextQuantity: number;

        if (input.operation === 'set') {
          nextQuantity = input.quantity;
        } else if (input.operation === 'add') {
          nextQuantity = currentQuantity + input.quantity;
        } else {
          nextQuantity = currentQuantity - input.quantity;
        }

        if (nextQuantity < 0) {
          return {
            success: false,
            code: 'insufficient-stock',
            message: `Only ${currentQuantity.toLocaleString('en-IN')} units are available. Inventory quantity cannot become negative.`,
          };
        }

        if (nextQuantity > MAX_STOCK_QUANTITY) {
          return {
            success: false,
            code: 'quantity-overflow',
            message: 'The resulting inventory quantity is too large.',
          };
        }

        if (
          !product.isActive &&
          (!existingStock || nextQuantity > currentQuantity)
        ) {
          return {
            success: false,
            code: 'inactive-product',
            message:
              'Inactive products cannot be initialized or increased. You may only reduce their existing stock.',
          };
        }

        const stock = await transaction.inventoryStock.upsert({
          where: {
            productId_warehouseId: {
              productId: product.id,
              warehouseId: warehouse.id,
            },
          },
          create: {
            productId: product.id,
            warehouseId: warehouse.id,
            quantity: nextQuantity,
            reorderLevel: input.reorderLevel,
          },
          update: {
            quantity: nextQuantity,
            reorderLevel: input.reorderLevel,
          },
          select: {
            id: true,
            productId: true,
            warehouseId: true,
            quantity: true,
            reorderLevel: true,
          },
        });

        const quantityDifference = nextQuantity - currentQuantity;

        let movement: {
          id: string;
          type: StockMovementType;
          quantity: number;
        } | null = null;

        if (quantityDifference !== 0) {
          movement = await transaction.stockMovement.create({
            data: {
              inventoryStockId: stock.id,
              userId: actorUserId,
              type:
                quantityDifference > 0
                  ? StockMovementType.ADJUSTMENT_IN
                  : StockMovementType.ADJUSTMENT_OUT,
              quantity: Math.abs(quantityDifference),
              reference: input.reference,
              note: input.note,
            },
            select: {
              id: true,
              type: true,
              quantity: true,
            },
          });
        }

        return {
          success: true,
          stock,
          movement,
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
          'Another inventory operation changed this stock at the same time. Refresh and try again.',
      };
    }

    throw error;
  }
}
