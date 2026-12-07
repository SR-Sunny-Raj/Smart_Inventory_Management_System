import { NextResponse } from 'next/server';
import { warehouseInputSchema } from '@/features/warehouses/lib/warehouse-input';
import { createWarehouse } from '@/features/warehouses/server/save-warehouse';
import { authorizeApiRequest } from '@/lib/auth-guard';

export async function POST(request: Request) {
  const authorization = await authorizeApiRequest('warehouses:manage');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to create warehouses.'
            : 'You do not have permission to create warehouses.',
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

  const parsedBody = warehouseInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter valid warehouse details.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await createWarehouse(parsedBody.data);

    if (!result.success) {
      return NextResponse.json(result, {
        status: 409,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'The warehouse was created.',
        warehouse: result.warehouse,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error('Warehouse creation failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not create the warehouse. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
