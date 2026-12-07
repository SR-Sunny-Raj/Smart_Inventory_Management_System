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

type WarehouseStatusControlProps = {
  warehouse: {
    id: string;
    name: string;
    isActive: boolean;
    inventoryStockCount: number;
    purchaseOrderCount: number;
  };
};

function hasMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function WarehouseStatusControl({
  warehouse,
}: WarehouseStatusControlProps) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const willActivate = !warehouse.isActive;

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
      const response = await fetch(`/api/warehouses/${warehouse.id}/status`, {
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
          hasMessage(responseBody)
            ? responseBody.message
            : 'We could not update warehouse availability.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Warehouse status request failed:', error);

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
            ? `Reactivate ${warehouse.name}`
            : `Deactivate ${warehouse.name}`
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
              {willActivate ? 'Reactivate warehouse?' : 'Deactivate warehouse?'}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {willActivate
                ? `${warehouse.name} will become available for warehouse selection and future inventory operations.`
                : `${warehouse.name} will be removed from warehouse selection. Its ${warehouse.inventoryStockCount.toLocaleString()} stock records and ${warehouse.purchaseOrderCount.toLocaleString()} purchase orders will be preserved.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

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
