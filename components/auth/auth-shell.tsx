import type { ReactNode } from 'react';
import Image from 'next/image';
import {
  ChartNoAxesCombined,
  ShieldCheck,
  Warehouse,
} from 'lucide-react';

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
  narrowScreenTypography?: 'default' | 'prominent';
};

const highlights = [
  {
    icon: Warehouse,
    title: 'Multi-warehouse visibility',
    description: 'Monitor inventory across every active location.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Operational insights',
    description: 'Track stock health, movements, and purchasing activity.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-based access',
    description: 'Keep administrative and operational actions protected.',
  },
] as const;

export function AuthShell({
  title,
  description,
  children,
  footer,
  narrowScreenTypography = 'default',
}: AuthShellProps) {
  const prominentNarrowTypography =
    narrowScreenTypography === 'prominent';

  return (
    <main className="min-h-dvh bg-slate-50 lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(30rem,0.95fr)] lg:overflow-hidden">
      <section className="relative hidden overflow-hidden bg-[#26332D] px-10 py-8 text-white lg:flex lg:h-dvh lg:min-h-0 lg:flex-col xl:px-14">
        <div
          aria-hidden="true"
          className="absolute -left-32 top-16 size-96 rounded-full bg-emerald-400/10 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="absolute -bottom-28 -right-20 size-96 rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center overflow-hidden">
            <Image
              src="/inventory-management.png"
              alt=""
              width={44}
              height={44}
              className="size-full object-contain"
            />
          </div>

          <div>
            <p className="font-semibold tracking-tight">Smart Inventory</p>
            <p className="text-xs text-slate-400">Management System</p>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-xl py-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-400">
            Inventory made simpler
          </p>

          <h2 className="mt-5 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            Make every inventory decision with confidence.
          </h2>

          <p className="mt-5 max-w-lg text-base leading-8 text-slate-300">
            One workspace for inventory health, warehouse operations, purchasing
            workflows, and role-aware collaboration.
          </p>

          <div className="mt-7 space-y-3">
            {highlights.map((highlight) => {
              const Icon = highlight.icon;

              return (
                <div
                  key={highlight.title}
                  className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold">{highlight.title}</h3>

                    <p className="mt-1 text-sm leading-6 text-slate-400">
                      {highlight.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Secure authentication · Role-based authorization · Privacy-friendly
          demo access
        </p>
      </section>

      <section className="flex min-h-dvh items-start justify-center px-4 py-6 sm:px-6 lg:h-dvh lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:py-6">
        <div className="my-auto w-full max-w-lg">
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center overflow-hidden">
              <Image
                src="/inventory-management.png"
                alt=""
                width={40}
                height={40}
                className="size-full object-contain"
              />
            </div>

            <div>
              <p
                className={
                  prominentNarrowTypography
                    ? 'text-lg font-semibold text-slate-950'
                    : 'text-sm font-semibold text-slate-950'
                }
              >
                Smart Inventory
              </p>
              <p
                className={
                  prominentNarrowTypography
                    ? 'text-sm text-slate-500'
                    : 'text-xs text-slate-500'
                }
              >
                Management System
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-5">
              <p
                className={
                  prominentNarrowTypography
                    ? 'text-base font-semibold text-emerald-700 lg:text-sm'
                    : 'text-sm font-semibold text-emerald-700'
                }
              >
                Welcome
              </p>

              <h1
                className={`mt-1.5 font-semibold tracking-tight text-slate-950 ${
                  prominentNarrowTypography
                    ? 'text-2xl lg:text-3xl'
                    : 'text-3xl'
                }`}
              >
                {title}
              </h1>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </div>

            {children}

            <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
              {footer}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
