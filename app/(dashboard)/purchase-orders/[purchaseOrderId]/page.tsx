import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  Mail,
  MapPin,
  Package,
  PencilLine,
  Phone,
  Truck,
  UserRound,
  Warehouse,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  purchaseOrderStatusDescriptions,
  purchaseOrderStatusLabels,
  purchaseOrderStatusStyles,
} from '@/features/purchase-orders/lib/purchase-order-status';
import { getPurchaseOrderDetails } from '@/features/purchase-orders/server/get-purchase-order-details';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';
import { formatCurrency } from '@/lib/format-currency';
import { PurchaseOrderSubmitControl } from '@/components/purchase-orders/purchase-order-submit-control';
import { PurchaseOrderCancelControl } from '@/components/purchase-orders/purchase-order-cancel-control';
import { PurchaseOrderReceiveDialog } from '@/components/purchase-orders/purchase-order-receive-dialog';

export const instant = false;

type PurchaseOrderDetailsPageProps = {
  params: Promise<{
    purchaseOrderId: string;
  }>;
};

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeZone: 'Asia/Kolkata',
});

const expectedDateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
});

function getSupplierLocation(
  address: string | null,
  city: string | null,
): string {
  return [address, city].filter(Boolean).join(', ');
}

export default async function PurchaseOrderDetailsPage({
  params,
}: PurchaseOrderDetailsPageProps) {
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
            Purchase Order details require an active warehouse.
          </p>
        </div>
      </div>
    );
  }

  const { purchaseOrderId } = await params;

  const purchaseOrder = await getPurchaseOrderDetails(
    purchaseOrderId,
    selectedWarehouse.id,
  );

  if (!purchaseOrder) {
    return (
      <div className="mx-auto flex min-h-112 w-full max-w-7xl items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <ClipboardList className="size-7" aria-hidden="true" />
          </div>

          <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
            Purchase Order unavailable
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            This order does not exist or does not belong to{' '}
            {selectedWarehouse.name}.
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            If the order belongs to another warehouse, switch warehouses from
            the application header.
          </p>

          <Link
            href="/purchase-orders"
            className={buttonVariants({
              className: 'mt-6',
            })}
          >
            <ArrowLeft aria-hidden="true" />
            Back to purchase orders
          </Link>
        </div>
      </div>
    );
  }

  const supplierLocation = getSupplierLocation(
    purchaseOrder.supplier.address,
    purchaseOrder.supplier.city,
  );

  const summaryItems = [
    {
      title: 'Ordered value',
      value: formatCurrency(purchaseOrder.totals.orderedValue),
      description: `${purchaseOrder.totals.itemCount.toLocaleString('en-IN')} ${
        purchaseOrder.totals.itemCount === 1 ? 'line item' : 'line items'
      }`,
      icon: CircleDollarSign,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
    {
      title: 'Received value',
      value: formatCurrency(purchaseOrder.totals.receivedValue),
      description: `${purchaseOrder.totals.receiptProgress}% of ordered units received`,
      icon: Package,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Ordered units',
      value: purchaseOrder.totals.orderedUnits.toLocaleString('en-IN'),
      description: 'Total units across all items',
      icon: ClipboardList,
      iconClassName: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Remaining units',
      value: purchaseOrder.totals.remainingUnits.toLocaleString('en-IN'),
      description: `${purchaseOrder.totals.receivedUnits.toLocaleString('en-IN')} units already received`,
      icon: Warehouse,
      iconClassName: 'bg-amber-50 text-amber-700',
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href="/purchase-orders"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to purchase orders
          </Link>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <h2 className="font-mono text-2xl font-semibold tracking-tight text-slate-950">
              {purchaseOrder.orderNumber}
            </h2>

            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                purchaseOrderStatusStyles[purchaseOrder.status]
              }`}
            >
              {purchaseOrderStatusLabels[purchaseOrder.status]}
            </span>
          </div>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            {purchaseOrderStatusDescriptions[purchaseOrder.status]}
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start lg:flex-col lg:items-end">
          {(purchaseOrder.permissions.canEdit ||
            purchaseOrder.permissions.canSubmit ||
            purchaseOrder.permissions.canCancel ||
            purchaseOrder.permissions.canReceive) && (
            <div className="flex flex-col gap-2 sm:flex-row">
              {purchaseOrder.permissions.canEdit && (
                <Link
                  href={`/purchase-orders/${purchaseOrder.id}/edit`}
                  className={buttonVariants({
                    variant: 'outline',
                    size: 'lg',
                  })}
                >
                  <PencilLine aria-hidden="true" />
                  Edit Draft
                </Link>
              )}

              {purchaseOrder.permissions.canSubmit && (
                <PurchaseOrderSubmitControl
                  purchaseOrder={{
                    id: purchaseOrder.id,
                    orderNumber: purchaseOrder.orderNumber,
                    warehouseId: purchaseOrder.warehouse.id,
                    supplierName: purchaseOrder.supplier.name,
                    itemCount: purchaseOrder.totals.itemCount,
                    totalAmount: purchaseOrder.totals.orderedValue,
                  }}
                />
              )}

              {purchaseOrder.permissions.canReceive && (
                <PurchaseOrderReceiveDialog
                  purchaseOrder={{
                    id: purchaseOrder.id,
                    orderNumber: purchaseOrder.orderNumber,
                    warehouse: {
                      id: purchaseOrder.warehouse.id,
                      name: purchaseOrder.warehouse.name,
                    },
                    items: purchaseOrder.items.map((item) => ({
                      id: item.id,
                      product: {
                        name: item.product.name,
                        sku: item.product.sku,
                        isActive: item.product.isActive,
                      },
                      quantity: item.quantity,
                      quantityReceived: item.quantityReceived,
                      quantityRemaining: item.quantityRemaining,
                    })),
                  }}
                />
              )}
              {purchaseOrder.permissions.canCancel && (
                <PurchaseOrderCancelControl
                  purchaseOrder={{
                    id: purchaseOrder.id,
                    orderNumber: purchaseOrder.orderNumber,
                    warehouseId: purchaseOrder.warehouse.id,
                    status:
                      purchaseOrder.status === 'DRAFT' ? 'DRAFT' : 'ORDERED',
                    supplierName: purchaseOrder.supplier.name,
                  }}
                />
              )}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Receipt progress
            </p>

            <div className="mt-2 flex items-center justify-between gap-6">
              <p className="text-xl font-semibold text-slate-950">
                {purchaseOrder.totals.receiptProgress}%
              </p>

              <p className="text-sm text-slate-500">
                {purchaseOrder.totals.receivedUnits.toLocaleString('en-IN')} /{' '}
                {purchaseOrder.totals.orderedUnits.toLocaleString('en-IN')}
              </p>
            </div>

            <div
              className="mt-3 h-2 w-56 max-w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label={`Receipt progress for ${purchaseOrder.orderNumber}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={purchaseOrder.totals.receiptProgress}
            >
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{
                  width: `${purchaseOrder.totals.receiptProgress}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {(!purchaseOrder.supplier.isActive ||
        !purchaseOrder.warehouse.isActive) && (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          {!purchaseOrder.supplier.isActive && !purchaseOrder.warehouse.isActive
            ? 'The supplier and warehouse connected to this order are currently inactive. Historical order information remains available.'
            : !purchaseOrder.supplier.isActive
              ? 'The supplier connected to this order is currently inactive. Existing ordered inventory may still be received.'
              : 'The warehouse connected to this order is currently inactive. The order remains available for historical review.'}
        </div>
      )}

      <section
        aria-label="Purchase order summary"
        className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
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
                    {item.value}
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

      <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.6fr)]">
        <Card className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
          <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
            <CardTitle className="text-base font-semibold text-slate-950">
              Order information
            </CardTitle>

            <CardDescription>
              Supplier, warehouse, dates, and creator.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <Truck className="size-4" aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Supplier
                  </p>

                  <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                    {purchaseOrder.supplier.name}
                  </p>

                  {!purchaseOrder.supplier.isActive && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      Inactive supplier
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2 text-sm text-slate-600">
                {purchaseOrder.supplier.email && (
                  <a
                    href={`mailto:${purchaseOrder.supplier.email}`}
                    className="flex items-center gap-2 transition-colors hover:text-emerald-700"
                  >
                    <Mail
                      className="size-3.5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {purchaseOrder.supplier.email}
                    </span>
                  </a>
                )}

                {purchaseOrder.supplier.phone && (
                  <a
                    href={`tel:${purchaseOrder.supplier.phone}`}
                    className="flex items-center gap-2 transition-colors hover:text-emerald-700"
                  >
                    <Phone
                      className="size-3.5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <span>{purchaseOrder.supplier.phone}</span>
                  </a>
                )}

                {supplierLocation && (
                  <p className="flex items-start gap-2">
                    <MapPin
                      className="mt-0.5 size-3.5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <span>{supplierLocation}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Building2 className="size-4" aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Destination warehouse
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {purchaseOrder.warehouse.name}
                  </p>

                  <p className="mt-0.5 font-mono text-xs text-slate-500">
                    {purchaseOrder.warehouse.code}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                  <CalendarDays className="size-4" aria-hidden="true" />
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Dates
                  </p>

                  <dl className="mt-2 space-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">Ordered</dt>
                      <dd className="font-medium text-slate-800">
                        {dateFormatter.format(
                          new Date(purchaseOrder.orderDate),
                        )}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs text-slate-500">Expected</dt>
                      <dd className="font-medium text-slate-800">
                        {purchaseOrder.expectedDate
                          ? expectedDateFormatter.format(
                              new Date(purchaseOrder.expectedDate),
                            )
                          : 'Not specified'}
                      </dd>
                    </div>

                    {purchaseOrder.receivedAt && (
                      <div>
                        <dt className="text-xs text-slate-500">
                          Fully received
                        </dt>
                        <dd className="font-medium text-slate-800">
                          {dateTimeFormatter.format(
                            new Date(purchaseOrder.receivedAt),
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <UserRound className="size-4" aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Created by
                  </p>

                  <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                    {purchaseOrder.createdBy.name}
                  </p>

                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {purchaseOrder.createdBy.email}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Updated{' '}
                    {dateTimeFormatter.format(
                      new Date(purchaseOrder.updatedAt),
                    )}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
          <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
            <CardTitle className="text-base font-semibold text-slate-950">
              Notes
            </CardTitle>

            <CardDescription>Internal purchasing instructions.</CardDescription>
          </CardHeader>

          <CardContent className="p-5 sm:p-6">
            {purchaseOrder.notes ? (
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {purchaseOrder.notes}
              </p>
            ) : (
              <p className="text-sm text-slate-500">
                No notes were added to this order.
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Order items
          </CardTitle>

          <CardDescription>
            Products, quantities, receipt progress, and agreed INR costs.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div className="grid gap-3 p-4 sm:p-5 xl:hidden">
            {purchaseOrder.items.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Package className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {item.product.name}
                      </h3>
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

                <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                      Category
                    </dt>
                    <dd className="mt-1 text-sm text-slate-700">
                      {item.product.category.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                      Unit cost
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-slate-700">
                      {formatCurrency(item.unitCost)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                      Ordered
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900">
                      {item.quantity.toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                      Received
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-emerald-700">
                      {item.quantityReceived.toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                      Remaining
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-amber-700">
                      {item.quantityRemaining.toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                      Line total
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900">
                      {formatCurrency(item.lineTotal)}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full min-w-250 border-collapse text-left">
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
                    Unit cost
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Ordered
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Received
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Remaining
                  </th>

                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Line total
                  </th>
                </tr>
              </thead>

              <tbody>
                {purchaseOrder.items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4 sm:px-6">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                          <Package className="size-4" aria-hidden="true" />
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

                    <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-medium text-slate-700">
                      {formatCurrency(item.unitCost)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-slate-900">
                      {item.quantity.toLocaleString('en-IN')}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-emerald-700">
                      {item.quantityReceived.toLocaleString('en-IN')}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-amber-700">
                      {item.quantityRemaining.toLocaleString('en-IN')}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-slate-900">
                      {formatCurrency(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
