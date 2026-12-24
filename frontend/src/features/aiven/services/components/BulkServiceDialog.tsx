import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Loader2, Power, PowerOff, RefreshCw, ShieldAlert, Trash2, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import AppModal from '@/components/common/AppModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppDispatch } from '@/store/hooks';
import { useGetAivenAccountsQuery } from '../../accounts/services/aivenAccountApi';
import { useGetAivenAccountOrganizationMappingsQuery } from '../services/aivenServiceApi';
import { AIVEN_API_TAGS, AIVEN_HIERARCHY_TAGS } from '../../api/aivenApiTags';
import type { AivenService } from '../types/aivenService.types';
import type { AivenAccount } from '../../accounts/types/aivenAccount.types';
import { aivenServiceBulkApi } from '../services/aivenServiceBulkApi';
import { getServiceErrorMessage } from '../utils/service.utils';
import {
  normalizeServiceState, runBulkServiceOperation, serviceIdentity, summarizeBulk, uniqueServices,
  type BulkJob, type BulkPhase, type BulkResult, type BulkServiceAction, type BulkStatus,
} from '../utils/bulkServiceOperations';
import { ServiceStatusBadge } from './ServiceStatusBadge';

export const BULK_ACTION_LABELS: Record<BulkServiceAction, string> = {
  'power-on': 'Power On',
  'power-off': 'Power Off',
  'refresh-status': 'Refresh Live State',
  'remove-local': 'Remove Local Records',
};

const BADGE: Record<BulkStatus, { label: string; style: string }> = {
  queued: { label: 'Queued', style: 'text-muted-foreground bg-muted' },
  working: { label: 'Sending', style: 'text-blue-700 dark:text-blue-400 bg-blue-500/10' },
  completed: { label: 'Completed', style: 'text-green-700 dark:text-green-400 bg-green-500/10' },
  accepted: { label: 'Accepted / pending', style: 'text-blue-700 dark:text-blue-400 bg-blue-500/10' },
  failed: { label: 'Failed', style: 'text-red-700 dark:text-red-400 bg-red-500/10' },
  skipped: { label: 'Skipped', style: 'text-muted-foreground bg-muted' },
  uncertain: { label: 'Unverified', style: 'text-amber-700 dark:text-amber-400 bg-amber-500/10' },
};

const SKIP = '__skip_organization__';
const accountLabel = (a: AivenAccount) => a.realName || a.email || a.userId;
const identity = (job: BulkJob) => ({ projectId: job.service.projectId, serviceName: job.service.serviceName });
function powerError(error: unknown) {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = error.data;
    if (typeof data === 'object' && data !== null && 'detail' in data && typeof data.detail === 'string' && data.detail) return data.detail;
  }
  return getServiceErrorMessage(error);
}

interface Props {
  action: BulkServiceAction;
  services: AivenService[];
  preferredAccountId?: string;
  onClose: (completed: boolean) => void;
}

export function BulkServiceDialog({ action, services, preferredAccountId, onClose }: Props) {
  const dispatch = useAppDispatch();
  // Freeze exact service identities at open time. Cache changes and filters
  // must not expand or shrink an already approved set of targets.
  const [targets] = useState(() => uniqueServices(services));
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [confirmation, setConfirmation] = useState('');
  const [phase, setPhase] = useState<BulkPhase | 'review'>('review');
  const [rows, setRows] = useState<Record<string, BulkResult>>({});
  const [stopping, setStopping] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const mounted = useRef(true);
  const stop = useRef(false);
  const running = useRef(false);
  const removeLocal = action === 'remove-local';
  const powerOff = action === 'power-off';
  const isPower = action === 'power-on' || powerOff;
  const isBusy = phase === 'submitting' || phase === 'monitoring';
  const started = phase !== 'review';
  const phrase = powerOff ? 'POWER OFF' : removeLocal ? 'REMOVE LOCAL' : '';
  const Icon = action === 'power-on' ? Power : powerOff ? PowerOff : removeLocal ? Trash2 : RefreshCw;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; stop.current = true; };
  }, []);

  const accountsQuery = useGetAivenAccountsQuery(undefined, {
    skip: removeLocal,
    refetchOnMountOrArgChange: true,
  });
  const mappingsQuery = useGetAivenAccountOrganizationMappingsQuery(undefined, {
    skip: removeLocal,
    refetchOnMountOrArgChange: true,
  });
  const accountLoading = !removeLocal && (accountsQuery.isLoading || accountsQuery.isFetching || mappingsQuery.isLoading || mappingsQuery.isFetching);
  const accountError = !removeLocal && (accountsQuery.isError || mappingsQuery.isError);
  const groups = useMemo(() => {
    const byOrg = new Map<string, number>();
    targets.forEach(s => byOrg.set(s.organizationId, (byOrg.get(s.organizationId) ?? 0) + 1));
    const active = (accountsQuery.currentData ?? []).filter(a => a.tokenConfigured && a.state?.trim().toLowerCase() === 'active');
    const mappings = mappingsQuery.currentData ?? [];
    return [...byOrg.entries()].map(([id, count]) => {
      const mapped = new Set(mappings.filter(m => m.organizationId === id).map(m => m.userId));
      const eligible = active.filter(a => mapped.has(a.userId)).sort((a, b) => accountLabel(a).localeCompare(accountLabel(b)));
      return { id, count, eligible };
    }).sort((a,b) => a.id.localeCompare(b.id));
  }, [targets, accountsQuery.currentData, mappingsQuery.currentData]);

  function selectedAccount(group: (typeof groups)[number]) {
    const selected = selections[group.id];
    if (selected === SKIP) return SKIP;
    if (selected && group.eligible.some(a => a.userId === selected)) return selected;
    if (preferredAccountId) return group.eligible.some(a => a.userId === preferredAccountId) ? preferredAccountId : '';
    return group.eligible.length === 1 ? group.eligible[0].userId : '';
  }
  const choices = new Map(groups.map(group => [group.id, selectedAccount(group)]));
  const unresolved = !removeLocal && groups.some(group => group.eligible.length > 0 && !choices.get(group.id));
  const readyCount = removeLocal ? targets.length : targets.filter(s => {
    const value = choices.get(s.organizationId);
    return Boolean(value && value !== SKIP);
  }).length;
  const canRun = !started && !accountLoading && !accountError && !unresolved && readyCount > 0 &&
    (!phrase || confirmation === phrase);
  const displayed = targets.map(service => rows[serviceIdentity(service)] ?? { service, status: 'queued' as const, state: normalizeServiceState(service.state), message: 'Waiting' });
  const counts = summarizeBulk(displayed);
  const percent = counts.total ? Math.round(100 * counts.processed / counts.total) : 0;

  function invalidate() {
    dispatch(aivenServiceBulkApi.util.invalidateTags(removeLocal ? AIVEN_HIERARCHY_TAGS : [AIVEN_API_TAGS.SERVICE]));
  }

  async function submit() {
    if (!canRun || running.current) return;
    running.current = true;
    stop.current = false;
    setStopping(false);
    setRunError(null);
    setPhase('submitting');
    const jobs: BulkJob[] = targets.map(service => {
      const selected = choices.get(service.organizationId);
      return {service, userId: selected && selected !== SKIP ? selected : undefined};
    });
    const notification = toast.loading(`${BULK_ACTION_LABELS[action]}: 0/${jobs.length} processed`);
    const statusArgs = (job: BulkJob) => ({ ...identity(job), userId: job.userId! });
    let lastNotice = 0;
    const observed = new Map<string, BulkStatus>();
    let processed = 0;
    let submittedRefresh = false;
    try {
      const results = await runBulkServiceOperation({
        action, jobs,
        stopped: () => stop.current || !mounted.current,
        transport: {
          power: (job, nextAction) => dispatch(aivenServiceBulkApi.endpoints.bulkAivenPower.initiate({
            ...statusArgs(job), action: nextAction, confirmDataLoss: nextAction === 'power-off' && confirmation === 'POWER OFF',
          }, {track:false})).unwrap(),
          status: job => dispatch(aivenServiceBulkApi.endpoints.bulkAivenStatus.initiate(statusArgs(job), {track:false})).unwrap(),
          remove: job => dispatch(aivenServiceBulkApi.endpoints.bulkAivenRemoveLocal.initiate(identity(job), {track:false})).unwrap(),
        },
        errorMessage: powerError,
        onUpdate: result => {
          if (result.status === 'queued') return;
          const key = serviceIdentity(result.service);
          const previousStatus = observed.get(key);
          if ((!previousStatus || previousStatus === 'working') && result.status !== 'working') processed++;
          observed.set(key, result.status);
          if (!mounted.current) return;
          setRows(previous => ({...previous, [key]: result}));
          if (Date.now() - lastNotice > 2000) {
            lastNotice = Date.now();
            toast.loading(`${BULK_ACTION_LABELS[action]}: ${processed}/${jobs.length} processed`, {id: notification});
          }
        },
        onPhase: next => {
          if (mounted.current) setPhase(next);
          if (next === 'monitoring') toast.loading('Requests submitted. Monitoring live service state…', {id: notification});
        },
        onSubmitted: () => { submittedRefresh = true; invalidate(); },
      });
      const totals = summarizeBulk(results);
      const message = [
        `${totals.completed}/${totals.total} completed`,
        totals.accepted ? `${totals.accepted} accepted/pending` : '',
        totals.failed ? `${totals.failed} failed` : '',
        totals.uncertain ? `${totals.uncertain} unverified` : '',
        totals.skipped ? `${totals.skipped} skipped` : '',
      ].filter(Boolean).join(' · ');
      if (totals.completed === totals.total) toast.success(message, {id: notification});
      else if (totals.failed === totals.total) toast.error(message, {id: notification, duration: 10000});
      else toast.warning(message, {id: notification, duration: 10000});
    } catch (error) {
      if (mounted.current) setRunError(powerError(error));
      toast.error('Batch interrupted. Check live states before retrying.', {id: notification, duration: 10000});
    } finally {
      // Refresh once after submissions, and once at the end of power monitoring.
      if (!submittedRefresh || isPower) invalidate();
      running.current = false;
      if (mounted.current) setPhase('finished');
    }
  }

  function close() {
    if (!running.current) onClose(started);
  }
  function stopRemaining() {
    stop.current = true;
    setStopping(true);
  }

  async function copyResults() {
    const resultText = displayed.map(r => [r.service.organizationId, r.service.projectId, r.service.serviceName, r.state ?? '', BADGE[r.status].label, r.message].join('\t')).join('\n');
    try { await navigator.clipboard.writeText('Organization\tProject\tService\tState\tResult\tMessage\n' + resultText); toast.success('Batch results copied'); }
    catch { toast.error('Unable to copy batch results'); }
  }

  return (
    <AppModal open={true} onClose={close} busy={isBusy} title={BULK_ACTION_LABELS[action] + ' — ' + targets.length + ' services'}
      description="Only the listed services are included. Requests run sequentially." icon={<Icon className="size-5"/>} width={1000} height={720}
      footer={<div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs tabular-nums">
          {started ? `${counts.processed}/${counts.total} processed` : `${readyCount} of ${targets.length} ready`}
        </span>
        <div className="flex flex-wrap gap-2">
          {isBusy ? <Button variant="outline" disabled={stopping} onClick={stopRemaining}>{stopping ? 'Stopping…' : phase === 'monitoring' ? 'Stop monitoring' : 'Stop remaining requests'}</Button> :
            <Button variant="outline" onClick={close}>{started ? 'Close' : 'Cancel'}</Button>}
          {phase === 'finished' && <Button variant="outline" onClick={() => void copyResults()}>Copy results</Button>}
          {!started && <Button variant={powerOff || removeLocal ? 'destructive' : 'default'} disabled={!canRun} onClick={() => void submit()}>
            <Icon className="size-4"/>{BULK_ACTION_LABELS[action]} {readyCount}
          </Button>}
          {isBusy && <Button disabled><Loader2 className="size-4 animate-spin"/>{phase === 'monitoring' ? 'Monitoring' : 'Submitting'} {counts.processed}/{counts.total}</Button>}
        </div>
      </div>}>
      <div className="space-y-3">
        {!started && <div className="space-y-2 rounded-lg border p-3">
          {powerOff ? <div className="flex gap-2 text-xs"><TriangleAlert className="size-5 shrink-0 text-amber-600"/><div><p className="font-medium">Power off actual Aiven services</p><p className="text-muted-foreground">Connections are interrupted and instances are removed. Data not covered by backups may be permanently lost. Backend termination protection is respected.</p></div></div> :
            removeLocal ? <div className="flex gap-2 text-xs"><ShieldAlert className="size-5 shrink-0 text-destructive"/><div><p className="font-medium">Remove only from Cloud Manager</p><p className="text-muted-foreground">Local service records and local connection configuration will be removed. Actual Aiven services are not deleted; a later sync may import them again.</p></div></div> :
              <p className="text-xs text-muted-foreground">{isPower ? 'Aiven may take several minutes to provision instances and restore backups. Paid plans may resume billing. The backend checks the live state before each command.' : 'Read current provider status and update the local inventory; no power change is sent.'}</p>}
          {phrase && <label className="block space-y-1 text-xs font-medium">Type {phrase} to confirm
            <Input className="h-8" value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off" placeholder={phrase}/>
          </label>}
        </div>}

        {!started && !removeLocal && <div className="rounded-lg border p-3 space-y-2">
          <h3 className="text-sm font-semibold">Account permissions</h3>
          <p className="text-xs text-muted-foreground">Choose an active, token-configured account for each organization. Organizations without an eligible account are skipped.</p>
          {accountLoading ? <p className="text-xs text-muted-foreground"><Loader2 className="inline size-3.5 animate-spin mr-1"/>Loading account mappings…</p> :
            accountError ? <div className="flex items-center gap-2 text-xs text-destructive">Unable to verify account mappings.
              <Button size="sm" variant="outline" onClick={() => { void accountsQuery.refetch(); void mappingsQuery.refetch(); }}>Retry</Button>
            </div> :
            <div className="max-h-40 overflow-auto divide-y">
              {groups.map(g => <div key={g.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 items-center py-2">
                <div className="min-w-0"><div className="truncate text-xs font-medium" title={g.id}>{g.id}</div><div className="text-[11px] text-muted-foreground">{g.count} services</div></div>
                {g.eligible.length ? <select aria-label={'Account for '+g.id} value={selectedAccount(g)} className="h-8 min-w-0 rounded border bg-background px-2 text-xs" onChange={e => setSelections(prev => ({...prev,[g.id]:e.target.value}))}>
                  <option value="">Choose account</option>
                  {g.eligible.map(a => <option key={a.userId} value={a.userId}>{accountLabel(a)} ({a.userId})</option>)}
                  <option value={SKIP}>Skip organization</option>
                </select> : <span className="text-xs text-amber-600 dark:text-amber-400">No eligible account · skipped</span>}
              </div>)}
            </div>}
          {!accountLoading && !accountError && unresolved && <p className="text-xs text-amber-600 dark:text-amber-400">Choose or skip every unresolved organization to proceed.</p>}
          {readyCount < targets.length && !accountLoading && !accountError && !unresolved && <p className="text-xs text-amber-600 dark:text-amber-400">{targets.length-readyCount} services will be skipped.</p>}
        </div>}

        {started && <div className="rounded-lg border p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2" role="status">
            <span className="text-xs font-medium">{phase === 'submitting' ? 'Submitting one service at a time' : phase === 'monitoring' ? 'Monitoring accepted power requests' : 'Batch finished'}</span>
            <span className="text-xs tabular-nums">{counts.processed}/{counts.total} processed</span>
          </div>
          <div role="progressbar" aria-label="Requests processed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary transition-[width]" style={{width:percent+'%'}}/></div>
          <div className="flex flex-wrap gap-2 text-xs tabular-nums">
            <span className="text-green-700 dark:text-green-400"><CheckCircle2 className="inline size-3.5 mr-1"/>{counts.completed} completed</span>
            <span className="text-blue-700 dark:text-blue-400"><Clock className="inline size-3.5 mr-1"/>{counts.accepted} accepted/pending</span>
            <span className="text-destructive">{counts.failed} failed</span>
            <span className="text-amber-700 dark:text-amber-400">{counts.uncertain} unverified</span>
            <span className="text-muted-foreground">{counts.skipped} skipped</span>
          </div>
          {isPower && <p className="text-xs text-muted-foreground">{phase === 'monitoring' ? 'All submissions have finished. Live status is checked sequentially in rounds, with approximately 10 seconds between rounds for up to five minutes. Acceptance is not completion.' : 'Accepted or unverified operations may still be running on Aiven. Verify live status before retrying.'}</p>}
          {stopping && isBusy && <p className="text-xs text-amber-600 dark:text-amber-400">No new commands will be sent. In-flight requests may complete.</p>}
          {runError && <p role="alert" className="text-xs text-destructive">{runError}</p>}
        </div>}
        <div className="rounded-lg border overflow-auto max-h-[42dvh]">
          <table className="w-full text-xs text-left">
            <thead className="sticky top-0 bg-muted"><tr>{['Service / Project','State',...(started?['Result','Details']:[])].map(label=><th key={label} className="px-3 py-2 whitespace-nowrap font-medium">{label}</th>)}</tr></thead>
            <tbody>
              {displayed.map(r => <tr key={serviceIdentity(r.service)} className="border-t">
                <td className="px-3 py-2"><div className="font-medium break-all">{r.service.serviceName}</div><div className="text-muted-foreground break-all">{r.service.projectId}</div></td>
                <td className="px-3 py-2"><ServiceStatusBadge state={r.state}/></td>
                {started && <><td className="px-3 py-2"><span className={'inline-flex items-center gap-1 rounded px-1.5 py-1 whitespace-nowrap '+BADGE[r.status].style}>{r.status==='working'&&<Loader2 className="size-3 animate-spin"/>}{BADGE[r.status].label}</span></td>
                  <td className="px-3 py-2 min-w-32 max-w-80 break-words text-muted-foreground">{r.message}</td></>}
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">One request at a time. Each accepted or failed response releases the next service. The batch does not wait for startup or shutdown to finish before submitting the next request. Keep this page open while the batch is running. Leaving the page stops unsent requests and local monitoring, not commands already sent to Aiven.</p>
      </div>
    </AppModal>
  );
}
