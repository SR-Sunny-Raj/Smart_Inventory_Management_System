import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

type StatCardTone = 'emerald' | 'blue' | 'amber' | 'violet';

type StatCardDirection = 'up' | 'down' | 'neutral';

type StatCardSentiment = 'positive' | 'warning' | 'neutral';

type StatCardChange = {
  value: string;
  label: string;
  direction: StatCardDirection;
  sentiment: StatCardSentiment;
};

type StatCardProps = {
  title: string;
  value: string;
  description?: string;
  change?: StatCardChange;
  icon: LucideIcon;
  tone?: StatCardTone;
};

const toneStyles: Record<
  StatCardTone,
  {
    iconContainer: string;
    icon: string;
  }
> = {
  emerald: {
    iconContainer: 'bg-emerald-50',
    icon: 'text-emerald-600',
  },
  blue: {
    iconContainer: 'bg-sky-50',
    icon: 'text-sky-600',
  },
  amber: {
    iconContainer: 'bg-amber-50',
    icon: 'text-amber-600',
  },
  violet: {
    iconContainer: 'bg-violet-50',
    icon: 'text-violet-600',
  },
};

const sentimentStyles: Record<StatCardSentiment, string> = {
  positive: 'text-emerald-600',
  warning: 'text-amber-600',
  neutral: 'text-violet-600',
};

export function StatCard({
  title,
  value,
  description,
  change,
  icon: Icon,
  tone = 'emerald',
}: StatCardProps) {
  const styles = toneStyles[tone];

  return (
    <Card className="gap-0 border border-slate-200/80 py-0 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.45)] ring-0">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">{title}</p>

            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              {value}
            </p>
          </div>

          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${styles.iconContainer}`}
          >
            <Icon className={`size-5 ${styles.icon}`} />
          </div>
        </div>

        {change ? (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
            <span
              className={`inline-flex items-center gap-0.5 font-semibold ${
                sentimentStyles[change.sentiment]
              }`}
            >
              {change.direction === 'up' && (
                <ArrowUpRight className="size-3.5" />
              )}

              {change.direction === 'down' && (
                <ArrowDownRight className="size-3.5" />
              )}

              {change.value}
            </span>

            <span className="text-slate-400">{change.label}</span>
          </div>
        ) : (
          description && (
            <p className="mt-4 text-xs text-slate-500">{description}</p>
          )
        )}
      </CardContent>
    </Card>
  );
}
