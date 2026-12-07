import 'server-only';

import { hasPermission } from '@/lib/permissions';
import { requirePermission } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';

export type ManagedCategory = {
  id: string;
  name: string;
  description: string | null;
  productCount: number;
  createdAt: string;
};

export type ManagedProduct = {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  unitCost: string;
  sellingPrice: string | null;
  isActive: boolean;
  category: {
    id: string;
    name: string;
  };
  warehouseStock: {
    quantity: number;
    reorderLevel: number;
  } | null;
  stockedWarehouseCount: number;
  purchaseOrderItemCount: number;
  createdAt: string;
};

export type ProductManagementData = {
  products: ManagedProduct[];
  categories: ManagedCategory[];
  permissions: {
    canCreate: boolean;
    canUpdate: boolean;
    canDeactivate: boolean;
  };
};

export async function getProductsForManagement(
  selectedWarehouseId: string | null,
): Promise<ProductManagementData> {
  const session = await requirePermission('products:read');

  const [products, categories, selectedWarehouseStocks] = await Promise.all([
    prisma.product.findMany({
      orderBy: [
        {
          isActive: 'desc',
        },
        {
          name: 'asc',
        },
        {
          sku: 'asc',
        },
      ],
      select: {
        id: true,
        name: true,
        sku: true,
        description: true,
        unitCost: true,
        sellingPrice: true,
        isActive: true,
        createdAt: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            inventoryStocks: true,
            purchaseOrderItems: true,
          },
        },
      },
    }),

    prisma.category.findMany({
      orderBy: {
        name: 'asc',
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        _count: {
          select: {
            products: true,
          },
        },
      },
    }),

    selectedWarehouseId
      ? prisma.inventoryStock.findMany({
          where: {
            warehouseId: selectedWarehouseId,
          },
          select: {
            productId: true,
            quantity: true,
            reorderLevel: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const selectedStockByProductId = new Map(
    selectedWarehouseStocks.map((stock) => [
      stock.productId,
      {
        quantity: stock.quantity,
        reorderLevel: stock.reorderLevel,
      },
    ]),
  );

  return {
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      description: product.description,
      unitCost: product.unitCost.toFixed(2),
      sellingPrice: product.sellingPrice?.toFixed(2) ?? null,
      isActive: product.isActive,
      category: product.category,
      warehouseStock: selectedStockByProductId.get(product.id) ?? null,
      stockedWarehouseCount: product._count.inventoryStocks,
      purchaseOrderItemCount: product._count.purchaseOrderItems,
      createdAt: product.createdAt.toISOString(),
    })),

    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      description: category.description,
      productCount: category._count.products,
      createdAt: category.createdAt.toISOString(),
    })),

    permissions: {
      canCreate: hasPermission(session.user.role, 'products:create'),
      canUpdate: hasPermission(session.user.role, 'products:update'),
      canDeactivate: hasPermission(session.user.role, 'products:delete'),
    },
  };
}
