'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { RefreshCcw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

type DashboardErrorProps = {
  error: unknown;
  retry: () => void;
};

export default function DashboardError({ error, retry }: DashboardErrorProps) {
  useEffect(() => {
    console.error('Dashboard route failed:', error);
  }, [error]);

  const digest =
    error instanceof Error &&
    'digest' in error &&
    typeof error.digest === 'string'
      ? error.digest
      : null;

  return (
    <div className="mx-auto flex min-h-112 w-full max-w-7xl items-center justify-center">
      <div className="w-full max-w-lg rounded-2xl border border-red-200 bg-white px-6 py-10 text-center shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-red-700">
          <TriangleAlert className="size-7" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
          Something went wrong
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          We could not load this section of the application. The problem may be
          temporary.
        </p>

        {digest && (
          <p className="mt-3 font-mono text-xs text-slate-400">
            Reference: {digest}
          </p>
        )}

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button type="button" onClick={() => retry()}>
            <RefreshCcw aria-hidden="true" />
            Try again
          </Button>

          <Link
            href="/dashboard"
            className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
          >
            Return to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
