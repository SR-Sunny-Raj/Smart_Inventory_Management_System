import { NextResponse } from 'next/server';
import { createCsvFilename, serializeCsv } from '@/features/reports/lib/csv';
import { getReportsOverview } from '@/features/reports/server/get-reports-overview';
import { getWarehouseContext } from '@/features/warehouses/server/get-warehouse-context';
import { authorizeApiRequest } from '@/lib/auth-guard';

const purchasingHeaders = [
  'Warehouse',
  'Warehouse Code',
  'Supplier',
  'Supplier Status',
  'Total Orders',
  'Open Orders',
  'Received Orders',
  'Ordered Value INR',
  'Received Value INR',
] as const;

export async function GET() {
  const authorization = await authorizeApiRequest('reports:export');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'You must be signed in to export reports.'
            : 'You do not have permission to export reports.',
      },
      {
        status: authorization.status,
      },
    );
  }

  try {
    const warehouseContext = await getWarehouseContext();

    const selectedWarehouse = warehouseContext.selectedWarehouse;

    if (!selectedWarehouse) {
      return NextResponse.json(
        {
          success: false,
          message: 'Select an active warehouse before exporting reports.',
        },
        {
          status: 409,
        },
      );
    }

    const reports = await getReportsOverview(selectedWarehouse.id);

    if (!reports) {
      return NextResponse.json(
        {
          success: false,
          message: 'The selected warehouse is no longer available.',
        },
        {
          status: 404,
        },
      );
    }

    const rows = reports.purchasing.supplierPerformance.map((row) => [
      reports.warehouse.name,
      reports.warehouse.code,
      row.supplier.name,
      row.supplier.isActive ? 'Active' : 'Inactive',
      row.totalOrderCount,
      row.openOrderCount,
      row.receivedOrderCount,
      row.totalOrderedValue,
      row.totalReceivedValue,
    ]);

    const csv = serializeCsv(purchasingHeaders, rows);

    const filename = createCsvFilename(
      reports.warehouse.code,
      'supplier-performance',
    );

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Purchasing report export failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not export the purchasing report. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
