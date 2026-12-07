import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import type { StockMovementType } from '@/app/generated/prisma/enums';
import { requirePermission } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 100;

export type InventoryMovementItem = {
  id: string;
  type: StockMovementType;
  quantity: number;
  reference: string | null;
  note: string | null;
  transferGroupId: string | null;
  createdAt: string;
  product: {
    id: string;
    name: string;
    sku: string;
  };
  warehouse: {
    id: string;
    name: string;
    code: string;
  };
  performedBy: {
    id: string;
    name: string;
    email: string;
  };
  purchaseOrderNumber: string | null;
  counterpartWarehouse: {
    id: string;
    name: string;
    code: string;
  } | null;
};

export type InventoryMovementHistory = {
  movements: InventoryMovementItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
  filters: {
    type: StockMovementType | null;
    query: string;
  };
};

type GetInventoryMovementsInput = {
  warehouseId: string;
  page?: number;
  pageSize?: number;
  type?: StockMovementType | null;
  query?: string;
};

export async function getInventoryMovements({
  warehouseId,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  type = null,
  query = '',
}: GetInventoryMovementsInput): Promise<InventoryMovementHistory> {
  await requirePermission('inventory:read');

  const requestedPage = Number.isInteger(page) && page > 0 ? page : 1;

  const normalizedPageSize =
    Number.isInteger(pageSize) && pageSize > 0
      ? Math.min(pageSize, MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;

  const normalizedQuery = query.trim().slice(0, MAX_SEARCH_LENGTH);

  const conditions: Prisma.StockMovementWhereInput[] = [
    {
      inventoryStock: {
        warehouseId,
      },
    },
  ];

  if (type) {
    conditions.push({
      type,
    });
  }

  if (normalizedQuery) {
    conditions.push({
      OR: [
        {
          inventoryStock: {
            product: {
              name: {
                contains: normalizedQuery,
                mode: 'insensitive',
              },
            },
          },
        },
        {
          inventoryStock: {
            product: {
              sku: {
                contains: normalizedQuery,
                mode: 'insensitive',
              },
            },
          },
        },
        {
          reference: {
            contains: normalizedQuery,
            mode: 'insensitive',
          },
        },
        {
          note: {
            contains: normalizedQuery,
            mode: 'insensitive',
          },
        },
        {
          user: {
            name: {
              contains: normalizedQuery,
              mode: 'insensitive',
            },
          },
        },
        {
          user: {
            email: {
              contains: normalizedQuery,
              mode: 'insensitive',
            },
          },
        },
        {
          purchaseOrderItem: {
            purchaseOrder: {
              orderNumber: {
                contains: normalizedQuery,
                mode: 'insensitive',
              },
            },
          },
        },
      ],
    });
  }

  const where: Prisma.StockMovementWhereInput = {
    AND: conditions,
  };

  const totalCount = await prisma.stockMovement.count({
    where,
  });

  const totalPages = Math.max(1, Math.ceil(totalCount / normalizedPageSize));

  const currentPage = Math.min(requestedPage, totalPages);

  const movements = await prisma.stockMovement.findMany({
    where,
    orderBy: [
      {
        createdAt: 'desc',
      },
      {
        id: 'desc',
      },
    ],
    skip: (currentPage - 1) * normalizedPageSize,
    take: normalizedPageSize,
    select: {
      id: true,
      type: true,
      quantity: true,
      reference: true,
      note: true,
      transferGroupId: true,
      createdAt: true,
      inventoryStock: {
        select: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
            },
          },
          warehouse: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      purchaseOrderItem: {
        select: {
          purchaseOrder: {
            select: {
              orderNumber: true,
            },
          },
        },
      },
    },
  });

  const transferGroupIds = [
    ...new Set(
      movements.flatMap((movement) =>
        movement.transferGroupId ? [movement.transferGroupId] : [],
      ),
    ),
  ];

  const groupedTransferMovements =
    transferGroupIds.length > 0
      ? await prisma.stockMovement.findMany({
          where: {
            transferGroupId: {
              in: transferGroupIds,
            },
          },
          select: {
            id: true,
            transferGroupId: true,
            inventoryStock: {
              select: {
                warehouse: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                  },
                },
              },
            },
          },
        })
      : [];

  const transferMovementsByGroup = new Map<
    string,
    typeof groupedTransferMovements
  >();

  for (const movement of groupedTransferMovements) {
    if (!movement.transferGroupId) {
      continue;
    }

    const groupedMovements =
      transferMovementsByGroup.get(movement.transferGroupId) ?? [];

    groupedMovements.push(movement);

    transferMovementsByGroup.set(movement.transferGroupId, groupedMovements);
  }

  return {
    movements: movements.map((movement) => {
      const counterpartMovement = movement.transferGroupId
        ? transferMovementsByGroup
            .get(movement.transferGroupId)
            ?.find((groupedMovement) => groupedMovement.id !== movement.id)
        : undefined;

      return {
        id: movement.id,
        type: movement.type,
        quantity: movement.quantity,
        reference: movement.reference,
        note: movement.note,
        transferGroupId: movement.transferGroupId,
        createdAt: movement.createdAt.toISOString(),
        product: movement.inventoryStock.product,
        warehouse: movement.inventoryStock.warehouse,
        performedBy: movement.user,
        purchaseOrderNumber:
          movement.purchaseOrderItem?.purchaseOrder.orderNumber ?? null,
        counterpartWarehouse:
          counterpartMovement?.inventoryStock.warehouse ?? null,
      };
    }),

    pagination: {
      page: currentPage,
      pageSize: normalizedPageSize,
      totalCount,
      totalPages,
    },

    filters: {
      type,
      query: normalizedQuery,
    },
  };
}
