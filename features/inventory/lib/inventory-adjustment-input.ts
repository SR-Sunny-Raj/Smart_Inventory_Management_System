import { z } from 'zod';

const MAX_STOCK_QUANTITY = 2_147_483_647;

function optionalText(maximumLength: number) {
  return z
    .string()
    .trim()
    .max(maximumLength)
    .nullable()
    .optional()
    .transform((value) => value || null);
}

const commonAdjustmentFields = {
  warehouseId: z.string().uuid('Select a valid warehouse.'),

  productId: z.string().uuid('Select a valid product.'),

  reorderLevel: z
    .number()
    .int('Reorder level must be a whole number.')
    .min(0, 'Reorder level cannot be negative.')
    .max(MAX_STOCK_QUANTITY, 'Reorder level is too large.'),

  reference: optionalText(100),
  note: optionalText(500),
};

export const inventoryAdjustmentInputSchema = z.discriminatedUnion(
  'operation',
  [
    z.object({
      ...commonAdjustmentFields,
      operation: z.literal('set'),
      quantity: z
        .number()
        .int('Counted quantity must be a whole number.')
        .min(0, 'Counted quantity cannot be negative.')
        .max(MAX_STOCK_QUANTITY, 'Counted quantity is too large.'),
    }),

    z.object({
      ...commonAdjustmentFields,
      operation: z.literal('add'),
      quantity: z
        .number()
        .int('Added quantity must be a whole number.')
        .min(1, 'Add at least 1 unit.')
        .max(MAX_STOCK_QUANTITY, 'Added quantity is too large.'),
    }),

    z.object({
      ...commonAdjustmentFields,
      operation: z.literal('remove'),
      quantity: z
        .number()
        .int('Removed quantity must be a whole number.')
        .min(1, 'Remove at least 1 unit.')
        .max(MAX_STOCK_QUANTITY, 'Removed quantity is too large.'),
    }),
  ],
);

export type InventoryAdjustmentInput = z.infer<
  typeof inventoryAdjustmentInputSchema
>;
