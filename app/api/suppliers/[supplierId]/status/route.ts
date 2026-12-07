import { NextResponse } from 'next/server';
import { z } from 'zod';
import { updateSupplierStatus } from '@/features/suppliers/server/update-supplier-status';
import { authorizeApiRequest } from '@/lib/auth-guard';

const supplierIdSchema = z.string().uuid();

const supplierStatusSchema = z.object({
  isActive: z.boolean(),
});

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
            ? 'You must be signed in to change supplier availability.'
            : 'You do not have permission to change supplier availability.',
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

  const parsedBody = supplierStatusSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid supplier status.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await updateSupplierStatus(
      parsedSupplierId.data,
      parsedBody.data.isActive,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: 404,
      });
    }

    return NextResponse.json({
      success: true,
      message: result.supplier.isActive
        ? `${result.supplier.name} was reactivated.`
        : `${result.supplier.name} was deactivated.`,
      supplier: result.supplier,
    });
  } catch (error) {
    console.error('Supplier status update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update supplier availability. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
