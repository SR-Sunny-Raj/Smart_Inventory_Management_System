import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  submitPurchaseOrder,
  type SubmitPurchaseOrderResult,
} from '@/features/purchase-orders/server/submit-purchase-order';
import { authorizeApiRequest } from '@/lib/auth-guard';

type SubmitPurchaseOrderRouteContext = {
  params: Promise<{
    purchaseOrderId: string;
  }>;
};

const purchaseOrderIdSchema = z.string().uuid();

const submitPurchaseOrderInputSchema = z.object({
  warehouseId: z.string().uuid('Select a valid warehouse.'),
});

type SubmitFailureCode = Extract<
  SubmitPurchaseOrderResult,
  {
    success: false;
  }
>['code'];

function getFailureStatus(code: SubmitFailureCode): number {
  if (code === 'order-not-found') {
    return 404;
  }

  return 409;
}

export async function POST(
  request: Request,
  context: SubmitPurchaseOrderRouteContext,
) {
  const authorization = await authorizeApiRequest('purchaseOrders:manage');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to submit purchase orders.'
            : 'You do not have permission to submit purchase orders.',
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

  const parsedBody = submitPurchaseOrderInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter valid submission details.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await submitPurchaseOrder(
      parsedPurchaseOrderId.data,
      parsedBody.data.warehouseId,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    return NextResponse.json({
      success: true,
      message: `${result.purchaseOrder.orderNumber} was submitted to the supplier.`,
      purchaseOrder: result.purchaseOrder,
    });
  } catch (error) {
    console.error('Purchase order submission failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not submit the purchase order. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
