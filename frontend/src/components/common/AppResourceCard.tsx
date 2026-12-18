import type { ReactNode } from 'react';

import { ArrowUpRight, Loader2, AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';

type ResourceColor =
  'blue' | 'violet' | 'green' | 'amber' | 'red' | 'cyan' | 'orange' | 'neutral';

interface AppResourceCardProps {
  title: string;
  description?: string;
  icon: ReactNode;
  color?: ResourceColor;

  count?: number;
  countLabel?: string;

  loading?: boolean;
  fetching?: boolean;
  error?: boolean;

  disabled?: boolean;

  children?: ReactNode;
  actions?: ReactNode;

  manageLabel?: string;
  onClick?: () => void;
  onRetry?: () => void;
}

const colorStyles: Record<ResourceColor, string> = {
  blue: 'border-blue-500/15 bg-blue-500/10 text-blue-600 dark:text-blue-400',

  violet:
    'border-violet-500/15 bg-violet-500/10 text-violet-600 dark:text-violet-400',

  green:
    'border-emerald-500/15 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',

  amber:
    'border-amber-500/15 bg-amber-500/10 text-amber-600 dark:text-amber-400',

  red: 'border-red-500/15 bg-red-500/10 text-red-600 dark:text-red-400',

  cyan: 'border-cyan-500/15 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',

  orange:
    'border-orange-500/15 bg-orange-500/10 text-orange-600 dark:text-orange-400',

  neutral: 'border-border bg-muted text-muted-foreground',
};

export default function AppResourceCard({
  title,
  description,
  icon,
  color = 'blue',

  count,
  countLabel = 'Total Resources',

  loading = false,
  fetching = false,
  error = false,

  disabled = false,

  children,
  actions,

  manageLabel = 'Manage',
  onClick,
  onRetry,
}: AppResourceCardProps) {
  return (
    <Card
      className="group border-border bg-card hover:border-primary/30 flex h-full
        min-w-0 flex-col gap-0 overflow-hidden rounded-xl border py-0 shadow-sm
        transition-all duration-200 hover:shadow-md"
    >
      {/* ==================================
                HEADER
            ================================== */}

      <CardHeader className="min-w-0 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex size-10 shrink-0 items-center justify-center
              rounded-lg border [&_svg]:size-5 ${colorStyles[color]} `}
          >
            {icon}
          </div>

          <div className="min-w-0 flex-1">
            {onClick && !disabled ? (
              <button
                type="button"
                title={title}
                onClick={onClick}
                className="text-foreground hover:text-primary
                  focus-visible:ring-ring block w-full truncate text-left
                  text-sm leading-6 font-semibold transition-colors
                  focus-visible:ring-2 focus-visible:outline-none"
              >
                {title}
              </button>
            ) : (
              <h3 className="truncate text-sm leading-6 font-semibold">
                {title}
              </h3>
            )}

            {description && (
              <p
                title={description}
                className="text-muted-foreground line-clamp-2 text-xs leading-5"
              >
                {description}
              </p>
            )}
          </div>
        </div>
      </CardHeader>

      {/* ==================================
                CONTENT
            ================================== */}

      <CardContent className="min-w-0 flex-1 space-y-3 px-4 pb-4">
        <div
          className="border-border/70 bg-muted/20 min-w-0 space-y-2 rounded-lg
            border p-3"
        >
          <p className="text-muted-foreground text-[11px] font-medium">
            {countLabel}
          </p>

          <div className="flex min-h-9 items-center gap-2">
            {loading ? (
              <Loader2 className="text-muted-foreground size-6 animate-spin" />
            ) : error ? (
              <div className="flex flex-wrap items-center gap-2">
                <AlertCircle className="text-destructive size-4" />

                <span className="text-destructive text-xs">Unable to load</span>

                {onRetry && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={onRetry}
                  >
                    Retry
                  </Button>
                )}
              </div>
            ) : (
              <>
                <span
                  className="text-foreground text-3xl font-semibold
                    tracking-tight tabular-nums"
                >
                  {count === undefined ? '—' : count.toLocaleString()}
                </span>

                {fetching && (
                  <Loader2 className="text-muted-foreground size-4 animate-spin" />
                )}
              </>
            )}
          </div>
        </div>

        {/* ADDITIONAL RESOURCE STATISTICS */}

        <div className="flex min-h-6 min-w-0 flex-wrap items-center gap-1.5">
          {!loading && !error && children}
        </div>
      </CardContent>

      {/* ==================================
                FOOTER
            ================================== */}

      <CardFooter
        className="border-border bg-muted/25 mt-auto flex min-w-0 flex-wrap
          items-center justify-between gap-2 border-t px-4 py-3"
      >
        {/* CUSTOM ACTIONS */}

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {actions}
        </div>

        {/* MANAGE BUTTON */}

        {onClick && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={onClick}
            className="bg-background hover:border-primary/30 hover:bg-primary/5
              hover:text-primary h-8 shrink-0 gap-1.5 rounded-md px-3 text-xs
              font-medium transition-colors"
          >
            {manageLabel}

            <ArrowUpRight className="size-3.5" />
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
