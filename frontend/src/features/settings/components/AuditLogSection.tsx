import { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authApi, type AuditPage } from '@/features/auth/api/authApi';

export default function AuditLogSection() {
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<AuditPage | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    void authApi.listAudit(page).then((data) => {
      if (!cancelled) setResult(data);
    }).catch((e: unknown) => {
      if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load audit events.');
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, revision]);

  return (
    <section className="rounded-md border p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4" /> Security audit</h2>
          <p className="text-muted-foreground mt-1 text-sm">Sign-ins, credential changes and authenticated API activity. Request secrets are not recorded.</p>
        </div>
        <Button variant="outline" size="icon" aria-label="Refresh security audit" disabled={loading} onClick={() => setRevision((old) => old + 1)}>
          <RefreshCw className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>
      {error ? <p role="alert" className="text-destructive text-sm">{error}</p> :
        loading ? <p role="status" className="text-muted-foreground text-sm">Loading audit events…</p> :
        !result?.items.length ? <p className="text-muted-foreground text-sm">No audit events yet.</p> :
        <div className="divide-y rounded-md border">
          {result.items.map((event) => (
            <div key={event.id} className="space-y-1 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{event.eventType.replaceAll('_', ' ')}</span>
                <span className="bg-muted rounded px-2 py-0.5 text-xs">{event.status ?? '—'} · {event.outcome}</span>
              </div>
              <div className="break-all font-mono text-xs">{event.httpMethod} {event.route}</div>
              <div className="text-muted-foreground text-xs">{new Date(event.occurredAt).toLocaleString()} · {event.actorType}{event.peerAddress ? ' · ' + event.peerAddress : ''}</div>
              {event.keyId && <div className="text-muted-foreground break-all text-xs">Key: {event.keyId}</div>}
              {event.targetId && <div className="text-muted-foreground break-all text-xs">Target: {event.targetId}</div>}
            </div>
          ))}
        </div>}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" disabled={loading || page === 0} onClick={() => setPage((n) => n - 1)}>Previous</Button>
        <span className="text-muted-foreground text-xs">Page {page + 1}</span>
        <Button variant="outline" size="sm" disabled={loading || !result?.hasMore || !!error} onClick={() => setPage((n) => n + 1)}>Next</Button>
      </div>
    </section>
  );
}
