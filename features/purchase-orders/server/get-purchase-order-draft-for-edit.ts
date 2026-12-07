import 'server-only';

import { PurchaseOrderStatus } from '@/app/generated/prisma/enums';
import type {
  PurchaseOrderProductOption,
  PurchaseOrderSupplierOption,
} from '@/features/purchase-orders/server/get-purchase-order-form-options';
import { requirePermission } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

export type PurchaseOrderDraftForEdit = {
  purchaseOrder: {
    id: string;
    orderNumber: string;
    supplierId: string;
    expectedDate: string;
    notes: string;
    items: {
      productId: string;
      quantity: number;
      unitCost: string;
    }[];
  };
  warehouse: {
    id: string;
    name: string;
    code: string;
  };
  suppliers: PurchaseOrderSupplierOption[];
  products: PurchaseOrderProductOption[];
};

export type GetPurchaseOrderDraftForEditResult =
  | {
      success: true;
      data: PurchaseOrderDraftForEdit;
    }
  | {
      success: false;
      code: 'order-not-found' | 'order-not-draft';
      message: string;
    };

export async function getPurchaseOrderDraftForEdit(
  purchaseOrderId: string,
  warehouseId: string,
): Promise<GetPurchaseOrderDraftForEditResult> {
  await requirePermission('purchaseOrders:manage');

  const purchaseOrder = await prisma.purchaseOrder.findFirst({
    where: {
      id: purchaseOrderId,
      warehouseId,
    },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      supplierId: true,
      expectedDate: true,
      notes: true,
      warehouse: {
        select: {
          id: true,
          name: true,
          code: true,
          isActive: true,
        },
      },
      items: {
        orderBy: {
          createdAt: 'asc',
        },
        select: {
          productId: true,
          quantity: true,
          quantityReceived: true,
          unitCost: true,
        },
      },
    },
  });

  if (!purchaseOrder) {
    return {
      success: false,
      code: 'order-not-found',
      message:
        'The purchase order could not be found in the selected warehouse.',
    };
  }

  if (purchaseOrder.status !== PurchaseOrderStatus.DRAFT) {
    return {
      success: false,
      code: 'order-not-draft',
      message: 'Only Draft purchase orders can be edited.',
    };
  }

  if (!purchaseOrder.warehouse.isActive) {
    return {
      success: false,
      code: 'order-not-found',
      message: 'The purchase order warehouse is no longer active.',
    };
  }

  if (purchaseOrder.items.some((item) => item.quantityReceived !== 0)) {
    return {
      success: false,
      code: 'order-not-draft',
      message: 'This Draft contains received quantities and cannot be edited.',
    };
  }

  const existingProductIds = [
    ...new Set(purchaseOrder.items.map((item) => item.productId)),
  ];

  const [suppliers, products] = await Promise.all([
    prisma.supplier.findMany({
      where: {
        OR: [
          {
            isActive: true,
          },
          {
            id: purchaseOrder.supplierId,
          },
        ],
      },
      orderBy: [
        {
          name: 'asc',
        },
        {
          id: 'asc',
        },
      ],
      select: {
        id: true,
        name: true,
        email: true,
        city: true,
        isActive: true,
      },
    }),

    prisma.product.findMany({
      where: {
        OR: [
          {
            isActive: true,
          },
          {
            id: {
              in: existingProductIds,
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
        unitCost: true,
        isActive: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
  ]);

  return {
    success: true,
    data: {
      purchaseOrder: {
        id: purchaseOrder.id,
        orderNumber: purchaseOrder.orderNumber,
        supplierId: purchaseOrder.supplierId,
        expectedDate:
          purchaseOrder.expectedDate?.toISOString().slice(0, 10) ?? '',
        notes: purchaseOrder.notes ?? '',
        items: purchaseOrder.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitCost: item.unitCost.toFixed(2),
        })),
      },

      warehouse: {
        id: purchaseOrder.warehouse.id,
        name: purchaseOrder.warehouse.name,
        code: purchaseOrder.warehouse.code,
      },

      suppliers,

      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        unitCost: product.unitCost.toFixed(2),
        isActive: product.isActive,
        category: product.category,
      })),
    },
  };
}
