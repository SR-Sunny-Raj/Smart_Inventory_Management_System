import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import {
  PurchaseOrderStatus,
  type PurchaseOrderStatus as PurchaseOrderStatusValue,
} from '@/app/generated/prisma/enums';
import { requirePermission } from '@/lib/auth-guard';
import { hasPermission } from '@/lib/permissions';
import { prisma } from '@/lib/prisma';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 100;

export type PurchaseOrderListItem = {
  id: string;
  orderNumber: string;
  status: PurchaseOrderStatusValue;
  orderDate: string;
  expectedDate: string | null;
  receivedAt: string | null;
  notes: string | null;
  supplier: {
    id: string;
    name: string;
    isActive: boolean;
  };
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  itemCount: number;
  orderedUnits: number;
  receivedUnits: number;
  totalAmount: string;
};

export type PurchaseOrderListData = {
  orders: PurchaseOrderListItem[];
  summary: {
    totalOrderCount: number;
    draftCount: number;
    orderedCount: number;
    partiallyReceivedCount: number;
    receivedCount: number;
    cancelledCount: number;
    awaitingReceiptCount: number;
  };
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
  filters: {
    status: PurchaseOrderStatusValue | null;
    query: string;
  };
  permissions: {
    canCreate: boolean;
    canManage: boolean;
  };
};

type GetPurchaseOrdersInput = {
  warehouseId: string;
  page?: number;
  pageSize?: number;
  status?: PurchaseOrderStatusValue | null;
  query?: string;
};

export async function getPurchaseOrders({
  warehouseId,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  status = null,
  query = '',
}: GetPurchaseOrdersInput): Promise<PurchaseOrderListData> {
  const session = await requirePermission('purchaseOrders:read');

  const requestedPage = Number.isInteger(page) && page > 0 ? page : 1;

  const normalizedPageSize =
    Number.isInteger(pageSize) && pageSize > 0
      ? Math.min(pageSize, MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;

  const normalizedQuery = query.trim().slice(0, MAX_SEARCH_LENGTH);

  const filterConditions: Prisma.PurchaseOrderWhereInput[] = [
    {
      warehouseId,
    },
  ];

  if (status) {
    filterConditions.push({
      status,
    });
  }

  if (normalizedQuery) {
    filterConditions.push({
      OR: [
        {
          orderNumber: {
            contains: normalizedQuery,
            mode: 'insensitive',
          },
        },
        {
          supplier: {
            name: {
              contains: normalizedQuery,
              mode: 'insensitive',
            },
          },
        },
      ],
    });
  }

  const filteredWhere: Prisma.PurchaseOrderWhereInput = {
    AND: filterConditions,
  };

  const [filteredOrderCount, statusGroups] = await Promise.all([
    prisma.purchaseOrder.count({
      where: filteredWhere,
    }),

    prisma.purchaseOrder.groupBy({
      by: ['status'],
      where: {
        warehouseId,
      },
      _count: {
        _all: true,
      },
    }),
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrderCount / normalizedPageSize),
  );

  const currentPage = Math.min(requestedPage, totalPages);

  const purchaseOrders = await prisma.purchaseOrder.findMany({
    where: filteredWhere,
    orderBy: [
      {
        orderDate: 'desc',
      },
      {
        id: 'desc',
      },
    ],
    skip: (currentPage - 1) * normalizedPageSize,
    take: normalizedPageSize,
    select: {
      id: true,
      orderNumber: true,
      status: true,
      orderDate: true,
      expectedDate: true,
      receivedAt: true,
      notes: true,
      supplier: {
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      },
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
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
  });

  const statusCountMap = new Map(
    statusGroups.map((group) => [group.status, group._count._all]),
  );

  const draftCount = statusCountMap.get(PurchaseOrderStatus.DRAFT) ?? 0;

  const orderedCount = statusCountMap.get(PurchaseOrderStatus.ORDERED) ?? 0;

  const partiallyReceivedCount =
    statusCountMap.get(PurchaseOrderStatus.PARTIALLY_RECEIVED) ?? 0;

  const receivedCount = statusCountMap.get(PurchaseOrderStatus.RECEIVED) ?? 0;

  const cancelledCount = statusCountMap.get(PurchaseOrderStatus.CANCELLED) ?? 0;

  const totalOrderCount =
    draftCount +
    orderedCount +
    partiallyReceivedCount +
    receivedCount +
    cancelledCount;

  return {
    orders: purchaseOrders.map((order) => {
      let totalAmount = new Prisma.Decimal(0);
      let orderedUnits = 0;
      let receivedUnits = 0;

      for (const item of order.items) {
        orderedUnits += item.quantity;
        receivedUnits += item.quantityReceived;

        totalAmount = totalAmount.plus(item.unitCost.mul(item.quantity));
      }

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        orderDate: order.orderDate.toISOString(),
        expectedDate: order.expectedDate?.toISOString() ?? null,
        receivedAt: order.receivedAt?.toISOString() ?? null,
        notes: order.notes,
        supplier: order.supplier,
        createdBy: order.createdBy,
        itemCount: order.items.length,
        orderedUnits,
        receivedUnits,
        totalAmount: totalAmount.toFixed(2),
      };
    }),

    summary: {
      totalOrderCount,
      draftCount,
      orderedCount,
      partiallyReceivedCount,
      receivedCount,
      cancelledCount,
      awaitingReceiptCount: orderedCount + partiallyReceivedCount,
    },

    pagination: {
      page: currentPage,
      pageSize: normalizedPageSize,
      totalCount: filteredOrderCount,
      totalPages,
    },

    filters: {
      status,
      query: normalizedQuery,
    },

    permissions: {
      canCreate: hasPermission(session.user.role, 'purchaseOrders:create'),
      canManage: hasPermission(session.user.role, 'purchaseOrders:manage'),
    },
  };
}
