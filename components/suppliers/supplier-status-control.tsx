'use client';

import { useState } from 'react';
import { Power, RotateCcw } from 'lucide-react';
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

type SupplierStatusControlProps = {
  supplier: {
    id: string;
    name: string;
    isActive: boolean;
    purchaseOrderCount: number;
    openPurchaseOrderCount: number;
  };
};

function hasApiMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function SupplierStatusControl({
  supplier,
}: SupplierStatusControlProps) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const willActivate = !supplier.isActive;

  function handleOpenChange(nextOpen: boolean) {
    if (isUpdating) {
      return;
    }

    if (nextOpen) {
      setMutationError(null);
    }

    setOpen(nextOpen);
  }

  async function handleStatusChange() {
    setIsUpdating(true);
    setMutationError(null);

    try {
      const response = await fetch(`/api/suppliers/${supplier.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isActive: willActivate,
        }),
      });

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
            : 'We could not update supplier availability.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Supplier status request failed:', error);

      setMutationError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={willActivate ? 'outline' : 'ghost'}
        size="sm"
        onClick={() => handleOpenChange(true)}
        aria-label={
          willActivate
            ? `Reactivate ${supplier.name}`
            : `Deactivate ${supplier.name}`
        }
      >
        {willActivate ? (
          <RotateCcw aria-hidden="true" />
        ) : (
          <Power aria-hidden="true" />
        )}

        {willActivate ? 'Reactivate' : 'Deactivate'}
      </Button>

      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia
              className={
                willActivate
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-red-50 text-red-700'
              }
            >
              {willActivate ? (
                <RotateCcw aria-hidden="true" />
              ) : (
                <Power aria-hidden="true" />
              )}
            </AlertDialogMedia>

            <AlertDialogTitle>
              {willActivate ? 'Reactivate supplier?' : 'Deactivate supplier?'}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {willActivate
                ? `${supplier.name} will become available for new purchase orders.`
                : `${supplier.name} will no longer be available for new purchase orders. Its ${supplier.purchaseOrderCount.toLocaleString('en-IN')} historical orders will be preserved.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {!willActivate && supplier.openPurchaseOrderCount > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-800">
              This supplier has{' '}
              {supplier.openPurchaseOrderCount.toLocaleString('en-IN')} open{' '}
              {supplier.openPurchaseOrderCount === 1 ? 'order' : 'orders'}.
              Those existing orders can still be received or cancelled after
              deactivation.
            </div>
          )}

          {mutationError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {mutationError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>

            <AlertDialogAction
              type="button"
              variant={willActivate ? 'default' : 'destructive'}
              onClick={handleStatusChange}
              disabled={isUpdating}
            >
              {isUpdating
                ? willActivate
                  ? 'Reactivating...'
                  : 'Deactivating...'
                : willActivate
                  ? 'Reactivate'
                  : 'Deactivate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
