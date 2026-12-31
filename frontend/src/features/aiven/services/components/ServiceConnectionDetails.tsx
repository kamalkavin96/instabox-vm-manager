import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Copy, Eye, EyeOff, KeyRound, Loader2, Network, RefreshCw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { AivenService } from '../types/aivenService.types';
import type { ConnectionDetails, ConnectionField } from '../types/aivenConnection.types';
import { readAivenConnection, revealAivenConnectionField } from '../services/aivenConnectionApi';
import { displayedValue, REVEAL_TIMEOUT_MS } from '../utils/connectionDisplay.utils';
import { formatServiceDate } from '../utils/service.utils';

function requestError(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to access connection details.';
}

function FieldRow({ serviceId, field }: { serviceId: string; field: ConnectionField }) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);

  const hide = useCallback(() => {
    active.current?.abort();
    active.current = null;
    setRevealed(null);
    setBusy(false);
  }, []);

  useEffect(() => {
    function visibilityChanged() { if (document.hidden) hide(); }
    document.addEventListener('visibilitychange', visibilityChanged);
    window.addEventListener('blur', hide);
    return () => {
      document.removeEventListener('visibilitychange', visibilityChanged);
      window.removeEventListener('blur', hide);
      active.current?.abort();
      active.current = null;
    };
  }, [hide]);

  useEffect(() => {
    if (revealed === null) return;
    const timer = window.setTimeout(hide, REVEAL_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [revealed, hide]);

  async function action(mode: 'reveal' | 'copy') {
    if (!field.available || active.current || busy) return;
    if (mode === 'reveal' && revealed !== null) { hide(); return; }
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    try {
      const valueRequest: Promise<string | null> = field.sensitive
        ? revealed !== null ? Promise.resolve(revealed) : revealAivenConnectionField(serviceId, field.key, controller.signal)
        : Promise.resolve(field.value);
      if (mode === 'reveal') {
        const value = await valueRequest;
        if (value && !controller.signal.aborted) setRevealed(value);
      } else {
        // Start clipboard access within the click gesture, including browsers
        // that disallow writeText after an asynchronous network request.
        if (field.sensitive && revealed === null && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
          const text = valueRequest.then(value => {
            if (!value || controller.signal.aborted) throw new Error('Copy cancelled.');
            return new Blob([value], { type: 'text/plain' });
          });
          void text.catch(() => undefined);
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]);
            if (!controller.signal.aborted) toast.success(field.label + ' copied');
            return;
          } catch {
            // Fall back to writeText using the same request, not a second reveal.
          }
        }
        const value = await valueRequest;
        if (!value || controller.signal.aborted) return;
        try {
          await navigator.clipboard.writeText(value);
          if (!controller.signal.aborted) toast.success(field.label + ' copied');
        } catch {
          if (!controller.signal.aborted) toast.error(field.sensitive
            ? 'Clipboard access failed. Reveal the field, then click Copy again.'
            : 'Clipboard access failed. Select the value and copy it manually.');
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) toast.error(requestError(error));
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  const value = displayedValue(field, revealed);
  const publicCertificate = !field.sensitive && field.available && value.startsWith('-----BEGIN CERTIFICATE-----');
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-1 px-3 py-2 sm:grid-cols-[minmax(8rem,0.8fr)_minmax(0,1.6fr)_auto] sm:items-center sm:gap-2">
      <dt className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {field.sensitive && <KeyRound className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />}
        {field.label}
      </dt>
      <dd className="min-w-0">
        {revealed !== null && field.sensitive ? (
          <pre tabIndex={0} className="max-h-44 overflow-auto whitespace-pre-wrap break-all rounded border bg-muted/30 p-2 font-mono text-xs select-text">{value}</pre>
        ) : (
          <span className={'block min-w-0 truncate font-mono text-xs ' + (!field.available || field.sensitive ? 'text-muted-foreground' : '')}
            title={field.sensitive ? undefined : publicCertificate ? 'Copy complete PEM certificate' : value}>
            {publicCertificate ? 'PEM certificate (' + value.length + ' characters)' : value}
          </span>
        )}
      </dd>
      <dd className="flex shrink-0 items-center gap-1" aria-label={field.label + ' actions'}>
        {field.sensitive && field.available && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="size-7"
                aria-label={(revealed === null ? 'Reveal ' : 'Hide ') + field.label}
                disabled={busy} onClick={() => { void action('reveal'); }}>
                {busy ? <Loader2 className="size-3.5 animate-spin" /> : revealed === null
                  ? <Eye className="size-3.5 text-blue-600 dark:text-blue-400" />
                  : <EyeOff className="size-3.5 text-amber-600 dark:text-amber-400" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{revealed === null ? 'Reveal for 30 seconds' : 'Hide secret'}</TooltipContent>
          </Tooltip>
        )}
        {field.available && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="size-7"
                aria-label={'Copy ' + field.label} disabled={busy} onClick={() => { void action('copy'); }}>
                <Copy className="size-3.5 text-muted-foreground" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy {field.label}</TooltipContent>
          </Tooltip>
        )}
      </dd>
    </div>
  );
}

export default function ServiceConnectionDetails({ service }: { service: AivenService }) {
  const [details, setDetails] = useState<ConnectionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setDetails(null);
    setLoading(true);
    setError('');
    readAivenConnection(service.id, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) {
          if (result.serviceId !== service.id) throw new Error('Connection details did not match the selected service.');
          setDetails(result);
        }
      })
      .catch(failure => { if (!controller.signal.aborted) setError(requestError(failure)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [service.id, service.syncedAt, version]);

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card px-3 py-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold"><Network className="size-4 text-blue-600 dark:text-blue-400" />Connection details</div>
          <p className="text-xs text-muted-foreground">Last synchronized: {formatServiceDate(details?.syncedAt ?? service.syncedAt)}</p>
        </div>
        <Button type="button" size="sm" variant="outline" disabled={loading}
          onClick={() => { setDetails(null); setLoading(true); setVersion(value => value + 1); }}>
          <RefreshCw className={'size-3.5 ' + (loading ? 'animate-spin' : '')} /> Refresh details
        </Button>
      </div>
      <div className="flex items-start gap-2 rounded-md border bg-muted/20 p-2.5 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <p>Secrets are hidden until you request one. Revealed values are masked after 30 seconds or when leaving the tab. Clipboard contents are controlled by your operating system. Use TLS settings and certificates appropriate to your client.</p>
      </div>
      {loading && <div role="status" className="flex items-center gap-2 px-3 py-5 text-xs text-muted-foreground"><Loader2 className="size-4 animate-spin" />Loading connection details…</div>}
      {error && <div role="alert" className="flex items-center gap-2 rounded border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"><AlertCircle className="size-4 shrink-0" />{error}</div>}
      {!loading && details && (
        <>
          {!details.connectionDetailsAvailable && <div className="rounded border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">Only common service information is available. Synchronize the Aiven project to import supported connection fields.</div>}
          <div className="grid min-w-0 grid-cols-1 items-start gap-3 xl:grid-cols-2">
            {details.sections.map(section => (
              <section key={section.title} className="min-w-0 rounded-lg border bg-card">
                <h3 className="border-b px-3 py-2 text-sm font-semibold">{section.title}</h3>
                <dl className="divide-y">
                  {section.fields.map(field => <FieldRow key={field.key} serviceId={details.serviceId} field={field} />)}
                </dl>
              </section>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Missing values were not stored during synchronization. Refresh Aiven synchronization for current credentials. Obtain a missing CA certificate, database selection, or authentication mechanism from the Aiven service console. JDBC URLs do not include credentials; configure TLS separately.</p>
        </>
      )}
    </div>
  );
}
