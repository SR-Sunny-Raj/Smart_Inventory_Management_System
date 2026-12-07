export default function DashboardLoading() {
  return (
    <div
      className="mx-auto w-full max-w-7xl animate-pulse"
      role="status"
      aria-label="Loading page"
    >
      <div className="h-4 w-32 rounded bg-slate-200" />

      <div className="mt-3 h-9 w-72 max-w-full rounded-lg bg-slate-200" />

      <div className="mt-3 h-4 w-full max-w-xl rounded bg-slate-100" />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({
          length: 4,
        }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="h-4 w-28 rounded bg-slate-100" />

            <div className="mt-4 h-8 w-24 rounded bg-slate-200" />

            <div className="mt-3 h-3 w-36 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {Array.from({
          length: 2,
        }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-200 p-5">
              <div className="h-5 w-40 rounded bg-slate-200" />

              <div className="mt-2 h-3 w-64 max-w-full rounded bg-slate-100" />
            </div>

            <div className="space-y-4 p-5">
              {Array.from({
                length: 4,
              }).map((__, rowIndex) => (
                <div key={rowIndex} className="flex items-center gap-4">
                  <div className="size-10 rounded-xl bg-slate-100" />

                  <div className="min-w-0 flex-1">
                    <div className="h-4 w-2/3 rounded bg-slate-200" />

                    <div className="mt-2 h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <span className="sr-only">Loading application data...</span>
    </div>
  );
}
