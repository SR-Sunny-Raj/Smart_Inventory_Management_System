'use client';

import { useId, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowRightLeft, Warehouse } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { WarehouseInventoryItem } from '@/features/inventory/server/get-warehouse-inventory';
import type { WarehouseOption } from '@/features/warehouses/lib/warehouse-context';

type InventoryTransferDialogProps = {
  sourceWarehouse: WarehouseOption;
  warehouses: WarehouseOption[];
  item: WarehouseInventoryItem;
};

type TransferFormValues = {
  destinationWarehouseId: string;
  quantity: string;
  reference: string;
  note: string;
};

const MAX_STOCK_QUANTITY = 2_147_483_647;

function parseTransferQuantity(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsedValue = Number(value);

  if (
    !Number.isSafeInteger(parsedValue) ||
    parsedValue < 1 ||
    parsedValue > MAX_STOCK_QUANTITY
  ) {
    return null;
  }

  return parsedValue;
}

function hasApiMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function InventoryTransferDialog({
  sourceWarehouse,
  warehouses,
  item,
}: InventoryTransferDialogProps) {
  const router = useRouter();
  const fieldId = useId();

  const destinationWarehouses = warehouses.filter(
    (warehouse) => warehouse.id !== sourceWarehouse.id,
  );

  const currentQuantity = item.stock?.quantity ?? 0;

  function getInitialValues(): TransferFormValues {
    return {
      destinationWarehouseId: destinationWarehouses[0]?.id ?? '',
      quantity: '',
      reference: '',
      note: '',
    };
  }

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<TransferFormValues>(getInitialValues);
  const [isTransferring, setIsTransferring] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const parsedQuantity = parseTransferQuantity(values.quantity);

  const remainingQuantity =
    parsedQuantity === null ? null : currentQuantity - parsedQuantity;

  const selectedDestination =
    destinationWarehouses.find(
      (warehouse) => warehouse.id === values.destinationWarehouseId,
    ) ?? null;

  const hasDestination = destinationWarehouses.length > 0;

  const hasTransferableStock = Boolean(item.stock) && currentQuantity > 0;

  const canOpen = hasDestination && hasTransferableStock;

  function handleOpenChange(nextOpen: boolean) {
    if (isTransferring) {
      return;
    }

    if (nextOpen) {
      setValues(getInitialValues());
      setFormError(null);
    }

    setOpen(nextOpen);
  }

  function updateValue(field: keyof TransferFormValues, value: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));

    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!values.destinationWarehouseId) {
      setFormError('Select a destination warehouse.');
      return;
    }

    const quantity = parseTransferQuantity(values.quantity);

    if (quantity === null) {
      setFormError('Enter a whole-number transfer quantity of at least 1.');
      return;
    }

    if (quantity > currentQuantity) {
      setFormError(
        `Only ${currentQuantity.toLocaleString('en-IN')} units are available at ${sourceWarehouse.name}.`,
      );
      return;
    }

    setIsTransferring(true);
    setFormError(null);

    try {
      const response = await fetch('/api/inventory/transfers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: item.product.id,
          sourceWarehouseId: sourceWarehouse.id,
          destinationWarehouseId: values.destinationWarehouseId,
          quantity,
          reference: values.reference,
          note: values.note,
        }),
      });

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
            : 'We could not transfer inventory.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Inventory transfer request failed:', error);

      setFormError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsTransferring(false);
    }
  }

  const disabledReason = !hasDestination
    ? 'Create or reactivate another warehouse before transferring stock.'
    : !item.stock
      ? 'Initialize this product before transferring stock.'
      : currentQuantity === 0
        ? 'No units are available to transfer.'
        : undefined;

  return (
    <>
      <span title={disabledReason}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => handleOpenChange(true)}
          disabled={!canOpen}
          aria-label={
            disabledReason
              ? `Cannot transfer ${item.product.name}: ${disabledReason}`
              : `Transfer ${item.product.name}`
          }
        >
          <ArrowRightLeft aria-hidden="true" />
          Transfer
        </Button>
      </span>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Transfer warehouse inventory</DialogTitle>

              <DialogDescription>
                Move {item.product.name} from {sourceWarehouse.name} to another
                active warehouse.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5 py-5">
              {!item.product.isActive && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-800">
                  This product is inactive. Existing stock may still be
                  relocated because a transfer does not increase global
                  inventory.
                </div>
              )}

              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-destination`}>
                  Destination warehouse
                </Label>

                <Select<string>
                  value={values.destinationWarehouseId || null}
                  onValueChange={(warehouseId) =>
                    updateValue('destinationWarehouseId', warehouseId ?? '')
                  }
                  disabled={isTransferring}
                >
                  <SelectTrigger
                    id={`${fieldId}-destination`}
                    aria-label="Destination warehouse"
                    className="w-full"
                  >
                    <SelectValue placeholder="Select destination" />
                  </SelectTrigger>

                  <SelectContent
                    align="start"
                    alignItemWithTrigger={false}
                    className="min-w-72"
                  >
                    <SelectGroup>
                      <SelectLabel>Active warehouses</SelectLabel>

                      {destinationWarehouses.map((warehouse) => (
                        <SelectItem key={warehouse.id} value={warehouse.id}>
                          <span className="flex items-center gap-2">
                            <Warehouse
                              className="size-4 text-emerald-700"
                              aria-hidden="true"
                            />

                            <span>{warehouse.name}</span>

                            <span className="font-mono text-xs text-slate-500">
                              {warehouse.code}
                            </span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-quantity`}>Transfer quantity</Label>

                <Input
                  id={`${fieldId}-quantity`}
                  name="quantity"
                  value={values.quantity}
                  onChange={(event) =>
                    updateValue('quantity', event.target.value)
                  }
                  placeholder="1"
                  inputMode="numeric"
                  pattern="\d+"
                  maxLength={10}
                  disabled={isTransferring}
                  required
                />

                <p className="text-xs text-slate-500">
                  {currentQuantity.toLocaleString('en-IN')} units currently
                  available.
                </p>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {sourceWarehouse.name}
                  </p>

                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {remainingQuantity === null
                      ? currentQuantity.toLocaleString('en-IN')
                      : remainingQuantity.toLocaleString('en-IN')}
                  </p>

                  <p className="text-xs text-slate-500">remaining</p>
                </div>

                <ArrowRight
                  className="size-5 text-slate-400"
                  aria-hidden="true"
                />

                <div className="text-right">
                  <p className="truncate text-xs font-medium text-slate-500">
                    {selectedDestination?.name ?? 'Destination'}
                  </p>

                  <p className="mt-1 text-lg font-semibold text-emerald-700">
                    {parsedQuantity === null
                      ? '—'
                      : `+${parsedQuantity.toLocaleString('en-IN')}`}
                  </p>

                  <p className="text-xs text-slate-500">transferred</p>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-reference`}>Reference</Label>

                <Input
                  id={`${fieldId}-reference`}
                  name="reference"
                  value={values.reference}
                  onChange={(event) =>
                    updateValue('reference', event.target.value)
                  }
                  placeholder="Transfer request, ticket, shipment..."
                  maxLength={100}
                  disabled={isTransferring}
                />
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor={`${fieldId}-note`}>Notes</Label>

                  <span className="text-xs text-slate-500">
                    {values.note.length}/500
                  </span>
                </div>

                <Textarea
                  id={`${fieldId}-note`}
                  name="note"
                  value={values.note}
                  onChange={(event) => updateValue('note', event.target.value)}
                  placeholder="Explain why this transfer is being made..."
                  maxLength={500}
                  disabled={isTransferring}
                  className="min-h-24 resize-y"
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
                disabled={isTransferring}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={isTransferring}>
                {isTransferring ? 'Transferring...' : 'Transfer inventory'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
