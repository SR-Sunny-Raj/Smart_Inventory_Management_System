import {
  Building2,
  CircleCheckBig,
  ClipboardList,
  Package,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  getWarehousesForManagement,
  type ManagedWarehouse,
} from '@/features/warehouses/server/get-warehouses-for-management';
import { WarehouseFormDialog } from '@/components/warehouses/warehouse-form-dialog';
import { WarehouseStatusControl } from '@/components/warehouses/warehouse-status-control';

export const instant = false;

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
});

function getWarehouseLocation(warehouse: ManagedWarehouse): string {
  const regionalLocation = [warehouse.city, warehouse.state, warehouse.country]
    .filter(Boolean)
    .join(', ');

  return regionalLocation || warehouse.address || 'Location not specified';
}

export default async function WarehousesPage() {
  const warehouses = await getWarehousesForManagement();

  const activeWarehouseCount = warehouses.filter(
    (warehouse) => warehouse.isActive,
  ).length;

  const inventoryStockCount = warehouses.reduce(
    (total, warehouse) => total + warehouse.inventoryStockCount,
    0,
  );

  const purchaseOrderCount = warehouses.reduce(
    (total, warehouse) => total + warehouse.purchaseOrderCount,
    0,
  );

  const summaryItems = [
    {
      title: 'Total warehouses',
      value: warehouses.length,
      description: 'Configured warehouse locations',
      icon: Building2,
      iconClassName: 'bg-slate-100 text-slate-700',
    },
    {
      title: 'Active warehouses',
      value: activeWarehouseCount,
      description: 'Available for inventory operations',
      icon: CircleCheckBig,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Stock records',
      value: inventoryStockCount,
      description: 'Product and warehouse combinations',
      icon: Package,
      iconClassName: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Purchase orders',
      value: purchaseOrderCount,
      description: 'Orders across all warehouses',
      icon: ClipboardList,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <section
        aria-label="Warehouse summary"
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
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {item.title}
                  </p>

                  <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                    {item.value.toLocaleString()}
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

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-950">
                Warehouses
              </CardTitle>

              <CardDescription className="mt-1">
                Review and manage warehouse locations and operational records.
              </CardDescription>
            </div>

            <WarehouseFormDialog mode="create" />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {warehouses.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <Building2 className="size-6" aria-hidden="true" />
              </div>

              <h2 className="mt-4 text-base font-semibold text-slate-950">
                No warehouses configured
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Create a warehouse to begin tracking inventory.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:hidden">
                {warehouses.map((warehouse) => (
                  <article
                    key={warehouse.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                        <Building2 className="size-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900">
                              {warehouse.name}
                            </h3>
                            <p className="mt-0.5 font-mono text-xs text-slate-500">
                              {warehouse.code}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              warehouse.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {warehouse.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                        Location
                      </p>
                      <p className="mt-1 text-sm text-slate-700">
                        {getWarehouseLocation(warehouse)}
                      </p>
                      {warehouse.address && (
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {warehouse.address}
                        </p>
                      )}
                    </div>

                    <dl className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3">
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Stock
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {warehouse.inventoryStockCount.toLocaleString()}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Orders
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {warehouse.purchaseOrderCount.toLocaleString()}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Created
                        </dt>
                        <dd className="mt-1 text-xs font-medium leading-5 text-slate-700">
                          {dateFormatter.format(new Date(warehouse.createdAt))}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex justify-end gap-1 border-t border-slate-100 pt-3">
                      <WarehouseFormDialog
                        mode="edit"
                        warehouse={warehouse}
                      />
                      <WarehouseStatusControl warehouse={warehouse} />
                    </div>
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
                      Warehouse
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Location
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Stock records
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Purchase orders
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
                      Created
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {warehouses.map((warehouse) => (
                    <tr
                      key={warehouse.id}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                            <Building2 className="size-5" aria-hidden="true" />
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-56 truncate text-sm font-semibold text-slate-900">
                              {warehouse.name}
                            </p>

                            <p className="mt-0.5 font-mono text-xs text-slate-500">
                              {warehouse.code}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="max-w-72 px-4 py-4">
                        <p className="truncate text-sm text-slate-700">
                          {getWarehouseLocation(warehouse)}
                        </p>

                        {warehouse.address && (
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {warehouse.address}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-slate-700">
                        {warehouse.inventoryStockCount.toLocaleString()}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-slate-700">
                        {warehouse.purchaseOrderCount.toLocaleString()}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            warehouse.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {warehouse.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                        {dateFormatter.format(new Date(warehouse.createdAt))}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <WarehouseFormDialog
                            mode="edit"
                            warehouse={warehouse}
                          />

                          <WarehouseStatusControl warehouse={warehouse} />
                        </div>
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
