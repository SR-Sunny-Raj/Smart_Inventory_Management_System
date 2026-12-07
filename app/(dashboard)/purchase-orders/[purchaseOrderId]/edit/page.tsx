import Link from 'next/link';
import { ArrowLeft, ClipboardList, Warehouse } from 'lucide-react';
import { redirect } from 'next/navigation';
import { PurchaseOrderDraftForm } from '@/components/purchase-orders/purchase-order-draft-form';
import { buttonVariants } from '@/components/ui/button';
import { getIndiaDateOnly } from '@/features/purchase-orders/lib/purchase-order-draft-input';
import { getPurchaseOrderDraftForEdit } from '@/features/purchase-orders/server/get-purchase-order-draft-for-edit';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';

export const instant = false;

type EditPurchaseOrderPageProps = {
  params: Promise<{
    purchaseOrderId: string;
  }>;
};

export default async function EditPurchaseOrderPage({
  params,
}: EditPurchaseOrderPageProps) {
  const warehouseContext = await getWarehouseContext();

  const selectedWarehouse = warehouseContext.selectedWarehouse;

  if (!selectedWarehouse) {
    return (
      <div className="mx-auto flex min-h-112 w-full max-w-7xl items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Warehouse className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
            No active warehouse
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Select an active warehouse before editing a purchase order.
          </p>

          <Link
            href="/purchase-orders"
            className={buttonVariants({
              className: 'mt-6',
            })}
          >
            <ArrowLeft aria-hidden="true" />
            Back to purchase orders
          </Link>
        </div>
      </div>
    );
  }

  const { purchaseOrderId } = await params;

  const result = await getPurchaseOrderDraftForEdit(
    purchaseOrderId,
    selectedWarehouse.id,
  );

  if (!result.success && result.code === 'order-not-draft') {
    redirect(`/purchase-orders/${purchaseOrderId}`);
  }

  if (!result.success) {
    return (
      <div className="mx-auto flex min-h-112 w-full max-w-7xl items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <ClipboardList className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
            Purchase Order unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            This Draft does not exist or does not belong to{' '}
            {selectedWarehouse.name}.
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            If it belongs to another warehouse, switch warehouses from the
            application header.
          </p>

          <Link
            href="/purchase-orders"
            className={buttonVariants({
              className: 'mt-6',
            })}
          >
            <ArrowLeft aria-hidden="true" />
            Back to purchase orders
          </Link>
        </div>
      </div>
    );
  }

  const { purchaseOrder, warehouse, suppliers, products } = result.data;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <Link
        href={`/purchase-orders/${purchaseOrder.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to {purchaseOrder.orderNumber}
      </Link>

      <div className="mt-6">
        <p className="text-sm font-medium text-slate-500">Purchasing</p>

        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          Edit Draft
        </h1>

        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Update supplier, delivery information, or line items for{' '}
          <span className="font-mono font-semibold text-slate-800">
            {purchaseOrder.orderNumber}
          </span>
          . Editing will no longer be available after the Draft is submitted.
        </p>
      </div>

      <div className="mt-6">
        <PurchaseOrderDraftForm
          mode="edit"
          purchaseOrder={purchaseOrder}
          warehouse={warehouse}
          suppliers={suppliers}
          products={products}
          minimumExpectedDate={getIndiaDateOnly()}
        />
      </div>
    </div>
  );
}
