import 'server-only';

import type { SupplierInput } from '@/features/suppliers/lib/supplier-input';
import { prisma } from '@/lib/prisma';

type SavedSupplier = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  isActive: boolean;
};

export type CreateSupplierResult = {
  success: true;
  supplier: SavedSupplier;
};

export type UpdateSupplierResult =
  | {
      success: true;
      supplier: SavedSupplier;
    }
  | {
      success: false;
      code: 'supplier-not-found';
      message: string;
    };

const supplierSelection = {
  id: true,
  name: true,
  email: true,
  phone: true,
  address: true,
  city: true,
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

export async function createSupplier(
  input: SupplierInput,
): Promise<CreateSupplierResult> {
  const supplier = await prisma.supplier.create({
    data: input,
    select: supplierSelection,
  });

  return {
    success: true,
    supplier,
  };
}

export async function updateSupplier(
  supplierId: string,
  input: SupplierInput,
): Promise<UpdateSupplierResult> {
  try {
    const supplier = await prisma.supplier.update({
      where: {
        id: supplierId,
      },
      data: input,
      select: supplierSelection,
    });

    return {
      success: true,
      supplier,
    };
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2025')) {
      return {
        success: false,
        code: 'supplier-not-found',
        message: 'The selected supplier no longer exists.',
      };
    }

    throw error;
  }
}
