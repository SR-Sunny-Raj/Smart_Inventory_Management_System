import 'server-only';

import { requirePermission } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

export type ManagedWarehouse = {
  id: string;
  name: string;
  code: string;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  isActive: boolean;
  inventoryStockCount: number;
  purchaseOrderCount: number;
  createdAt: string;
};

export async function getWarehousesForManagement(): Promise<
  ManagedWarehouse[]
> {
  await requirePermission('warehouses:manage');

  const warehouses = await prisma.warehouse.findMany({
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
      code: true,
      address: true,
      city: true,
      state: true,
      country: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: {
          inventoryStocks: true,
          purchaseOrders: true,
        },
      },
    },
  });

  return warehouses.map((warehouse) => ({
    id: warehouse.id,
    name: warehouse.name,
    code: warehouse.code,
    address: warehouse.address,
    city: warehouse.city,
    state: warehouse.state,
    country: warehouse.country,
    isActive: warehouse.isActive,
    inventoryStockCount: warehouse._count.inventoryStocks,
    purchaseOrderCount: warehouse._count.purchaseOrders,
    createdAt: warehouse.createdAt.toISOString(),
  }));
}
