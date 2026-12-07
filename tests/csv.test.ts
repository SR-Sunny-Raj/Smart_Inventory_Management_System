import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCsvFilename,
  serializeCsv,
} from '../features/reports/lib/csv';

test('CSV output includes a UTF-8 BOM and CRLF rows', () => {
  const csv = serializeCsv(['Name', 'Quantity'], [['Keyboard', 5]]);

  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.equal(csv, '\uFEFF"Name","Quantity"\r\n"Keyboard",5\r\n');
});

test('CSV output escapes quotes and neutralizes spreadsheet formulas', () => {
  const csv = serializeCsv(
    ['Value'],
    [['=SUM(A1:A2)'], ['+1'], ['-1'], ['@command'], ['A "quoted" value']],
  );

  assert.equal(csv.includes(`"'=SUM(A1:A2)"`), true);
  assert.equal(csv.includes(`"'+1"`), true);
  assert.equal(csv.includes(`"'-1"`), true);
  assert.equal(csv.includes(`"'@command"`), true);
  assert.equal(csv.includes(`"A ""quoted"" value"`), true);
});

test('CSV filenames normalize unsafe warehouse characters', () => {
  const filename = createCsvFilename('  BLR Central / 01  ', 'inventory');

  assert.match(filename, /^blr-central-01-inventory-\d{4}-\d{2}-\d{2}\.csv$/);
});
