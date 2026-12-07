import 'server-only';

import { randomUUID } from 'node:crypto';
import { Prisma } from '@/app/generated/prisma/client';
import { StockMovementType } from '@/app/generated/prisma/enums';
import type { InventoryTransferInput } from '@/features/inventory/lib/inventory-transfer-input';
import { prisma } from '@/lib/prisma';

const MAX_STOCK_QUANTITY = 2_147_483_647;

export type TransferWarehouseInventoryResult =
  | {
      success: true;
      transferGroupId: string;
      sourceStock: {
        id: string;
        warehouseId: string;
        quantity: number;
      };
      destinationStock: {
        id: string;
        warehouseId: string;
        quantity: number;
        reorderLevel: number;
      };
    }
  | {
      success: false;
      code:
        | 'product-not-found'
        | 'source-warehouse-unavailable'
        | 'destination-warehouse-unavailable'
        | 'same-warehouse'
        | 'source-stock-unavailable'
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

export async function transferWarehouseInventory(
  actorUserId: string,
  input: InventoryTransferInput,
): Promise<TransferWarehouseInventoryResult> {
  if (input.sourceWarehouseId === input.destinationWarehouseId) {
    return {
      success: false,
      code: 'same-warehouse',
      message: 'Source and destination warehouses must be different.',
    };
  }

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

        const sourceWarehouse = await transaction.warehouse.findFirst({
          where: {
            id: input.sourceWarehouseId,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
          },
        });

        const destinationWarehouse = await transaction.warehouse.findFirst({
          where: {
            id: input.destinationWarehouseId,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
          },
        });

        const sourceStock = await transaction.inventoryStock.findUnique({
          where: {
            productId_warehouseId: {
              productId: input.productId,
              warehouseId: input.sourceWarehouseId,
            },
          },
          select: {
            id: true,
            quantity: true,
            reorderLevel: true,
          },
        });

        const destinationStock = await transaction.inventoryStock.findUnique({
          where: {
            productId_warehouseId: {
              productId: input.productId,
              warehouseId: input.destinationWarehouseId,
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

        if (!sourceWarehouse) {
          return {
            success: false,
            code: 'source-warehouse-unavailable',
            message: 'The source warehouse does not exist or is inactive.',
          };
        }

        if (!destinationWarehouse) {
          return {
            success: false,
            code: 'destination-warehouse-unavailable',
            message: 'The destination warehouse does not exist or is inactive.',
          };
        }

        if (!sourceStock) {
          return {
            success: false,
            code: 'source-stock-unavailable',
            message:
              'This product has not been initialized at the source warehouse.',
          };
        }

        if (sourceStock.quantity < input.quantity) {
          return {
            success: false,
            code: 'insufficient-stock',
            message: `Only ${sourceStock.quantity.toLocaleString('en-IN')} units are available at ${sourceWarehouse.name}.`,
          };
        }

        const destinationQuantity =
          (destinationStock?.quantity ?? 0) + input.quantity;

        if (destinationQuantity > MAX_STOCK_QUANTITY) {
          return {
            success: false,
            code: 'quantity-overflow',
            message: 'The resulting destination quantity is too large.',
          };
        }

        const updatedSourceStock = await transaction.inventoryStock.update({
          where: {
            id: sourceStock.id,
          },
          data: {
            quantity: {
              decrement: input.quantity,
            },
          },
          select: {
            id: true,
            warehouseId: true,
            quantity: true,
          },
        });

        const updatedDestinationStock = await transaction.inventoryStock.upsert(
          {
            where: {
              productId_warehouseId: {
                productId: product.id,
                warehouseId: destinationWarehouse.id,
              },
            },
            create: {
              productId: product.id,
              warehouseId: destinationWarehouse.id,
              quantity: input.quantity,
              reorderLevel: sourceStock.reorderLevel,
            },
            update: {
              quantity: {
                increment: input.quantity,
              },
            },
            select: {
              id: true,
              warehouseId: true,
              quantity: true,
              reorderLevel: true,
            },
          },
        );

        const transferGroupId = randomUUID();

        await transaction.stockMovement.create({
          data: {
            inventoryStockId: updatedSourceStock.id,
            userId: actorUserId,
            type: StockMovementType.TRANSFER_OUT,
            quantity: input.quantity,
            transferGroupId,
            reference: input.reference,
            note: input.note,
          },
        });

        await transaction.stockMovement.create({
          data: {
            inventoryStockId: updatedDestinationStock.id,
            userId: actorUserId,
            type: StockMovementType.TRANSFER_IN,
            quantity: input.quantity,
            transferGroupId,
            reference: input.reference,
            note: input.note,
          },
        });

        return {
          success: true,
          transferGroupId,
          sourceStock: updatedSourceStock,
          destinationStock: updatedDestinationStock,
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
