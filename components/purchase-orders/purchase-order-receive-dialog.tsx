'use client';

import { useId, useState, type FormEvent } from 'react';
import { PackageCheck, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type ReceiveOrderItem = {
  id: string;
  product: {
    name: string;
    sku: string;
    isActive: boolean;
  };
  quantity: number;
  quantityReceived: number;
  quantityRemaining: number;
};

type PurchaseOrderReceiveDialogProps = {
  purchaseOrder: {
    id: string;
    orderNumber: string;
    warehouse: {
      id: string;
      name: string;
    };
    items: ReceiveOrderItem[];
  };
};

type ReceiptQuantities = Record<string, string>;

const MAX_RECEIPT_QUANTITY = 2_147_483_647;

function getInitialQuantities(items: ReceiveOrderItem[]): ReceiptQuantities {
  return Object.fromEntries(
    items
      .filter((item) => item.quantityRemaining > 0)
      .map((item) => [item.id, '']),
  );
}

function parseWholeNumber(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const quantity = Number(value);

  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 0 ||
    quantity > MAX_RECEIPT_QUANTITY
  ) {
    return null;
  }

  return quantity;
}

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

export function PurchaseOrderReceiveDialog({
  purchaseOrder,
}: PurchaseOrderReceiveDialogProps) {
  const router = useRouter();
  const fieldId = useId();

  const remainingItems = purchaseOrder.items.filter(
    (item) => item.quantityRemaining > 0,
  );

  const totalRemainingUnits = remainingItems.reduce(
    (total, item) => total + item.quantityRemaining,
    0,
  );

  const containsInactiveProducts = remainingItems.some(
    (item) => !item.product.isActive,
  );

  const [open, setOpen] = useState(false);

  const [quantities, setQuantities] = useState<ReceiptQuantities>(() =>
    getInitialQuantities(purchaseOrder.items),
  );

  const [note, setNote] = useState('');

  const [isReceiving, setIsReceiving] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  const totalUnitsToReceive = remainingItems.reduce((total, item) => {
    const parsedQuantity = parseWholeNumber(quantities[item.id] ?? '');

    return total + (parsedQuantity ?? 0);
  }, 0);

  const willCompleteOrder =
    totalUnitsToReceive > 0 && totalUnitsToReceive === totalRemainingUnits;

  function handleOpenChange(nextOpen: boolean) {
    if (isReceiving) {
      return;
    }

    if (nextOpen) {
      setQuantities(getInitialQuantities(purchaseOrder.items));
      setNote('');
      setFormError(null);
    }

    setOpen(nextOpen);
  }

  function updateQuantity(itemId: string, value: string) {
    setQuantities((currentQuantities) => ({
      ...currentQuantities,
      [itemId]: value,
    }));

    setFormError(null);
  }

  function fillRemainingQuantities() {
    setQuantities(
      Object.fromEntries(
        remainingItems.map((item) => [item.id, String(item.quantityRemaining)]),
      ),
    );

    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const receiptItems: {
      purchaseOrderItemId: string;
      quantity: number;
    }[] = [];

    for (const item of remainingItems) {
      const rawQuantity = quantities[item.id]?.trim() ?? '';

      if (rawQuantity === '' || rawQuantity === '0') {
        continue;
      }

      const quantity = parseWholeNumber(rawQuantity);

      if (quantity === null || quantity < 1) {
        setFormError(
          `Enter a valid whole-number quantity for ${item.product.name}.`,
        );
        return;
      }

      if (quantity > item.quantityRemaining) {
        setFormError(
          `${item.product.name} has only ${item.quantityRemaining.toLocaleString(
            'en-IN',
          )} units remaining to receive.`,
        );
        return;
      }

      receiptItems.push({
        purchaseOrderItemId: item.id,
        quantity,
      });
    }

    if (receiptItems.length === 0) {
      setFormError('Enter a received quantity for at least one product.');
      return;
    }

    setIsReceiving(true);
    setFormError(null);

    try {
      const response = await fetch(
        `/api/purchase-orders/${purchaseOrder.id}/receive`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            warehouseId: purchaseOrder.warehouse.id,
            items: receiptItems,
            note,
          }),
        },
      );

      let responseBody: unknown;

      try {
        responseBody = await response.json();
      } catch {
        setFormError(
          'The server returned an invalid response. Please try again.',
        );
        return;
      }

      if (!response.ok) {
        setFormError(
          hasApiMessage(responseBody)
            ? responseBody.message
            : 'We could not receive the purchase order.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Purchase order receipt request failed:', error);

      setFormError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsReceiving(false);
    }
  }

  return (
    <>
      <Button type="button" size="lg" onClick={() => handleOpenChange(true)}>
        <PackageCheck aria-hidden="true" />
        Receive Inventory
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-3xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Receive purchase order</DialogTitle>

              <DialogDescription>
                Record inventory delivered against {purchaseOrder.orderNumber}{' '}
                at {purchaseOrder.warehouse.name}.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5 py-5">
              {containsInactiveProducts && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-800">
                  This order contains inactive products. They may still be
                  received because they belong to an existing Ordered purchase
                  commitment.
                </div>
              )}

              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Current delivery
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Enter only quantities physically received in this delivery.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={fillRemainingQuantities}
                  disabled={isReceiving}
                >
                  <RotateCcw aria-hidden="true" />
                  Fill all remaining
                </Button>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="hidden grid-cols-[minmax(0,1fr)_8rem_8rem_10rem] gap-4 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:grid">
                  <span>Product</span>
                  <span className="text-right">Ordered</span>
                  <span className="text-right">Remaining</span>
                  <span className="text-right">Receive now</span>
                </div>

                <div className="divide-y divide-slate-100">
                  {remainingItems.map((item) => (
                    <div
                      key={item.id}
                      className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_10rem] sm:items-center sm:gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {item.product.name}
                          </p>

                          {!item.product.isActive && (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                              Inactive
                            </span>
                          )}
                        </div>

                        <p className="mt-1 font-mono text-xs text-slate-500">
                          {item.product.sku}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:block sm:text-right">
                        <span className="text-xs font-medium text-slate-500 sm:hidden">
                          Ordered
                        </span>

                        <span className="text-sm font-semibold text-slate-800">
                          {item.quantity.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:block sm:text-right">
                        <span className="text-xs font-medium text-slate-500 sm:hidden">
                          Remaining
                        </span>

                        <span className="text-sm font-semibold text-amber-700">
                          {item.quantityRemaining.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="grid gap-1.5">
                        <Label
                          htmlFor={`${fieldId}-${item.id}`}
                          className="text-xs sm:sr-only"
                        >
                          Receive now for {item.product.name}
                        </Label>

                        <Input
                          id={`${fieldId}-${item.id}`}
                          value={quantities[item.id] ?? ''}
                          onChange={(event) =>
                            updateQuantity(item.id, event.target.value)
                          }
                          placeholder="0"
                          inputMode="numeric"
                          pattern="\d*"
                          maxLength={10}
                          disabled={isReceiving}
                          aria-label={`Quantity received now for ${item.product.name}`}
                          className="text-right"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Receive now
                  </p>

                  <p className="mt-1 text-lg font-semibold text-slate-950">
                    {totalUnitsToReceive.toLocaleString('en-IN')}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Remaining before
                  </p>

                  <p className="mt-1 text-lg font-semibold text-slate-950">
                    {totalRemainingUnits.toLocaleString('en-IN')}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Result
                  </p>

                  <p
                    className={`mt-1 text-sm font-semibold ${
                      willCompleteOrder ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {willCompleteOrder ? 'Fully received' : 'Partial receipt'}
                  </p>
                </div>
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor={`${fieldId}-note`}>Receipt note</Label>

                  <span className="text-xs text-slate-500">
                    {note.length}/500
                  </span>
                </div>

                <Textarea
                  id={`${fieldId}-note`}
                  value={note}
                  onChange={(event) => {
                    setNote(event.target.value);
                    setFormError(null);
                  }}
                  placeholder="Supplier invoice, delivery condition, or receiving remarks..."
                  maxLength={500}
                  disabled={isReceiving}
                  className="min-h-20 resize-y"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {formError}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isReceiving}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={isReceiving || totalUnitsToReceive === 0}
              >
                <PackageCheck aria-hidden="true" />

                {isReceiving
                  ? 'Receiving...'
                  : willCompleteOrder
                    ? 'Receive Full Order'
                    : 'Record Receipt'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
