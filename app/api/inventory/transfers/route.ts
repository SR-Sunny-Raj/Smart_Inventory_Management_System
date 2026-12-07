import { NextResponse } from 'next/server';
import { inventoryTransferInputSchema } from '@/features/inventory/lib/inventory-transfer-input';
import { transferWarehouseInventory } from '@/features/inventory/server/transfer-warehouse-inventory';
import { authorizeApiRequest } from '@/lib/auth-guard';

function getFailureStatus(
  code:
    | 'product-not-found'
    | 'source-warehouse-unavailable'
    | 'destination-warehouse-unavailable'
    | 'same-warehouse'
    | 'source-stock-unavailable'
    | 'insufficient-stock'
    | 'quantity-overflow'
    | 'concurrent-update',
): number {
  if (
    code === 'product-not-found' ||
    code === 'source-warehouse-unavailable' ||
    code === 'destination-warehouse-unavailable'
  ) {
    return 404;
  }

  return 409;
}

export async function POST(request: Request) {
  const authorization = await authorizeApiRequest('inventory:transfer');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to transfer inventory.'
            : 'You do not have permission to transfer inventory.',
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

  const parsedBody = inventoryTransferInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter a valid inventory transfer.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await transferWarehouseInventory(
      authorization.session.user.id,
      parsedBody.data,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    return NextResponse.json({
      success: true,
      message: `${parsedBody.data.quantity.toLocaleString('en-IN')} units were transferred successfully.`,
      transferGroupId: result.transferGroupId,
      sourceStock: result.sourceStock,
      destinationStock: result.destinationStock,
    });
  } catch (error) {
    console.error('Inventory transfer failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not transfer inventory. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
