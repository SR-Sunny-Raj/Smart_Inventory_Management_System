import type { InventoryReportStatus } from '@/features/reports/server/get-reports-overview';

export const inventoryReportStatusLabels: Record<
  InventoryReportStatus,
  string
> = {
  NOT_INITIALIZED: 'Not initialized',
  OUT_OF_STOCK: 'Out of stock',
  LOW_STOCK: 'Low stock',
  HEALTHY: 'Healthy',
};
