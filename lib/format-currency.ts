const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  currencyDisplay: 'symbol',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const wholeCurrencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  currencyDisplay: 'symbol',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

function getNumericValue(value: number | string): number {
  const numericValue = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numericValue)) {
    throw new TypeError('Currency value must be a finite number.');
  }

  return numericValue;
}

export function formatCurrency(value: number | string): string {
  return currencyFormatter.format(getNumericValue(value));
}

export function formatWholeCurrency(value: number | string): string {
  return wholeCurrencyFormatter.format(getNumericValue(value));
}
