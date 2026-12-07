import { NextResponse } from 'next/server';
import { z } from 'zod';
import { categoryInputSchema } from '@/features/products/lib/category-input';
import { updateCategory } from '@/features/products/server/save-category';
import { authorizeApiRequest } from '@/lib/auth-guard';
import { deleteCategory } from '@/features/products/server/delete-category';

const categoryIdSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  {
    params,
  }: {
    params: Promise<{
      categoryId: string;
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
            ? 'You must be signed in to edit categories.'
            : 'You do not have permission to edit categories.',
      },
      {
        status: authorization.status,
      },
    );
  }

  const { categoryId } = await params;
  const parsedCategoryId = categoryIdSchema.safeParse(categoryId);

  if (!parsedCategoryId.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid category.',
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
    const result = await updateCategory(parsedCategoryId.data, parsedBody.data);

    if (!result.success) {
      return NextResponse.json(result, {
        status: result.code === 'category-not-found' ? 404 : 409,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'The category was updated.',
      category: result.category,
    });
  } catch (error) {
    console.error('Category update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update the category. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}

export async function DELETE(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      categoryId: string;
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
            ? 'You must be signed in to delete categories.'
            : 'You do not have permission to delete categories.',
      },
      {
        status: authorization.status,
      },
    );
  }

  const { categoryId } = await params;
  const parsedCategoryId = categoryIdSchema.safeParse(categoryId);

  if (!parsedCategoryId.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid category.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await deleteCategory(parsedCategoryId.data);

    if (!result.success) {
      return NextResponse.json(result, {
        status: result.code === 'category-not-found' ? 404 : 409,
      });
    }

    return NextResponse.json({
      success: true,
      message: `${result.category.name} was deleted.`,
      category: result.category,
    });
  } catch (error) {
    console.error('Category deletion failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not delete the category. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
