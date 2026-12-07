import 'server-only';

import { Prisma } from '@/app/generated/prisma/client';
import type { ProductInput } from '@/features/products/lib/product-input';
import { prisma } from '@/lib/prisma';

type SavedProduct = {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  unitCost: string;
  sellingPrice: string | null;
  category: {
    id: string;
    name: string;
  };
  isActive: boolean;
};

export type SaveProductResult =
  | {
      success: true;
      product: SavedProduct;
    }
  | {
      success: false;
      code: 'product-not-found' | 'category-not-found' | 'product-sku-exists';
      message: string;
    };

const productSelection = {
  id: true,
  name: true,
  sku: true,
  description: true,
  unitCost: true,
  sellingPrice: true,
  isActive: true,
  category: {
    select: {
      id: true,
      name: true,
    },
  },
} as const;

function hasPrismaErrorCode(error: unknown, expectedCode: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === expectedCode
  );
}

function serializeProduct(product: {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  unitCost: Prisma.Decimal;
  sellingPrice: Prisma.Decimal | null;
  isActive: boolean;
  category: {
    id: string;
    name: string;
  };
}): SavedProduct {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    description: product.description,
    unitCost: product.unitCost.toFixed(2),
    sellingPrice: product.sellingPrice?.toFixed(2) ?? null,
    category: product.category,
    isActive: product.isActive,
  };
}

function getProductData(input: ProductInput) {
  return {
    name: input.name,
    sku: input.sku,
    description: input.description,
    unitCost: new Prisma.Decimal(input.unitCost),
    sellingPrice: input.sellingPrice
      ? new Prisma.Decimal(input.sellingPrice)
      : null,
    categoryId: input.categoryId,
  };
}

export async function createProduct(
  input: ProductInput,
): Promise<SaveProductResult> {
  const category = await prisma.category.findUnique({
    where: {
      id: input.categoryId,
    },
    select: {
      id: true,
    },
  });

  if (!category) {
    return {
      success: false,
      code: 'category-not-found',
      message: 'The selected category no longer exists.',
    };
  }

  try {
    const product = await prisma.product.create({
      data: getProductData(input),
      select: productSelection,
    });

    return {
      success: true,
      product: serializeProduct(product),
    };
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2002')) {
      return {
        success: false,
        code: 'product-sku-exists',
        message: 'Another product already uses this SKU.',
      };
    }

    if (hasPrismaErrorCode(error, 'P2003')) {
      return {
        success: false,
        code: 'category-not-found',
        message: 'The selected category no longer exists.',
      };
    }

    throw error;
  }
}

export async function updateProduct(
  productId: string,
  input: ProductInput,
): Promise<SaveProductResult> {
  const [existingProduct, category] = await Promise.all([
    prisma.product.findUnique({
      where: {
        id: productId,
      },
      select: {
        id: true,
      },
    }),

    prisma.category.findUnique({
      where: {
        id: input.categoryId,
      },
      select: {
        id: true,
      },
    }),
  ]);

  if (!existingProduct) {
    return {
      success: false,
      code: 'product-not-found',
      message: 'The selected product no longer exists.',
    };
  }

  if (!category) {
    return {
      success: false,
      code: 'category-not-found',
      message: 'The selected category no longer exists.',
    };
  }

  try {
    const product = await prisma.product.update({
      where: {
        id: productId,
      },
      data: getProductData(input),
      select: productSelection,
    });

    return {
      success: true,
      product: serializeProduct(product),
    };
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2002')) {
      return {
        success: false,
        code: 'product-sku-exists',
        message: 'Another product already uses this SKU.',
      };
    }

    if (hasPrismaErrorCode(error, 'P2003')) {
      return {
        success: false,
        code: 'category-not-found',
        message: 'The selected category no longer exists.',
      };
    }

    if (hasPrismaErrorCode(error, 'P2025')) {
      return {
        success: false,
        code: 'product-not-found',
        message: 'The selected product no longer exists.',
      };
    }

    throw error;
  }
}
