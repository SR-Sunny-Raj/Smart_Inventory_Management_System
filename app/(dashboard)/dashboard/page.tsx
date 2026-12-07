import {
  ClipboardClock,
  IndianRupee,
  Package,
  TriangleAlert,
  Warehouse,
} from 'lucide-react';
import { StatCard } from '@/components/dashboard/stat-card';
import { InventoryChart } from '@/components/dashboard/inventory-chart';
import { DashboardSummary } from '@/components/dashboard/dashboard-summary';
import { StockHealth } from '@/components/dashboard/stock-health';
import { LowStockAlerts } from '@/components/dashboard/low-stock-alerts';
import { RecentActivity } from '@/components/dashboard/recent-activity';
import { getDashboardOverview } from '@/features/dashboard/server/get-dashboard-overview';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';
import { formatWholeCurrency } from '@/lib/format-currency';

export const instant = false;

export default async function DashboardPage() {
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
            The dashboard needs at least one active warehouse before inventory
            metrics can be displayed.
          </p>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Ask an administrator to create or reactivate a warehouse.
          </p>
        </div>
      </div>
    );
  }

  const overview = await getDashboardOverview(selectedWarehouse.id);
  const dashboardStats = [
    {
      title: 'Total Products',
      value: overview.totalProducts.toLocaleString(),
      description: `Stocked at ${selectedWarehouse.name}`,
      icon: Package,
      tone: 'emerald',
    },
    {
      title: 'Inventory Value',
      value: formatWholeCurrency(overview.inventoryValue),
      description: `Current stock at ${selectedWarehouse.name}`,
      icon: IndianRupee,
      tone: 'blue',
    },
    {
      title: 'Low Stock Items',
      value: overview.stockHealth.lowStockCount.toLocaleString(),
      description: 'At or below reorder level here',
      icon: TriangleAlert,
      tone: 'amber',
    },
    {
      title: 'Pending Orders',
      value: overview.pendingOrderCount.toLocaleString(),
      description: `For ${selectedWarehouse.name}`,
      icon: ClipboardClock,
      tone: 'violet',
    },
  ] as const;
  return (
    <div className="mx-auto w-full max-w-7xl">
      <DashboardSummary
        warehouseName={selectedWarehouse.name}
        lowStockCount={overview.stockHealth.lowStockCount}
        arrivingOrderCount={overview.arrivingOrderCount}
        canCreatePurchaseOrders={overview.permissions.canCreatePurchaseOrders}
        canCreateProducts={overview.permissions.canCreateProducts}
      />

      <section
        aria-label="Inventory statistics"
        className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {dashboardStats.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            description={stat.description}
            icon={stat.icon}
            tone={stat.tone}
          />
        ))}
      </section>

      <section
        aria-label="Inventory analytics"
        className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(20rem,0.75fr)]"
      >
        <InventoryChart data={overview.inventoryMovementData} />

        <StockHealth
          healthyCount={overview.stockHealth.healthyCount}
          lowStockCount={overview.stockHealth.lowStockCount}
          outOfStockCount={overview.stockHealth.outOfStockCount}
        />
      </section>

      <section
        aria-label="Inventory alerts and recent activity"
        className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]"
      >
        <LowStockAlerts
          alerts={overview.lowStockAlerts}
          totalLowStockCount={overview.stockHealth.lowStockCount}
        />

        <RecentActivity
          activities={overview.recentActivities}
          activeWarehouseCount={overview.activeWarehouseCount}
        />
      </section>
    </div>
  );
}
