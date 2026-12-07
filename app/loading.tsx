import { LoaderCircle } from 'lucide-react';

export default function RootLoading() {
  return (
    <main
      className="flex min-h-dvh items-center justify-center bg-slate-50"
      role="status"
      aria-label="Loading application"
    >
      <div className="flex flex-col items-center gap-3 text-slate-600">
        <LoaderCircle className="size-7 animate-spin" aria-hidden="true" />
        <p className="text-sm font-medium">Loading Smart Inventory...</p>
      </div>
    </main>
  );
}
