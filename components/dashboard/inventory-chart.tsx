'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export type InventoryMovementPoint = {
  month: string;
  stockIn: number;
  stockOut: number;
};

export type InventoryChartProps = {
  data: InventoryMovementPoint[];
};

export function InventoryChart({ data }: InventoryChartProps) {
  return (
    <Card className="h-full rounded-2xl border border-slate-200/80 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.45)] ring-0">
      <CardHeader>
        <CardTitle>Inventory movement</CardTitle>

        <CardDescription>
          Monthly stock entering and leaving the selected warehouse
        </CardDescription>

        <CardAction>
          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
            Last 6 months
          </span>
        </CardAction>
      </CardHeader>

      <CardContent>
        <div className="mb-5 flex flex-wrap items-center gap-4 text-xs font-medium text-gray-600">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-emerald-500" />
            Stock in
          </div>

          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-blue-500" />
            Stock out
          </div>
        </div>

        <div
          className="h-72 w-full"
          role={data.length === 0 ? 'status' : 'img'}
          aria-label={
            data.length === 0
              ? undefined
              : 'Area chart comparing monthly stock entering and leaving the selected warehouse over the last six months'
          }
        >
          {data.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 text-center">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  No inventory movement data
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Stock movement will appear here when data is available.
                </p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{
                  top: 8,
                  right: 8,
                  bottom: 0,
                  left: -16,
                }}
                accessibilityLayer
              >
                <defs>
                  <linearGradient
                    id="stockInGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>

                  <linearGradient
                    id="stockOutGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  vertical={false}
                  stroke="#e5e7eb"
                  strokeDasharray="4 4"
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: '#6b7280',
                    fontSize: 12,
                  }}
                  tickMargin={12}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: '#9ca3af',
                    fontSize: 12,
                  }}
                  tickMargin={8}
                />

                <Tooltip
                  cursor={{
                    stroke: '#d1d5db',
                    strokeDasharray: '4 4',
                  }}
                  contentStyle={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                  }}
                  labelStyle={{
                    color: '#111827',
                    fontWeight: 600,
                    marginBottom: '4px',
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="stockIn"
                  name="Stock in"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#stockInGradient)"
                  activeDot={{
                    r: 5,
                    fill: '#10b981',
                    stroke: '#ffffff',
                    strokeWidth: 2,
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="stockOut"
                  name="Stock out"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fill="url(#stockOutGradient)"
                  activeDot={{
                    r: 5,
                    fill: '#3b82f6',
                    stroke: '#ffffff',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
