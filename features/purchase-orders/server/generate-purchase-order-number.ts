import 'server-only';

import type { Prisma } from '@/app/generated/prisma/client';

type PurchaseOrderSequenceRow = {
  sequenceValue: bigint;
};

export async function generatePurchaseOrderNumber(
  transaction: Prisma.TransactionClient,
): Promise<string> {
  const rows = await transaction.$queryRaw<PurchaseOrderSequenceRow[]>`
      SELECT nextval(
        'public.purchase_order_number_seq'
      ) AS "sequenceValue"
    `;

  const sequenceValue = rows[0]?.sequenceValue;

  if (sequenceValue === undefined) {
    throw new Error(
      'PostgreSQL did not return a purchase-order sequence value.',
    );
  }

  const creationYear = new Date().getUTCFullYear();

  const formattedSequence = sequenceValue.toString().padStart(6, '0');

  return `PO-${creationYear}-${formattedSequence}`;
}
