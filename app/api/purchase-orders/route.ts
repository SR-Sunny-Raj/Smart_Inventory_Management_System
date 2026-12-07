import { NextResponse } from 'next/server';
import { purchaseOrderDraftInputSchema } from '@/features/purchase-orders/lib/purchase-order-draft-input';
import { createPurchaseOrderDraft } from '@/features/purchase-orders/server/create-purchase-order-draft';
import { authorizeApiRequest } from '@/lib/auth-guard';

function getFailureStatus(
  code:
    | 'warehouse-unavailable'
    | 'supplier-unavailable'
    | 'product-unavailable'
    | 'concurrent-update',
): number {
  if (code === 'concurrent-update') {
    return 409;
  }

  return 404;
}

export async function POST(request: Request) {
  const authorization = await authorizeApiRequest('purchaseOrders:create');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to create purchase orders.'
            : 'You do not have permission to create purchase orders.',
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

  const parsedBody = purchaseOrderDraftInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter valid purchase-order details.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await createPurchaseOrderDraft(
      authorization.session.user.id,
      parsedBody.data,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: `${result.purchaseOrder.orderNumber} was saved as a draft.`,
        purchaseOrder: result.purchaseOrder,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error('Purchase order draft creation failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not create the purchase order. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
