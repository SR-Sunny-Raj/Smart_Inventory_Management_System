import {
  StockMovementType,
  type StockMovementType as StockMovementTypeValue,
} from '@/app/generated/prisma/enums';

export const stockMovementLabels: Record<StockMovementTypeValue, string> = {
  [StockMovementType.IN]: 'Stock received',
  [StockMovementType.OUT]: 'Stock issued',
  [StockMovementType.ADJUSTMENT_IN]: 'Adjustment in',
  [StockMovementType.ADJUSTMENT_OUT]: 'Adjustment out',
  [StockMovementType.TRANSFER_IN]: 'Transfer in',
  [StockMovementType.TRANSFER_OUT]: 'Transfer out',
};

export const stockMovementOptions = Object.values(StockMovementType);

export function isStockMovementType(
  value: string,
): value is StockMovementTypeValue {
  return stockMovementOptions.some((movementType) => movementType === value);
}

export function isInboundMovement(type: StockMovementTypeValue): boolean {
  return (
    type === StockMovementType.IN ||
    type === StockMovementType.ADJUSTMENT_IN ||
    type === StockMovementType.TRANSFER_IN
  );
}
