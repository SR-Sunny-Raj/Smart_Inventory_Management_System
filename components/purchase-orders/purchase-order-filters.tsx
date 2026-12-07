'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { PurchaseOrderStatus } from '@/app/generated/prisma/enums';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  purchaseOrderStatusLabels,
  purchaseOrderStatusOptions,
} from '@/features/purchase-orders/lib/purchase-order-status';

type PurchaseOrderStatusFilter = 'ALL' | PurchaseOrderStatus;

type PurchaseOrderFiltersProps = {
  initialQuery: string;
  initialStatus: PurchaseOrderStatus | null;
};

export function PurchaseOrderFilters({
  initialQuery,
  initialStatus,
}: PurchaseOrderFiltersProps) {
  const router = useRouter();

  const [query, setQuery] = useState(initialQuery);

  const [status, setStatus] = useState<PurchaseOrderStatusFilter>(
    initialStatus ?? 'ALL',
  );

  const [isPending, startTransition] = useTransition();

  function navigate(nextQuery: string, nextStatus: PurchaseOrderStatusFilter) {
    const params = new URLSearchParams();
    const normalizedQuery = nextQuery.trim();

    if (normalizedQuery) {
      params.set('query', normalizedQuery);
    }

    if (nextStatus !== 'ALL') {
      params.set('status', nextStatus);
    }

    const queryString = params.toString();

    startTransition(() => {
      router.push(
        queryString ? `/purchase-orders?${queryString}` : '/purchase-orders',
      );
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    navigate(query, status);
  }

  function handleClear() {
    setQuery('');
    setStatus('ALL');
    navigate('', 'ALL');
  }

  const filtersApplied = initialQuery.length > 0 || initialStatus !== null;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 lg:flex-row lg:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />

        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search order number or supplier..."
          maxLength={100}
          disabled={isPending}
          className="h-9 pl-9"
          aria-label="Search purchase orders"
        />
      </div>

      <Select<PurchaseOrderStatusFilter>
        value={status}
        onValueChange={(nextStatus) => setStatus(nextStatus ?? 'ALL')}
        disabled={isPending}
      >
        <SelectTrigger
          aria-label="Purchase order status"
          className="h-9 w-full lg:w-52"
        >
          <SelectValue />
        </SelectTrigger>

        <SelectContent
          align="end"
          alignItemWithTrigger={false}
          className="min-w-60"
        >
          <SelectGroup>
            <SelectLabel>Order status</SelectLabel>

            <SelectItem value="ALL">All statuses</SelectItem>

            {purchaseOrderStatusOptions.map((orderStatus) => (
              <SelectItem key={orderStatus} value={orderStatus}>
                {purchaseOrderStatusLabels[orderStatus]}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <div className="flex items-center gap-2">
        <Button
          type="submit"
          disabled={isPending}
          className="flex-1 lg:flex-none"
        >
          <Search aria-hidden="true" />

          {isPending ? 'Filtering...' : 'Filter'}
        </Button>

        {filtersApplied && (
          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
            disabled={isPending}
            aria-label="Clear purchase order filters"
          >
            <X aria-hidden="true" />
            Clear
          </Button>
        )}
      </div>
    </form>
  );
}
