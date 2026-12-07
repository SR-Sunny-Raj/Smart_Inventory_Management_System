'use client';

import { useState } from 'react';
import { LoaderCircle, Warehouse } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { WarehouseOption } from '@/features/warehouses/lib/warehouse-context';

type WarehouseSwitcherProps = {
  warehouses: WarehouseOption[];
  selectedWarehouseId: string | null;
  variant?: 'header' | 'sidebar';
  onWarehouseSelected?: () => void;
};

function getResponseMessage(body: unknown): string | null {
  if (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
  ) {
    return body.message;
  }

  return null;
}

export function WarehouseSwitcher(props: WarehouseSwitcherProps) {
  return (
    <WarehouseSwitcherControl
      key={props.selectedWarehouseId ?? 'no-warehouse'}
      {...props}
    />
  );
}

function WarehouseSwitcherControl({
  warehouses,
  selectedWarehouseId,
  variant = 'header',
  onWarehouseSelected,
}: WarehouseSwitcherProps) {
  const router = useRouter();

  const [selectedId, setSelectedId] = useState(selectedWarehouseId ?? '');
  const [isChanging, setIsChanging] = useState(false);
  const [error, setError] = useState('');

  const headerVariant = variant === 'header';

  const selectedWarehouse =
    warehouses.find((warehouse) => warehouse.id === selectedId) ?? null;

  async function handleWarehouseChange(nextWarehouseId: string | null) {
    if (!nextWarehouseId || nextWarehouseId === selectedId || isChanging) {
      return;
    }

    const previousWarehouseId = selectedId;

    setSelectedId(nextWarehouseId);
    setIsChanging(true);
    setError('');

    try {
      const response = await fetch('/api/warehouse-context', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          warehouseId: nextWarehouseId,
        }),
      });

      const body: unknown = await response.json();
      const message =
        getResponseMessage(body) ?? 'We could not change the active warehouse.';

      if (!response.ok) {
        throw new Error(message);
      }

      onWarehouseSelected?.();
      router.refresh();
    } catch (error) {
      setSelectedId(previousWarehouseId);

      setError(
        error instanceof Error
          ? error.message
          : 'We could not change the active warehouse.',
      );
    } finally {
      setIsChanging(false);
    }
  }

  return (
    <div
      className={headerVariant ? 'relative w-52 xl:w-64' : 'relative w-full'}
    >
      <label htmlFor={`warehouse-switcher-${variant}`} className="sr-only">
        Active warehouse
      </label>

      <Select<string>
        value={selectedId || null}
        onValueChange={handleWarehouseChange}
        disabled={isChanging || warehouses.length === 0}
      >
        <SelectTrigger
          id={`warehouse-switcher-${variant}`}
          aria-label="Active warehouse"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `warehouse-switcher-error-${variant}` : undefined
          }
          className={
            headerVariant
              ? 'data-[size=default]:h-11 w-full gap-2.5 rounded-xl border-slate-200 bg-slate-50/80 px-2.5 shadow-sm hover:border-slate-300 hover:bg-white focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20'
              : 'data-[size=default]:h-11 w-full gap-2.5 rounded-xl border-white/10 bg-white/5 px-2.5 text-white hover:bg-white/10 focus-visible:border-emerald-400 focus-visible:ring-emerald-400/20'
          }
        >
          <span
            className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${
              headerVariant
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-emerald-400/15 text-emerald-300'
            }`}
          >
            {isChanging ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Warehouse className="size-4" aria-hidden="true" />
            )}
          </span>

          <SelectValue className="min-w-0 overflow-hidden">
            <span className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <span
                className={`truncate text-sm font-semibold ${
                  headerVariant ? 'text-slate-800' : 'text-white'
                }`}
              >
                {selectedWarehouse?.name ?? 'No active warehouse'}
              </span>

              <span
                className={`truncate text-[10px] font-medium uppercase tracking-wider ${
                  headerVariant ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                {selectedWarehouse?.code ?? 'Warehouse unavailable'}
              </span>
            </span>
          </SelectValue>
        </SelectTrigger>

        <SelectContent
          align={headerVariant ? 'end' : 'start'}
          alignItemWithTrigger={false}
          className="min-w-72 p-1.5"
        >
          <SelectGroup className="p-0">
            <SelectLabel className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider">
              Switch warehouse
            </SelectLabel>

            {warehouses.map((warehouse) => (
              <SelectItem
                key={warehouse.id}
                value={warehouse.id}
                className="overflow-hidden py-2.5 pr-9 pl-2"
              >
                <span className="flex min-w-0 w-full flex-1 items-center gap-3 overflow-hidden">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <Warehouse className="size-4" aria-hidden="true" />
                  </span>

                  <span className="flex min-w-0 flex-1 flex-col overflow-hidden">
                    <span className="truncate font-medium text-slate-900">
                      {warehouse.name}
                    </span>

                    <span className="truncate font-mono text-xs text-slate-500">
                      {warehouse.code}
                    </span>
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {error && (
        <p
          id={`warehouse-switcher-error-${variant}`}
          role="alert"
          className={
            headerVariant
              ? 'absolute right-0 top-[calc(100%+0.5rem)] z-50 w-72 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs leading-5 text-red-700 shadow-lg'
              : 'mt-2 rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-xs leading-5 text-red-200'
          }
        >
          {error}
        </p>
      )}
    </div>
  );
}
