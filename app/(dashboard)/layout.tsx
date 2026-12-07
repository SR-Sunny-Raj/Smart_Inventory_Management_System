import type { ReactNode } from 'react';
import { connection } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { AppShell } from '@/components/layout/app-shell';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();

  const session = await requireAuth();
  const warehouseContext = await getWarehouseContext();

  return (
    <AppShell
      userName={session.user.name ?? 'User'}
      userEmail={session.user.email ?? ''}
      userRole={session.user.role}
      warehouses={warehouseContext.warehouses}
      selectedWarehouseId={warehouseContext.selectedWarehouse?.id ?? null}
    >
      {children}
    </AppShell>
  );
}
