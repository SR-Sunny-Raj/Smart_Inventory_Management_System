'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import type { UserRole } from '@/app/generated/prisma/enums';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { AppHeader } from '@/components/layout/app-header';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import type { WarehouseOption } from '@/features/warehouses/lib/warehouse-context';

type AppShellProps = {
  children: ReactNode;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  warehouses: WarehouseOption[];
  selectedWarehouseId: string | null;
};

export function AppShell({
  children,
  userName,
  userEmail,
  userRole,
  warehouses,
  selectedWarehouseId,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-gray-50">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <AppSidebar
          role={userRole}
          warehouses={warehouses}
          selectedWarehouseId={selectedWarehouseId}
        />
      </div>

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="max-h-dvh gap-0 border-0 bg-[#26332D] p-0 data-[side=left]:h-dvh data-[side=left]:w-65 data-[side=left]:sm:max-w-65"
        >
          <SheetTitle className="sr-only">Main Navigation</SheetTitle>

          <AppSidebar
            role={userRole}
            mobile
            warehouses={warehouses}
            selectedWarehouseId={selectedWarehouseId}
            onClose={() => setMobileMenuOpen(false)}
            onNavigate={() => setMobileMenuOpen(false)}
            onWarehouseSelected={() => setMobileMenuOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
          warehouses={warehouses}
          selectedWarehouseId={selectedWarehouseId}
          onMenuClick={() => setMobileMenuOpen(true)}
        />

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
