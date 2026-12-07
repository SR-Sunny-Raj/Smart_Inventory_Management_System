import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test, { after, before } from 'node:test';
import bcrypt from 'bcryptjs';
import type { PrismaClient } from '../../app/generated/prisma/client';
import {
  PurchaseOrderStatus,
  StockMovementType,
  UserRole,
} from '../../app/generated/prisma/enums';
import {
  createIntegrationTestDatabase,
  type IntegrationTestDatabase,
} from './test-database';

type AdjustWarehouseInventory = typeof import('../../features/inventory/server/adjust-warehouse-inventory').adjustWarehouseInventory;
type TransferWarehouseInventory = typeof import('../../features/inventory/server/transfer-warehouse-inventory').transferWarehouseInventory;
type ReceivePurchaseOrder = typeof import('../../features/purchase-orders/server/receive-purchase-order').receivePurchaseOrder;
type UpdateUserAccess = typeof import('../../features/users/server/update-user-access').updateUserAccess;
type UpdateWarehouseStatus = typeof import('../../features/warehouses/server/update-warehouse-status').updateWarehouseStatus;
type ResetAccountPassword = typeof import('../../features/auth/server/reset-account-password').resetAccountPassword;
type HashPasswordResetToken = typeof import('../../features/auth/server/password-reset-token').hashPasswordResetToken;

let database: IntegrationTestDatabase;
let prisma: PrismaClient;
let adjustWarehouseInventory: AdjustWarehouseInventory;
let transferWarehouseInventory: TransferWarehouseInventory;
let receivePurchaseOrder: ReceivePurchaseOrder;
let updateUserAccess: UpdateUserAccess;
let updateWarehouseStatus: UpdateWarehouseStatus;
let resetAccountPassword: ResetAccountPassword;
let hashPasswordResetToken: HashPasswordResetToken;

before(async () => {
  database = await createIntegrationTestDatabase();
  process.env.DATABASE_URL = database.connectionString;

  ({ prisma } = await import('../../lib/prisma'));
  ({ adjustWarehouseInventory } = await import(
    '../../features/inventory/server/adjust-warehouse-inventory'
  ));
  ({ transferWarehouseInventory } = await import(
    '../../features/inventory/server/transfer-warehouse-inventory'
  ));
  ({ receivePurchaseOrder } = await import(
    '../../features/purchase-orders/server/receive-purchase-order'
  ));
  ({ updateUserAccess } = await import(
    '../../features/users/server/update-user-access'
  ));
  ({ updateWarehouseStatus } = await import(
    '../../features/warehouses/server/update-warehouse-status'
  ));
  ({ resetAccountPassword } = await import(
    '../../features/auth/server/reset-account-password'
  ));
  ({ hashPasswordResetToken } = await import(
    '../../features/auth/server/password-reset-token'
  ));
});

after(async () => {
  await prisma?.$disconnect();
  await database?.dispose();
});

async function createInventoryFixture(options?: {
  sourceQuantity?: number;
  destinationQuantity?: number;
}) {
  const suffix = randomUUID();

  const actor = await prisma.user.create({
    data: {
      name: 'Integration Manager',
      email: `manager-${suffix}@integration.test`,
      role: UserRole.MANAGER,
      emailVerifiedAt: new Date(),
    },
  });

  const category = await prisma.category.create({
    data: {
      name: `Integration Category ${suffix}`,
    },
  });

  const product = await prisma.product.create({
    data: {
      name: 'Integration Product',
      sku: `INT-${suffix}`,
      unitCost: '125.00',
      categoryId: category.id,
    },
  });

  const [sourceWarehouse, destinationWarehouse] = await Promise.all([
    prisma.warehouse.create({
      data: {
        name: `Source Warehouse ${suffix}`,
        code: `SRC-${suffix}`,
      },
    }),
    prisma.warehouse.create({
      data: {
        name: `Destination Warehouse ${suffix}`,
        code: `DST-${suffix}`,
      },
    }),
  ]);

  const [sourceStock, destinationStock] = await Promise.all([
    prisma.inventoryStock.create({
      data: {
        productId: product.id,
        warehouseId: sourceWarehouse.id,
        quantity: options?.sourceQuantity ?? 10,
        reorderLevel: 3,
      },
    }),
    prisma.inventoryStock.create({
      data: {
        productId: product.id,
        warehouseId: destinationWarehouse.id,
        quantity: options?.destinationQuantity ?? 4,
        reorderLevel: 2,
      },
    }),
  ]);

  return {
    actor,
    product,
    sourceWarehouse,
    destinationWarehouse,
    sourceStock,
    destinationStock,
  };
}

async function createOrderedPurchaseOrder(quantity: number) {
  const fixture = await createInventoryFixture({
    sourceQuantity: 0,
    destinationQuantity: 0,
  });
  const suffix = randomUUID();

  const supplier = await prisma.supplier.create({
    data: {
      name: `Integration Supplier ${suffix}`,
    },
  });

  const purchaseOrder = await prisma.purchaseOrder.create({
    data: {
      orderNumber: `INT-PO-${suffix}`,
      supplierId: supplier.id,
      warehouseId: fixture.sourceWarehouse.id,
      createdById: fixture.actor.id,
      status: PurchaseOrderStatus.ORDERED,
      items: {
        create: {
          productId: fixture.product.id,
          quantity,
          unitCost: '125.00',
        },
      },
    },
    include: {
      items: true,
    },
  });

  return {
    ...fixture,
    purchaseOrder,
    purchaseOrderItem: purchaseOrder.items[0],
  };
}

test('inventory adjustment rejects negative stock without writing a movement', async () => {
  const fixture = await createInventoryFixture({ sourceQuantity: 5 });

  const result = await adjustWarehouseInventory(fixture.actor.id, {
    warehouseId: fixture.sourceWarehouse.id,
    productId: fixture.product.id,
    operation: 'remove',
    quantity: 6,
    reorderLevel: fixture.sourceStock.reorderLevel,
    reference: null,
    note: null,
  });

  assert.equal(result.success, false);

  if (!result.success) {
    assert.equal(result.code, 'insufficient-stock');
  }

  const [stock, movementCount] = await Promise.all([
    prisma.inventoryStock.findUniqueOrThrow({
      where: { id: fixture.sourceStock.id },
    }),
    prisma.stockMovement.count({
      where: { inventoryStockId: fixture.sourceStock.id },
    }),
  ]);

  assert.equal(stock.quantity, 5);
  assert.equal(movementCount, 0);
});

test('warehouse transfer conserves inventory and creates paired movements', async () => {
  const fixture = await createInventoryFixture({
    sourceQuantity: 10,
    destinationQuantity: 4,
  });

  const result = await transferWarehouseInventory(fixture.actor.id, {
    productId: fixture.product.id,
    sourceWarehouseId: fixture.sourceWarehouse.id,
    destinationWarehouseId: fixture.destinationWarehouse.id,
    quantity: 3,
    reference: 'INT-TRANSFER',
    note: null,
  });

  assert.equal(result.success, true);

  if (!result.success) {
    return;
  }

  assert.equal(result.sourceStock.quantity, 7);
  assert.equal(result.destinationStock.quantity, 7);
  assert.equal(
    result.sourceStock.quantity + result.destinationStock.quantity,
    14,
  );

  const movements = await prisma.stockMovement.findMany({
    where: {
      transferGroupId: result.transferGroupId,
    },
    orderBy: {
      type: 'asc',
    },
  });

  assert.equal(movements.length, 2);
  assert.deepEqual(
    new Set(movements.map((movement) => movement.type)),
    new Set([
      StockMovementType.TRANSFER_IN,
      StockMovementType.TRANSFER_OUT,
    ]),
  );
  assert.equal(
    movements.every((movement) => movement.quantity === 3),
    true,
  );
});

test('purchase order receiving rejects over-receipt atomically', async () => {
  const fixture = await createOrderedPurchaseOrder(5);

  const result = await receivePurchaseOrder(
    fixture.actor.id,
    fixture.purchaseOrder.id,
    {
      warehouseId: fixture.sourceWarehouse.id,
      items: [
        {
          purchaseOrderItemId: fixture.purchaseOrderItem.id,
          quantity: 6,
        },
      ],
      note: null,
    },
  );

  assert.equal(result.success, false);

  if (!result.success) {
    assert.equal(result.code, 'over-receipt');
  }

  const [orderItem, stock, movementCount] = await Promise.all([
    prisma.purchaseOrderItem.findUniqueOrThrow({
      where: { id: fixture.purchaseOrderItem.id },
    }),
    prisma.inventoryStock.findUniqueOrThrow({
      where: { id: fixture.sourceStock.id },
    }),
    prisma.stockMovement.count({
      where: { purchaseOrderItemId: fixture.purchaseOrderItem.id },
    }),
  ]);

  assert.equal(orderItem.quantityReceived, 0);
  assert.equal(stock.quantity, 0);
  assert.equal(movementCount, 0);
});

test('partial and final receipts transition the order and stock together', async () => {
  const fixture = await createOrderedPurchaseOrder(5);
  const receiptInput = {
    warehouseId: fixture.sourceWarehouse.id,
    items: [
      {
        purchaseOrderItemId: fixture.purchaseOrderItem.id,
        quantity: 2,
      },
    ],
    note: 'First delivery',
  };

  const partialResult = await receivePurchaseOrder(
    fixture.actor.id,
    fixture.purchaseOrder.id,
    receiptInput,
  );

  assert.equal(partialResult.success, true);

  if (partialResult.success) {
    assert.equal(
      partialResult.purchaseOrder.status,
      PurchaseOrderStatus.PARTIALLY_RECEIVED,
    );
    assert.equal(partialResult.purchaseOrder.totalRemaining, 3);
    assert.equal(partialResult.purchaseOrder.receivedAt, null);
  }

  const finalResult = await receivePurchaseOrder(
    fixture.actor.id,
    fixture.purchaseOrder.id,
    {
      ...receiptInput,
      items: [
        {
          purchaseOrderItemId: fixture.purchaseOrderItem.id,
          quantity: 3,
        },
      ],
      note: 'Final delivery',
    },
  );

  assert.equal(finalResult.success, true);

  if (finalResult.success) {
    assert.equal(
      finalResult.purchaseOrder.status,
      PurchaseOrderStatus.RECEIVED,
    );
    assert.equal(finalResult.purchaseOrder.totalRemaining, 0);
    assert.notEqual(finalResult.purchaseOrder.receivedAt, null);
  }

  const [purchaseOrder, orderItem, stock, movements] = await Promise.all([
    prisma.purchaseOrder.findUniqueOrThrow({
      where: { id: fixture.purchaseOrder.id },
    }),
    prisma.purchaseOrderItem.findUniqueOrThrow({
      where: { id: fixture.purchaseOrderItem.id },
    }),
    prisma.inventoryStock.findUniqueOrThrow({
      where: { id: fixture.sourceStock.id },
    }),
    prisma.stockMovement.findMany({
      where: { purchaseOrderItemId: fixture.purchaseOrderItem.id },
    }),
  ]);

  assert.equal(purchaseOrder.status, PurchaseOrderStatus.RECEIVED);
  assert.notEqual(purchaseOrder.receivedAt, null);
  assert.equal(orderItem.quantityReceived, 5);
  assert.equal(stock.quantity, 5);
  assert.deepEqual(
    movements.map((movement) => movement.quantity).sort((a, b) => a - b),
    [2, 3],
  );
});

test('concurrent full receipts cannot add the same inventory twice', async () => {
  const fixture = await createOrderedPurchaseOrder(5);
  const input = {
    warehouseId: fixture.sourceWarehouse.id,
    items: [
      {
        purchaseOrderItemId: fixture.purchaseOrderItem.id,
        quantity: 5,
      },
    ],
    note: null,
  };

  const results = await Promise.all([
    receivePurchaseOrder(fixture.actor.id, fixture.purchaseOrder.id, input),
    receivePurchaseOrder(fixture.actor.id, fixture.purchaseOrder.id, input),
  ]);

  assert.equal(results.filter((result) => result.success).length, 1);
  assert.equal(results.filter((result) => !result.success).length, 1);

  const failedResult = results.find((result) => !result.success);

  assert.notEqual(failedResult, undefined);

  if (failedResult && !failedResult.success) {
    assert.equal(
      ['concurrent-update', 'order-not-receivable'].includes(failedResult.code),
      true,
    );
  }

  const [orderItem, stock, movementCount] = await Promise.all([
    prisma.purchaseOrderItem.findUniqueOrThrow({
      where: { id: fixture.purchaseOrderItem.id },
    }),
    prisma.inventoryStock.findUniqueOrThrow({
      where: { id: fixture.sourceStock.id },
    }),
    prisma.stockMovement.count({
      where: { purchaseOrderItemId: fixture.purchaseOrderItem.id },
    }),
  ]);

  assert.equal(orderItem.quantityReceived, 5);
  assert.equal(stock.quantity, 5);
  assert.equal(movementCount, 1);
});

test('the final active administrator cannot be deactivated', async () => {
  await prisma.user.updateMany({
    where: {
      role: UserRole.ADMIN,
    },
    data: {
      isActive: false,
    },
  });

  const suffix = randomUUID();
  const [actor, administrator] = await Promise.all([
    prisma.user.create({
      data: {
        name: 'Access Manager',
        email: `access-manager-${suffix}@integration.test`,
        role: UserRole.MANAGER,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Final Administrator',
        email: `final-admin-${suffix}@integration.test`,
        role: UserRole.ADMIN,
      },
    }),
  ]);

  const result = await updateUserAccess(actor.id, administrator.id, {
    operation: 'set-active',
    isActive: false,
  });

  assert.equal(result.success, false);

  if (!result.success) {
    assert.equal(result.code, 'last-active-admin');
  }

  const unchangedAdministrator = await prisma.user.findUniqueOrThrow({
    where: { id: administrator.id },
  });

  assert.equal(unchangedAdministrator.isActive, true);
});

test('the final active warehouse cannot be deactivated', async () => {
  await prisma.warehouse.updateMany({
    data: {
      isActive: false,
    },
  });

  const warehouse = await prisma.warehouse.create({
    data: {
      name: 'Final Active Warehouse',
      code: `FINAL-${randomUUID()}`,
    },
  });

  const result = await updateWarehouseStatus(warehouse.id, false);

  assert.equal(result.success, false);

  if (!result.success) {
    assert.equal(result.code, 'last-active-warehouse');
  }

  const unchangedWarehouse = await prisma.warehouse.findUniqueOrThrow({
    where: { id: warehouse.id },
  });

  assert.equal(unchangedWarehouse.isActive, true);
});

test('password reset tokens expire, are single-use, and revoke sessions', async () => {
  const suffix = randomUUID();
  const originalPassword = 'Original@12345';
  const newPassword = 'Updated@12345';
  const user = await prisma.user.create({
    data: {
      name: 'Password Reset User',
      email: `password-reset-${suffix}@integration.test`,
      passwordHash: await bcrypt.hash(originalPassword, 4),
      emailVerifiedAt: new Date(),
    },
  });

  const expiredToken = `expired-${randomUUID()}`;

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashPasswordResetToken(expiredToken),
      expiresAt: new Date(Date.now() - 60_000),
    },
  });

  const expiredResult = await resetAccountPassword({
    token: expiredToken,
    newPassword,
    confirmPassword: newPassword,
  });

  assert.equal(expiredResult.success, false);

  if (!expiredResult.success) {
    assert.equal(expiredResult.code, 'expired-token');
  }

  const validToken = `valid-${randomUUID()}`;

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashPasswordResetToken(validToken),
      expiresAt: new Date(Date.now() + 60_000),
    },
  });

  const resetResult = await resetAccountPassword({
    token: validToken,
    newPassword,
    confirmPassword: newPassword,
  });

  assert.equal(resetResult.success, true);

  const reusedResult = await resetAccountPassword({
    token: validToken,
    newPassword: 'Another@12345',
    confirmPassword: 'Another@12345',
  });

  assert.equal(reusedResult.success, false);

  if (!reusedResult.success) {
    assert.equal(reusedResult.code, 'invalid-token');
  }

  const updatedUser = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
  });

  assert.equal(updatedUser.sessionVersion, 1);
  assert.equal(
    await bcrypt.compare(newPassword, updatedUser.passwordHash ?? ''),
    true,
  );
  assert.equal(
    await bcrypt.compare(originalPassword, updatedUser.passwordHash ?? ''),
    false,
  );
});
