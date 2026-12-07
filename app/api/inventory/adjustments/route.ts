import { NextResponse } from 'next/server';
import { StockMovementType } from '@/app/generated/prisma/enums';
import { inventoryAdjustmentInputSchema } from '@/features/inventory/lib/inventory-adjustment-input';
import { adjustWarehouseInventory } from '@/features/inventory/server/adjust-warehouse-inventory';
import { authorizeApiRequest } from '@/lib/auth-guard';

function getFailureStatus(
  code:
    | 'product-not-found'
    | 'warehouse-unavailable'
    | 'inactive-product'
    | 'insufficient-stock'
    | 'quantity-overflow'
    | 'concurrent-update',
): number {
  if (code === 'product-not-found' || code === 'warehouse-unavailable') {
    return 404;
  }

  return 409;
}

export async function POST(request: Request) {
  const authorization = await authorizeApiRequest('inventory:adjust');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to adjust inventory.'
            : 'You do not have permission to adjust inventory.',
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

  const parsedBody = inventoryAdjustmentInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter a valid inventory adjustment.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await adjustWarehouseInventory(
      authorization.session.user.id,
      parsedBody.data,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    const message = result.movement
      ? result.movement.type === StockMovementType.ADJUSTMENT_IN
        ? `${result.movement.quantity.toLocaleString('en-IN')} units were added to inventory.`
        : `${result.movement.quantity.toLocaleString('en-IN')} units were removed from inventory.`
      : 'The inventory settings were updated without changing quantity.';

    return NextResponse.json({
      success: true,
      message,
      stock: result.stock,
      movement: result.movement,
    });
  } catch (error) {
    console.error('Inventory adjustment failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not adjust inventory. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
