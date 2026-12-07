import { UserRole } from '@/app/generated/prisma/enums';

export type Permission =
  | 'products:read'
  | 'products:create'
  | 'products:update'
  | 'products:delete'
  | 'inventory:read'
  | 'inventory:adjust'
  | 'inventory:transfer'
  | 'suppliers:read'
  | 'suppliers:manage'
  | 'purchaseOrders:read'
  | 'purchaseOrders:create'
  | 'purchaseOrders:manage'
  | 'reports:read'
  | 'reports:export'
  | 'users:manage'
  | 'warehouses:manage';

const rolePermissions: Record<UserRole, Permission[]> = {
  [UserRole.ADMIN]: [
    'products:read',
    'products:create',
    'products:update',
    'products:delete',
    'inventory:read',
    'inventory:adjust',
    'inventory:transfer',
    'suppliers:read',
    'suppliers:manage',
    'purchaseOrders:read',
    'purchaseOrders:create',
    'purchaseOrders:manage',
    'reports:read',
    'reports:export',
    'users:manage',
    'warehouses:manage',
  ],

  [UserRole.MANAGER]: [
    'products:read',
    'products:create',
    'products:update',
    'inventory:read',
    'inventory:adjust',
    'inventory:transfer',
    'suppliers:read',
    'suppliers:manage',
    'purchaseOrders:read',
    'purchaseOrders:create',
    'purchaseOrders:manage',
    'reports:read',
    'reports:export',
  ],

  [UserRole.VIEWER]: [
    'products:read',
    'inventory:read',
    'suppliers:read',
    'purchaseOrders:read',
    'reports:read',
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}
