import 'server-only';

import { cookies } from 'next/headers';
import {
  SELECTED_WAREHOUSE_COOKIE,
  type WarehouseContext,
} from '@/features/warehouses/lib/warehouse-context';
import { prisma } from '@/lib/prisma';
import { cache } from 'react';

export const getWarehouseContext = cache(
  async (): Promise<WarehouseContext> => {
    const [cookieStore, warehouses] = await Promise.all([
      cookies(),
      prisma.warehouse.findMany({
        where: {
          isActive: true,
        },
        orderBy: [
          {
            name: 'asc',
          },
          {
            code: 'asc',
          },
        ],
        select: {
          id: true,
          name: true,
          code: true,
        },
      }),
    ]);

    const requestedWarehouseId = cookieStore.get(
      SELECTED_WAREHOUSE_COOKIE,
    )?.value;

    const selectedWarehouse =
      warehouses.find((warehouse) => warehouse.id === requestedWarehouseId) ??
      warehouses[0] ??
      null;

    return {
      warehouses,
      selectedWarehouse,
    };
  },
);
