import {
  Boxes,
  ChartNoAxesCombined,
  CircleCheckBig,
  CircleDollarSign,
  ClipboardClock,
  Download,
  IndianRupee,
  Package,
  TriangleAlert,
  Truck,
  Warehouse,
} from 'lucide-react';
import type { PurchaseOrderStatus } from '@/app/generated/prisma/enums';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  purchaseOrderStatusLabels,
  purchaseOrderStatusStyles,
} from '@/features/purchase-orders/lib/purchase-order-status';
import {
  getReportsOverview,
  type InventoryReportStatus,
} from '@/features/reports/server/get-reports-overview';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';
import { formatCurrency } from '@/lib/format-currency';
import { inventoryReportStatusLabels } from '@/features/reports/lib/inventory-report-status';

export const instant = false;

const generatedAtFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
});

const updatedAtFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeZone: 'Asia/Kolkata',
});

const inventoryStatusStyles: Record<InventoryReportStatus, string> = {
  NOT_INITIALIZED: 'bg-slate-100 text-slate-700',
  OUT_OF_STOCK: 'bg-red-50 text-red-700',
  LOW_STOCK: 'bg-amber-50 text-amber-700',
  HEALTHY: 'bg-emerald-50 text-emerald-700',
};

export default async function ReportsPage() {
  const warehouseContext = await getWarehouseContext();

  const selectedWarehouse = warehouseContext.selectedWarehouse;

  if (!selectedWarehouse) {
    return (
      <div className="mx-auto flex min-h-112 w-full max-w-7xl items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Warehouse className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
            No active warehouse
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Reports require an active warehouse before inventory and purchasing
            data can be analyzed.
          </p>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Ask an administrator to create or reactivate a warehouse.
          </p>
        </div>
      </div>
    );
  }

  const reports = await getReportsOverview(selectedWarehouse.id);

  if (!reports) {
    return (
      <div className="mx-auto flex min-h-112 w-full max-w-7xl items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <ChartNoAxesCombined className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
            Reports unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            The selected warehouse is no longer active or could not be found.
          </p>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Select another active warehouse from the application header.
          </p>
        </div>
      </div>
    );
  }

  const inventorySummary = reports.inventory.summary;

  const purchasingSummary = reports.purchasing.summary;

  const summaryItems = [
    {
      title: 'Inventory value',
      value: formatCurrency(inventorySummary.inventoryValue),
      description: `${inventorySummary.initializedProductCount.toLocaleString(
        'en-IN',
      )} initialized products`,
      icon: IndianRupee,
      iconClassName: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Units on hand',
      value: inventorySummary.totalUnits.toLocaleString('en-IN'),
      description: `Across ${reports.warehouse.name}`,
      icon: Package,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Awaiting receipt',
      value: purchasingSummary.awaitingReceiptCount.toLocaleString('en-IN'),
      description: 'Ordered or partially received',
      icon: ClipboardClock,
      iconClassName: 'bg-amber-50 text-amber-700',
    },
    {
      title: 'Purchase value',
      value: formatCurrency(purchasingSummary.totalOrderedValue),
      description: 'Non-cancelled order value',
      icon: CircleDollarSign,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
  ] as const;

  const stockHealthItems = [
    {
      label: 'Healthy',
      value: inventorySummary.healthyCount,
      icon: CircleCheckBig,
      className: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Low stock',
      value: inventorySummary.lowStockCount,
      icon: TriangleAlert,
      className: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Out of stock',
      value: inventorySummary.outOfStockCount,
      icon: Package,
      className: 'bg-red-50 text-red-700',
    },
    {
      label: 'Not initialized',
      value: inventorySummary.notInitializedCount,
      icon: Boxes,
      className: 'bg-slate-100 text-slate-700',
    },
  ] as const;

  const purchaseOrderStatuses = Object.entries(
    reports.purchasing.statusCounts,
  ) as [PurchaseOrderStatus, number][];

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Operational analytics
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Reports for {reports.warehouse.name}
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Review current inventory valuation, stock health, purchasing
            performance, and supplier activity for the selected warehouse.
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Generated{' '}
            {generatedAtFormatter.format(new Date(reports.generatedAt))}
          </p>
        </div>

        {reports.permissions.canExport && (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <a
              href="/api/reports/inventory.csv"
              download
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
            >
              <Download className="size-4" aria-hidden="true" />
              Inventory CSV
            </a>

            <a
              href="/api/reports/purchasing.csv"
              download
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-slate-950 px-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
            >
              <Download className="size-4" aria-hidden="true" />
              Purchasing CSV
            </a>
          </div>
        )}
      </div>

      <section
        aria-label="Report summary"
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

      <section
        aria-label="Report breakdowns"
        className="mt-6 grid gap-6 xl:grid-cols-2"
      >
        <Card className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
          <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
            <CardTitle className="text-base font-semibold text-slate-950">
              Stock health
            </CardTitle>

            <CardDescription>
              Current Product + Warehouse inventory state.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6">
            {stockHealthItems.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"
                >
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.className}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {item.label}
                    </p>

                    <p className="mt-1 text-xl font-semibold text-slate-950">
                      {item.value.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
          <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
            <CardTitle className="text-base font-semibold text-slate-950">
              Purchase Order status
            </CardTitle>

            <CardDescription>
              Lifecycle distribution for the selected warehouse.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6">
            {purchaseOrderStatuses.map(([status, count]) => (
              <div
                key={status}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
              >
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${purchaseOrderStatusStyles[status]}`}
                >
                  {purchaseOrderStatusLabels[status]}
                </span>

                <span className="text-lg font-semibold text-slate-950">
                  {count.toLocaleString('en-IN')}
                </span>
              </div>
            ))}

            <div className="flex items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:col-span-2">
              <div>
                <p className="text-sm font-medium text-emerald-800">
                  Received value
                </p>

                <p className="mt-1 text-xs text-emerald-700">
                  Value of quantities physically received
                </p>
              </div>

              <p className="text-lg font-semibold text-emerald-900">
                {formatCurrency(purchasingSummary.totalReceivedValue)}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Inventory valuation
          </CardTitle>

          <CardDescription>
            Product-level quantities, unit costs, and current stock value.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          {reports.inventory.rows.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Package
                className="mx-auto size-8 text-slate-300"
                aria-hidden="true"
              />

              <h2 className="mt-4 text-base font-semibold text-slate-950">
                No inventory data
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Products and warehouse stock will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:p-5 xl:hidden">
                {reports.inventory.rows.map((row) => (
                  <article
                    key={row.product.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-900">
                            {row.product.name}
                          </h3>
                          {!row.product.isActive && (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                              Inactive
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-mono text-xs text-slate-500">
                          {row.product.sku}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${inventoryStatusStyles[row.status]}`}
                      >
                        {inventoryReportStatusLabels[row.status]}
                      </span>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Category
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">
                          {row.product.categoryName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Quantity
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {row.quantity === null
                            ? '—'
                            : row.quantity.toLocaleString('en-IN')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Reorder
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">
                          {row.reorderLevel === null
                            ? '—'
                            : row.reorderLevel.toLocaleString('en-IN')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Unit cost
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">
                          {formatCurrency(row.unitCost)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Stock value
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-950">
                          {formatCurrency(row.stockValue)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Updated
                        </dt>
                        <dd className="mt-1 text-sm text-slate-600">
                          {row.updatedAt
                            ? updatedAtFormatter.format(
                                new Date(row.updatedAt),
                              )
                            : 'Never'}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-275 border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-6">
                      Product
                    </th>

                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Category
                    </th>

                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Quantity
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Reorder
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Unit cost
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Stock value
                    </th>

                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Updated
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {reports.inventory.rows.map((row) => (
                    <tr
                      key={row.product.id}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="max-w-56 truncate text-sm font-semibold text-slate-900">
                            {row.product.name}
                          </p>

                          {!row.product.isActive && (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                              Inactive
                            </span>
                          )}
                        </div>

                        <p className="mt-1 font-mono text-xs text-slate-500">
                          {row.product.sku}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-sm text-slate-700">
                        {row.product.categoryName}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${inventoryStatusStyles[row.status]}`}
                        >
                          {inventoryReportStatusLabels[row.status]}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-slate-900">
                        {row.quantity === null
                          ? '—'
                          : row.quantity.toLocaleString('en-IN')}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm text-slate-600">
                        {row.reorderLevel === null
                          ? '—'
                          : row.reorderLevel.toLocaleString('en-IN')}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm text-slate-700">
                        {formatCurrency(row.unitCost)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-slate-950">
                        {formatCurrency(row.stockValue)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500">
                        {row.updatedAt
                          ? updatedAtFormatter.format(new Date(row.updatedAt))
                          : 'Never'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Supplier performance
          </CardTitle>

          <CardDescription>
            Purchasing activity and received value by supplier.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          {reports.purchasing.supplierPerformance.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Truck
                className="mx-auto size-8 text-slate-300"
                aria-hidden="true"
              />

              <h2 className="mt-4 text-base font-semibold text-slate-950">
                No supplier activity
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Supplier performance appears after Purchase Orders are created.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:hidden">
                {reports.purchasing.supplierPerformance.map((row) => (
                  <article
                    key={row.supplier.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {row.supplier.name}
                      </h3>
                      {!row.supplier.isActive && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                          Inactive
                        </span>
                      )}
                    </div>

                    <dl className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3">
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Orders
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {row.totalOrderCount.toLocaleString('en-IN')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Open
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-amber-700">
                          {row.openOrderCount.toLocaleString('en-IN')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Received
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-emerald-700">
                          {row.receivedOrderCount.toLocaleString('en-IN')}
                        </dd>
                      </div>
                    </dl>

                    <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Ordered value
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {formatCurrency(row.totalOrderedValue)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Received value
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-emerald-700">
                          {formatCurrency(row.totalReceivedValue)}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-225 border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-6">
                      Supplier
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Orders
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Open
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Received
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Ordered value
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Received value
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {reports.purchasing.supplierPerformance.map((row) => (
                    <tr
                      key={row.supplier.id}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="max-w-64 truncate text-sm font-semibold text-slate-900">
                            {row.supplier.name}
                          </p>

                          {!row.supplier.isActive && (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700">
                              Inactive
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right text-sm font-semibold text-slate-900">
                        {row.totalOrderCount.toLocaleString('en-IN')}
                      </td>

                      <td className="px-4 py-4 text-right text-sm font-semibold text-amber-700">
                        {row.openOrderCount.toLocaleString('en-IN')}
                      </td>

                      <td className="px-4 py-4 text-right text-sm font-semibold text-emerald-700">
                        {row.receivedOrderCount.toLocaleString('en-IN')}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-slate-900">
                        {formatCurrency(row.totalOrderedValue)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-emerald-700">
                        {formatCurrency(row.totalReceivedValue)}
                      </td>
                    </tr>
                  ))}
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
