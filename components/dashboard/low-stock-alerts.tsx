import { Box } from 'lucide-react';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export type LowStockSeverity = 'critical' | 'low';

export type LowStockAlert = {
  id: string;
  productName: string;
  sku: string;
  warehouseName: string;
  quantity: number;
  reorderLevel: number;
  severity: LowStockSeverity;
};

type LowStockAlertsProps = {
  alerts: readonly LowStockAlert[];
  totalLowStockCount: number;
};

type SeverityStyle = {
  label: string;
  className: string;
};

const severityStyles: Record<LowStockSeverity, SeverityStyle> = {
  critical: {
    label: 'Critical',
    className: 'bg-red-50 text-red-600',
  },
  low: {
    label: 'Low',
    className: 'bg-amber-50 text-amber-700',
  },
};

export function LowStockAlerts({
  alerts,
  totalLowStockCount,
}: LowStockAlertsProps) {
  const itemLabel = totalLowStockCount === 1 ? 'item' : 'items';

  return (
    <Card className="h-full gap-0 rounded-2xl border border-slate-200/80 py-0 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.45)] ring-0">
      <CardHeader className="border-b border-slate-100 py-5 sm:px-6">
        <CardTitle className="font-semibold text-slate-950">
          Low stock alerts
        </CardTitle>

        <CardDescription>
          Items that have reached their reorder level
        </CardDescription>

        <CardAction className="mt-0.5">
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
            {totalLowStockCount} {itemLabel}
          </span>
        </CardAction>
      </CardHeader>

      <CardContent className="px-0">
        {alerts.length === 0 ? (
          <div className="px-5 py-12 text-center sm:px-6">
            <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Box className="size-5" />
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-800">
              Stock levels look healthy
            </p>

            <p className="mt-1 text-xs text-slate-500">
              No products currently require restocking.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {alerts.map((alert) => {
              const severity = severityStyles[alert.severity];

              return (
                <li
                  key={alert.id}
                  className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:px-6"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                    <Box className="size-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {alert.productName}
                    </p>

                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {alert.sku} · {alert.warehouseName}
                    </p>

                    <p className="mt-1 text-xs text-slate-500 sm:hidden">
                      {alert.quantity} units remaining · Reorder at{' '}
                      {alert.reorderLevel}
                    </p>
                  </div>

                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="text-sm font-semibold text-slate-800">
                      {alert.quantity} units
                    </p>

                    <p className="mt-0.5 text-xs text-slate-400">
                      Reorder at {alert.reorderLevel}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${severity.className}`}
                  >
                    {severity.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
