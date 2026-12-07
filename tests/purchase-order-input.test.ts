import assert from 'node:assert/strict';
import test from 'node:test';
import { purchaseOrderDraftInputSchema } from '../features/purchase-orders/lib/purchase-order-draft-input';
import { purchaseOrderReceiptInputSchema } from '../features/purchase-orders/lib/purchase-order-receipt-input';

const warehouseId = '20000000-0000-4000-8000-000000000001';
const supplierId = '30000000-0000-4000-8000-000000000001';
const firstProductId = '40000000-0000-4000-8000-000000000001';
const secondProductId = '40000000-0000-4000-8000-000000000002';
const firstOrderItemId = '50000000-0000-4000-8000-000000000001';

function createDraftInput() {
  return {
    warehouseId,
    supplierId,
    expectedDate: '2999-12-31',
    notes: '  ',
    items: [
      {
        productId: firstProductId,
        quantity: 4,
        unitCost: '1250.50',
      },
    ],
  };
}

test('valid draft input normalizes optional notes', () => {
  const result = purchaseOrderDraftInputSchema.safeParse(createDraftInput());

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.notes, null);
    assert.equal(result.data.expectedDate, '2999-12-31');
  }
});

test('purchase order drafts reject duplicate products', () => {
  const input = createDraftInput();

  input.items.push({
    productId: firstProductId,
    quantity: 2,
    unitCost: '100.00',
  });

  const result = purchaseOrderDraftInputSchema.safeParse(input);

  assert.equal(result.success, false);

  if (!result.success) {
    assert.equal(
      result.error.issues.some((issue) =>
        issue.message.includes('only once'),
      ),
      true,
    );
  }
});

test('purchase order drafts reject zero cost and past delivery dates', () => {
  const zeroCostInput = createDraftInput();
  zeroCostInput.items[0] = {
    productId: secondProductId,
    quantity: 1,
    unitCost: '0.00',
  };

  const pastDateInput = createDraftInput();
  pastDateInput.expectedDate = '2000-01-01';

  assert.equal(
    purchaseOrderDraftInputSchema.safeParse(zeroCostInput).success,
    false,
  );
  assert.equal(
    purchaseOrderDraftInputSchema.safeParse(pastDateInput).success,
    false,
  );
});

test('receipt input rejects duplicate order lines', () => {
  const result = purchaseOrderReceiptInputSchema.safeParse({
    warehouseId,
    items: [
      {
        purchaseOrderItemId: firstOrderItemId,
        quantity: 2,
      },
      {
        purchaseOrderItemId: firstOrderItemId,
        quantity: 1,
      },
    ],
    note: null,
  });

  assert.equal(result.success, false);

  if (!result.success) {
    assert.equal(
      result.error.issues.some((issue) =>
        issue.message.includes('only once'),
      ),
      true,
    );
  }
});

test('receipt quantities must be positive whole numbers', () => {
  for (const quantity of [0, -1, 1.5]) {
    const result = purchaseOrderReceiptInputSchema.safeParse({
      warehouseId,
      items: [
        {
          purchaseOrderItemId: firstOrderItemId,
          quantity,
        },
      ],
      note: '',
    });

    assert.equal(result.success, false);
  }
});

test('valid receipt input normalizes an empty note', () => {
  const result = purchaseOrderReceiptInputSchema.safeParse({
    warehouseId,
    items: [
      {
        purchaseOrderItemId: firstOrderItemId,
        quantity: 3,
      },
    ],
    note: '   ',
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.note, null);
  }
});
