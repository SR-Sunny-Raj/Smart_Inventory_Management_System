import 'server-only';

import { PurchaseOrderStatus } from '@/app/generated/prisma/enums';
import { hasPermission } from '@/lib/permissions';
import { requirePermission } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

export type ManagedSupplier = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  isActive: boolean;
  purchaseOrderCount: number;
  openPurchaseOrderCount: number;
  lastOrderAt: string | null;
  createdAt: string;
};

export type SupplierManagementData = {
  suppliers: ManagedSupplier[];
  summary: {
    totalSupplierCount: number;
    activeSupplierCount: number;
    inactiveSupplierCount: number;
    openPurchaseOrderCount: number;
  };
  permissions: {
    canManage: boolean;
  };
};

export async function getSuppliersForManagement(): Promise<SupplierManagementData> {
  const session = await requirePermission('suppliers:read');

  const suppliers = await prisma.supplier.findMany({
    orderBy: [
      {
        isActive: 'desc',
      },
      {
        name: 'asc',
      },
    ],
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: {
          purchaseOrders: true,
        },
      },
      purchaseOrders: {
        orderBy: {
          orderDate: 'desc',
        },
        take: 1,
        select: {
          orderDate: true,
        },
      },
    },
  });

  const supplierIds = suppliers.map((supplier) => supplier.id);

  const openPurchaseOrderGroups =
    supplierIds.length > 0
      ? await prisma.purchaseOrder.groupBy({
          by: ['supplierId'],
          where: {
            supplierId: {
              in: supplierIds,
            },
            status: {
              in: [
                PurchaseOrderStatus.DRAFT,
                PurchaseOrderStatus.ORDERED,
                PurchaseOrderStatus.PARTIALLY_RECEIVED,
              ],
            },
          },
          _count: {
            _all: true,
          },
        })
      : [];

  const openOrderCountBySupplierId = new Map(
    openPurchaseOrderGroups.map((group) => [
      group.supplierId,
      group._count._all,
    ]),
  );

  const managedSuppliers = suppliers.map((supplier) => ({
    id: supplier.id,
    name: supplier.name,
    email: supplier.email,
    phone: supplier.phone,
    address: supplier.address,
    city: supplier.city,
    isActive: supplier.isActive,
    purchaseOrderCount: supplier._count.purchaseOrders,
    openPurchaseOrderCount: openOrderCountBySupplierId.get(supplier.id) ?? 0,
    lastOrderAt: supplier.purchaseOrders[0]?.orderDate.toISOString() ?? null,
    createdAt: supplier.createdAt.toISOString(),
  }));

  const activeSupplierCount = managedSuppliers.filter(
    (supplier) => supplier.isActive,
  ).length;

  const openPurchaseOrderCount = managedSuppliers.reduce(
    (total, supplier) => total + supplier.openPurchaseOrderCount,
    0,
  );

  return {
    suppliers: managedSuppliers,

    summary: {
      totalSupplierCount: managedSuppliers.length,
      activeSupplierCount,
      inactiveSupplierCount: managedSuppliers.length - activeSupplierCount,
      openPurchaseOrderCount,
    },

    permissions: {
      canManage: hasPermission(session.user.role, 'suppliers:manage'),
    },
  };
}
