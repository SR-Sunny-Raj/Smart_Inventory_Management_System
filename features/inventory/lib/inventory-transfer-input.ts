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

export const inventoryTransferInputSchema = z
  .object({
    productId: z.string().uuid('Select a valid product.'),

    sourceWarehouseId: z.string().uuid('Select a valid source warehouse.'),

    destinationWarehouseId: z
      .string()
      .uuid('Select a valid destination warehouse.'),

    quantity: z
      .number()
      .int('Transfer quantity must be a whole number.')
      .min(1, 'Transfer at least 1 unit.')
      .max(MAX_STOCK_QUANTITY, 'Transfer quantity is too large.'),

    reference: optionalText(100),
    note: optionalText(500),
  })
  .refine((input) => input.sourceWarehouseId !== input.destinationWarehouseId, {
    message: 'Source and destination warehouses must be different.',
    path: ['destinationWarehouseId'],
  });

export type InventoryTransferInput = z.infer<
  typeof inventoryTransferInputSchema
>;
