import {
  CircleCheckBig,
  CirclePause,
  ClipboardList,
  Mail,
  MapPin,
  Phone,
  Truck,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  getSuppliersForManagement,
  type ManagedSupplier,
} from '@/features/suppliers/server/get-suppliers-for-management';
import { SupplierFormDialog } from '@/components/suppliers/supplier-form-dialog';
import { SupplierStatusControl } from '@/components/suppliers/supplier-status-control';

export const instant = false;

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
});

function getSupplierLocation(supplier: ManagedSupplier): string {
  return [supplier.address, supplier.city].filter(Boolean).join(', ');
}

export default async function SuppliersPage() {
  const { suppliers, summary, permissions } = await getSuppliersForManagement();

  const summaryItems = [
    {
      title: 'Total suppliers',
      value: summary.totalSupplierCount,
      description: 'Suppliers in the purchasing directory',
      icon: Truck,
      iconClassName: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Active suppliers',
      value: summary.activeSupplierCount,
      description: 'Available for future purchase orders',
      icon: CircleCheckBig,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Inactive suppliers',
      value: summary.inactiveSupplierCount,
      description: 'Retained for purchasing history',
      icon: CirclePause,
      iconClassName: 'bg-slate-100 text-slate-700',
    },
    {
      title: 'Open orders',
      value: summary.openPurchaseOrderCount,
      description: 'Draft, ordered, or partially received',
      icon: ClipboardList,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <section
        aria-label="Supplier summary"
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

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-950">
                Supplier directory
              </CardTitle>

              <CardDescription className="mt-1">
                Review supplier contact information, availability, and
                purchasing activity.
              </CardDescription>
            </div>

            {permissions.canManage && <SupplierFormDialog mode="create" />}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {suppliers.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <Truck className="size-6" aria-hidden="true" />
              </div>

              <h2 className="mt-4 text-base font-semibold text-slate-950">
                No suppliers configured
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Add a supplier before creating purchase orders.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:p-5 xl:hidden">
                {suppliers.map((supplier) => {
                  const location = getSupplierLocation(supplier);

                  return (
                    <article
                      key={supplier.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                          <Truck className="size-5" aria-hidden="true" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold text-slate-900">
                                {supplier.name}
                              </h3>

                              <p className="mt-0.5 text-xs text-slate-500">
                                Added{' '}
                                {dateFormatter.format(
                                  new Date(supplier.createdAt),
                                )}
                              </p>
                            </div>

                            <span
                              className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                supplier.isActive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {supplier.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                        <div className="min-w-0">
                          <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Contact
                          </p>

                          <div className="mt-2 space-y-2">
                            {supplier.email ? (
                              <a
                                href={`mailto:${supplier.email}`}
                                className="flex min-w-0 items-center gap-2 text-sm text-slate-700 transition-colors hover:text-emerald-700"
                              >
                                <Mail
                                  className="size-3.5 shrink-0 text-slate-400"
                                  aria-hidden="true"
                                />
                                <span className="break-all">
                                  {supplier.email}
                                </span>
                              </a>
                            ) : (
                              <p className="text-sm text-slate-500">
                                No email provided
                              </p>
                            )}

                            {supplier.phone ? (
                              <a
                                href={`tel:${supplier.phone}`}
                                className="flex items-center gap-2 text-sm text-slate-700 transition-colors hover:text-emerald-700"
                              >
                                <Phone
                                  className="size-3.5 shrink-0 text-slate-400"
                                  aria-hidden="true"
                                />
                                <span>{supplier.phone}</span>
                              </a>
                            ) : (
                              <p className="text-sm text-slate-500">
                                No phone provided
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Location
                          </p>

                          {location ? (
                            <div className="mt-2 flex items-start gap-2">
                              <MapPin
                                className="mt-0.5 size-3.5 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                              <p className="break-words text-sm leading-5 text-slate-700">
                                {location}
                              </p>
                            </div>
                          ) : (
                            <p className="mt-2 text-sm text-slate-500">
                              Location not provided
                            </p>
                          )}
                        </div>
                      </div>

                      <dl className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3">
                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Orders
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-slate-900">
                            {supplier.purchaseOrderCount.toLocaleString(
                              'en-IN',
                            )}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Open
                          </dt>
                          <dd
                            className={`mt-1 text-sm font-semibold ${
                              supplier.openPurchaseOrderCount > 0
                                ? 'text-amber-700'
                                : 'text-slate-700'
                            }`}
                          >
                            {supplier.openPurchaseOrderCount.toLocaleString(
                              'en-IN',
                            )}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Last order
                          </dt>
                          <dd className="mt-1 text-xs font-medium leading-5 text-slate-700">
                            {supplier.lastOrderAt
                              ? dateFormatter.format(
                                  new Date(supplier.lastOrderAt),
                                )
                              : 'None yet'}
                          </dd>
                        </div>
                      </dl>

                      {permissions.canManage && (
                        <div className="mt-4 flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 pt-3">
                          <SupplierFormDialog
                            mode="edit"
                            supplier={supplier}
                          />
                          <SupplierStatusControl supplier={supplier} />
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
                      Supplier
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Contact
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Location
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Orders
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Open
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Last order
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Status
                    </th>
                    {permissions.canManage && (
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
                  {suppliers.map((supplier) => {
                    const location = getSupplierLocation(supplier);

                    return (
                      <tr
                        key={supplier.id}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                              <Truck className="size-5" aria-hidden="true" />
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-56 truncate text-sm font-semibold text-slate-900">
                                {supplier.name}
                              </p>

                              <p className="mt-0.5 text-xs text-slate-500">
                                Added{' '}
                                {dateFormatter.format(
                                  new Date(supplier.createdAt),
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="space-y-1.5">
                            {supplier.email ? (
                              <a
                                href={`mailto:${supplier.email}`}
                                className="flex max-w-60 items-center gap-2 text-sm text-slate-700 transition-colors hover:text-emerald-700"
                              >
                                <Mail
                                  className="size-3.5 shrink-0 text-slate-400"
                                  aria-hidden="true"
                                />

                                <span className="truncate">
                                  {supplier.email}
                                </span>
                              </a>
                            ) : (
                              <p className="text-sm text-slate-500">
                                No email provided
                              </p>
                            )}

                            {supplier.phone ? (
                              <a
                                href={`tel:${supplier.phone}`}
                                className="flex max-w-60 items-center gap-2 text-sm text-slate-700 transition-colors hover:text-emerald-700"
                              >
                                <Phone
                                  className="size-3.5 shrink-0 text-slate-400"
                                  aria-hidden="true"
                                />

                                <span className="truncate">
                                  {supplier.phone}
                                </span>
                              </a>
                            ) : (
                              <p className="text-xs text-slate-500">
                                No phone provided
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="min-w-60 max-w-80 px-4 py-4">
                          {location ? (
                            <div className="flex items-start gap-2">
                              <MapPin
                                className="mt-0.5 size-3.5 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />

                              <p
                                title={location}
                                className="break-words text-sm leading-5 text-slate-700"
                              >
                                {location}
                              </p>
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500">
                              Location not provided
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right">
                          <p className="text-sm font-semibold text-slate-900">
                            {supplier.purchaseOrderCount.toLocaleString(
                              'en-IN',
                            )}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500">Total</p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right">
                          <p
                            className={`text-sm font-semibold ${
                              supplier.openPurchaseOrderCount > 0
                                ? 'text-amber-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {supplier.openPurchaseOrderCount.toLocaleString(
                              'en-IN',
                            )}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500">
                            In progress
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          {supplier.lastOrderAt ? (
                            <>
                              <p className="text-sm font-medium text-slate-700">
                                {dateFormatter.format(
                                  new Date(supplier.lastOrderAt),
                                )}
                              </p>

                              <p className="mt-0.5 text-xs text-slate-500">
                                Most recent order
                              </p>
                            </>
                          ) : (
                            <p className="text-sm text-slate-500">
                              No orders yet
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              supplier.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {supplier.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        {permissions.canManage && (
                          <td className="whitespace-nowrap px-4 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <SupplierFormDialog
                                mode="edit"
                                supplier={supplier}
                              />

                              <SupplierStatusControl supplier={supplier} />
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
