export type CsvCell = string | number | boolean | null | undefined;

function protectSpreadsheetValue(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }

  return value;
}

function serializeCell(cell: CsvCell): string {
  if (cell === null || cell === undefined) {
    return '';
  }

  if (typeof cell === 'number' || typeof cell === 'boolean') {
    return String(cell);
  }

  const protectedValue = protectSpreadsheetValue(cell);

  return `"${protectedValue.replaceAll('"', '""')}"`;
}

export function serializeCsv(
  headers: readonly string[],
  rows: readonly (readonly CsvCell[])[],
): string {
  const serializedRows = [
    headers.map(serializeCell).join(','),
    ...rows.map((row) => row.map(serializeCell).join(',')),
  ];

  return `\uFEFF${serializedRows.join('\r\n')}\r\n`;
}

export function createCsvFilename(
  warehouseCode: string,
  reportName: string,
): string {
  const safeWarehouseCode =
    warehouseCode
      .trim()
      .toLowerCase()
      .replaceAll(/[^a-z0-9_-]+/g, '-')
      .replaceAll(/^-+|-+$/g, '') || 'warehouse';

  const reportDate = new Date().toISOString().slice(0, 10);

  return `${safeWarehouseCode}-${reportName}-${reportDate}.csv`;
}
