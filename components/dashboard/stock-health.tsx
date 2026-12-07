import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

type StockHealthProps = {
  healthyCount: number;
  lowStockCount: number;
  outOfStockCount: number;
};

type HealthStatus = {
  label: string;
  className: string;
};

function getHealthStatus(healthyPercentage: number): HealthStatus {
  if (healthyPercentage >= 80) {
    return {
      label: 'Good',
      className: 'bg-emerald-50 text-emerald-700',
    };
  }

  if (healthyPercentage >= 60) {
    return {
      label: 'Attention',
      className: 'bg-amber-50 text-amber-700',
    };
  }

  return {
    label: 'Critical',
    className: 'bg-red-50 text-red-700',
  };
}

export function StockHealth({
  healthyCount,
  lowStockCount,
  outOfStockCount,
}: StockHealthProps) {
  const totalCount = healthyCount + lowStockCount + outOfStockCount;

  const healthyPercentage =
    totalCount === 0 ? 0 : Math.round((healthyCount / totalCount) * 100);

  const lowStockPercentage =
    totalCount === 0 ? 0 : (lowStockCount / totalCount) * 100;

  const healthyEnd = healthyPercentage;
  const lowStockEnd = healthyEnd + lowStockPercentage;

  const chartBackground =
    totalCount === 0
      ? '#e2e8f0'
      : `conic-gradient(
          #10b981 0% ${healthyEnd}%,
          #f59e0b ${healthyEnd}% ${lowStockEnd}%,
          #ef4444 ${lowStockEnd}% 100%
        )`;

  const status = getHealthStatus(healthyPercentage);

  return (
    <Card className="h-full gap-0 rounded-2xl border border-slate-200/80 py-0 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.45)] ring-0">
      <CardHeader className="pt-5 sm:pt-6">
        <CardTitle className="font-semibold text-slate-950">
          Stock health
        </CardTitle>

        <CardDescription>Across warehouse stock records</CardDescription>

        <CardAction className="mt-0.5">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
          >
            {status.label}
          </span>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between pb-5 sm:pb-6">
        <div className="flex flex-1 items-center justify-center py-6">
          <div
            role="img"
            aria-label={`${healthyPercentage}% of warehouse stock records have healthy stock`}
            className="flex size-44 items-center justify-center rounded-full"
            style={{
              background: chartBackground,
            }}
          >
            <div className="flex size-32 flex-col items-center justify-center rounded-full bg-white shadow-inner">
              <span className="text-3xl font-semibold tracking-tight text-slate-950">
                {healthyPercentage}%
              </span>

              <span className="mt-1 text-xs text-slate-500">healthy stock</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl bg-slate-50 px-2 py-4 text-center">
          <div className="px-1">
            <p className="text-lg font-semibold text-slate-900">
              {healthyCount.toLocaleString()}
            </p>

            <p className="mt-0.5 text-xs text-slate-400">Healthy</p>
          </div>

          <div className="px-1">
            <p className="text-lg font-semibold text-amber-600">
              {lowStockCount.toLocaleString()}
            </p>

            <p className="mt-0.5 text-xs text-slate-400">Low</p>
          </div>

          <div className="px-1">
            <p className="text-lg font-semibold text-red-600">
              {outOfStockCount.toLocaleString()}
            </p>

            <p className="mt-0.5 text-xs text-slate-400">Out</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
