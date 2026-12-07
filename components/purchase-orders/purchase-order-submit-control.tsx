'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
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
import { formatCurrency } from '@/lib/format-currency';

type PurchaseOrderSubmitControlProps = {
  purchaseOrder: {
    id: string;
    orderNumber: string;
    warehouseId: string;
    supplierName: string;
    itemCount: number;
    totalAmount: string;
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

export function PurchaseOrderSubmitControl({
  purchaseOrder,
}: PurchaseOrderSubmitControlProps) {
  const router = useRouter();

  const [open, setOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [mutationError, setMutationError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    if (isSubmitting) {
      return;
    }

    if (nextOpen) {
      setMutationError(null);
    }

    setOpen(nextOpen);
  }

  async function handleSubmit() {
    setIsSubmitting(true);
    setMutationError(null);

    try {
      const response = await fetch(
        `/api/purchase-orders/${purchaseOrder.id}/submit`,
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
            : 'We could not submit the purchase order.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Purchase order submission request failed:', error);

      setMutationError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Button type="button" size="lg" onClick={() => handleOpenChange(true)}>
        <Send aria-hidden="true" />
        Submit Order
      </Button>

      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-blue-50 text-blue-700">
              <Send aria-hidden="true" />
            </AlertDialogMedia>

            <AlertDialogTitle>Submit purchase order?</AlertDialogTitle>

            <AlertDialogDescription>
              {purchaseOrder.orderNumber} will move from Draft to Ordered for{' '}
              {purchaseOrder.supplierName}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700">
            <dl className="grid gap-2">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Line items</dt>

                <dd className="font-semibold text-slate-900">
                  {purchaseOrder.itemCount.toLocaleString('en-IN')}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Order value</dt>

                <dd className="font-semibold text-slate-900">
                  {formatCurrency(purchaseOrder.totalAmount)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-800">
            After submission, supplier and line-item details can no longer be
            edited. The order may then be received or cancelled according to its
            lifecycle rules.
          </div>

          {mutationError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {mutationError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Keep as Draft
            </AlertDialogCancel>

            <AlertDialogAction
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Order'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
