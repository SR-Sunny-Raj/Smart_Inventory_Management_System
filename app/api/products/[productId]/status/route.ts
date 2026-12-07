import { NextResponse } from 'next/server';
import { z } from 'zod';
import { updateProductStatus } from '@/features/products/server/update-product-status';
import { authorizeApiRequest } from '@/lib/auth-guard';

const productIdSchema = z.string().uuid();

const productStatusSchema = z.object({
  isActive: z.boolean(),
});

export async function PATCH(
  request: Request,
  {
    params,
  }: {
    params: Promise<{
      productId: string;
    }>;
  },
) {
  const authorization = await authorizeApiRequest('products:delete');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to change product availability.'
            : 'You do not have permission to change product availability.',
      },
      {
        status: authorization.status,
      },
    );
  }

  const { productId } = await params;
  const parsedProductId = productIdSchema.safeParse(productId);

  if (!parsedProductId.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid product.',
      },
      {
        status: 400,
      },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: 'Request body must be valid JSON.',
      },
      {
        status: 400,
      },
    );
  }

  const parsedBody = productStatusSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid product status.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await updateProductStatus(
      parsedProductId.data,
      parsedBody.data.isActive,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: 404,
      });
    }

    return NextResponse.json({
      success: true,
      message: result.product.isActive
        ? `${result.product.name} was reactivated.`
        : `${result.product.name} was deactivated.`,
      product: result.product,
    });
  } catch (error) {
    console.error('Product status update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update product availability. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
