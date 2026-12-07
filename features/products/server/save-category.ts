import 'server-only';

import type { CategoryInput } from '@/features/products/lib/category-input';
import { prisma } from '@/lib/prisma';

type SavedCategory = {
  id: string;
  name: string;
  description: string | null;
};

export type SaveCategoryResult =
  | {
      success: true;
      category: SavedCategory;
    }
  | {
      success: false;
      code: 'category-not-found' | 'category-name-exists';
      message: string;
    };

const categorySelection = {
  id: true,
  name: true,
  description: true,
} as const;

function hasPrismaErrorCode(error: unknown, expectedCode: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === expectedCode
  );
}

export async function createCategory(
  input: CategoryInput,
): Promise<SaveCategoryResult> {
  try {
    const category = await prisma.category.create({
      data: input,
      select: categorySelection,
    });

    return {
      success: true,
      category,
    };
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2002')) {
      return {
        success: false,
        code: 'category-name-exists',
        message: 'Another category already uses this name.',
      };
    }

    throw error;
  }
}

export async function updateCategory(
  categoryId: string,
  input: CategoryInput,
): Promise<SaveCategoryResult> {
  const existingCategory = await prisma.category.findUnique({
    where: {
      id: categoryId,
    },
    select: {
      id: true,
    },
  });

  if (!existingCategory) {
    return {
      success: false,
      code: 'category-not-found',
      message: 'The selected category no longer exists.',
    };
  }

  try {
    const category = await prisma.category.update({
      where: {
        id: categoryId,
      },
      data: input,
      select: categorySelection,
    });

    return {
      success: true,
      category,
    };
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2002')) {
      return {
        success: false,
        code: 'category-name-exists',
        message: 'Another category already uses this name.',
      };
    }

    if (hasPrismaErrorCode(error, 'P2025')) {
      return {
        success: false,
        code: 'category-not-found',
        message: 'The selected category no longer exists.',
      };
    }

    throw error;
  }
}
