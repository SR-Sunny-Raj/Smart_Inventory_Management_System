import 'server-only';

import { prisma } from '@/lib/prisma';

export type UpdateSupplierStatusResult =
  | {
      success: true;
      supplier: {
        id: string;
        name: string;
        isActive: boolean;
      };
    }
  | {
      success: false;
      code: 'supplier-not-found';
      message: string;
    };

function hasPrismaErrorCode(error: unknown, expectedCode: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === expectedCode
  );
}

export async function updateSupplierStatus(
  supplierId: string,
  isActive: boolean,
): Promise<UpdateSupplierStatusResult> {
  const supplier = await prisma.supplier.findUnique({
    where: {
      id: supplierId,
    },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  });

  if (!supplier) {
    return {
      success: false,
      code: 'supplier-not-found',
      message: 'The selected supplier no longer exists.',
    };
  }

  if (supplier.isActive === isActive) {
    return {
      success: true,
      supplier,
    };
  }

  try {
    const updatedSupplier = await prisma.supplier.update({
      where: {
        id: supplier.id,
      },
      data: {
        isActive,
      },
      select: {
        id: true,
        name: true,
        isActive: true,
      },
    });

    return {
      success: true,
      supplier: updatedSupplier,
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
