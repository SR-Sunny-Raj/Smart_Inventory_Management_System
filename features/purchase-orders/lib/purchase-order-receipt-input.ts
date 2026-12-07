import { z } from 'zod';

const MAX_RECEIPT_ITEMS = 100;
const MAX_RECEIPT_QUANTITY = 2_147_483_647;

const receiptItemSchema = z.object({
  purchaseOrderItemId: z.string().uuid('Select a valid purchase order item.'),

  quantity: z
    .number()
    .int('Received quantity must be a whole number.')
    .min(1, 'Receive at least 1 unit.')
    .max(MAX_RECEIPT_QUANTITY, 'Received quantity is too large.'),
});

export const purchaseOrderReceiptInputSchema = z
  .object({
    warehouseId: z.string().uuid('Select a valid warehouse.'),

    items: z
      .array(receiptItemSchema)
      .min(1, 'Enter a received quantity for at least one product.')
      .max(
        MAX_RECEIPT_ITEMS,
        `A receipt cannot contain more than ${MAX_RECEIPT_ITEMS} line items.`,
      ),

    note: z
      .string()
      .trim()
      .max(500, 'Receipt note cannot exceed 500 characters.')
      .nullable()
      .optional()
      .transform((value) => value || null),
  })
  .superRefine((input, context) => {
    const firstIndexByItemId = new Map<string, number>();

    input.items.forEach((item, index) => {
      const firstIndex = firstIndexByItemId.get(item.purchaseOrderItemId);

      if (firstIndex !== undefined) {
        context.addIssue({
          code: 'custom',
          path: ['items', index, 'purchaseOrderItemId'],
          message:
            'Each purchase order item may appear only once in a receipt.',
        });

        return;
      }

      firstIndexByItemId.set(item.purchaseOrderItemId, index);
    });
  });

export type PurchaseOrderReceiptInput = z.infer<
  typeof purchaseOrderReceiptInputSchema
>;
