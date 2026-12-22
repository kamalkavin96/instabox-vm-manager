import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

import { Skeleton } from '@/components/ui/skeleton';

import { cn } from '@/lib/utils';

type StatsTone =
  'default' | 'success' | 'danger' | 'warning' | 'info' | 'purple' | 'orange';

const TONE_CLASSES: Record<StatsTone, string> = {
  default: 'bg-muted text-muted-foreground',

  success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',

  danger: 'bg-red-500/10 text-red-600 dark:text-red-400',

  warning: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',

  info: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',

  purple: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',

  orange: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
};

interface AtlasStatsCardProps {
  title: string;

  value?: ReactNode;

  description?: ReactNode;

  icon?: LucideIcon;

  tone?: StatsTone;

  isLoading?: boolean;

  className?: string;
}

export default function AtlasStatsCard({
  title,

  value,

  description,

  icon: Icon,

  tone = 'default',

  isLoading = false,

  className,
}: AtlasStatsCardProps) {
  return (
    <Card className={cn('h-full', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-muted-foreground text-sm font-medium">{title}</p>

            {isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold tracking-tight tabular-nums">
                {value ?? '—'}
              </div>
            )}

            {description && (
              <div className="text-muted-foreground text-xs">{description}</div>
            )}
          </div>

          {Icon && (
            <div
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-lg',

                TONE_CLASSES[tone]
              )}
            >
              <Icon className="size-5" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function AtlasCompactStat({
  title,
  value,
  icon: Icon,
  tone = 'default',
  isLoading,
}: AtlasStatsCardProps) {
  return (
    <div
      className="bg-card flex min-w-0 items-center gap-2 rounded-lg border
        px-2.5 py-1.5"
    >
      {Icon && (
        <span
          className={cn(
            'grid size-7 shrink-0 place-items-center rounded-md',
            TONE_CLASSES[tone]
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <div className="text-muted-foreground text-xs font-medium">{title}</div>
        {isLoading ? (
          <Skeleton className="h-5 w-10" />
        ) : (
          <div className="text-base leading-5 font-semibold tabular-nums">
            {value ?? '—'}
          </div>
        )}
      </div>
    </div>
  );
}
