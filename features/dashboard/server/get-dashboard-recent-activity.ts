import 'server-only';

import { StockMovementType } from '@/app/generated/prisma/enums';
import { prisma } from '@/lib/prisma';

export type DashboardRecentActivityType =
  | 'purchase-order-received'
  | 'stock-transfer'
  | 'inventory-adjustment';

export type DashboardRecentActivity = {
  id: string;
  type: DashboardRecentActivityType;
  title: string;
  description: string;
  occurredAtLabel: string;
  href: string;
};

const recentDateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeZone: 'Asia/Kolkata',
});

function formatRelativeTime(occurredAt: Date, now: Date): string {
  const differenceInMilliseconds = now.getTime() - occurredAt.getTime();

  if (differenceInMilliseconds <= 0) {
    return 'Just now';
  }

  const differenceInMinutes = Math.floor(
    differenceInMilliseconds / (60 * 1000),
  );

  if (differenceInMinutes < 1) {
    return 'Just now';
  }

  if (differenceInMinutes < 60) {
    return `${differenceInMinutes} min ago`;
  }

  const differenceInHours = Math.floor(differenceInMinutes / 60);

  if (differenceInHours < 24) {
    return `${differenceInHours} hr ago`;
  }

  const differenceInDays = Math.floor(differenceInHours / 24);

  if (differenceInDays < 7) {
    return `${differenceInDays} ${differenceInDays === 1 ? 'day' : 'days'} ago`;
  }

  return recentDateFormatter.format(occurredAt);
}

function formatUnitCount(quantity: number): string {
  return `${quantity.toLocaleString(
    'en-IN',
  )} ${quantity === 1 ? 'unit' : 'units'}`;
}

export async function getDashboardRecentActivity(
  warehouseId: string,
  now: Date,
): Promise<DashboardRecentActivity[]> {
  const movements = await prisma.stockMovement.findMany({
    where: {
      inventoryStock: {
        warehouseId,
      },
    },
    orderBy: [
      {
        createdAt: 'desc',
      },
      {
        id: 'desc',
      },
    ],
    take: 5,
    select: {
      id: true,
      type: true,
      quantity: true,
      reference: true,
      transferGroupId: true,
      createdAt: true,
      inventoryStock: {
        select: {
          product: {
            select: {
              name: true,
              sku: true,
            },
          },
        },
      },
      user: {
        select: {
          name: true,
        },
      },
      purchaseOrderItem: {
        select: {
          purchaseOrder: {
            select: {
              id: true,
              orderNumber: true,
            },
          },
        },
      },
    },
  });

  if (movements.length === 0) {
    return [];
  }

  const transferGroupIds = [
    ...new Set(
      movements.flatMap((movement) =>
        movement.transferGroupId ? [movement.transferGroupId] : [],
      ),
    ),
  ];

  const counterpartMovements =
    transferGroupIds.length > 0
      ? await prisma.stockMovement.findMany({
          where: {
            transferGroupId: {
              in: transferGroupIds,
            },
            inventoryStock: {
              warehouseId: {
                not: warehouseId,
              },
            },
          },
          select: {
            transferGroupId: true,
            inventoryStock: {
              select: {
                warehouse: {
                  select: {
                    name: true,
                    code: true,
                  },
                },
              },
            },
          },
        })
      : [];

  const counterpartByTransferGroup = new Map(
    counterpartMovements.flatMap((movement) =>
      movement.transferGroupId
        ? [
            [
              movement.transferGroupId,
              movement.inventoryStock.warehouse,
            ] as const,
          ]
        : [],
    ),
  );

  return movements.map((movement) => {
    const product = movement.inventoryStock.product;

    const unitCount = formatUnitCount(movement.quantity);

    const occurredAtLabel = formatRelativeTime(movement.createdAt, now);

    const purchaseOrder = movement.purchaseOrderItem?.purchaseOrder ?? null;

    if (purchaseOrder) {
      return {
        id: movement.id,
        type: 'purchase-order-received',
        title: 'Purchase order received',
        description: `${purchaseOrder.orderNumber} · ${unitCount} of ${product.name}`,
        occurredAtLabel,
        href: `/purchase-orders/${purchaseOrder.id}`,
      };
    }

    if (
      movement.type === StockMovementType.TRANSFER_IN ||
      movement.type === StockMovementType.TRANSFER_OUT
    ) {
      const counterpart = movement.transferGroupId
        ? counterpartByTransferGroup.get(movement.transferGroupId)
        : null;

      const direction =
        movement.type === StockMovementType.TRANSFER_IN ? 'from' : 'to';

      const counterpartLabel = counterpart
        ? `${counterpart.name} (${counterpart.code})`
        : 'another warehouse';

      return {
        id: movement.id,
        type: 'stock-transfer',
        title:
          movement.type === StockMovementType.TRANSFER_IN
            ? 'Stock transferred in'
            : 'Stock transferred out',
        description: `${product.name} · ${unitCount} ${direction} ${counterpartLabel}`,
        occurredAtLabel,
        href: `/inventory/movements?query=${encodeURIComponent(product.sku)}`,
      };
    }

    const isInbound =
      movement.type === StockMovementType.IN ||
      movement.type === StockMovementType.ADJUSTMENT_IN;

    const title =
      movement.type === StockMovementType.ADJUSTMENT_IN
        ? 'Inventory increased'
        : movement.type === StockMovementType.ADJUSTMENT_OUT
          ? 'Inventory reduced'
          : movement.type === StockMovementType.IN
            ? 'Stock received'
            : 'Stock issued';

    return {
      id: movement.id,
      type: 'inventory-adjustment',
      title,
      description: `${product.name} · ${unitCount} ${
        isInbound ? 'added' : 'removed'
      } by ${movement.user.name}`,
      occurredAtLabel,
      href: `/inventory/movements?query=${encodeURIComponent(product.sku)}`,
    };
  });
}
