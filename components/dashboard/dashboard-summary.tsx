import { Box, Truck } from 'lucide-react';
import Link from 'next/link';

type DashboardSummaryProps = {
  warehouseName: string;
  lowStockCount: number;
  arrivingOrderCount: number;
  canCreatePurchaseOrders: boolean;
  canCreateProducts: boolean;
};

export function DashboardSummary({
  warehouseName,
  lowStockCount,
  arrivingOrderCount,
  canCreatePurchaseOrders,
  canCreateProducts,
}: DashboardSummaryProps) {
  return (
    <section
      aria-labelledby="dashboard-summary-title"
      className="overflow-hidden rounded-3xl bg-[#20372f] text-white shadow-[0_22px_60px_-36px_rgba(21,50,40,0.8)]"
    >
      <div className="relative isolate grid gap-8 px-6 py-7 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:px-10 lg:py-9">
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-28 -z-10 size-72 rounded-full bg-emerald-400/10 blur-2xl"
        />

        <div
          aria-hidden="true"
          className="absolute -bottom-32 right-40 -z-10 size-64 rounded-full bg-white/5 blur-2xl"
        />

        <div>
          <div className="mb-3 flex items-start gap-2 lg:items-center">
            <span
              aria-hidden="true"
              className="mt-[5px] size-1.5 shrink-0 rounded-full bg-emerald-400 lg:mt-0"
            />

            <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-300">
              {warehouseName} overview
            </p>
          </div>

          <h2
            id="dashboard-summary-title"
            className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            Your inventory is running smoothly.
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">
            You have {lowStockCount} low-stock items and {arrivingOrderCount}{' '}
            purchase orders arriving this week. Review the priorities below to
            stay ahead.
          </p>
        </div>
        {(canCreatePurchaseOrders || canCreateProducts) && (
          <div className="flex flex-wrap gap-3">
            {canCreatePurchaseOrders && (
              <Link
                href="/purchase-orders/new"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#20372f]"
              >
                <Truck className="size-4" aria-hidden="true" />
                New order
              </Link>
            )}

            {canCreateProducts && (
              <Link
                href="/products"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-400 px-4 text-sm font-semibold text-[#173128] transition-colors hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#20372f]"
              >
                <Box className="size-4" aria-hidden="true" />
                Add product
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
