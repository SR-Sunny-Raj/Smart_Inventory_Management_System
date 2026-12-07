import {
  Boxes,
  CircleDollarSign,
  Package,
  TriangleAlert,
  Warehouse,
  History,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  getWarehouseInventory,
  type WarehouseInventoryItem,
} from '@/features/inventory/server/get-warehouse-inventory';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';
import { formatCurrency } from '@/lib/format-currency';
import { InventoryAdjustmentDialog } from '@/components/inventory/inventory-adjustment-dialog';
import { InventoryTransferDialog } from '@/components/inventory/inventory-transfer-dialog';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

export const instant = false;

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
});

type StockPresentation = {
  label: string;
  description: string;
  className: string;
};

function getStockPresentation(item: WarehouseInventoryItem): StockPresentation {
  if (!item.stock) {
    return {
      label: 'Not initialized',
      description: 'No warehouse stock record',
      className: 'bg-slate-100 text-slate-600',
    };
  }

  if (item.stock.quantity === 0) {
    return {
      label: 'Out of stock',
      description: 'No units available',
      className: 'bg-red-50 text-red-700',
    };
  }

  if (item.stock.quantity <= item.stock.reorderLevel) {
    return {
      label: 'Low stock',
      description: 'At or below reorder level',
      className: 'bg-amber-50 text-amber-700',
    };
  }

  return {
    label: 'Healthy',
    description: 'Above reorder level',
    className: 'bg-emerald-50 text-emerald-700',
  };
}

export default async function InventoryPage() {
  const warehouseContext = await getWarehouseContext();

  const selectedWarehouse = warehouseContext.selectedWarehouse;

  if (!selectedWarehouse) {
    return (
      <div className="mx-auto flex min-h-112 w-full max-w-7xl items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Warehouse className="size-7" aria-hidden="true" />
          </div>

          <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
            No active warehouse
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Inventory records require an active warehouse before stock
            quantities can be displayed.
          </p>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Ask an administrator to create or reactivate a warehouse.
          </p>
        </div>
      </div>
    );
  }

  const inventory = await getWarehouseInventory(selectedWarehouse.id);

  const attentionCount =
    inventory.summary.lowStockCount + inventory.summary.outOfStockCount;

  const summaryItems = [
    {
      title: 'Stocked products',
      value: inventory.summary.stockedProductCount,
      description: `${inventory.summary.visibleProductCount.toLocaleString()} visible catalog products`,
      icon: Package,
      iconClassName: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Total units',
      value: inventory.summary.totalUnits,
      description: `Physical units at ${selectedWarehouse.name}`,
      icon: Boxes,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Inventory value',
      value: formatCurrency(inventory.summary.inventoryValue),
      description: 'Based on current product unit costs',
      icon: CircleDollarSign,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
    {
      title: 'Needs attention',
      value: attentionCount,
      description: `${inventory.summary.lowStockCount.toLocaleString()} low, ${inventory.summary.outOfStockCount.toLocaleString()} out`,
      icon: TriangleAlert,
      iconClassName: 'bg-amber-50 text-amber-700',
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <section
        aria-label="Warehouse inventory summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryItems.map((item) => {
          const Icon = item.icon;

          return (
            <Card
              key={item.title}
              className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm"
            >
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-500">
                    {item.title}
                  </p>

                  <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                    {typeof item.value === 'number'
                      ? item.value.toLocaleString('en-IN')
                      : item.value}
                  </p>

                  <p className="mt-1 truncate text-xs leading-5 text-slate-500">
                    {item.description}
                  </p>
                </div>

                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.iconClassName}`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-950">
                Inventory at {selectedWarehouse.name}
              </CardTitle>

              <CardDescription className="mt-1">
                Review product quantities, reorder levels, value, and stock
                health for the selected warehouse.
              </CardDescription>
            </div>

            <Link
              href="/inventory/movements"
              className={buttonVariants({
                variant: 'outline',
              })}
            >
              <History aria-hidden="true" />
              Movement history
            </Link>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {inventory.items.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <Package className="size-6" aria-hidden="true" />
              </div>

              <h2 className="mt-4 text-base font-semibold text-slate-950">
                No products available
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Add active products to the catalog before initializing warehouse
                inventory.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:p-5 xl:hidden">
                {inventory.items.map((item) => {
                  const stockPresentation = getStockPresentation(item);

                  return (
                    <article
                      key={item.product.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                          <Package className="size-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-slate-900">
                                {item.product.name}
                              </h3>
                              <p className="mt-0.5 font-mono text-xs text-slate-500">
                                {item.product.sku}
                              </p>
                            </div>
                            {!item.product.isActive && (
                              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                                Inactive
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Category
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {item.product.category.name}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Quantity
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-slate-900">
                            {item.stock
                              ? item.stock.quantity.toLocaleString('en-IN')
                              : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Reorder level
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {item.stock
                              ? item.stock.reorderLevel.toLocaleString('en-IN')
                              : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Stock health
                          </dt>
                          <dd className="mt-1">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${stockPresentation.className}`}
                            >
                              {stockPresentation.label}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Stock value
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-slate-900">
                            {item.stock
                              ? formatCurrency(item.stock.stockValue)
                              : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            History
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {item.stock
                              ? `${item.stock.movementCount.toLocaleString('en-IN')} movements`
                              : 'No history'}
                          </dd>
                        </div>
                      </dl>

                      {(inventory.permissions.canAdjust ||
                        inventory.permissions.canTransfer) && (
                        <div className="mt-4 flex flex-wrap justify-end gap-1 border-t border-slate-100 pt-3">
                          {inventory.permissions.canAdjust && (
                            <InventoryAdjustmentDialog
                              warehouse={selectedWarehouse}
                              item={item}
                            />
                          )}
                          {inventory.permissions.canTransfer && (
                            <InventoryTransferDialog
                              sourceWarehouse={selectedWarehouse}
                              warehouses={warehouseContext.warehouses}
                              item={item}
                            />
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-300 border-collapse text-left">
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
                      Category
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Quantity
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Reorder level
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Stock health
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Stock value
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      History
                    </th>
                    {(inventory.permissions.canAdjust ||
                      inventory.permissions.canTransfer) && (
                      <th
                        scope="col"
                        className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {inventory.items.map((item) => {
                    const stockPresentation = getStockPresentation(item);

                    return (
                      <tr
                        key={item.product.id}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                              <Package className="size-5" aria-hidden="true" />
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="max-w-56 truncate text-sm font-semibold text-slate-900">
                                  {item.product.name}
                                </p>

                                {!item.product.isActive && (
                                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                                    Inactive
                                  </span>
                                )}
                              </div>

                              <p className="mt-0.5 font-mono text-xs text-slate-500">
                                {item.product.sku}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                            {item.product.category.name}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-slate-900">
                          {item.stock
                            ? item.stock.quantity.toLocaleString('en-IN')
                            : '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right text-sm text-slate-700">
                          {item.stock
                            ? item.stock.reorderLevel.toLocaleString('en-IN')
                            : '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${stockPresentation.className}`}
                          >
                            {stockPresentation.label}
                          </span>

                          <p className="mt-1 text-xs text-slate-500">
                            {stockPresentation.description}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-medium text-slate-800">
                          {item.stock
                            ? formatCurrency(item.stock.stockValue)
                            : '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          {item.stock ? (
                            <>
                              <p className="text-sm font-medium text-slate-700">
                                {item.stock.movementCount.toLocaleString(
                                  'en-IN',
                                )}{' '}
                                {item.stock.movementCount === 1
                                  ? 'movement'
                                  : 'movements'}
                              </p>

                              <p className="mt-0.5 text-xs text-slate-500">
                                Updated{' '}
                                {dateFormatter.format(
                                  new Date(item.stock.updatedAt),
                                )}
                              </p>
                            </>
                          ) : (
                            <p className="text-sm text-slate-500">No history</p>
                          )}
                        </td>

                        {(inventory.permissions.canAdjust ||
                          inventory.permissions.canTransfer) && (
                          <td className="whitespace-nowrap px-4 py-4">
                            <div className="flex items-center justify-end gap-1">
                              {inventory.permissions.canAdjust && (
                                <InventoryAdjustmentDialog
                                  warehouse={selectedWarehouse}
                                  item={item}
                                />
                              )}

                              {inventory.permissions.canTransfer && (
                                <InventoryTransferDialog
                                  sourceWarehouse={selectedWarehouse}
                                  warehouses={warehouseContext.warehouses}
                                  item={item}
                                />
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
