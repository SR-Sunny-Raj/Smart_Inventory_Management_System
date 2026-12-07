import 'server-only';

import { endOfWeek, startOfWeek } from 'date-fns';
import { connection } from 'next/server';
import { Prisma } from '@/app/generated/prisma/client';
import {
  PurchaseOrderStatus,
  StockMovementType,
  type PurchaseOrderStatus as PurchaseOrderStatusType,
  type StockMovementType as StockMovementTypeValue,
} from '@/app/generated/prisma/enums';
import {
  getDashboardRecentActivity,
  type DashboardRecentActivity,
} from '@/features/dashboard/server/get-dashboard-recent-activity';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/auth-guard';
import { hasPermission } from '@/lib/permissions';

export type DashboardLowStockSeverity = 'critical' | 'low';

export type DashboardInventoryMovementPoint = {
  month: string;
  stockIn: number;
  stockOut: number;
};

export type DashboardLowStockAlert = {
  id: string;
  productName: string;
  sku: string;
  warehouseName: string;
  quantity: number;
  reorderLevel: number;
  severity: DashboardLowStockSeverity;
};

export type DashboardOverview = {
  totalProducts: number;
  activeWarehouseCount: number;
  pendingOrderCount: number;
  arrivingOrderCount: number;
  inventoryValue: string;
  stockHealth: {
    healthyCount: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
  lowStockAlerts: DashboardLowStockAlert[];
  inventoryMovementData: DashboardInventoryMovementPoint[];
  recentActivities: DashboardRecentActivity[];
  permissions: {
    canCreatePurchaseOrders: boolean;
    canCreateProducts: boolean;
  };
};

const pendingPurchaseOrderStatuses = [
  PurchaseOrderStatus.ORDERED,
  PurchaseOrderStatus.PARTIALLY_RECEIVED,
] satisfies PurchaseOrderStatusType[];

const INDIA_TIME_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

const indiaYearMonthFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
});

const monthLabelFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  month: 'short',
});

const inboundMovementTypes = new Set<StockMovementTypeValue>([
  StockMovementType.IN,
  StockMovementType.ADJUSTMENT_IN,
  StockMovementType.TRANSFER_IN,
]);

const outboundMovementTypes = new Set<StockMovementTypeValue>([
  StockMovementType.OUT,
  StockMovementType.ADJUSTMENT_OUT,
  StockMovementType.TRANSFER_OUT,
]);

type YearMonth = {
  year: number;
  monthIndex: number;
};

function getIndiaYearMonth(value: Date): YearMonth {
  const parts = indiaYearMonthFormatter.formatToParts(value);

  const year = Number(parts.find((part) => part.type === 'year')?.value);

  const month = Number(parts.find((part) => part.type === 'month')?.value);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new Error('Could not determine the current month in India.');
  }

  return {
    year,
    monthIndex: month - 1,
  };
}

function getMonthCoordinates(absoluteMonth: number): YearMonth {
  return {
    year: Math.floor(absoluteMonth / 12),
    monthIndex: absoluteMonth % 12,
  };
}

function getIndiaMonthStartUtc(year: number, monthIndex: number): Date {
  return new Date(Date.UTC(year, monthIndex, 1) - INDIA_TIME_OFFSET_MS);
}

function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

function getLowStockSeverity(
  quantity: number,
  reorderLevel: number,
): DashboardLowStockSeverity {
  const criticalThreshold = reorderLevel * 0.5;

  return quantity <= criticalThreshold ? 'critical' : 'low';
}

function getUrgencyRatio(alert: DashboardLowStockAlert): number {
  if (alert.reorderLevel <= 0) {
    return Number.POSITIVE_INFINITY;
  }

  return alert.quantity / alert.reorderLevel;
}

export async function getDashboardOverview(
  warehouseId: string,
): Promise<DashboardOverview> {
  await connection();

  const session = await requirePermission('inventory:read');

  const now = new Date();

  const currentIndiaMonth = getIndiaYearMonth(now);

  const currentAbsoluteMonth =
    currentIndiaMonth.year * 12 + currentIndiaMonth.monthIndex;

  const movementMonths = Array.from(
    {
      length: 6,
    },
    (_, index) => {
      const absoluteMonth = currentAbsoluteMonth - 5 + index;

      const { year, monthIndex } = getMonthCoordinates(absoluteMonth);

      return {
        key: getMonthKey(year, monthIndex),
        month: monthLabelFormatter.format(
          new Date(Date.UTC(year, monthIndex, 15)),
        ),
        stockIn: 0,
        stockOut: 0,
      };
    },
  );

  const firstMovementMonth = getMonthCoordinates(currentAbsoluteMonth - 5);

  const nextMovementMonth = getMonthCoordinates(currentAbsoluteMonth + 1);

  const movementRangeStart = getIndiaMonthStartUtc(
    firstMovementMonth.year,
    firstMovementMonth.monthIndex,
  );

  const movementRangeEnd = getIndiaMonthStartUtc(
    nextMovementMonth.year,
    nextMovementMonth.monthIndex,
  );

  const currentWeekStart = startOfWeek(now, {
    weekStartsOn: 1,
  });

  const currentWeekEnd = endOfWeek(now, {
    weekStartsOn: 1,
  });

  const [
    totalProducts,
    activeWarehouseCount,
    pendingOrderCount,
    arrivingOrderCount,
    inventoryStocks,
    stockMovements,
    recentActivities,
  ] = await Promise.all([
    prisma.inventoryStock.count({
      where: {
        warehouseId,
        product: {
          isActive: true,
        },
        warehouse: {
          isActive: true,
        },
      },
    }),

    prisma.warehouse.count({
      where: {
        isActive: true,
      },
    }),

    prisma.purchaseOrder.count({
      where: {
        warehouseId,
        warehouse: {
          isActive: true,
        },
        status: {
          in: pendingPurchaseOrderStatuses,
        },
      },
    }),

    prisma.purchaseOrder.count({
      where: {
        warehouseId,
        warehouse: {
          isActive: true,
        },
        status: {
          in: pendingPurchaseOrderStatuses,
        },
        expectedDate: {
          gte: currentWeekStart,
          lte: currentWeekEnd,
        },
      },
    }),

    prisma.inventoryStock.findMany({
      where: {
        warehouseId,
        product: {
          isActive: true,
        },
        warehouse: {
          isActive: true,
        },
      },
      select: {
        id: true,
        quantity: true,
        reorderLevel: true,
        product: {
          select: {
            name: true,
            sku: true,
            unitCost: true,
          },
        },
        warehouse: {
          select: {
            name: true,
          },
        },
      },
    }),
    prisma.stockMovement.findMany({
      where: {
        inventoryStock: {
          warehouseId,
        },
        createdAt: {
          gte: movementRangeStart,
          lt: movementRangeEnd,
        },
      },
      orderBy: [
        {
          createdAt: 'asc',
        },
        {
          id: 'asc',
        },
      ],
      select: {
        type: true,
        quantity: true,
        createdAt: true,
      },
    }),
    getDashboardRecentActivity(warehouseId, now),
  ]);

  let inventoryValue = new Prisma.Decimal(0);

  let healthyCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  const lowStockAlerts: DashboardLowStockAlert[] = [];

  for (const stock of inventoryStocks) {
    const stockValue = stock.product.unitCost.mul(stock.quantity);

    inventoryValue = inventoryValue.plus(stockValue);

    if (stock.quantity === 0) {
      outOfStockCount += 1;
      continue;
    }

    if (stock.quantity <= stock.reorderLevel) {
      lowStockCount += 1;

      lowStockAlerts.push({
        id: stock.id,
        productName: stock.product.name,
        sku: stock.product.sku,
        warehouseName: stock.warehouse.name,
        quantity: stock.quantity,
        reorderLevel: stock.reorderLevel,
        severity: getLowStockSeverity(stock.quantity, stock.reorderLevel),
      });

      continue;
    }

    healthyCount += 1;
  }

  const movementBucketByKey = new Map(
    movementMonths.map((month) => [month.key, month]),
  );

  for (const movement of stockMovements) {
    const movementYearMonth = getIndiaYearMonth(movement.createdAt);

    const bucket = movementBucketByKey.get(
      getMonthKey(movementYearMonth.year, movementYearMonth.monthIndex),
    );

    if (!bucket) {
      continue;
    }

    if (inboundMovementTypes.has(movement.type)) {
      bucket.stockIn += movement.quantity;
      continue;
    }

    if (outboundMovementTypes.has(movement.type)) {
      bucket.stockOut += movement.quantity;
    }
  }

  const inventoryMovementData =
    stockMovements.length === 0
      ? []
      : movementMonths.map(({ month, stockIn, stockOut }) => ({
          month,
          stockIn,
          stockOut,
        }));

  const mostUrgentLowStockAlerts = lowStockAlerts
    .sort((firstAlert, secondAlert) => {
      const urgencyDifference =
        getUrgencyRatio(firstAlert) - getUrgencyRatio(secondAlert);

      if (urgencyDifference !== 0) {
        return urgencyDifference;
      }

      return firstAlert.quantity - secondAlert.quantity;
    })
    .slice(0, 3);

  return {
    totalProducts,
    activeWarehouseCount,
    pendingOrderCount,
    arrivingOrderCount,
    inventoryValue: inventoryValue.toFixed(2),
    stockHealth: {
      healthyCount,
      lowStockCount,
      outOfStockCount,
    },
    lowStockAlerts: mostUrgentLowStockAlerts,
    inventoryMovementData,
    recentActivities,
    permissions: {
      canCreatePurchaseOrders: hasPermission(
        session.user.role,
        'purchaseOrders:create',
      ),
      canCreateProducts: hasPermission(session.user.role, 'products:create'),
    },
  };
}
