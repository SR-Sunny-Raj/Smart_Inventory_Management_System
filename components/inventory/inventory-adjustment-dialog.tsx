'use client';

import { useId, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, SlidersHorizontal } from 'lucide-react';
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
import type { WarehouseInventoryItem } from '@/features/inventory/server/get-warehouse-inventory';

type AdjustmentOperation = 'set' | 'add' | 'remove';

type InventoryAdjustmentDialogProps = {
  warehouse: {
    id: string;
    name: string;
  };
  item: WarehouseInventoryItem;
};

type AdjustmentFormValues = {
  operation: AdjustmentOperation;
  quantity: string;
  reorderLevel: string;
  reference: string;
  note: string;
};

const MAX_STOCK_QUANTITY = 2_147_483_647;

function getInitialValues(item: WarehouseInventoryItem): AdjustmentFormValues {
  const currentQuantity = item.stock?.quantity ?? 0;

  const operation: AdjustmentOperation = item.product.isActive
    ? 'set'
    : 'remove';

  return {
    operation,
    quantity: operation === 'set' ? String(currentQuantity) : '',
    reorderLevel: String(item.stock?.reorderLevel ?? 10),
    reference: '',
    note: '',
  };
}

function parseWholeNumber(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsedValue = Number(value);

  if (!Number.isSafeInteger(parsedValue) || parsedValue > MAX_STOCK_QUANTITY) {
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

export function InventoryAdjustmentDialog({
  warehouse,
  item,
}: InventoryAdjustmentDialogProps) {
  const router = useRouter();
  const fieldId = useId();

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<AdjustmentFormValues>(() =>
    getInitialValues(item),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const currentQuantity = item.stock?.quantity ?? 0;

  const parsedQuantity = parseWholeNumber(values.quantity);

  const resultingQuantity =
    parsedQuantity === null
      ? null
      : values.operation === 'set'
        ? parsedQuantity
        : values.operation === 'add'
          ? currentQuantity + parsedQuantity
          : currentQuantity - parsedQuantity;

  function handleOpenChange(nextOpen: boolean) {
    if (isSaving) {
      return;
    }

    if (nextOpen) {
      setValues(getInitialValues(item));
      setFormError(null);
    }

    setOpen(nextOpen);
  }

  function updateValue(field: keyof AdjustmentFormValues, value: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));

    setFormError(null);
  }

  function changeOperation(operation: AdjustmentOperation) {
    if (!item.product.isActive && operation === 'add') {
      return;
    }

    setValues((currentValues) => ({
      ...currentValues,
      operation,
      quantity: operation === 'set' ? String(currentQuantity) : '',
    }));

    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const quantity = parseWholeNumber(values.quantity);
    const reorderLevel = parseWholeNumber(values.reorderLevel);

    if (quantity === null) {
      setFormError('Enter a valid whole-number quantity.');
      return;
    }

    if (values.operation !== 'set' && quantity < 1) {
      setFormError('Add or remove at least 1 unit.');
      return;
    }

    if (reorderLevel === null) {
      setFormError('Enter a valid non-negative reorder level.');
      return;
    }

    if (values.operation === 'remove' && quantity > currentQuantity) {
      setFormError(
        `Only ${currentQuantity.toLocaleString('en-IN')} units are available.`,
      );
      return;
    }

    if (resultingQuantity === null || resultingQuantity > MAX_STOCK_QUANTITY) {
      setFormError('The resulting quantity is too large.');
      return;
    }

    if (!item.product.isActive && resultingQuantity > currentQuantity) {
      setFormError('Inactive products cannot be increased.');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      const response = await fetch('/api/inventory/adjustments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          warehouseId: warehouse.id,
          productId: item.product.id,
          operation: values.operation,
          quantity,
          reorderLevel,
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
            : 'We could not adjust inventory.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Inventory adjustment request failed:', error);

      setFormError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  const quantityLabel =
    values.operation === 'set'
      ? 'Counted quantity'
      : values.operation === 'add'
        ? 'Quantity to add'
        : 'Quantity to remove';

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => handleOpenChange(true)}
        aria-label={`Adjust inventory for ${item.product.name}`}
      >
        <SlidersHorizontal aria-hidden="true" />
        Adjust
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Adjust warehouse inventory</DialogTitle>

              <DialogDescription>
                Update {item.product.name} at {warehouse.name}. Every quantity
                change creates an audit movement.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5 py-5">
              {!item.product.isActive && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-800">
                  This product is inactive. Existing stock can be reduced, but
                  it cannot be increased.
                </div>
              )}

              {!item.stock && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm leading-5 text-blue-800">
                  This product has not been initialized at {warehouse.name}.
                  Saving will create its first stock record.
                </div>
              )}

              <div className="grid gap-2">
                <Label>Adjustment method</Label>

                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    variant={values.operation === 'set' ? 'default' : 'outline'}
                    onClick={() => changeOperation('set')}
                    disabled={isSaving}
                    aria-pressed={values.operation === 'set'}
                  >
                    Set count
                  </Button>

                  <Button
                    type="button"
                    variant={values.operation === 'add' ? 'default' : 'outline'}
                    onClick={() => changeOperation('add')}
                    disabled={isSaving || !item.product.isActive}
                    aria-pressed={values.operation === 'add'}
                  >
                    <ArrowUp aria-hidden="true" />
                    Add
                  </Button>

                  <Button
                    type="button"
                    variant={
                      values.operation === 'remove' ? 'default' : 'outline'
                    }
                    onClick={() => changeOperation('remove')}
                    disabled={isSaving}
                    aria-pressed={values.operation === 'remove'}
                  >
                    <ArrowDown aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-quantity`}>{quantityLabel}</Label>

                  <Input
                    id={`${fieldId}-quantity`}
                    name="quantity"
                    value={values.quantity}
                    onChange={(event) =>
                      updateValue('quantity', event.target.value)
                    }
                    placeholder="0"
                    inputMode="numeric"
                    pattern="\d+"
                    maxLength={10}
                    disabled={isSaving}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-reorder`}>Reorder level</Label>

                  <Input
                    id={`${fieldId}-reorder`}
                    name="reorderLevel"
                    value={values.reorderLevel}
                    onChange={(event) =>
                      updateValue('reorderLevel', event.target.value)
                    }
                    placeholder="10"
                    inputMode="numeric"
                    pattern="\d+"
                    maxLength={10}
                    disabled={isSaving}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">Current</p>

                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {currentQuantity.toLocaleString('en-IN')}
                  </p>
                </div>

                <span className="text-slate-400">→</span>

                <div className="text-right">
                  <p className="text-xs font-medium text-slate-500">
                    Resulting
                  </p>

                  <p
                    className={`mt-1 text-lg font-semibold ${
                      resultingQuantity !== null && resultingQuantity < 0
                        ? 'text-red-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {resultingQuantity === null
                      ? '—'
                      : resultingQuantity.toLocaleString('en-IN')}
                  </p>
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
                  placeholder="Cycle count, damage report, ticket..."
                  maxLength={100}
                  disabled={isSaving}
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
                  placeholder="Explain why this adjustment is being made..."
                  maxLength={500}
                  disabled={isSaving}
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
                disabled={isSaving}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={isSaving}>
                {isSaving
                  ? 'Saving adjustment...'
                  : item.stock
                    ? 'Save adjustment'
                    : 'Initialize inventory'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
