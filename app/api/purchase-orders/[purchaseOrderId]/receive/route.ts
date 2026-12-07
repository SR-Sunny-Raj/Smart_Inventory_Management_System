import { NextResponse } from 'next/server';
import { z } from 'zod';
import { purchaseOrderReceiptInputSchema } from '@/features/purchase-orders/lib/purchase-order-receipt-input';
import {
  receivePurchaseOrder,
  type ReceivePurchaseOrderResult,
} from '@/features/purchase-orders/server/receive-purchase-order';
import { authorizeApiRequest } from '@/lib/auth-guard';

type ReceivePurchaseOrderRouteContext = {
  params: Promise<{
    purchaseOrderId: string;
  }>;
};

const purchaseOrderIdSchema = z.string().uuid();

type ReceiveFailureCode = Extract<
  ReceivePurchaseOrderResult,
  {
    success: false;
  }
>['code'];

function getFailureStatus(code: ReceiveFailureCode): number {
  if (code === 'order-not-found') {
    return 404;
  }

  return 409;
}

export async function POST(
  request: Request,
  context: ReceivePurchaseOrderRouteContext,
) {
  const authorization = await authorizeApiRequest('purchaseOrders:manage');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to receive purchase orders.'
            : 'You do not have permission to receive purchase orders.',
      },
      {
        status: authorization.status,
      },
    );
  }

  const { purchaseOrderId } = await context.params;

  const parsedPurchaseOrderId =
    purchaseOrderIdSchema.safeParse(purchaseOrderId);

  if (!parsedPurchaseOrderId.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Enter a valid purchase order ID.',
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

  const parsedBody = purchaseOrderReceiptInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter valid receipt quantities.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await receivePurchaseOrder(
      authorization.session.user.id,
      parsedPurchaseOrderId.data,
      parsedBody.data,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    const isComplete = result.purchaseOrder.status === 'RECEIVED';

    return NextResponse.json({
      success: true,
      message: isComplete
        ? `${result.purchaseOrder.orderNumber} was received in full.`
        : `${result.purchaseOrder.receivedNow.toLocaleString(
            'en-IN',
          )} units were received against ${result.purchaseOrder.orderNumber}.`,
      purchaseOrder: result.purchaseOrder,
    });
  } catch (error) {
    console.error('Purchase order receiving failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not receive the purchase order. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
