import assert from 'node:assert/strict';
import test from 'node:test';
import { inventoryAdjustmentInputSchema } from '../features/inventory/lib/inventory-adjustment-input';
import { inventoryTransferInputSchema } from '../features/inventory/lib/inventory-transfer-input';

const productId = '10000000-0000-4000-8000-000000000001';
const sourceWarehouseId = '20000000-0000-4000-8000-000000000001';
const destinationWarehouseId = '20000000-0000-4000-8000-000000000002';

test('inventory set operations accept zero stock', () => {
  const result = inventoryAdjustmentInputSchema.safeParse({
    operation: 'set',
    warehouseId: sourceWarehouseId,
    productId,
    quantity: 0,
    reorderLevel: 10,
    reference: '  cycle-count  ',
    note: '',
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.reference, 'cycle-count');
    assert.equal(result.data.note, null);
  }
});

test('inventory removals require a positive whole-number quantity', () => {
  for (const quantity of [0, -1, 1.5]) {
    const result = inventoryAdjustmentInputSchema.safeParse({
      operation: 'remove',
      warehouseId: sourceWarehouseId,
      productId,
      quantity,
      reorderLevel: 10,
    });

    assert.equal(result.success, false);
  }
});

test('inventory adjustments reject negative reorder levels', () => {
  const result = inventoryAdjustmentInputSchema.safeParse({
    operation: 'add',
    warehouseId: sourceWarehouseId,
    productId,
    quantity: 1,
    reorderLevel: -1,
  });

  assert.equal(result.success, false);
});

test('inventory transfers require distinct warehouses', () => {
  const result = inventoryTransferInputSchema.safeParse({
    productId,
    sourceWarehouseId,
    destinationWarehouseId: sourceWarehouseId,
    quantity: 5,
  });

  assert.equal(result.success, false);

  if (!result.success) {
    assert.deepEqual(result.error.issues[0]?.path, [
      'destinationWarehouseId',
    ]);
  }
});

test('valid transfers preserve the requested quantity and normalize text', () => {
  const result = inventoryTransferInputSchema.safeParse({
    productId,
    sourceWarehouseId,
    destinationWarehouseId,
    quantity: 5,
    reference: '  TR-100  ',
    note: '  Rebalance stock  ',
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.quantity, 5);
    assert.equal(result.data.reference, 'TR-100');
    assert.equal(result.data.note, 'Rebalance stock');
  }
});
