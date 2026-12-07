import { NextResponse } from 'next/server';
import { z } from 'zod';
import { warehouseInputSchema } from '@/features/warehouses/lib/warehouse-input';
import { updateWarehouse } from '@/features/warehouses/server/save-warehouse';
import { authorizeApiRequest } from '@/lib/auth-guard';

const warehouseIdSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  {
    params,
  }: {
    params: Promise<{
      warehouseId: string;
    }>;
  },
) {
  const authorization = await authorizeApiRequest('warehouses:manage');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to edit warehouses.'
            : 'You do not have permission to edit warehouses.',
      },
      {
        status: authorization.status,
      },
    );
  }

  const { warehouseId } = await params;
  const parsedWarehouseId = warehouseIdSchema.safeParse(warehouseId);

  if (!parsedWarehouseId.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid warehouse.',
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
    const result = await updateWarehouse(
      parsedWarehouseId.data,
      parsedBody.data,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: result.code === 'warehouse-not-found' ? 404 : 409,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'The warehouse was updated.',
      warehouse: result.warehouse,
    });
  } catch (error) {
    console.error('Warehouse update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update the warehouse. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
