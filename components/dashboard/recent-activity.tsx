import {
  CheckCircle2,
  Clock3,
  PackageCheck,
  SlidersHorizontal,
  Truck,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import Link from 'next/link';

export type DashboardActivityType =
  | 'purchase-order-received'
  | 'stock-transfer'
  | 'inventory-adjustment';

export type DashboardActivity = {
  id: string;
  type: DashboardActivityType;
  title: string;
  description: string;
  occurredAtLabel: string;
  href: string;
};

type RecentActivityProps = {
  activities: readonly DashboardActivity[];
  activeWarehouseCount: number;
};

type ActivityStyle = {
  icon: LucideIcon;
  iconContainer: string;
  iconColor: string;
};

const activityStyles: Record<DashboardActivityType, ActivityStyle> = {
  'purchase-order-received': {
    icon: PackageCheck,
    iconContainer: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
  },
  'stock-transfer': {
    icon: Truck,
    iconContainer: 'bg-sky-50',
    iconColor: 'text-sky-600',
  },
  'inventory-adjustment': {
    icon: SlidersHorizontal,
    iconContainer: 'bg-violet-50',
    iconColor: 'text-violet-600',
  },
};

export function RecentActivity({
  activities,
  activeWarehouseCount,
}: RecentActivityProps) {
  const warehouseLabel =
    activeWarehouseCount === 1 ? 'warehouse' : 'warehouses';

  return (
    <Card className="h-full gap-0 rounded-2xl border border-slate-200/80 py-0 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.45)] ring-0">
      <CardHeader className="py-5 sm:px-6">
        <CardTitle className="font-semibold text-slate-950">
          Recent activity
        </CardTitle>

        <CardDescription>Latest inventory updates</CardDescription>

        <CardAction className="mt-0.5">
          <Clock3 className="size-5 text-slate-300" />
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col px-5 pb-5 sm:px-6 sm:pb-6">
        {activities.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <CheckCircle2 className="size-5" />
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-800">
              No recent activity
            </p>

            <p className="mt-1 max-w-60 text-xs text-slate-500">
              Inventory and purchase-order updates will appear here.
            </p>
          </div>
        ) : (
          <ul className="space-y-5">
            {activities.map((activity) => {
              const style = activityStyles[activity.type];
              const Icon = style.icon;

              return (
                <li key={activity.id}>
                  <Link
                    href={activity.href}
                    className="flex gap-3.5 rounded-xl outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    <div
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${style.iconContainer}`}
                    >
                      <Icon
                        className={`size-4.5 ${style.iconColor}`}
                        aria-hidden="true"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900">
                          {activity.title}
                        </p>

                        <span className="shrink-0 text-[11px] text-slate-400">
                          {activity.occurredAtLabel}
                        </span>
                      </div>

                      <p className="mt-1 truncate text-xs text-slate-500">
                        {activity.description}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-auto pt-6">
          <div className="flex items-center gap-3 rounded-xl bg-[#f3f8f5] p-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-sm">
              <Warehouse className="size-4.5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800">
                {activeWarehouseCount} active {warehouseLabel}
              </p>

              <p className="mt-0.5 text-[11px] text-slate-500">
                Inventory tracked across active locations
              </p>
            </div>

            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-emerald-500 ring-4 ring-emerald-100"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
