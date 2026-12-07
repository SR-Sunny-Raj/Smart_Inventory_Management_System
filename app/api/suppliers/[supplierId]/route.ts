import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supplierInputSchema } from '@/features/suppliers/lib/supplier-input';
import { updateSupplier } from '@/features/suppliers/server/save-supplier';
import { authorizeApiRequest } from '@/lib/auth-guard';

const supplierIdSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  {
    params,
  }: {
    params: Promise<{
      supplierId: string;
    }>;
  },
) {
  const authorization = await authorizeApiRequest('suppliers:manage');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to edit suppliers.'
            : 'You do not have permission to edit suppliers.',
      },
      {
        status: authorization.status,
      },
    );
  }

  const { supplierId } = await params;
  const parsedSupplierId = supplierIdSchema.safeParse(supplierId);

  if (!parsedSupplierId.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid supplier.',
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

  const parsedBody = supplierInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter valid supplier details.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await updateSupplier(parsedSupplierId.data, parsedBody.data);

    if (!result.success) {
      return NextResponse.json(result, {
        status: 404,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'The supplier was updated.',
      supplier: result.supplier,
    });
  } catch (error) {
    console.error('Supplier update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update the supplier. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
