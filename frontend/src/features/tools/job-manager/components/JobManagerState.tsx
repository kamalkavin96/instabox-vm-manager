import { AlertCircle, CalendarClock, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function JobManagerLoading() {
  return <div role="status" className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
    <Loader2 className="size-4 animate-spin" /> Loading jobs…
  </div>;
}

export function JobManagerError({ retry }: { retry: () => void }) {
  return <div role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
    <AlertCircle size={17} /> Unable to load the job catalog.
    <Button variant="outline" size="sm" onClick={retry}><RefreshCw size={14} /> Retry</Button>
  </div>;
}

export function JobManagerEmpty({ title, description }: { title: string; description: string }) {
  return <div className="flex min-h-36 flex-col items-center justify-center gap-2 p-5 text-center">
    <CalendarClock size={24} className="text-muted-foreground" />
    <p className="text-sm font-medium">{title}</p>
    <p className="text-sm text-muted-foreground">{description}</p>
  </div>;
}
