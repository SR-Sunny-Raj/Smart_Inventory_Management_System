import { NextResponse } from 'next/server';
import { z } from 'zod';
import { productInputSchema } from '@/features/products/lib/product-input';
import { updateProduct } from '@/features/products/server/save-product';
import { authorizeApiRequest } from '@/lib/auth-guard';

const productIdSchema = z.string().uuid();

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
  const authorization = await authorizeApiRequest('products:update');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to edit products.'
            : 'You do not have permission to edit products.',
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

  const parsedBody = productInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ?? 'Enter valid product details.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await updateProduct(parsedProductId.data, parsedBody.data);

    if (!result.success) {
      return NextResponse.json(result, {
        status: result.code === 'product-sku-exists' ? 409 : 404,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'The product was updated.',
      product: result.product,
    });
  } catch (error) {
    console.error('Product update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update the product. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
