import { NextResponse } from 'next/server';
import { supplierInputSchema } from '@/features/suppliers/lib/supplier-input';
import { createSupplier } from '@/features/suppliers/server/save-supplier';
import { authorizeApiRequest } from '@/lib/auth-guard';

export async function POST(request: Request) {
  const authorization = await authorizeApiRequest('suppliers:manage');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to create suppliers.'
            : 'You do not have permission to create suppliers.',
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
    const result = await createSupplier(parsedBody.data);

    return NextResponse.json(
      {
        success: true,
        message: 'The supplier was created.',
        supplier: result.supplier,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error('Supplier creation failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not create the supplier. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
