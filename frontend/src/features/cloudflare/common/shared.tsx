import type { ReactNode } from 'react';
import { Copy, AlertCircle, ExternalLink, KeyRound, Building2, Database, Clock, Globe, Shield, Users, Tag, Network, CheckCircle2, Zap, Waypoints } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

export const selectClass = 'h-9 rounded-md border border-input bg-background px-3 text-sm min-w-0';
export const panelClass = 'rounded-md border border-border bg-card p-3';

export function Status({ value }: { value: string | null | undefined }) {
  const s = (value || 'UNKNOWN').toUpperCase();
  const positive = ['ACTIVE', 'SUCCESS', 'AVAILABLE', 'LIVE', 'OK', 'BOUND', 'CONNECTED', 'RUNNING', 'SUCCESSFUL', 'VALID', 'ENABLED'].includes(s);
  const negative = ['FAILED', 'UNAVAILABLE', 'ERROR', 'DELETED', 'STOPPED', 'DISABLED', 'EXPIRED'].includes(s);
  return (
    <Badge variant="outline" className={positive ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400' : negative ? 'border-red-500/30 text-red-600 dark:text-red-400' : 'text-muted-foreground'}>
      {value || 'Unknown'}
    </Badge>
  );
}

export function Loading() {
  return (
    <div className="space-y-3" aria-busy="true">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}

export function Failure({ error, retry }: { error: unknown; retry?: () => void }) {
  const msg = error instanceof Error ? error.message : String(error || 'An error occurred');
  return (
    <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive flex flex-wrap items-center gap-2">
      <AlertCircle size={17} />
      <span>{msg}</span>
      {retry && <Button size="sm" variant="outline" onClick={retry}>Retry</Button>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="border border-dashed rounded-lg py-12 text-center text-sm text-muted-foreground">{children}</div>;
}

export function CopyText({ value, hidden = false }: { value: string; hidden?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="truncate font-mono text-xs" title={hidden ? undefined : value}>
        {hidden ? '••••••••••••' : value}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0"
        aria-label="Copy"
        onClick={() => void navigator.clipboard.writeText(value).then(() => toast.success('Copied')).catch(() => toast.error('Clipboard unavailable'))}
      >
        <Copy size={14} />
      </Button>
    </div>
  );
}

export function DashboardLink({ url = 'https://dash.cloudflare.com/', label = 'Cloudflare Dashboard' }: { url?: string; label?: string }) {
  let href: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    href = parsed.href;
  } catch {
    return null;
  }
  return (
    <Button variant="outline" size="sm" asChild>
      <a href={href} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={14} />
        {label}
      </a>
    </Button>
  );
}

function labelIcon(label: string) {
  const l = label.toLowerCase();
  if (/total accounts|account|credential|key|secret|token/.test(l)) return [KeyRound, 'text-amber-600 dark:text-amber-400 bg-amber-500/10'] as const;
  if (/2fa|security|ssl|tls|firewall/.test(l)) return [Shield, 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'] as const;
  if (/api access|enabled/.test(l)) return [CheckCircle2, 'text-sky-600 dark:text-sky-400 bg-sky-500/10'] as const;
  if (/synchronized|sync|time|created|updated/.test(l)) return [Clock, 'text-orange-600 dark:text-orange-400 bg-orange-500/10'] as const;
  if (/worker|script|code/.test(l)) return [Zap, 'text-amber-600 dark:text-amber-400 bg-amber-500/10'] as const;
  if (/zone|domain|url|hostname|dns/.test(l)) return [Globe, 'text-teal-600 dark:text-teal-400 bg-teal-500/10'] as const;
  if (/tunnel|network|connection|route/.test(l)) return [Network, 'text-blue-600 dark:text-blue-400 bg-blue-500/10'] as const;
  if (/mesh|node|peer/.test(l)) return [Waypoints, 'text-violet-600 dark:text-violet-400 bg-violet-500/10'] as const;
  if (/database|d1|storage|r2/.test(l)) return [Database, 'text-sky-600 dark:text-sky-400 bg-sky-500/10'] as const;
  if (/member|user|role/.test(l)) return [Users, 'text-purple-600 dark:text-purple-400 bg-purple-500/10'] as const;
  if (/name|id|alias/.test(l)) return [Tag, 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10'] as const;
  return [Building2, 'text-orange-600 dark:text-orange-400 bg-orange-500/10'] as const;
}

export function LabelIcon({ label, size = 16 }: { label: string; size?: number }) {
  const [Icon, colorClass] = labelIcon(label);
  const color = colorClass.split(' ')[0];
  return <Icon size={size} className={color + ' shrink-0'} />;
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(130px,40%)_minmax(0,1fr)] gap-3 items-center border-b border-border/60 px-3 py-2.5 last:border-0 text-sm">
      <span className="flex items-center gap-2 text-muted-foreground min-w-0">
        <LabelIcon label={label} />
        <span>{label}</span>
      </span>
      <div className="min-w-0 break-words font-medium">{children}</div>
    </div>
  );
}

export const tabListClass = 'h-10 min-w-max justify-start gap-1 rounded-none bg-transparent p-0';
export const tabClass = 'h-10 flex-none gap-2 rounded-none border-0 border-b-2 border-transparent px-3 text-xs font-medium shadow-none data-[state=active]:border-orange-500 data-[state=active]:text-orange-500 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent';

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  const [Icon, colorClass] = labelIcon(label);
  return (
    <div className="flex items-center gap-3 rounded-md border bg-card px-3 py-2.5">
      <span className={'flex items-center justify-center rounded-md p-2 ' + colorClass}>
        <Icon size={19} />
      </span>
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted-foreground">{label}</div>
        <div className="text-lg leading-tight font-semibold tabular-nums truncate">{value}</div>
      </div>
    </div>
  );
}
