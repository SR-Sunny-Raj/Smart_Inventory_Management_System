import { NextResponse } from 'next/server';
import { categoryInputSchema } from '@/features/products/lib/category-input';
import { createCategory } from '@/features/products/server/save-category';
import { authorizeApiRequest } from '@/lib/auth-guard';

export async function POST(request: Request) {
  const authorization = await authorizeApiRequest('products:create');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to create categories.'
            : 'You do not have permission to create categories.',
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

  const parsedBody = categoryInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter valid category details.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await createCategory(parsedBody.data);

    if (!result.success) {
      return NextResponse.json(result, {
        status: 409,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'The category was created.',
        category: result.category,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error('Category creation failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not create the category. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
