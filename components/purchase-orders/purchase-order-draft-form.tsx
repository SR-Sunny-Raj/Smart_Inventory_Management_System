'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
import type {
  PurchaseOrderProductOption,
  PurchaseOrderSupplierOption,
} from '@/features/purchase-orders/server/get-purchase-order-form-options';
import { formatCurrency } from '@/lib/format-currency';

type PurchaseOrderDraftFormBaseProps = {
  warehouse: {
    id: string;
    name: string;
    code: string;
  };
  suppliers: PurchaseOrderSupplierOption[];
  products: PurchaseOrderProductOption[];
  minimumExpectedDate: string;
};

type PurchaseOrderDraftInitialValues = {
  id: string;
  orderNumber: string;
  supplierId: string;
  expectedDate: string;
  notes: string;
  items: {
    productId: string;
    quantity: number;
    unitCost: string;
  }[];
};

type PurchaseOrderDraftFormProps = PurchaseOrderDraftFormBaseProps &
  (
    | {
        mode: 'create';
      }
    | {
        mode: 'edit';
        purchaseOrder: PurchaseOrderDraftInitialValues;
      }
  );

type DraftItemLine = {
  key: number;
  productId: string;
  quantity: string;
  unitCost: string;
};

type PurchaseOrderMutationResponse = {
  purchaseOrder: {
    id: string;
  };
};

const MAX_ORDER_ITEMS = 100;
const MAX_ITEM_QUANTITY = 2_147_483_647;

const moneyPattern = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;

const PAISE_PER_RUPEE = BigInt(100);
const ZERO_PAISE = BigInt(0);

function createEmptyLine(key: number): DraftItemLine {
  return {
    key,
    productId: '',
    quantity: '1',
    unitCost: '',
  };
}

function parseQuantity(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const quantity = Number(value);

  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_ITEM_QUANTITY
  ) {
    return null;
  }

  return quantity;
}

function parseMoneyToPaise(value: string): bigint | null {
  const normalizedValue = value.trim();

  if (!moneyPattern.test(normalizedValue) || Number(normalizedValue) <= 0) {
    return null;
  }

  const [wholePart, fractionPart = ''] = normalizedValue.split('.');

  const normalizedFraction = fractionPart.padEnd(2, '0');

  return BigInt(wholePart) * PAISE_PER_RUPEE + BigInt(normalizedFraction);
}

function formatPaise(value: bigint): string {
  const wholePart = value / PAISE_PER_RUPEE;

  const fractionPart = value % PAISE_PER_RUPEE;

  return `${wholePart}.${fractionPart.toString().padStart(2, '0')}`;
}

function getLineTotalInPaise(line: DraftItemLine): bigint | null {
  const quantity = parseQuantity(line.quantity);

  const unitCostInPaise = parseMoneyToPaise(line.unitCost);

  if (quantity === null || unitCostInPaise === null) {
    return null;
  }

  return unitCostInPaise * BigInt(quantity);
}

function hasPurchaseOrderResponse(
  value: unknown,
): value is PurchaseOrderMutationResponse {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('purchaseOrder' in value)
  ) {
    return false;
  }

  const purchaseOrder = value.purchaseOrder;

  return (
    typeof purchaseOrder === 'object' &&
    purchaseOrder !== null &&
    'id' in purchaseOrder &&
    typeof purchaseOrder.id === 'string'
  );
}

function getApiMessage(value: unknown): string | null {
  if (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  ) {
    return value.message;
  }

  return null;
}

export function PurchaseOrderDraftForm(props: PurchaseOrderDraftFormProps) {
  const { warehouse, suppliers, products, minimumExpectedDate, mode } = props;

  const router = useRouter();

  const purchaseOrder = mode === 'edit' ? props.purchaseOrder : null;

  const initialItems =
    purchaseOrder && purchaseOrder.items.length > 0
      ? purchaseOrder.items.map((item, index) => ({
          key: index + 1,
          productId: item.productId,
          quantity: String(item.quantity),
          unitCost: item.unitCost,
        }))
      : [createEmptyLine(1)];

  const nextLineKey = useRef(initialItems.length + 1);

  const [supplierId, setSupplierId] = useState(purchaseOrder?.supplierId ?? '');

  const [expectedDate, setExpectedDate] = useState(
    purchaseOrder?.expectedDate ?? '',
  );

  const [notes, setNotes] = useState(purchaseOrder?.notes ?? '');

  const [items, setItems] = useState<DraftItemLine[]>(() => initialItems);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  const retainableSupplierId = purchaseOrder?.supplierId ?? null;

  const retainableProductIds = new Set(
    purchaseOrder?.items.map((item) => item.productId) ?? [],
  );

  const selectedProductIds = new Set(
    items.map((item) => item.productId).filter(Boolean),
  );

  const overallTotalInPaise = items.reduce(
    (total, item) => total + (getLineTotalInPaise(item) ?? ZERO_PAISE),
    ZERO_PAISE,
  );

  function updateLine(lineKey: number, update: Partial<DraftItemLine>) {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.key === lineKey
          ? {
              ...item,
              ...update,
            }
          : item,
      ),
    );

    setFormError(null);
  }

  function handleProductChange(lineKey: number, productId: string | null) {
    if (!productId) {
      return;
    }

    const currentLine = items.find((item) => item.key === lineKey);

    if (
      selectedProductIds.has(productId) &&
      currentLine?.productId !== productId
    ) {
      setFormError('Each product may appear only once in the purchase order.');
      return;
    }

    const product = products.find((option) => option.id === productId);

    if (!product) {
      setFormError('The selected product is no longer available.');
      return;
    }

    if (!product.isActive && !retainableProductIds.has(product.id)) {
      setFormError('Inactive products cannot be added to a purchase order.');
      return;
    }

    updateLine(lineKey, {
      productId: product.id,
      unitCost: product.unitCost,
    });
  }

  function addLine() {
    if (items.length >= MAX_ORDER_ITEMS) {
      setFormError(
        `A purchase order cannot contain more than ${MAX_ORDER_ITEMS} line items.`,
      );
      return;
    }

    const key = nextLineKey.current;
    nextLineKey.current += 1;

    setItems((currentItems) => [...currentItems, createEmptyLine(key)]);

    setFormError(null);
  }

  function removeLine(lineKey: number) {
    if (items.length === 1) {
      return;
    }

    setItems((currentItems) =>
      currentItems.filter((item) => item.key !== lineKey),
    );

    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supplierId) {
      setFormError('Select a supplier.');
      return;
    }

    if (items.length === 0) {
      setFormError('Add at least one product to the purchase order.');
      return;
    }

    const productIds = new Set<string>();

    const parsedItems = [];

    for (const item of items) {
      if (!item.productId) {
        setFormError('Select a product for every line item.');
        return;
      }

      if (productIds.has(item.productId)) {
        setFormError(
          'Each product may appear only once in the purchase order.',
        );
        return;
      }

      productIds.add(item.productId);

      const quantity = parseQuantity(item.quantity);

      if (quantity === null) {
        setFormError('Every quantity must be a whole number of at least 1.');
        return;
      }

      if (parseMoneyToPaise(item.unitCost) === null) {
        setFormError(
          'Every unit cost must be greater than ₹0.00 and contain at most 2 decimal places.',
        );
        return;
      }

      parsedItems.push({
        productId: item.productId,
        quantity,
        unitCost: item.unitCost.trim(),
      });
    }

    const requestUrl =
      purchaseOrder === null
        ? '/api/purchase-orders'
        : `/api/purchase-orders/${purchaseOrder.id}`;

    const requestMethod = purchaseOrder === null ? 'POST' : 'PATCH';
    setIsSubmitting(true);
    setFormError(null);

    try {
      const response = await fetch(requestUrl, {
        method: requestMethod,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          warehouseId: warehouse.id,
          supplierId,
          expectedDate,
          notes,
          items: parsedItems,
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
          getApiMessage(responseBody) ??
            (purchaseOrder === null
              ? 'We could not create the purchase order.'
              : 'We could not update the purchase order.'),
        );
        return;
      }

      if (!hasPurchaseOrderResponse(responseBody)) {
        setFormError(
          'The server saved the order but returned an invalid response.',
        );
        return;
      }

      router.push(`/purchase-orders/${responseBody.purchaseOrder.id}`);
    } catch (error) {
      console.error('Purchase order draft submission failed:', error);

      setFormError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Order details
          </CardTitle>

          <CardDescription>
            Select the supplier and expected delivery date for {warehouse.name}.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5 p-5 sm:p-6">
          <div className="grid gap-2">
            <Label htmlFor="purchase-order-supplier">Supplier</Label>

            <Select<string>
              value={supplierId || null}
              onValueChange={(value) => {
                setSupplierId(value ?? '');
                setFormError(null);
              }}
              disabled={isSubmitting}
            >
              <SelectTrigger
                id="purchase-order-supplier"
                aria-label="Purchase order supplier"
                className="w-full"
              >
                <SelectValue placeholder="Select an active supplier" />
              </SelectTrigger>

              <SelectContent
                align="start"
                alignItemWithTrigger={false}
                className="min-w-80"
              >
                <SelectGroup>
                  <SelectLabel>Available suppliers</SelectLabel>

                  {suppliers.map((supplier) => (
                    <SelectItem
                      key={supplier.id}
                      value={supplier.id}
                      disabled={
                        !supplier.isActive &&
                        supplier.id !== retainableSupplierId
                      }
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">
                          {supplier.name}
                          {!supplier.isActive && ' (inactive)'}
                        </span>

                        <span className="truncate text-xs text-slate-500">
                          {supplier.email ||
                            supplier.city ||
                            'No contact details'}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="purchase-order-expected-date">
                Expected delivery date
              </Label>

              <Input
                id="purchase-order-expected-date"
                name="expectedDate"
                type="date"
                value={expectedDate}
                min={minimumExpectedDate}
                onChange={(event) => {
                  setExpectedDate(event.target.value);
                  setFormError(null);
                }}
                disabled={isSubmitting}
              />

              <p className="text-xs text-slate-500">
                Optional. Must be today or later.
              </p>
            </div>

            <div className="grid gap-2">
              <Label>Destination warehouse</Label>

              <div className="flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700">
                <span className="truncate font-medium">{warehouse.name}</span>

                <span className="ml-2 font-mono text-xs text-slate-500">
                  {warehouse.code}
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Controlled by the warehouse selector in the application header.
              </p>
            </div>
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="purchase-order-notes">Notes</Label>

              <span className="text-xs text-slate-500">
                {notes.length}/1000
              </span>
            </div>

            <Textarea
              id="purchase-order-notes"
              name="notes"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                setFormError(null);
              }}
              placeholder="Delivery instructions, quotation reference, or internal purchasing notes..."
              maxLength={1000}
              disabled={isSubmitting}
              className="min-h-24 resize-y"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-950">
                Order items
              </CardTitle>

              <CardDescription className="mt-1">
                Add products, quantities, and agreed INR unit costs.
              </CardDescription>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={addLine}
              disabled={isSubmitting || items.length >= MAX_ORDER_ITEMS}
            >
              <Plus aria-hidden="true" />
              Add item
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="grid gap-3 p-4 sm:p-5 xl:hidden">
            {items.map((item, index) => {
              const lineTotalInPaise = getLineTotalInPaise(item);

              return (
                <article
                  key={item.key}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">
                      Item {index + 1}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeLine(item.key)}
                      disabled={isSubmitting || items.length === 1}
                      aria-label="Remove order item"
                      title={
                        items.length === 1
                          ? 'A purchase order requires at least one item'
                          : 'Remove item'
                      }
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="mt-3 grid gap-2">
                    <Label>Product</Label>
                    <Select<string>
                      value={item.productId || null}
                      onValueChange={(value) =>
                        handleProductChange(item.key, value)
                      }
                      disabled={isSubmitting}
                    >
                      <SelectTrigger
                        aria-label="Order item product"
                        className="w-full"
                      >
                        <SelectValue placeholder="Select a product" />
                      </SelectTrigger>
                      <SelectContent
                        align="start"
                        alignItemWithTrigger={false}
                        className="min-w-72"
                      >
                        <SelectGroup>
                          <SelectLabel>Available products</SelectLabel>
                          {products.map((product) => {
                            const selectedElsewhere =
                              selectedProductIds.has(product.id) &&
                              item.productId !== product.id;
                            const unavailableInactiveProduct =
                              !product.isActive &&
                              !retainableProductIds.has(product.id);

                            return (
                              <SelectItem
                                key={product.id}
                                value={product.id}
                                disabled={
                                  selectedElsewhere ||
                                  unavailableInactiveProduct
                                }
                              >
                                <span className="flex min-w-0 flex-col">
                                  <span className="truncate font-medium">
                                    {product.name}
                                    {!product.isActive && ' (inactive)'}
                                  </span>
                                  <span className="truncate text-xs text-slate-500">
                                    {product.sku} · {product.category.name}
                                  </span>
                                </span>
                              </SelectItem>
                            );
                          })}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="grid gap-2">
                      <Label>Quantity</Label>
                      <Input
                        value={item.quantity}
                        onChange={(event) =>
                          updateLine(item.key, {
                            quantity: event.target.value,
                          })
                        }
                        placeholder="1"
                        inputMode="numeric"
                        pattern="\d+"
                        maxLength={10}
                        disabled={isSubmitting}
                        aria-label="Order item quantity"
                        required
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label>Unit cost (INR)</Label>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500"
                        >
                          ₹
                        </span>
                        <Input
                          value={item.unitCost}
                          onChange={(event) =>
                            updateLine(item.key, {
                              unitCost: event.target.value,
                            })
                          }
                          placeholder="0.00"
                          inputMode="decimal"
                          pattern="(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?"
                          disabled={isSubmitting}
                          className="pl-7"
                          aria-label="Order item unit cost in INR"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Line total
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {lineTotalInPaise === null
                        ? '—'
                        : formatCurrency(formatPaise(lineTotalInPaise))}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full min-w-225 border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th
                    scope="col"
                    className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-6"
                  >
                    Product
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Quantity
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Unit cost (INR)
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Line total
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Remove
                  </th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => {
                  const lineTotalInPaise = getLineTotalInPaise(item);

                  return (
                    <tr
                      key={item.key}
                      className="border-b border-slate-100 last:border-b-0"
                    >
                      <td className="min-w-80 px-5 py-4 sm:px-6">
                        <Select<string>
                          value={item.productId || null}
                          onValueChange={(value) =>
                            handleProductChange(item.key, value)
                          }
                          disabled={isSubmitting}
                        >
                          <SelectTrigger
                            aria-label="Order item product"
                            className="w-full"
                          >
                            <SelectValue placeholder="Select a product" />
                          </SelectTrigger>

                          <SelectContent
                            align="start"
                            alignItemWithTrigger={false}
                            className="min-w-96"
                          >
                            <SelectGroup>
                              <SelectLabel>Available products</SelectLabel>

                              {products.map((product) => {
                                const selectedElsewhere =
                                  selectedProductIds.has(product.id) &&
                                  item.productId !== product.id;
                                const unavailableInactiveProduct =
                                  !product.isActive &&
                                  !retainableProductIds.has(product.id);

                                return (
                                  <SelectItem
                                    key={product.id}
                                    value={product.id}
                                    disabled={
                                      selectedElsewhere ||
                                      unavailableInactiveProduct
                                    }
                                  >
                                    <span className="flex min-w-0 flex-col">
                                      <span className="truncate font-medium">
                                        {product.name}
                                        {!product.isActive && ' (inactive)'}
                                      </span>

                                      <span className="truncate text-xs text-slate-500">
                                        {product.sku} · {product.category.name}
                                      </span>
                                    </span>
                                  </SelectItem>
                                );
                              })}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </td>

                      <td className="w-40 px-4 py-4">
                        <Input
                          value={item.quantity}
                          onChange={(event) =>
                            updateLine(item.key, {
                              quantity: event.target.value,
                            })
                          }
                          placeholder="1"
                          inputMode="numeric"
                          pattern="\d+"
                          maxLength={10}
                          disabled={isSubmitting}
                          aria-label="Order item quantity"
                          required
                        />
                      </td>

                      <td className="w-48 px-4 py-4">
                        <div className="relative">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500"
                          >
                            ₹
                          </span>

                          <Input
                            value={item.unitCost}
                            onChange={(event) =>
                              updateLine(item.key, {
                                unitCost: event.target.value,
                              })
                            }
                            placeholder="0.00"
                            inputMode="decimal"
                            pattern="(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?"
                            disabled={isSubmitting}
                            className="pl-7"
                            aria-label="Order item unit cost in INR"
                            required
                          />
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-slate-900">
                        {lineTotalInPaise === null
                          ? '—'
                          : formatCurrency(formatPaise(lineTotalInPaise))}
                      </td>

                      <td className="px-4 py-4 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => removeLine(item.key)}
                          disabled={isSubmitting || items.length === 1}
                          aria-label="Remove order item"
                          title={
                            items.length === 1
                              ? 'A purchase order requires at least one item'
                              : 'Remove item'
                          }
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-sm text-slate-500">
              {items.length.toLocaleString('en-IN')}{' '}
              {items.length === 1 ? 'line item' : 'line items'}
            </p>

            <div className="text-right">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Draft total
              </p>

              <p className="mt-1 text-xl font-semibold text-slate-950">
                {formatCurrency(formatPaise(overallTotalInPaise))}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {formError && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
        >
          {formError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            router.push(
              purchaseOrder === null
                ? '/purchase-orders'
                : `/purchase-orders/${purchaseOrder.id}`,
            )
          }
          disabled={isSubmitting}
        >
          Cancel
        </Button>

        <Button type="submit" disabled={isSubmitting}>
          <Save aria-hidden="true" />

          {isSubmitting
            ? purchaseOrder === null
              ? 'Saving draft...'
              : 'Saving changes...'
            : purchaseOrder === null
              ? 'Save as draft'
              : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
