import 'server-only';

import type { WarehouseInput } from '@/features/warehouses/lib/warehouse-input';
import { prisma } from '@/lib/prisma';

type SavedWarehouse = {
  id: string;
  name: string;
  code: string;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  isActive: boolean;
};

export type SaveWarehouseResult =
  | {
      success: true;
      warehouse: SavedWarehouse;
    }
  | {
      success: false;
      code: 'warehouse-not-found' | 'warehouse-code-exists';
      message: string;
    };

const warehouseSelection = {
  id: true,
  name: true,
  code: true,
  address: true,
  city: true,
  state: true,
  country: true,
  isActive: true,
} as const;

function hasPrismaErrorCode(error: unknown, expectedCode: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === expectedCode
  );
}

export async function createWarehouse(
  input: WarehouseInput,
): Promise<SaveWarehouseResult> {
  try {
    const warehouse = await prisma.warehouse.create({
      data: input,
      select: warehouseSelection,
    });

    return {
      success: true,
      warehouse,
    };
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2002')) {
      return {
        success: false,
        code: 'warehouse-code-exists',
        message: 'Another warehouse already uses this code.',
      };
    }

    throw error;
  }
}

export async function updateWarehouse(
  warehouseId: string,
  input: WarehouseInput,
): Promise<SaveWarehouseResult> {
  const existingWarehouse = await prisma.warehouse.findUnique({
    where: {
      id: warehouseId,
    },
    select: {
      id: true,
    },
  });

  if (!existingWarehouse) {
    return {
      success: false,
      code: 'warehouse-not-found',
      message: 'The selected warehouse no longer exists.',
    };
  }

  try {
    const warehouse = await prisma.warehouse.update({
      where: {
        id: warehouseId,
      },
      data: input,
      select: warehouseSelection,
    });

    return {
      success: true,
      warehouse,
    };
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2002')) {
      return {
        success: false,
        code: 'warehouse-code-exists',
        message: 'Another warehouse already uses this code.',
      };
    }

    if (hasPrismaErrorCode(error, 'P2025')) {
      return {
        success: false,
        code: 'warehouse-not-found',
        message: 'The selected warehouse no longer exists.',
      };
    }

    throw error;
  }
}
