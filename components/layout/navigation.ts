import {
  LayoutDashboard,
  Package,
  Warehouse,
  Truck,
  ClipboardList,
  ChartNoAxesCombined,
  Settings,
  Users,
  Building2,
  type LucideIcon,
} from 'lucide-react';

export type NavigationItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
};

export type NavigationGroup = {
  title: string;
  items: NavigationItem[];
};

export const navigationGroups: NavigationGroup[] = [
  {
    title: 'Main',
    items: [
      {
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
      {
        title: 'Products',
        href: '/products',
        icon: Package,
      },
      {
        title: 'Inventory',
        href: '/inventory',
        icon: Warehouse,
      },
    ],
  },
  {
    title: 'Management',
    items: [
      {
        title: 'Suppliers',
        href: '/suppliers',
        icon: Truck,
      },
      {
        title: 'Purchase Orders',
        href: '/purchase-orders',
        icon: ClipboardList,
      },
    ],
  },
  {
    title: 'Insights',
    items: [
      {
        title: 'Reports',
        href: '/reports',
        icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        title: 'Warehouses',
        href: '/warehouses',
        icon: Building2,
        adminOnly: true,
      },
      {
        title: 'Settings',
        href: '/settings',
        icon: Settings,
      },
      {
        title: 'Users',
        href: '/users',
        icon: Users,
        adminOnly: true,
      },
    ],
  },
];
