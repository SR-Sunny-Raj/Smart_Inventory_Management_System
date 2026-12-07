import 'server-only';

import { connection } from 'next/server';
import { Prisma } from '@/app/generated/prisma/client';
import {
  PurchaseOrderStatus,
  type PurchaseOrderStatus as PurchaseOrderStatusValue,
} from '@/app/generated/prisma/enums';
import { requirePermission } from '@/lib/auth-guard';
import { hasPermission } from '@/lib/permissions';
import { prisma } from '@/lib/prisma';

export type InventoryReportStatus =
  | 'NOT_INITIALIZED'
  | 'OUT_OF_STOCK'
  | 'LOW_STOCK'
  | 'HEALTHY';

export type InventoryReportRow = {
  product: {
    id: string;
    name: string;
    sku: string;
    isActive: boolean;
    categoryName: string;
  };
  status: InventoryReportStatus;
  quantity: number | null;
  reorderLevel: number | null;
  unitCost: string;
  stockValue: string;
  updatedAt: string | null;
};

export type SupplierPerformanceRow = {
  supplier: {
    id: string;
    name: string;
    isActive: boolean;
  };
  totalOrderCount: number;
  openOrderCount: number;
  receivedOrderCount: number;
  totalOrderedValue: string;
  totalReceivedValue: string;
};

export type ReportsOverview = {
  generatedAt: string;
  warehouse: {
    id: string;
    name: string;
    code: string;
  };
  inventory: {
    summary: {
      visibleProductCount: number;
      initializedProductCount: number;
      totalUnits: number;
      inventoryValue: string;
      healthyCount: number;
      lowStockCount: number;
      outOfStockCount: number;
      notInitializedCount: number;
    };
    rows: InventoryReportRow[];
  };
  purchasing: {
    summary: {
      totalOrderCount: number;
      draftCount: number;
      awaitingReceiptCount: number;
      receivedCount: number;
      cancelledCount: number;
      totalOrderedValue: string;
      totalReceivedValue: string;
    };
    statusCounts: Record<PurchaseOrderStatusValue, number>;
    supplierPerformance: SupplierPerformanceRow[];
  };
  permissions: {
    canExport: boolean;
  };
};

type SupplierAccumulator = {
  supplier: {
    id: string;
    name: string;
    isActive: boolean;
  };
  totalOrderCount: number;
  openOrderCount: number;
  receivedOrderCount: number;
  totalOrderedValue: Prisma.Decimal;
  totalReceivedValue: Prisma.Decimal;
};

const openPurchaseOrderStatuses = new Set<PurchaseOrderStatusValue>([
  PurchaseOrderStatus.DRAFT,
  PurchaseOrderStatus.ORDERED,
  PurchaseOrderStatus.PARTIALLY_RECEIVED,
]);

const awaitingReceiptStatuses = new Set<PurchaseOrderStatusValue>([
  PurchaseOrderStatus.ORDERED,
  PurchaseOrderStatus.PARTIALLY_RECEIVED,
]);

function getInventoryStatus(
  quantity: number | null,
  reorderLevel: number | null,
): InventoryReportStatus {
  if (quantity === null || reorderLevel === null) {
    return 'NOT_INITIALIZED';
  }

  if (quantity === 0) {
    return 'OUT_OF_STOCK';
  }

  if (quantity <= reorderLevel) {
    return 'LOW_STOCK';
  }

  return 'HEALTHY';
}

function createStatusCounts(): Record<PurchaseOrderStatusValue, number> {
  return {
    [PurchaseOrderStatus.DRAFT]: 0,
    [PurchaseOrderStatus.ORDERED]: 0,
    [PurchaseOrderStatus.PARTIALLY_RECEIVED]: 0,
    [PurchaseOrderStatus.RECEIVED]: 0,
    [PurchaseOrderStatus.CANCELLED]: 0,
  };
}

export async function getReportsOverview(
  warehouseId: string,
): Promise<ReportsOverview | null> {
  await connection();

  const session = await requirePermission('reports:read');

  const [warehouse, products, purchaseOrders] = await Promise.all([
    prisma.warehouse.findFirst({
      where: {
        id: warehouseId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        code: true,
      },
    }),

    prisma.product.findMany({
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
        isActive: true,
        unitCost: true,
        category: {
          select: {
            name: true,
          },
        },
        inventoryStocks: {
          where: {
            warehouseId,
          },
          take: 1,
          select: {
            quantity: true,
            reorderLevel: true,
            updatedAt: true,
          },
        },
      },
    }),

    prisma.purchaseOrder.findMany({
      where: {
        warehouseId,
      },
      orderBy: [
        {
          orderDate: 'desc',
        },
        {
          id: 'desc',
        },
      ],
      select: {
        id: true,
        status: true,
        supplier: {
          select: {
            id: true,
            name: true,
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
    }),
  ]);

  if (!warehouse) {
    return null;
  }

  let initializedProductCount = 0;
  let totalUnits = 0;
  let inventoryValue = new Prisma.Decimal(0);

  let healthyCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let notInitializedCount = 0;

  const inventoryRows = products.map((product) => {
    const stock = product.inventoryStocks[0] ?? null;

    const quantity = stock?.quantity ?? null;

    const reorderLevel = stock?.reorderLevel ?? null;

    const status = getInventoryStatus(quantity, reorderLevel);

    let stockValue = new Prisma.Decimal(0);

    if (stock) {
      initializedProductCount += 1;
      totalUnits += stock.quantity;

      stockValue = product.unitCost.mul(stock.quantity);

      inventoryValue = inventoryValue.plus(stockValue);
    }

    if (status === 'HEALTHY') {
      healthyCount += 1;
    } else if (status === 'LOW_STOCK') {
      lowStockCount += 1;
    } else if (status === 'OUT_OF_STOCK') {
      outOfStockCount += 1;
    } else {
      notInitializedCount += 1;
    }

    return {
      product: {
        id: product.id,
        name: product.name,
        sku: product.sku,
        isActive: product.isActive,
        categoryName: product.category.name,
      },
      status,
      quantity,
      reorderLevel,
      unitCost: product.unitCost.toFixed(2),
      stockValue: stockValue.toFixed(2),
      updatedAt: stock?.updatedAt.toISOString() ?? null,
    };
  });

  inventoryRows.sort((firstRow, secondRow) => {
    const valueDifference = new Prisma.Decimal(secondRow.stockValue).comparedTo(
      new Prisma.Decimal(firstRow.stockValue),
    );

    if (valueDifference !== 0) {
      return valueDifference;
    }

    return firstRow.product.name.localeCompare(secondRow.product.name);
  });

  const statusCounts = createStatusCounts();

  let totalOrderedValue = new Prisma.Decimal(0);

  let totalReceivedValue = new Prisma.Decimal(0);

  const supplierById = new Map<string, SupplierAccumulator>();

  for (const order of purchaseOrders) {
    statusCounts[order.status] += 1;

    let orderValue = new Prisma.Decimal(0);

    let receivedValue = new Prisma.Decimal(0);

    for (const item of order.items) {
      orderValue = orderValue.plus(item.unitCost.mul(item.quantity));

      receivedValue = receivedValue.plus(
        item.unitCost.mul(item.quantityReceived),
      );
    }

    if (order.status !== PurchaseOrderStatus.CANCELLED) {
      totalOrderedValue = totalOrderedValue.plus(orderValue);
    }

    totalReceivedValue = totalReceivedValue.plus(receivedValue);

    const existingSupplier = supplierById.get(order.supplier.id);

    const supplier = existingSupplier ?? {
      supplier: order.supplier,
      totalOrderCount: 0,
      openOrderCount: 0,
      receivedOrderCount: 0,
      totalOrderedValue: new Prisma.Decimal(0),
      totalReceivedValue: new Prisma.Decimal(0),
    };

    supplier.totalOrderCount += 1;

    if (openPurchaseOrderStatuses.has(order.status)) {
      supplier.openOrderCount += 1;
    }

    if (order.status === PurchaseOrderStatus.RECEIVED) {
      supplier.receivedOrderCount += 1;
    }

    if (order.status !== PurchaseOrderStatus.CANCELLED) {
      supplier.totalOrderedValue = supplier.totalOrderedValue.plus(orderValue);
    }

    supplier.totalReceivedValue =
      supplier.totalReceivedValue.plus(receivedValue);

    supplierById.set(order.supplier.id, supplier);
  }

  const supplierPerformance = [...supplierById.values()]
    .sort((first, second) => {
      const valueDifference = second.totalOrderedValue.comparedTo(
        first.totalOrderedValue,
      );

      if (valueDifference !== 0) {
        return valueDifference;
      }

      return second.totalOrderCount - first.totalOrderCount;
    })
    .map((supplier) => ({
      supplier: supplier.supplier,
      totalOrderCount: supplier.totalOrderCount,
      openOrderCount: supplier.openOrderCount,
      receivedOrderCount: supplier.receivedOrderCount,
      totalOrderedValue: supplier.totalOrderedValue.toFixed(2),
      totalReceivedValue: supplier.totalReceivedValue.toFixed(2),
    }));

  const awaitingReceiptCount = purchaseOrders.reduce(
    (count, order) =>
      count + (awaitingReceiptStatuses.has(order.status) ? 1 : 0),
    0,
  );

  return {
    generatedAt: new Date().toISOString(),

    warehouse,

    inventory: {
      summary: {
        visibleProductCount: inventoryRows.length,
        initializedProductCount,
        totalUnits,
        inventoryValue: inventoryValue.toFixed(2),
        healthyCount,
        lowStockCount,
        outOfStockCount,
        notInitializedCount,
      },
      rows: inventoryRows,
    },

    purchasing: {
      summary: {
        totalOrderCount: purchaseOrders.length,
        draftCount: statusCounts[PurchaseOrderStatus.DRAFT],
        awaitingReceiptCount,
        receivedCount: statusCounts[PurchaseOrderStatus.RECEIVED],
        cancelledCount: statusCounts[PurchaseOrderStatus.CANCELLED],
        totalOrderedValue: totalOrderedValue.toFixed(2),
        totalReceivedValue: totalReceivedValue.toFixed(2),
      },
      statusCounts,
      supplierPerformance,
    },

    permissions: {
      canExport: hasPermission(session.user.role, 'reports:export'),
    },
  };
}
