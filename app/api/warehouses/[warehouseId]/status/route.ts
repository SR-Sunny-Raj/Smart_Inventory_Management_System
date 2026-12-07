import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { SELECTED_WAREHOUSE_COOKIE } from '@/features/warehouses/lib/warehouse-context';
import { updateWarehouseStatus } from '@/features/warehouses/server/update-warehouse-status';
import { authorizeApiRequest } from '@/lib/auth-guard';

const warehouseIdSchema = z.string().uuid();

const warehouseStatusSchema = z.object({
  isActive: z.boolean(),
});

function getFailureStatus(
  code: 'warehouse-not-found' | 'last-active-warehouse' | 'concurrent-update',
): number {
  if (code === 'warehouse-not-found') {
    return 404;
  }

  return 409;
}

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
            ? 'You must be signed in to change warehouse availability.'
            : 'You do not have permission to change warehouse availability.',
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

  const parsedBody = warehouseStatusSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid warehouse status.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await updateWarehouseStatus(
      parsedWarehouseId.data,
      parsedBody.data.isActive,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    if (!result.warehouse.isActive) {
      const cookieStore = await cookies();
      const selectedWarehouseId = cookieStore.get(
        SELECTED_WAREHOUSE_COOKIE,
      )?.value;

      if (selectedWarehouseId === result.warehouse.id) {
        cookieStore.delete(SELECTED_WAREHOUSE_COOKIE);
      }
    }

    return NextResponse.json({
      success: true,
      message: result.warehouse.isActive
        ? `${result.warehouse.name} was reactivated.`
        : `${result.warehouse.name} was deactivated.`,
      warehouse: result.warehouse,
    });
  } catch (error) {
    console.error('Warehouse status update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message:
          'We could not update warehouse availability. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
