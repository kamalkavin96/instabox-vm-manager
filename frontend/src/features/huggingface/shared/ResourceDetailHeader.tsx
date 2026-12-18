import type { ReactNode } from 'react';
import { Clock } from 'lucide-react';

interface ResourceDetailHeaderProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  badges?: ReactNode;
  description?: string | null;
  syncedAt?: string | number | null;
  syncLabel?: string;
  syncHint?: string;
  actions: ReactNode;
}

/**
 * Shared detail toolbar for Spaces, Buckets, Models and Datasets.
 * Responsive to the workspace width, not the viewport/sidebar width.
 */
export default function ResourceDetailHeader({
  title,
  subtitle,
  icon,
  badges,
  description,
  syncedAt,
  syncLabel = 'Last synced',
  syncHint,
  actions,
}: Readonly<ResourceDetailHeaderProps>) {
  const date = syncedAt == null || syncedAt === '' ? null : new Date(syncedAt);
  const validDate = date && !Number.isNaN(date.getTime()) ? date : null;

  return (
    <header className="min-w-0 rounded-lg border bg-card px-3 py-3 sm:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_32rem] flex-wrap items-start gap-x-4 gap-y-2">
          <div className="flex min-w-0 max-w-full items-center gap-3 sm:max-w-[21rem]">
            <div aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-primary/5 text-xl text-primary">
              {icon}
            </div>
            <div className="min-w-0">
              <h1 className="break-words text-lg font-semibold leading-tight [overflow-wrap:anywhere]" title={title}>
                {title}
              </h1>
              <p className="mt-0.5 break-all font-mono text-xs leading-relaxed text-muted-foreground" title={subtitle}>
                {subtitle}
              </p>
              {description?.trim() && (
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]" title={description}>
                  {description}
                </p>
              )}
            </div>
          </div>

          <div className="flex min-w-0 max-w-full flex-col items-start gap-1.5 self-start sm:max-w-[18rem]">
            {badges && (
              <div className="flex max-w-full flex-wrap items-center gap-1.5">
                {badges}
              </div>
            )}
            <div className="flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground" title={syncHint ?? validDate?.toISOString()}>
              <Clock aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="whitespace-nowrap">{syncLabel}:</span>
              {validDate ? (
                <time dateTime={validDate.toISOString()} className="tabular-nums">
                  {validDate.toLocaleString()}
                </time>
              ) : (
                <span>Not available</span>
              )}
            </div>
          </div>

        </div>

        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
          {actions}
        </div>
      </div>
    </header>
  );
}
