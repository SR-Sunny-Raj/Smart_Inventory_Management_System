import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import { hasPermission } from '@/lib/permissions';
import { requirePermission } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

export type WarehouseInventoryItem = {
  product: {
    id: string;
    name: string;
    sku: string;
    description: string | null;
    isActive: boolean;
    unitCost: string;
    sellingPrice: string | null;
    category: {
      id: string;
      name: string;
    };
  };
  stock: {
    id: string;
    quantity: number;
    reorderLevel: number;
    stockValue: string;
    movementCount: number;
    updatedAt: string;
  } | null;
};

export type WarehouseInventoryData = {
  items: WarehouseInventoryItem[];
  summary: {
    visibleProductCount: number;
    stockedProductCount: number;
    totalUnits: number;
    inventoryValue: string;
    healthyCount: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
  permissions: {
    canAdjust: boolean;
    canTransfer: boolean;
  };
};

export async function getWarehouseInventory(
  warehouseId: string,
): Promise<WarehouseInventoryData> {
  const session = await requirePermission('inventory:read');

  const products = await prisma.product.findMany({
    where: {
      OR: [
        {
          isActive: true,
        },
        {
          inventoryStocks: {
            some: {
              warehouseId,
            },
          },
        },
      ],
    },
    orderBy: [
      {
        isActive: 'desc',
      },
      {
        name: 'asc',
      },
      {
        sku: 'asc',
      },
    ],
    select: {
      id: true,
      name: true,
      sku: true,
      description: true,
      unitCost: true,
      sellingPrice: true,
      isActive: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
      inventoryStocks: {
        where: {
          warehouseId,
        },
        take: 1,
        select: {
          id: true,
          quantity: true,
          reorderLevel: true,
          updatedAt: true,
          _count: {
            select: {
              stockMovements: true,
            },
          },
        },
      },
    },
  });

  let totalUnits = 0;
  let inventoryValue = new Prisma.Decimal(0);
  let stockedProductCount = 0;
  let healthyCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  const items = products.map((product) => {
    const stock = product.inventoryStocks[0] ?? null;

    if (!stock) {
      return {
        product: {
          id: product.id,
          name: product.name,
          sku: product.sku,
          description: product.description,
          isActive: product.isActive,
          unitCost: product.unitCost.toFixed(2),
          sellingPrice: product.sellingPrice?.toFixed(2) ?? null,
          category: product.category,
        },
        stock: null,
      };
    }

    const stockValue = product.unitCost.mul(stock.quantity);

    stockedProductCount += 1;
    totalUnits += stock.quantity;
    inventoryValue = inventoryValue.plus(stockValue);

    if (stock.quantity === 0) {
      outOfStockCount += 1;
    } else if (stock.quantity <= stock.reorderLevel) {
      lowStockCount += 1;
    } else {
      healthyCount += 1;
    }

    return {
      product: {
        id: product.id,
        name: product.name,
        sku: product.sku,
        description: product.description,
        isActive: product.isActive,
        unitCost: product.unitCost.toFixed(2),
        sellingPrice: product.sellingPrice?.toFixed(2) ?? null,
        category: product.category,
      },
      stock: {
        id: stock.id,
        quantity: stock.quantity,
        reorderLevel: stock.reorderLevel,
        stockValue: stockValue.toFixed(2),
        movementCount: stock._count.stockMovements,
        updatedAt: stock.updatedAt.toISOString(),
      },
    };
  });

  return {
    items,
    summary: {
      visibleProductCount: items.length,
      stockedProductCount,
      totalUnits,
      inventoryValue: inventoryValue.toFixed(2),
      healthyCount,
      lowStockCount,
      outOfStockCount,
    },
    permissions: {
      canAdjust: hasPermission(session.user.role, 'inventory:adjust'),
      canTransfer: hasPermission(session.user.role, 'inventory:transfer'),
    },
  };
}
