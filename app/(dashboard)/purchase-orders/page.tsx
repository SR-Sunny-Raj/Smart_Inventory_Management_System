import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CircleCheckBig,
  ClipboardList,
  FilePenLine,
  PackageCheck,
  Plus,
  Warehouse,
} from 'lucide-react';
import type { PurchaseOrderStatus } from '@/app/generated/prisma/enums';
import { PurchaseOrderFilters } from '@/components/purchase-orders/purchase-order-filters';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  isPurchaseOrderStatus,
  purchaseOrderStatusLabels,
  purchaseOrderStatusStyles,
} from '@/features/purchase-orders/lib/purchase-order-status';
import { getPurchaseOrders } from '@/features/purchase-orders/server/get-purchase-orders';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';
import { formatCurrency } from '@/lib/format-currency';

export const instant = false;

type PurchaseOrdersPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    status?: string | string[];
    query?: string | string[];
  }>;
};

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
});

function getSingleValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function parsePage(value: string): number {
  if (!/^\d+$/.test(value)) {
    return 1;
  }

  const parsedPage = Number(value);

  return Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
}

function getReceiptProgress(
  orderedUnits: number,
  receivedUnits: number,
): number {
  if (orderedUnits <= 0) {
    return 0;
  }

  return Math.min(100, Math.round((receivedUnits / orderedUnits) * 100));
}

function buildPageHref(
  page: number,
  query: string,
  status: PurchaseOrderStatus | null,
): string {
  const params = new URLSearchParams();

  if (page > 1) {
    params.set('page', String(page));
  }

  if (query) {
    params.set('query', query);
  }

  if (status) {
    params.set('status', status);
  }

  const queryString = params.toString();

  return queryString ? `/purchase-orders?${queryString}` : '/purchase-orders';
}

export default async function PurchaseOrdersPage({
  searchParams,
}: PurchaseOrdersPageProps) {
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
            Purchase orders require an active warehouse before purchasing
            activity can be displayed.
          </p>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Ask an administrator to create or reactivate a warehouse.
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

  const requestedStatusValue = getSingleValue(resolvedSearchParams.status);

  const requestedStatus =
    requestedStatusValue && isPurchaseOrderStatus(requestedStatusValue)
      ? requestedStatusValue
      : null;

  const purchaseOrderData = await getPurchaseOrders({
    warehouseId: selectedWarehouse.id,
    page: requestedPage,
    status: requestedStatus,
    query: requestedQuery,
  });

  const { orders, summary, pagination, filters, permissions } =
    purchaseOrderData;

  const firstResult =
    pagination.totalCount === 0
      ? 0
      : (pagination.page - 1) * pagination.pageSize + 1;

  const lastResult = Math.min(
    pagination.page * pagination.pageSize,
    pagination.totalCount,
  );

  const summaryItems = [
    {
      title: 'Total orders',
      value: summary.totalOrderCount,
      description: `${summary.cancelledCount.toLocaleString('en-IN')} cancelled`,
      icon: ClipboardList,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
    {
      title: 'Draft orders',
      value: summary.draftCount,
      description: 'Editable orders being prepared',
      icon: FilePenLine,
      iconClassName: 'bg-slate-100 text-slate-700',
    },
    {
      title: 'Awaiting receipt',
      value: summary.awaitingReceiptCount,
      description: `${summary.partiallyReceivedCount.toLocaleString('en-IN')} partially received`,
      icon: PackageCheck,
      iconClassName: 'bg-amber-50 text-amber-700',
    },
    {
      title: 'Received',
      value: summary.receivedCount,
      description: 'Completed purchasing workflows',
      icon: CircleCheckBig,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <section
        aria-label="Purchase order summary"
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
                    {item.value.toLocaleString('en-IN')}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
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

      <Card className="mt-6 gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Filter purchase orders
          </CardTitle>

          <CardDescription>
            Search orders at {selectedWarehouse.name} by order number or
            supplier.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 sm:p-6">
          <PurchaseOrderFilters
            key={`${filters.query}-${filters.status ?? 'ALL'}`}
            initialQuery={filters.query}
            initialStatus={filters.status}
          />
        </CardContent>
      </Card>

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-950">
                Purchase orders at {selectedWarehouse.name}
              </CardTitle>

              <CardDescription className="mt-1">
                Showing {firstResult.toLocaleString('en-IN')}–
                {lastResult.toLocaleString('en-IN')} of{' '}
                {pagination.totalCount.toLocaleString('en-IN')} matching orders.
              </CardDescription>
            </div>

            {permissions.canCreate && (
              <Link
                href="/purchase-orders/new"
                className={buttonVariants({
                  size: 'lg',
                })}
              >
                <Plus aria-hidden="true" />
                New purchase order
              </Link>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {orders.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <ClipboardList className="size-6" aria-hidden="true" />
              </div>

              <h2 className="mt-4 text-base font-semibold text-slate-950">
                No purchase orders found
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {filters.query || filters.status
                  ? 'Try changing or clearing the current filters.'
                  : `No purchase orders have been created for ${selectedWarehouse.name}.`}
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:p-5 xl:hidden">
                {orders.map((order) => {
                  const receiptProgress = getReceiptProgress(
                    order.orderedUnits,
                    order.receivedUnits,
                  );

                  return (
                    <article
                      key={order.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <Link
                            href={`/purchase-orders/${order.id}`}
                            className="font-mono text-sm font-semibold text-slate-900 underline-offset-4 hover:text-blue-700 hover:underline"
                          >
                            {order.orderNumber}
                          </Link>
                          <p className="mt-1 text-xs text-slate-500">
                            Ordered{' '}
                            {dateFormatter.format(new Date(order.orderDate))}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            purchaseOrderStatusStyles[order.status]
                          }`}
                        >
                          {purchaseOrderStatusLabels[order.status]}
                        </span>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Supplier
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {order.supplier.name}
                        </p>
                        {!order.supplier.isActive && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            Supplier inactive
                          </p>
                        )}
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Order value
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-slate-900">
                            {formatCurrency(order.totalAmount)}
                          </dd>
                          <p className="mt-1 text-xs text-slate-500">
                            {order.itemCount.toLocaleString('en-IN')} line items
                          </p>
                        </div>
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Expected
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-700">
                            {order.expectedDate
                              ? dateFormatter.format(
                                  new Date(order.expectedDate),
                                )
                              : 'Not specified'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Created by
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-700">
                            {order.createdBy.name}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 rounded-lg bg-slate-50 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs font-medium text-slate-600">
                            Received {order.receivedUnits.toLocaleString('en-IN')}{' '}
                            / {order.orderedUnits.toLocaleString('en-IN')}
                          </p>
                          <p className="text-xs font-semibold text-slate-600">
                            {receiptProgress}%
                          </p>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${receiptProgress}%` }}
                          />
                        </div>
                      </div>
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
                      Order
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Supplier
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Status
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Order value
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Receipt progress
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Expected
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Created by
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => {
                    const receiptProgress = getReceiptProgress(
                      order.orderedUnits,
                      order.receivedUnits,
                    );

                    return (
                      <tr
                        key={order.id}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4 sm:px-6">
                          <Link
                            href={`/purchase-orders/${order.id}`}
                            className="font-mono text-sm font-semibold text-slate-900 underline-offset-4 transition-colors hover:text-blue-700 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                          >
                            {order.orderNumber}
                          </Link>

                          <p className="mt-1 text-xs text-slate-500">
                            Ordered{' '}
                            {dateFormatter.format(new Date(order.orderDate))}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="max-w-56 truncate text-sm font-semibold text-slate-800">
                            {order.supplier.name}
                          </p>

                          {!order.supplier.isActive && (
                            <p className="mt-1 text-xs font-medium text-red-600">
                              Supplier inactive
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              purchaseOrderStatusStyles[order.status]
                            }`}
                          >
                            {purchaseOrderStatusLabels[order.status]}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <p className="text-sm font-semibold text-slate-900">
                            {formatCurrency(order.totalAmount)}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {order.itemCount.toLocaleString('en-IN')}{' '}
                            {order.itemCount === 1 ? 'line item' : 'line items'}
                          </p>
                        </td>

                        <td className="min-w-48 px-4 py-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-medium text-slate-700">
                              {order.receivedUnits.toLocaleString('en-IN')} /{' '}
                              {order.orderedUnits.toLocaleString('en-IN')}
                            </p>

                            <p className="text-xs font-semibold text-slate-500">
                              {receiptProgress}%
                            </p>
                          </div>

                          <div
                            className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"
                            role="progressbar"
                            aria-label={`Receipt progress for ${order.orderNumber}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={receiptProgress}
                          >
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{
                                width: `${receiptProgress}%`,
                              }}
                            />
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          {order.expectedDate ? (
                            <p className="text-sm font-medium text-slate-700">
                              {dateFormatter.format(
                                new Date(order.expectedDate),
                              )}
                            </p>
                          ) : (
                            <p className="text-sm text-slate-500">
                              Not specified
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <p className="max-w-44 truncate text-sm font-medium text-slate-700">
                            {order.createdBy.name}
                          </p>

                          <p className="mt-0.5 max-w-52 truncate text-xs text-slate-500">
                            {order.createdBy.email}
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

          {pagination.totalPages > 1 && (
            <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-sm text-slate-500">
                Page {pagination.page.toLocaleString('en-IN')} of{' '}
                {pagination.totalPages.toLocaleString('en-IN')}
              </p>

              <div className="flex items-center gap-2">
                {pagination.page > 1 ? (
                  <Link
                    href={buildPageHref(
                      pagination.page - 1,
                      filters.query,
                      filters.status,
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

                {pagination.page < pagination.totalPages ? (
                  <Link
                    href={buildPageHref(
                      pagination.page + 1,
                      filters.query,
                      filters.status,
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
