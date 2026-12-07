'use client';

import { useState } from 'react';
import { Ban } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

type PurchaseOrderCancelControlProps = {
  purchaseOrder: {
    id: string;
    orderNumber: string;
    warehouseId: string;
    status: 'DRAFT' | 'ORDERED';
    supplierName: string;
  };
};

function hasApiMessage(value: unknown): value is {
  message: string;
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function PurchaseOrderCancelControl({
  purchaseOrder,
}: PurchaseOrderCancelControlProps) {
  const router = useRouter();

  const [open, setOpen] = useState(false);

  const [isCancelling, setIsCancelling] = useState(false);

  const [mutationError, setMutationError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    if (isCancelling) {
      return;
    }

    if (nextOpen) {
      setMutationError(null);
    }

    setOpen(nextOpen);
  }

  async function handleCancel() {
    setIsCancelling(true);
    setMutationError(null);

    try {
      const response = await fetch(
        `/api/purchase-orders/${purchaseOrder.id}/cancel`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            warehouseId: purchaseOrder.warehouseId,
          }),
        },
      );

      let responseBody: unknown;

      try {
        responseBody = await response.json();
      } catch {
        setMutationError(
          'The server returned an invalid response. Please try again.',
        );
        return;
      }

      if (!response.ok) {
        setMutationError(
          hasApiMessage(responseBody)
            ? responseBody.message
            : 'We could not cancel the purchase order.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Purchase order cancellation request failed:', error);

      setMutationError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsCancelling(false);
    }
  }

  const currentStatusLabel =
    purchaseOrder.status === 'DRAFT' ? 'Draft' : 'Ordered';

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="lg"
        onClick={() => handleOpenChange(true)}
      >
        <Ban aria-hidden="true" />
        Cancel Order
      </Button>

      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-red-50 text-red-700">
              <Ban aria-hidden="true" />
            </AlertDialogMedia>

            <AlertDialogTitle>Cancel purchase order?</AlertDialogTitle>

            <AlertDialogDescription>
              {purchaseOrder.orderNumber} for {purchaseOrder.supplierName} will
              move from {currentStatusLabel} to Cancelled.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-800">
            Cancellation is final. This order cannot be edited, submitted,
            received, or reopened afterward.
          </div>

          <p className="text-sm leading-6 text-slate-600">
            The order and all line items will remain in the system for audit
            history. No inventory quantities will be changed.
          </p>

          {mutationError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {mutationError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>
              Keep Order
            </AlertDialogCancel>

            <AlertDialogAction
              type="button"
              variant="destructive"
              onClick={handleCancel}
              disabled={isCancelling}
            >
              {isCancelling ? 'Cancelling...' : 'Cancel Order'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
