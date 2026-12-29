import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import type { AuditPage } from '@/features/auth/api/authApi';
import { securityAuditApi } from '../api/securityAuditApi';
import SettingsLayout from '../components/SettingsLayout';
import type { SettingsPageProps } from '../settings.types';

export default function SecurityAuditPage({ section }: SettingsPageProps) {
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<AuditPage | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    void securityAuditApi.list(page).then((data) => {
      if (!cancelled) setResult(data);
    }).catch((e: unknown) => {
      if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load audit events.');
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, revision]);

  async function clear() {
    if (clearing || loading) return;
    setClearing(true);
    try {
      const { deleted } = await securityAuditApi.clear();
      setConfirmClear(false);
      setResult(null);
      setLoading(true);
      setPage(0);
      setRevision((old) => old + 1);
      toast.success(`Cleared ${deleted} audit event${deleted === 1 ? '' : 's'}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to clear security audit history.');
    } finally {
      setClearing(false);
    }
  }

  return (
    <SettingsLayout section={section} actions={
      <>
        <Button variant="outline" disabled={loading || clearing} onClick={() => setRevision((old) => old + 1)}>
          <RefreshCw className={loading ? 'animate-spin' : ''} /> Refresh
        </Button>
        <Button variant="destructive" disabled={loading || clearing} onClick={() => setConfirmClear(true)}>
          <Trash2 /> Clear history
        </Button>
      </>
    }>
      <section className="bg-card space-y-4 rounded-xl border p-4 sm:p-5">
        <div className="flex items-start gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p>Review sign-ins, credential changes and authenticated API activity. Request secrets are not recorded.</p>
        </div>
        {error ? <p role="alert" className="text-destructive text-sm">{error}</p> :
          loading ? <p role="status" className="text-muted-foreground text-sm">Loading audit events…</p> :
          !result?.items.length ? <p className="text-muted-foreground rounded-md border border-dashed py-8 text-center text-sm">No audit events yet.</p> :
          <div className="divide-y overflow-hidden rounded-lg border">
            {result.items.map((event) => (
              <div key={event.id} className="space-y-2 p-3 text-sm sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium"><ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" /> {event.eventType.replaceAll('_', ' ')}</span>
                  <span className="bg-muted rounded px-2 py-0.5 text-xs">{event.status ?? '—'} · {event.outcome}</span>
                </div>
                <div className="break-all font-mono text-xs">{event.httpMethod} {event.route}</div>
                <div className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-xs">
                  <Clock className="size-3.5" /> {new Date(event.occurredAt).toLocaleString()} · {event.actorType}{event.peerAddress ? ' · ' + event.peerAddress : ''}
                </div>
                {event.keyId && <div className="text-muted-foreground break-all text-xs">Key: {event.keyId}</div>}
                {event.targetId && <div className="text-muted-foreground break-all text-xs">Target: {event.targetId}</div>}
              </div>
            ))}
          </div>}
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" size="sm" disabled={loading || clearing || page === 0} onClick={() => setPage((n) => n - 1)}><ArrowLeft /> Previous</Button>
          <span className="text-muted-foreground text-xs">Page {page + 1}</span>
          <Button variant="outline" size="sm" disabled={loading || clearing || !result?.hasMore || !!error} onClick={() => setPage((n) => n + 1)}>Next <ArrowRight /></Button>
        </div>
      </section>
      <AlertDialog open={confirmClear} onOpenChange={(open) => { if (!clearing) setConfirmClear(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear your security audit history?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes finished activity associated with your account and its API keys. Sign-in attempts without an identified account, webhook events, in-progress activity and previous clear-history records remain. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={clearing}><X /> Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={clearing || loading} onClick={(event) => { event.preventDefault(); void clear(); }}>
              <Trash2 /> {clearing ? 'Clearing…' : 'Clear history'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsLayout>
  );
}
