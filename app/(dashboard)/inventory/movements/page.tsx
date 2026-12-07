import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  History,
  Package,
  Warehouse,
} from 'lucide-react';
import {
  StockMovementType,
  type StockMovementType as StockMovementTypeValue,
} from '@/app/generated/prisma/enums';
import { MovementHistoryFilters } from '@/components/inventory/movement-history-filters';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  getInventoryMovements,
  type InventoryMovementItem,
} from '@/features/inventory/server/get-inventory-movements';
import {
  isInboundMovement,
  isStockMovementType,
  stockMovementLabels,
} from '@/features/inventory/lib/stock-movement';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';

export const instant = false;

type MovementHistoryPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    type?: string | string[];
    query?: string | string[];
  }>;
};

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function getSingleValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function parsePage(value: string): number {
  if (!/^\d+$/.test(value)) {
    return 1;
  }

  const page = Number(value);

  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

function getMovementStyle(type: StockMovementTypeValue): string {
  switch (type) {
    case StockMovementType.IN:
      return 'bg-emerald-50 text-emerald-700';

    case StockMovementType.ADJUSTMENT_IN:
      return 'bg-blue-50 text-blue-700';

    case StockMovementType.TRANSFER_IN:
      return 'bg-cyan-50 text-cyan-700';

    case StockMovementType.OUT:
      return 'bg-red-50 text-red-700';

    case StockMovementType.ADJUSTMENT_OUT:
      return 'bg-amber-50 text-amber-700';

    case StockMovementType.TRANSFER_OUT:
      return 'bg-violet-50 text-violet-700';
  }
}

function getMovementContext(movement: InventoryMovementItem): string {
  if (movement.type === StockMovementType.TRANSFER_IN) {
    return movement.counterpartWarehouse
      ? `From ${movement.counterpartWarehouse.name}`
      : 'Transferred from another warehouse';
  }

  if (movement.type === StockMovementType.TRANSFER_OUT) {
    return movement.counterpartWarehouse
      ? `To ${movement.counterpartWarehouse.name}`
      : 'Transferred to another warehouse';
  }

  if (movement.purchaseOrderNumber) {
    return `Purchase order ${movement.purchaseOrderNumber}`;
  }

  return movement.reference || 'Manual inventory movement';
}

function buildPageHref(
  page: number,
  query: string,
  type: StockMovementTypeValue | null,
): string {
  const params = new URLSearchParams();

  if (page > 1) {
    params.set('page', String(page));
  }

  if (query) {
    params.set('query', query);
  }

  if (type) {
    params.set('type', type);
  }

  const queryString = params.toString();

  return queryString
    ? `/inventory/movements?${queryString}`
    : '/inventory/movements';
}

export default async function MovementHistoryPage({
  searchParams,
}: MovementHistoryPageProps) {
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
            Movement history requires an active warehouse.
          </p>
        </div>
      </div>
    );
  }

  const resolvedSearchParams = await searchParams;

  const requestedPage = parsePage(getSingleValue(resolvedSearchParams.page));

  const requestedQuery = getSingleValue(resolvedSearchParams.query)
    .trim()
    .slice(0, 100);

  const requestedTypeValue = getSingleValue(resolvedSearchParams.type);

  const requestedType =
    requestedTypeValue && isStockMovementType(requestedTypeValue)
      ? requestedTypeValue
      : null;

  const history = await getInventoryMovements({
    warehouseId: selectedWarehouse.id,
    page: requestedPage,
    type: requestedType,
    query: requestedQuery,
  });

  const firstResult =
    history.pagination.totalCount === 0
      ? 0
      : (history.pagination.page - 1) * history.pagination.pageSize + 1;

  const lastResult = Math.min(
    history.pagination.page * history.pagination.pageSize,
    history.pagination.totalCount,
  );

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/inventory"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to inventory
          </Link>

          <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
            Movement history
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Audit inventory activity at {selectedWarehouse.name}.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Total movements
          </p>

          <p className="mt-1 text-xl font-semibold text-slate-950">
            {history.pagination.totalCount.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <Card className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Filter movements
          </CardTitle>

          <CardDescription>
            Search products, users, references, notes, and purchase-order
            numbers.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 sm:p-6">
          <MovementHistoryFilters
            key={`${history.filters.query}-${history.filters.type ?? 'ALL'}`}
            initialQuery={history.filters.query}
            initialType={history.filters.type}
          />
        </CardContent>
      </Card>

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Movement ledger
          </CardTitle>

          <CardDescription>
            Showing {firstResult.toLocaleString('en-IN')}–
            {lastResult.toLocaleString('en-IN')} of{' '}
            {history.pagination.totalCount.toLocaleString('en-IN')} movements.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          {history.movements.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <History className="size-6" aria-hidden="true" />
              </div>

              <h3 className="mt-4 text-base font-semibold text-slate-950">
                No movements found
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {history.filters.query || history.filters.type
                  ? 'Try changing or clearing the current filters.'
                  : 'Inventory adjustments, transfers, and receipts will appear here.'}
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:p-5 xl:hidden">
                {history.movements.map((movement) => {
                  const inbound = isInboundMovement(movement.type);
                  const context = getMovementContext(movement);

                  return (
                    <article
                      key={movement.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                          <Package className="size-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-slate-900">
                                {movement.product.name}
                              </h3>
                              <p className="mt-0.5 font-mono text-xs text-slate-500">
                                {movement.product.sku}
                              </p>
                            </div>
                            <p
                              className={`text-sm font-semibold ${
                                inbound
                                  ? 'text-emerald-700'
                                  : 'text-red-700'
                              }`}
                            >
                              {inbound ? '+' : '-'}
                              {movement.quantity.toLocaleString('en-IN')}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${getMovementStyle(
                            movement.type,
                          )}`}
                        >
                          {inbound ? (
                            <ArrowDown className="size-3" aria-hidden="true" />
                          ) : (
                            <ArrowUp className="size-3" aria-hidden="true" />
                          )}
                          {stockMovementLabels[movement.type]}
                        </span>
                        <time className="text-xs text-slate-500">
                          {dateTimeFormatter.format(
                            new Date(movement.createdAt),
                          )}
                        </time>
                      </div>

                      <div className="mt-3 rounded-lg bg-slate-50 p-3">
                        <p className="text-sm font-medium text-slate-700">
                          {context}
                        </p>
                        {movement.reference &&
                          movement.reference !== context && (
                            <p className="mt-1 text-xs text-slate-500">
                              Reference: {movement.reference}
                            </p>
                          )}
                        {movement.note && (
                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            {movement.note}
                          </p>
                        )}
                      </div>

                      <div className="mt-3">
                        <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Performed by
                        </p>
                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {movement.performedBy.name}
                        </p>
                        <p className="mt-0.5 break-all text-xs text-slate-500">
                          {movement.performedBy.email}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-275 border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-6"
                    >
                      Date and time
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Product
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Movement
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Quantity
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Details
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Performed by
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {history.movements.map((movement) => {
                    const inbound = isInboundMovement(movement.type);

                    return (
                      <tr
                        key={movement.id}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600 sm:px-6">
                          {dateTimeFormatter.format(
                            new Date(movement.createdAt),
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                              <Package className="size-4" aria-hidden="true" />
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-52 truncate text-sm font-semibold text-slate-900">
                                {movement.product.name}
                              </p>

                              <p className="mt-0.5 font-mono text-xs text-slate-500">
                                {movement.product.sku}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${getMovementStyle(
                              movement.type,
                            )}`}
                          >
                            {inbound ? (
                              <ArrowDown
                                className="size-3"
                                aria-hidden="true"
                              />
                            ) : (
                              <ArrowUp className="size-3" aria-hidden="true" />
                            )}

                            {stockMovementLabels[movement.type]}
                          </span>
                        </td>

                        <td
                          className={`whitespace-nowrap px-4 py-4 text-right text-sm font-semibold ${
                            inbound ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {inbound ? '+' : '-'}
                          {movement.quantity.toLocaleString('en-IN')}
                        </td>

                        <td className="max-w-80 px-4 py-4">
                          <p className="truncate text-sm font-medium text-slate-700">
                            {getMovementContext(movement)}
                          </p>

                          {movement.reference &&
                            movement.reference !==
                              getMovementContext(movement) && (
                              <p className="mt-0.5 truncate text-xs text-slate-500">
                                Reference: {movement.reference}
                              </p>
                            )}

                          {movement.note && (
                            <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-500">
                              {movement.note}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <p className="max-w-44 truncate text-sm font-medium text-slate-700">
                            {movement.performedBy.name}
                          </p>

                          <p className="mt-0.5 max-w-52 truncate text-xs text-slate-500">
                            {movement.performedBy.email}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </>
          )}

          {history.pagination.totalPages > 1 && (
            <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-sm text-slate-500">
                Page {history.pagination.page.toLocaleString('en-IN')} of{' '}
                {history.pagination.totalPages.toLocaleString('en-IN')}
              </p>

              <div className="flex items-center gap-2">
                {history.pagination.page > 1 ? (
                  <Link
                    href={buildPageHref(
                      history.pagination.page - 1,
                      history.filters.query,
                      history.filters.type,
                    )}
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                    })}
                  >
                    <ArrowLeft aria-hidden="true" />
                    Previous
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                      className: 'pointer-events-none opacity-50',
                    })}
                  >
                    <ArrowLeft aria-hidden="true" />
                    Previous
                  </span>
                )}

                {history.pagination.page < history.pagination.totalPages ? (
                  <Link
                    href={buildPageHref(
                      history.pagination.page + 1,
                      history.filters.query,
                      history.filters.type,
                    )}
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                    })}
                  >
                    Next
                    <ArrowRight aria-hidden="true" />
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                      className: 'pointer-events-none opacity-50',
                    })}
                  >
                    Next
                    <ArrowRight aria-hidden="true" />
                  </span>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
