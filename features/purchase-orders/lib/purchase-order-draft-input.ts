import { z } from 'zod';

const MAX_ITEM_QUANTITY = 2_147_483_647;
const MAX_ORDER_ITEMS = 100;

const moneyPattern = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;

export function getIndiaDateOnly(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const parts = formatter.formatToParts(new Date());

  const year = parts.find((part) => part.type === 'year')?.value;

  const month = parts.find((part) => part.type === 'month')?.value;

  const day = parts.find((part) => part.type === 'day')?.value;

  if (!year || !month || !day) {
    throw new Error('Could not determine the current date in India.');
  }

  return `${year}-${month}-${day}`;
}

function isValidDateOnly(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const parsedDate = new Date(Date.UTC(year, month - 1, day));

  return (
    parsedDate.getUTCFullYear() === year &&
    parsedDate.getUTCMonth() === month - 1 &&
    parsedDate.getUTCDate() === day
  );
}

const expectedDateSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || isValidDateOnly(value), {
    message: 'Enter a valid expected delivery date.',
  })
  .refine(
    (value) =>
      value === '' || !isValidDateOnly(value) || value >= getIndiaDateOnly(),
    {
      message: 'Expected delivery date cannot be in the past.',
    },
  )
  .transform((value) => value || null);

const purchaseOrderItemInputSchema = z.object({
  productId: z.string().uuid('Select a valid product.'),

  quantity: z
    .number()
    .int('Quantity must be a whole number.')
    .min(1, 'Order at least 1 unit.')
    .max(MAX_ITEM_QUANTITY, 'Item quantity is too large.'),

  unitCost: z
    .string()
    .trim()
    .regex(
      moneyPattern,
      'Enter a valid unit cost with up to 10 whole digits and 2 decimal places.',
    )
    .refine((value) => Number(value) > 0, {
      message: 'Unit cost must be greater than ₹0.00.',
    }),
});

export const purchaseOrderDraftInputSchema = z
  .object({
    warehouseId: z.string().uuid('Select a valid warehouse.'),

    supplierId: z.string().uuid('Select a valid supplier.'),

    expectedDate: expectedDateSchema,

    notes: z
      .string()
      .trim()
      .max(1000, 'Order notes cannot exceed 1,000 characters.')
      .transform((value) => value || null),

    items: z
      .array(purchaseOrderItemInputSchema)
      .min(1, 'Add at least one product to the purchase order.')
      .max(
        MAX_ORDER_ITEMS,
        `A purchase order cannot contain more than ${MAX_ORDER_ITEMS} line items.`,
      ),
  })
  .superRefine((input, context) => {
    const firstIndexByProductId = new Map<string, number>();

    input.items.forEach((item, index) => {
      const firstIndex = firstIndexByProductId.get(item.productId);

      if (firstIndex !== undefined) {
        context.addIssue({
          code: 'custom',
          path: ['items', index, 'productId'],
          message: 'Each product may appear only once in a purchase order.',
        });

        return;
      }

      firstIndexByProductId.set(item.productId, index);
    });
  });

export type PurchaseOrderDraftInput = z.infer<
  typeof purchaseOrderDraftInputSchema
>;
