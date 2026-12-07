'use client';

import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import type { UserRole } from '@/app/generated/prisma/enums';
import { UserMenu } from '@/components/layout/user-menu';
import type { WarehouseOption } from '@/features/warehouses/lib/warehouse-context';
import { WarehouseSwitcher } from '@/components/layout/warehouse-switcher';

type AppHeaderProps = {
  userName: string;
  userEmail: string;
  userRole: UserRole;
  warehouses: WarehouseOption[];
  selectedWarehouseId: string | null;
  onMenuClick: () => void;
};

type PageDetails = {
  title: string;
  description: string;
};

const pageDetails: Record<string, PageDetails> = {
  '/dashboard': {
    title: 'Dashboard',
    description: 'Monitor inventory performance and operational priorities.',
  },
  '/products': {
    title: 'Products',
    description: 'Manage your product catalog, categories, and pricing.',
  },
  '/inventory': {
    title: 'Inventory',
    description: 'Review warehouse stock levels and inventory movements.',
  },
  '/suppliers': {
    title: 'Suppliers',
    description: 'Manage supplier relationships and purchasing information.',
  },
  '/purchase-orders': {
    title: 'Purchase Orders',
    description: 'Create, track, and receive inventory purchase orders.',
  },
  '/reports': {
    title: 'Reports',
    description: 'Analyze inventory, purchasing, and warehouse performance.',
  },
  '/settings': {
    title: 'Settings',
    description: 'Configure your account and application preferences.',
  },
  '/users': {
    title: 'User Management',
    description: 'Manage account access, roles, and user status.',
  },
  '/warehouses': {
    title: 'Warehouse Management',
    description: 'Manage warehouse locations and operational availability.',
  },
};

function getPageDetails(pathname: string): PageDetails {
  const exactMatch = pageDetails[pathname];

  if (exactMatch) {
    return exactMatch;
  }

  const nestedMatch = Object.entries(pageDetails).find(([path]) =>
    pathname.startsWith(`${path}/`),
  );

  return (
    nestedMatch?.[1] ?? {
      title: 'Smart Inventory',
      description: 'Manage inventory operations from one workspace.',
    }
  );
}

export function AppHeader({
  userName,
  userEmail,
  userRole,
  warehouses,
  selectedWarehouseId,
  onMenuClick,
}: AppHeaderProps) {
  const pathname = usePathname();
  const currentPage = getPageDetails(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-20 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight text-slate-950 sm:text-xl">
            {currentPage.title}
          </h1>

          <p className="mt-0.5 hidden truncate text-sm text-slate-500 md:block">
            {currentPage.description}
          </p>
        </div>
      </div>

      <div className="ml-4 flex shrink-0 items-center gap-2">
        <div className="hidden md:block">
          <WarehouseSwitcher
            warehouses={warehouses}
            selectedWarehouseId={selectedWarehouseId}
          />
        </div>

        <UserMenu
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
        />
      </div>
    </header>
  );
}
