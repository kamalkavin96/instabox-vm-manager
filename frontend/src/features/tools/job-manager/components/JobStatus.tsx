import { cn } from '@/lib/utils';

export function JobStatus({ status }: { status: string }) {
  const color = status === 'RUNNING' || status === 'WAITING'
    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
    : ['BACKOFF', 'RECOVERING', 'AWAITING_WORKER', 'STOPPING'].includes(status)
      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
      : ['ERROR', 'FAILED'].includes(status)
        ? 'bg-red-500/10 text-red-700 dark:text-red-400'
        : 'bg-muted text-muted-foreground';
  return <span className={cn('inline-flex whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium', color)}>
    {status.replace(/_/g, ' ')}
  </span>;
}

export function jobTime(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : '—';
}
