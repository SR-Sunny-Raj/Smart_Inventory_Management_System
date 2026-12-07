import Link from 'next/link';
import {
  ArrowLeft,
  CircleAlert,
  Package,
  Truck,
  Warehouse,
} from 'lucide-react';
import { PurchaseOrderDraftForm } from '@/components/purchase-orders/purchase-order-draft-form';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getIndiaDateOnly } from '@/features/purchase-orders/lib/purchase-order-draft-input';
import { getPurchaseOrderFormOptions } from '@/features/purchase-orders/server/get-purchase-order-form-options';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';

export const instant = false;

export default async function NewPurchaseOrderPage() {
  const warehouseContext = await getWarehouseContext();

  const selectedWarehouse = warehouseContext.selectedWarehouse;

  if (!selectedWarehouse) {
    return (
      <div className="mx-auto w-full max-w-7xl">
        <Link
          href="/purchase-orders"
          className={buttonVariants({
            variant: 'ghost',
          })}
        >
          <ArrowLeft aria-hidden="true" />
          Purchase orders
        </Link>

        <div className="mt-6 flex min-h-96 items-center justify-center">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <Warehouse className="size-7" aria-hidden="true" />
            </div>

            <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
              No active warehouse
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              A purchase order must belong to an active destination warehouse.
            </p>

            <p className="mt-4 text-xs leading-5 text-slate-500">
              Ask an administrator to create or reactivate a warehouse before
              creating purchase orders.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const formOptions = await getPurchaseOrderFormOptions(selectedWarehouse.id);

  if (!formOptions) {
    return (
      <div className="mx-auto w-full max-w-7xl">
        <Link
          href="/purchase-orders"
          className={buttonVariants({
            variant: 'ghost',
          })}
        >
          <ArrowLeft aria-hidden="true" />
          Purchase orders
        </Link>

        <div className="mt-6 flex min-h-96 items-center justify-center">
          <div className="w-full max-w-lg rounded-2xl border border-amber-200 bg-amber-50 px-6 py-10 text-center shadow-sm">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <CircleAlert className="size-7" aria-hidden="true" />
            </div>

            <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
              Warehouse unavailable
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              The selected warehouse is no longer active or could not be found.
            </p>

            <p className="mt-4 text-xs leading-5 text-slate-500">
              Select another active warehouse from the application header and
              try again.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const hasSuppliers = formOptions.suppliers.length > 0;

  const hasProducts = formOptions.products.length > 0;

  const hasRequiredOptions = hasSuppliers && hasProducts;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <Link
        href="/purchase-orders"
        className={buttonVariants({
          variant: 'ghost',
        })}
      >
        <ArrowLeft aria-hidden="true" />
        Purchase orders
      </Link>

      <div className="mt-6">
        <div>
          <p className="text-sm font-medium text-slate-500">Purchasing</p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            New purchase order
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Prepare a Draft order for{' '}
            <span className="font-medium text-slate-800">
              {formOptions.warehouse.name}
            </span>
            . You can review and edit the Draft before submitting it to the
            supplier.
          </p>
        </div>

        {!hasRequiredOptions ? (
          <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-amber-200 py-0 shadow-sm">
            <CardHeader className="border-b border-amber-200 bg-amber-50 px-5 py-5 sm:px-6">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <CircleAlert className="size-5" aria-hidden="true" />
                </div>

                <div>
                  <CardTitle className="text-base font-semibold text-slate-950">
                    Purchasing setup is incomplete
                  </CardTitle>

                  <CardDescription className="mt-1">
                    Complete the missing requirements before creating a purchase
                    order.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="grid gap-4 p-5 sm:p-6 lg:grid-cols-2">
              {!hasSuppliers && (
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Truck className="size-5" aria-hidden="true" />
                  </div>

                  <h2 className="mt-4 font-semibold text-slate-950">
                    No active suppliers
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    A Draft order requires an active supplier. Existing inactive
                    suppliers cannot be used for new orders.
                  </p>

                  <Link
                    href="/suppliers"
                    className={`${buttonVariants({
                      variant: 'outline',
                    })} mt-5`}
                  >
                    Manage suppliers
                  </Link>
                </div>
              )}

              {!hasProducts && (
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                    <Package className="size-5" aria-hidden="true" />
                  </div>

                  <h2 className="mt-4 font-semibold text-slate-950">
                    No active products
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    A Draft order requires at least one active product from the
                    global product catalog.
                  </p>

                  <Link
                    href="/products"
                    className={`${buttonVariants({
                      variant: 'outline',
                    })} mt-5`}
                  >
                    Manage products
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6">
            <PurchaseOrderDraftForm
              mode="create"
              warehouse={formOptions.warehouse}
              suppliers={formOptions.suppliers}
              products={formOptions.products}
              minimumExpectedDate={getIndiaDateOnly()}
            />
          </div>
        )}
      </div>
    </div>
  );
}
