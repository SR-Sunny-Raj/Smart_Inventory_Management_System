import { NextResponse } from 'next/server';
import { productInputSchema } from '@/features/products/lib/product-input';
import { createProduct } from '@/features/products/server/save-product';
import { authorizeApiRequest } from '@/lib/auth-guard';

export async function POST(request: Request) {
  const authorization = await authorizeApiRequest('products:create');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to create products.'
            : 'You do not have permission to create products.',
      },
      {
        status: authorization.status,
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
    const result = await createProduct(parsedBody.data);

    if (!result.success) {
      return NextResponse.json(result, {
        status: result.code === 'category-not-found' ? 404 : 409,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'The product was created.',
        product: result.product,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error('Product creation failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not create the product. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
