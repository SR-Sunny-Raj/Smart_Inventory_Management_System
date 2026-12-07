import {
  PurchaseOrderStatus,
  type PurchaseOrderStatus as PurchaseOrderStatusValue,
} from '@/app/generated/prisma/enums';

export const purchaseOrderStatusLabels: Record<
  PurchaseOrderStatusValue,
  string
> = {
  [PurchaseOrderStatus.DRAFT]: 'Draft',
  [PurchaseOrderStatus.ORDERED]: 'Ordered',
  [PurchaseOrderStatus.PARTIALLY_RECEIVED]: 'Partially received',
  [PurchaseOrderStatus.RECEIVED]: 'Received',
  [PurchaseOrderStatus.CANCELLED]: 'Cancelled',
};

export const purchaseOrderStatusDescriptions: Record<
  PurchaseOrderStatusValue,
  string
> = {
  [PurchaseOrderStatus.DRAFT]:
    'The order is being prepared and can still be edited.',

  [PurchaseOrderStatus.ORDERED]:
    'The order was submitted and is waiting for inventory receipt.',

  [PurchaseOrderStatus.PARTIALLY_RECEIVED]:
    'Some ordered inventory has been received.',

  [PurchaseOrderStatus.RECEIVED]: 'All ordered inventory has been received.',

  [PurchaseOrderStatus.CANCELLED]:
    'The order was cancelled and will not be received.',
};

export const purchaseOrderStatusStyles: Record<
  PurchaseOrderStatusValue,
  string
> = {
  [PurchaseOrderStatus.DRAFT]: 'bg-slate-100 text-slate-700',

  [PurchaseOrderStatus.ORDERED]: 'bg-blue-50 text-blue-700',

  [PurchaseOrderStatus.PARTIALLY_RECEIVED]: 'bg-amber-50 text-amber-700',

  [PurchaseOrderStatus.RECEIVED]: 'bg-emerald-50 text-emerald-700',

  [PurchaseOrderStatus.CANCELLED]: 'bg-red-50 text-red-700',
};

export const purchaseOrderStatusOptions = Object.values(PurchaseOrderStatus);

export function isPurchaseOrderStatus(
  value: string,
): value is PurchaseOrderStatusValue {
  return purchaseOrderStatusOptions.some((status) => status === value);
}
