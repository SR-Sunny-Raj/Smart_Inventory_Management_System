import 'server-only';

import { prisma } from '@/lib/prisma';

export type UpdateProductStatusResult =
  | {
      success: true;
      product: {
        id: string;
        name: string;
        isActive: boolean;
      };
    }
  | {
      success: false;
      code: 'product-not-found';
      message: string;
    };

export async function updateProductStatus(
  productId: string,
  isActive: boolean,
): Promise<UpdateProductStatusResult> {
  const product = await prisma.product.findUnique({
    where: {
      id: productId,
    },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  });

  if (!product) {
    return {
      success: false,
      code: 'product-not-found',
      message: 'The selected product no longer exists.',
    };
  }

  if (product.isActive === isActive) {
    return {
      success: true,
      product,
    };
  }

  const updatedProduct = await prisma.product.update({
    where: {
      id: product.id,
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
    product: updatedProduct,
  };
}
