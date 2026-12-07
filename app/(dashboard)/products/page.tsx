import { Boxes, CircleCheckBig, Package, Tags } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  getProductsForManagement,
  type ManagedProduct,
} from '@/features/products/server/get-products-for-management';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';
import { CategoryFormDialog } from '@/components/products/category-form-dialog';
import { ProductFormDialog } from '@/components/products/product-form-dialog';
import { formatCurrency } from '@/lib/format-currency';
import { ProductStatusControl } from '@/components/products/product-status-control';
import { CategoryDeleteControl } from '@/components/products/category-delete-control';

export const instant = false;

type StockPresentation = {
  label: string;
  description: string;
  className: string;
};

function getStockPresentation(
  product: ManagedProduct,
  hasSelectedWarehouse: boolean,
): StockPresentation {
  if (!hasSelectedWarehouse) {
    return {
      label: 'Unavailable',
      description: 'No active warehouse',
      className: 'bg-slate-100 text-slate-600',
    };
  }

  if (!product.warehouseStock) {
    return {
      label: 'Not stocked',
      description: 'No stock record',
      className: 'bg-slate-100 text-slate-600',
    };
  }

  if (product.warehouseStock.quantity === 0) {
    return {
      label: 'Out of stock',
      description: `Reorder at ${product.warehouseStock.reorderLevel}`,
      className: 'bg-red-50 text-red-700',
    };
  }

  if (product.warehouseStock.quantity <= product.warehouseStock.reorderLevel) {
    return {
      label: 'Low stock',
      description: `Reorder at ${product.warehouseStock.reorderLevel}`,
      className: 'bg-amber-50 text-amber-700',
    };
  }

  return {
    label: 'Healthy',
    description: `Reorder at ${product.warehouseStock.reorderLevel}`,
    className: 'bg-emerald-50 text-emerald-700',
  };
}

export default async function ProductsPage() {
  const warehouseContext = await getWarehouseContext();
  const selectedWarehouse = warehouseContext.selectedWarehouse;

  const { products, categories, permissions } = await getProductsForManagement(
    selectedWarehouse?.id ?? null,
  );

  const activeProductCount = products.filter(
    (product) => product.isActive,
  ).length;

  const selectedWarehouseUnits = products.reduce(
    (total, product) => total + (product.warehouseStock?.quantity ?? 0),
    0,
  );

  const summaryItems = [
    {
      title: 'Total products',
      value: products.length,
      description: 'Products in the global catalog',
      icon: Package,
      iconClassName: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Active products',
      value: activeProductCount,
      description: 'Available for inventory operations',
      icon: CircleCheckBig,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Categories',
      value: categories.length,
      description: 'Product catalog classifications',
      icon: Tags,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
    {
      title: 'Warehouse units',
      value: selectedWarehouseUnits,
      description: selectedWarehouse
        ? `Current units at ${selectedWarehouse.name}`
        : 'No active warehouse selected',
      icon: Boxes,
      iconClassName: 'bg-amber-50 text-amber-700',
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <section
        aria-label="Product summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryItems.map((item) => {
          const Icon = item.icon;

          return (
            <Card
              key={item.title}
              className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm"
            >
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-500">
                    {item.title}
                  </p>

                  <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                    {item.value.toLocaleString()}
                  </p>

                  <p className="mt-1 truncate text-xs leading-5 text-slate-500">
                    {item.description}
                  </p>
                </div>

                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.iconClassName}`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-950">
                Product catalog
              </CardTitle>

              <CardDescription className="mt-1">
                {selectedWarehouse
                  ? `Catalog details and stock levels at ${selectedWarehouse.name}.`
                  : 'Catalog details are available, but stock requires an active warehouse.'}
              </CardDescription>
            </div>

            {permissions.canCreate && (
              <ProductFormDialog mode="create" categories={categories} />
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {products.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <Package className="size-6" aria-hidden="true" />
              </div>

              <h2 className="mt-4 text-base font-semibold text-slate-950">
                No products configured
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Add the first product to begin building the inventory catalog.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:p-5 xl:hidden">
                {products.map((product) => {
                  const stockPresentation = getStockPresentation(
                    product,
                    Boolean(selectedWarehouse),
                  );

                  return (
                    <article
                      key={product.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                          <Package className="size-5" aria-hidden="true" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold text-slate-900">
                                {product.name}
                              </h3>

                              <p className="mt-0.5 font-mono text-xs text-slate-500">
                                {product.sku}
                              </p>
                            </div>

                            <span
                              className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                product.isActive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {product.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>

                          {product.description && (
                            <p className="mt-2 text-xs leading-5 text-slate-500">
                              {product.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                        <div className="min-w-0">
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Category
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {product.category.name}
                          </dd>
                        </div>

                        <div className="min-w-0">
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Unit cost
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {formatCurrency(product.unitCost)}
                          </dd>
                        </div>

                        <div className="min-w-0">
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Selling price
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {product.sellingPrice
                              ? formatCurrency(product.sellingPrice)
                              : 'Not set'}
                          </dd>
                        </div>

                        <div className="min-w-0">
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Selected warehouse
                          </dt>
                          <dd className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {product.warehouseStock
                                ? product.warehouseStock.quantity.toLocaleString()
                                : '—'}
                            </span>

                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${stockPresentation.className}`}
                            >
                              {stockPresentation.label}
                            </span>
                          </dd>
                          <p className="mt-1 text-xs text-slate-500">
                            {stockPresentation.description}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Stocked locations
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {product.stockedWarehouseCount.toLocaleString()}
                          </dd>
                        </div>

                        <div className="min-w-0">
                          <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                            Purchase orders
                          </dt>
                          <dd className="mt-1 text-sm font-medium text-slate-800">
                            {product.purchaseOrderItemCount.toLocaleString()}{' '}
                            order lines
                          </dd>
                        </div>
                      </dl>

                      {(permissions.canUpdate ||
                        permissions.canDeactivate) && (
                        <div className="mt-4 flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 pt-3">
                          {permissions.canUpdate && (
                            <ProductFormDialog
                              mode="edit"
                              product={product}
                              categories={categories}
                            />
                          )}

                          {permissions.canDeactivate && (
                            <ProductStatusControl product={product} />
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-275 border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-6"
                    >
                      Product
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Category
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Pricing
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Selected warehouse
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Locations
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Status
                    </th>

                    {(permissions.canUpdate || permissions.canDeactivate) && (
                      <th
                        scope="col"
                        className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => {
                    const stockPresentation = getStockPresentation(
                      product,
                      Boolean(selectedWarehouse),
                    );

                    return (
                      <tr
                        key={product.id}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                              <Package className="size-5" aria-hidden="true" />
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-60 truncate text-sm font-semibold text-slate-900">
                                {product.name}
                              </p>

                              <p className="mt-0.5 font-mono text-xs text-slate-500">
                                {product.sku}
                              </p>

                              {product.description && (
                                <p className="mt-1 max-w-72 truncate text-xs text-slate-500">
                                  {product.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                            {product.category.name}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <p className="text-sm font-medium text-slate-800">
                            {formatCurrency(product.unitCost)}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {product.sellingPrice
                              ? `${formatCurrency(product.sellingPrice)} selling`
                              : 'Selling price not set'}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <div className="flex items-center gap-3">
                            <p className="min-w-8 text-right text-sm font-semibold text-slate-900">
                              {product.warehouseStock
                                ? product.warehouseStock.quantity.toLocaleString()
                                : '—'}
                            </p>

                            <div>
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${stockPresentation.className}`}
                              >
                                {stockPresentation.label}
                              </span>

                              <p className="mt-1 text-xs text-slate-500">
                                {stockPresentation.description}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <p className="text-sm font-medium text-slate-800">
                            {product.stockedWarehouseCount.toLocaleString()}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {product.purchaseOrderItemCount.toLocaleString()}{' '}
                            order lines
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              product.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {product.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        {(permissions.canUpdate ||
                          permissions.canDeactivate) && (
                          <td className="whitespace-nowrap px-4 py-4">
                            <div className="flex items-center justify-end gap-1">
                              {permissions.canUpdate && (
                                <ProductFormDialog
                                  mode="edit"
                                  product={product}
                                  categories={categories}
                                />
                              )}

                              {permissions.canDeactivate && (
                                <ProductStatusControl product={product} />
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6 gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-950">
                Categories
              </CardTitle>

              <CardDescription className="mt-1">
                Classifications used to organize the product catalog.
              </CardDescription>
            </div>

            {permissions.canCreate && <CategoryFormDialog mode="create" />}
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6">
          {categories.length === 0 ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <Tags className="size-5" aria-hidden="true" />
              </div>

              <h2 className="mt-3 text-sm font-semibold text-slate-900">
                No categories configured
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Create a category before adding products.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {categories.map((category) => (
                <article
                  key={category.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                      <Tags className="size-4" aria-hidden="true" />
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200">
                        {category.productCount.toLocaleString()}{' '}
                        {category.productCount === 1 ? 'product' : 'products'}
                      </span>

                      {permissions.canUpdate && (
                        <CategoryFormDialog mode="edit" category={category} />
                      )}

                      {permissions.canDeactivate && (
                        <CategoryDeleteControl category={category} />
                      )}
                    </div>
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-slate-900">
                    {category.name}
                  </h3>

                  <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
                    {category.description ||
                      'No category description provided.'}
                  </p>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
