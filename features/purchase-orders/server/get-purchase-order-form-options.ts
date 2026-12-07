import 'server-only';

import { requirePermission } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

export type PurchaseOrderSupplierOption = {
  id: string;
  name: string;
  email: string | null;
  city: string | null;
  isActive: boolean;
};

export type PurchaseOrderProductOption = {
  id: string;
  name: string;
  sku: string;
  unitCost: string;
  isActive: boolean;
  category: {
    id: string;
    name: string;
  };
};

export type PurchaseOrderFormOptions = {
  warehouse: {
    id: string;
    name: string;
    code: string;
  };
  suppliers: PurchaseOrderSupplierOption[];
  products: PurchaseOrderProductOption[];
};

export async function getPurchaseOrderFormOptions(
  warehouseId: string,
): Promise<PurchaseOrderFormOptions | null> {
  await requirePermission('purchaseOrders:create');

  const [warehouse, suppliers, products] = await Promise.all([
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

    prisma.supplier.findMany({
      where: {
        isActive: true,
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
        isActive: true,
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

  if (!warehouse) {
    return null;
  }

  return {
    warehouse,
    suppliers,
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      unitCost: product.unitCost.toFixed(2),
      isActive: product.isActive,
      category: product.category,
    })),
  };
}
