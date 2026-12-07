'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { PanelLeftClose, X } from 'lucide-react';
import type { UserRole } from '@/app/generated/prisma/enums';
import { navigationGroups } from '@/components/layout/navigation';
import type { WarehouseOption } from '@/features/warehouses/lib/warehouse-context';
import { WarehouseSwitcher } from '@/components/layout/warehouse-switcher';

type AppSidebarProps = {
  role: UserRole;
  mobile?: boolean;
  warehouses: WarehouseOption[];
  selectedWarehouseId: string | null;
  onClose?: () => void;
  onNavigate?: () => void;
  onWarehouseSelected?: () => void;
};

export function AppSidebar({
  role,
  mobile = false,
  warehouses,
  selectedWarehouseId,
  onClose,
  onNavigate,
  onWarehouseSelected,
}: AppSidebarProps) {
  const pathname = usePathname();
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const collapsed = mobile ? false : desktopCollapsed;

  const visibleGroups = navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.adminOnly || role === 'ADMIN'),
    }))
    .filter((group) => group.items.length > 0);

  const allVisibleItems = visibleGroups.flatMap((group) => group.items);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function toggleSidebar() {
    setDesktopCollapsed((previous) => !previous);
  }

  return (
    <aside
      className={`sticky top-0 flex shrink-0 flex-col overflow-hidden
        bg-[#26332D] text-white transition-[width] duration-300
        ${mobile ? 'h-dvh' : 'h-screen'}
        ${collapsed ? 'w-19' : 'w-65'}`}
    >
      {/* Brand and Sidebar Toggle */}
      <div
        className={`flex h-20 shrink-0 items-center border-b border-white/10
          ${collapsed ? 'justify-center px-2' : 'justify-between gap-3 px-5'}`}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-colors hover:bg-white/10"
          >
            <Image
              src="/inventory-management.png"
              alt=""
              width={40}
              height={40}
              className="size-full object-contain"
            />
          </button>
        ) : (
          <>
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden">
                <Image
                  src="/inventory-management.png"
                  alt=""
                  width={40}
                  height={40}
                  className="size-full object-contain"
                />
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold tracking-tight">
                  Smart Inventory
                </h2>
                <p className="text-xs text-gray-400">Management System</p>
              </div>
            </div>

            {mobile ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                title="Close navigation menu"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <PanelLeftClose className="size-5" />
              </button>
            )}
          </>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-6 scrollbar-none [&::-webkit-scrollbar]:hidden">
        {collapsed ? (
          <div className="space-y-1.5">
            {allVisibleItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={item.title}
                  aria-label={item.title}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-11 items-center justify-center rounded-lg transition-colors ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'text-gray-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="size-5 shrink-0" />
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="space-y-7">
            {visibleGroups.map((group) => (
              <div key={group.title}>
                <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {group.title}
                </p>

                <div className="space-y-1.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? 'page' : undefined}
                        className={`flex h-11 items-center gap-3 rounded-lg px-3 transition-colors ${
                          active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'text-gray-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <Icon className="size-5 shrink-0" />
                        <span className="truncate text-sm font-medium">
                          {item.title}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="shrink-0 border-t border-white/10 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {mobile && (
            <div className="mb-4 md:hidden">
              <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Active warehouse
              </p>

              <WarehouseSwitcher
                warehouses={warehouses}
                selectedWarehouseId={selectedWarehouseId}
                variant="sidebar"
                onWarehouseSelected={onWarehouseSelected}
              />
            </div>
          )}

          <div className="px-2 text-center text-[11px] leading-5 antialiased">
            <p className="text-gray-400">Crafted with ❤️ by Sunny</p>
            <p className="mt-1 text-gray-500">
              Reach out to me at{" "}
              <a
                href="https://sraj.netlify.app"
                target="_blank"
                rel="noreferrer"
                className="whitespace-nowrap underline decoration-emerald-700 underline-offset-2 transition-colors hover:text-gray-300 hover:decoration-emerald-700"
              >
                sraj.netlify.app
              </a>
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
