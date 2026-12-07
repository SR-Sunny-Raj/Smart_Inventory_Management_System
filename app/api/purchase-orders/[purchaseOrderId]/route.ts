import { NextResponse } from 'next/server';
import { z } from 'zod';
import { purchaseOrderDraftInputSchema } from '@/features/purchase-orders/lib/purchase-order-draft-input';
import {
  updatePurchaseOrderDraft,
  type UpdatePurchaseOrderDraftResult,
} from '@/features/purchase-orders/server/update-purchase-order-draft';
import { authorizeApiRequest } from '@/lib/auth-guard';

type PurchaseOrderRouteContext = {
  params: Promise<{
    purchaseOrderId: string;
  }>;
};

const purchaseOrderIdSchema = z.string().uuid();

type UpdateFailureCode = Extract<
  UpdatePurchaseOrderDraftResult,
  {
    success: false;
  }
>['code'];

function getFailureStatus(code: UpdateFailureCode): number {
  if (code === 'order-not-found') {
    return 404;
  }

  return 409;
}

export async function PATCH(
  request: Request,
  context: PurchaseOrderRouteContext,
) {
  const authorization = await authorizeApiRequest('purchaseOrders:manage');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to edit purchase orders.'
            : 'You do not have permission to edit purchase orders.',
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
    const result = await updatePurchaseOrderDraft(
      parsedPurchaseOrderId.data,
      parsedBody.data,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    return NextResponse.json({
      success: true,
      message: `${result.purchaseOrder.orderNumber} was updated.`,
      purchaseOrder: result.purchaseOrder,
    });
  } catch (error) {
    console.error('Purchase order draft update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update the purchase order. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
