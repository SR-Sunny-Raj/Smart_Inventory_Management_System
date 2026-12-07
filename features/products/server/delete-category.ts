import 'server-only';

import { prisma } from '@/lib/prisma';

export type DeleteCategoryResult =
  | {
      success: true;
      category: {
        id: string;
        name: string;
      };
    }
  | {
      success: false;
      code: 'category-not-found' | 'category-in-use';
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

export async function deleteCategory(
  categoryId: string,
): Promise<DeleteCategoryResult> {
  try {
    return await prisma.$transaction(async (transaction) => {
      const category = await transaction.category.findUnique({
        where: {
          id: categoryId,
        },
        select: {
          id: true,
          name: true,
          _count: {
            select: {
              products: true,
            },
          },
        },
      });

      if (!category) {
        return {
          success: false,
          code: 'category-not-found',
          message: 'The selected category no longer exists.',
        };
      }

      if (category._count.products > 0) {
        return {
          success: false,
          code: 'category-in-use',
          message:
            category._count.products === 1
              ? 'This category contains 1 product. Move the product to another category before deleting it.'
              : `This category contains ${category._count.products.toLocaleString()} products. Move them to another category before deleting it.`,
        };
      }

      await transaction.category.delete({
        where: {
          id: category.id,
        },
      });

      return {
        success: true,
        category: {
          id: category.id,
          name: category.name,
        },
      };
    });
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2003')) {
      return {
        success: false,
        code: 'category-in-use',
        message:
          'A product was assigned to this category before it could be deleted. Refresh and try again.',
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
