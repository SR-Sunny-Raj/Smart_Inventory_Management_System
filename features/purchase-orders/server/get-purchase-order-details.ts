import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import {
  PurchaseOrderStatus,
  type PurchaseOrderStatus as PurchaseOrderStatusValue,
} from '@/app/generated/prisma/enums';
import { requirePermission } from '@/lib/auth-guard';
import { hasPermission } from '@/lib/permissions';
import { prisma } from '@/lib/prisma';

export type PurchaseOrderDetails = {
  id: string;
  orderNumber: string;
  status: PurchaseOrderStatusValue;
  orderDate: string;
  expectedDate: string | null;
  receivedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  supplier: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
    isActive: boolean;
  };
  warehouse: {
    id: string;
    name: string;
    code: string;
    isActive: boolean;
  };
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  items: {
    id: string;
    product: {
      id: string;
      name: string;
      sku: string;
      isActive: boolean;
      category: {
        id: string;
        name: string;
      };
    };
    quantity: number;
    quantityReceived: number;
    quantityRemaining: number;
    unitCost: string;
    lineTotal: string;
    receivedValue: string;
  }[];
  totals: {
    itemCount: number;
    orderedUnits: number;
    receivedUnits: number;
    remainingUnits: number;
    orderedValue: string;
    receivedValue: string;
    receiptProgress: number;
  };
  permissions: {
    canEdit: boolean;
    canSubmit: boolean;
    canCancel: boolean;
    canReceive: boolean;
  };
};

export async function getPurchaseOrderDetails(
  purchaseOrderId: string,
  warehouseId: string,
): Promise<PurchaseOrderDetails | null> {
  const session = await requirePermission('purchaseOrders:read');

  const purchaseOrder = await prisma.purchaseOrder.findFirst({
    where: {
      id: purchaseOrderId,
      warehouseId,
    },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      orderDate: true,
      expectedDate: true,
      receivedAt: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      supplier: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          city: true,
          isActive: true,
        },
      },
      warehouse: {
        select: {
          id: true,
          name: true,
          code: true,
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
              isActive: true,
              category: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!purchaseOrder) {
    return null;
  }

  let orderedUnits = 0;
  let receivedUnits = 0;
  let orderedValue = new Prisma.Decimal(0);
  let receivedValue = new Prisma.Decimal(0);

  const items = purchaseOrder.items.map((item) => {
    const quantityRemaining = item.quantity - item.quantityReceived;

    const lineTotal = item.unitCost.mul(item.quantity);

    const lineReceivedValue = item.unitCost.mul(item.quantityReceived);

    orderedUnits += item.quantity;
    receivedUnits += item.quantityReceived;

    orderedValue = orderedValue.plus(lineTotal);

    receivedValue = receivedValue.plus(lineReceivedValue);

    return {
      id: item.id,
      product: item.product,
      quantity: item.quantity,
      quantityReceived: item.quantityReceived,
      quantityRemaining,
      unitCost: item.unitCost.toFixed(2),
      lineTotal: lineTotal.toFixed(2),
      receivedValue: lineReceivedValue.toFixed(2),
    };
  });

  const remainingUnits = orderedUnits - receivedUnits;

  const receiptProgress =
    orderedUnits > 0
      ? Math.min(100, Math.round((receivedUnits / orderedUnits) * 100))
      : 0;

  const canManage = hasPermission(session.user.role, 'purchaseOrders:manage');

  const isDraft = purchaseOrder.status === PurchaseOrderStatus.DRAFT;

  const isOrdered = purchaseOrder.status === PurchaseOrderStatus.ORDERED;

  const isPartiallyReceived =
    purchaseOrder.status === PurchaseOrderStatus.PARTIALLY_RECEIVED;

  return {
    id: purchaseOrder.id,
    orderNumber: purchaseOrder.orderNumber,
    status: purchaseOrder.status,
    orderDate: purchaseOrder.orderDate.toISOString(),
    expectedDate: purchaseOrder.expectedDate?.toISOString() ?? null,
    receivedAt: purchaseOrder.receivedAt?.toISOString() ?? null,
    notes: purchaseOrder.notes,
    createdAt: purchaseOrder.createdAt.toISOString(),
    updatedAt: purchaseOrder.updatedAt.toISOString(),
    supplier: purchaseOrder.supplier,
    warehouse: purchaseOrder.warehouse,
    createdBy: purchaseOrder.createdBy,
    items,

    totals: {
      itemCount: items.length,
      orderedUnits,
      receivedUnits,
      remainingUnits,
      orderedValue: orderedValue.toFixed(2),
      receivedValue: receivedValue.toFixed(2),
      receiptProgress,
    },

    permissions: {
      canEdit: canManage && isDraft,
      canSubmit: canManage && isDraft,
      canCancel: canManage && (isDraft || isOrdered),
      canReceive: canManage && (isOrdered || isPartiallyReceived),
    },
  };
}
