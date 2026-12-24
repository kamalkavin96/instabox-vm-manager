import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Activity, CheckCircle2, Loader2, Square } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import AppModal from '@/components/common/AppModal';
import { useAppDispatch } from '@/store/hooks';
import { huggingFaceSpaceBulkApi } from '../api/huggingFaceSpaceBulkApi';
import { huggingFaceSpaceApi } from '../api/huggingFaceSpaceApi';
import { getSpaceIdentifier, type HuggingFaceSpace } from '../types/space.types';
import { errorMessage } from '../../shared/hubManagementApi';
import SpaceStatusBadge from './SpaceStatusBadge';
import { actions, bulkKey, initialRows, runSpaceBulk, type BulkAction, type BulkRow } from '../utils/spaceBulkOperations';

let active: symbol | null = null;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function notify() { listeners.forEach(listener => listener()); }
export function useSpaceBulkActive() {
  return useSyncExternalStore(subscribe, () => active !== null, () => false);
}
export function spaceBulkActive() { return active !== null; }

const outcomeLabel: Record<BulkRow['outcome'], string> = {
  queued: 'Queued', checking: 'Checking', submitting: 'Submitting', accepted: 'Accepted',
  checked: 'Checked', failed: 'Failed', unverified: 'Unverified', skipped: 'Skipped', cancelled: 'Cancelled',
};
const outcomeColor: Record<BulkRow['outcome'], string> = {
  queued: 'text-muted-foreground', checking: 'text-blue-500', submitting: 'text-blue-500',
  accepted: 'text-emerald-600 dark:text-emerald-400', checked: 'text-emerald-600 dark:text-emerald-400',
  failed: 'text-destructive', unverified: 'text-amber-600 dark:text-amber-400',
  skipped: 'text-muted-foreground', cancelled: 'text-muted-foreground',
};

export default function SpaceBulkDialog({ targets, initialAction, accountSyncActive, onClose }: {
  targets: HuggingFaceSpace[]; initialAction: BulkAction; accountSyncActive: boolean; onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const otherActive = useSpaceBulkActive();
  const [action, setAction] = useState(initialAction);
  const [interval, setIntervalSeconds] = useState(30);
  const [checkAfter, setCheckAfter] = useState(true);
  const [watchAfter, setWatchAfter] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [phase, setPhase] = useState('Ready');
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [rows, setRows] = useState(() => initialRows(targets));
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; controller.current?.abort(); };
  }, []);

  const lifecycle = action !== 'check' && action !== 'watch';
  const watching = action === 'watch' || (lifecycle && watchAfter);
  const done = rows.filter(row => !['queued', 'checking', 'submitting'].includes(row.outcome)).length;
  const accepted = rows.filter(row => row.outcome === 'accepted').length;
  const checked = rows.filter(row => row.outcome === 'checked').length;
  const failed = rows.filter(row => row.outcome === 'failed').length;
  const uncertain = rows.filter(row => row.outcome === 'unverified').length;
  const skipped = rows.filter(row => row.outcome === 'skipped' || row.outcome === 'cancelled').length;
  const checkErrors = rows.filter(row => row.checkError).length;
  const checks = rows.reduce((sum, row) => sum + row.checks, 0);
  function updateCache(fresh: HuggingFaceSpace) {
    const id = getSpaceIdentifier(fresh);
    const updateList = (draft: HuggingFaceSpace[]) => {
      const i = draft.findIndex(item => bulkKey(item) === bulkKey(fresh));
      if (i !== -1) draft[i] = fresh;
    };
    dispatch(huggingFaceSpaceApi.util.updateQueryData('getHuggingFaceSpaces', undefined, updateList));
    dispatch(huggingFaceSpaceApi.util.updateQueryData('getHuggingFaceSpacesByAccount', fresh.accountId, updateList));
    dispatch(huggingFaceSpaceApi.util.updateQueryData('getHuggingFaceSpace', id, draft => { Object.assign(draft, fresh); }));
  }
  async function run() {
    if (active !== null || accountSyncActive || controller.current || started || !targets.length ||
        (action === 'rebuild' && confirmation !== 'REBUILD')) return;
    const token = Symbol('Space bulk queue');
    active = token; notify();
    const control = new AbortController();
    controller.current = control;
    setBusy(true); setStarted(true);
    const describe = (error: unknown) => error instanceof Error ? error.message
      : typeof error === 'object' && error && 'error' in error && typeof error.error === 'string' ? error.error
      : errorMessage(error);
    try {
      const result = await runSpaceBulk({
        action, targets, checkAfter, watchAfter,
        intervalMs: watching ? interval * 1000 : 5000,
      }, {
        sync: async space => {
          const fresh = await dispatch(huggingFaceSpaceBulkApi.endpoints.bulkHfSpaceSync.initiate(getSpaceIdentifier(space), { track: false })).unwrap();
          if (fresh && bulkKey(fresh) === bulkKey(space)) updateCache(fresh);
          return fresh;
        },
        lifecycle: (space, next) => dispatch(huggingFaceSpaceBulkApi.endpoints.bulkHfSpaceLifecycle.initiate({
          ...getSpaceIdentifier(space), action: next,
        }, { track: false })).unwrap(),
      }, control.signal, row => {
        if (mounted.current) setRows(previous => previous.map(item => bulkKey(item.space) === bulkKey(row.space) ? row : item));
      }, status => { if (mounted.current) setPhase(status); }, describe);
      if (mounted.current) {
        const problems = result.filter(row => row.outcome === 'failed' || row.outcome === 'unverified' || row.checkError).length;
        const message = control.signal.aborted ? 'Bulk queue stopped' : 'Bulk queue finished';
        if (problems) toast.warning(message + ' • ' + problems + ' Space(s) need attention');
        else toast.success(message);
      }
    } catch (error) {
      if (mounted.current) { setPhase('Interrupted'); toast.error(describe(error)); }
    } finally {
      // Refresh stored metadata once, not after each individual request.
      try {
        dispatch(huggingFaceSpaceApi.util.invalidateTags([
          { type: 'HuggingFaceSpace', id: 'LIST' },
          ...[...new Set(targets.map(s => s.accountId))].map(id => ({ type: 'HuggingFaceSpace' as const, id: 'ACCOUNT:' + id })),
          ...targets.map(s => ({ type: 'HuggingFaceSpace' as const, id: 'SPACE:' + s.accountId + ':' + s.spaceId })),
        ]));
      } finally {
        controller.current = null;
        if (active === token) { active = null; notify(); }
        if (mounted.current) setBusy(false);
      }
    }
  }
  return <AppModal open onClose={onClose} busy={busy} width={1030} height={700} title="Bulk Space operations"
    description={targets.length + ' selected Spaces · requests run one at a time'} icon={<Activity className="size-5" />}
    footer={<div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground" role="status">{stopping && busy ? 'Stopping after the current request…' : phase}</span>
      <div className="flex items-center gap-2">
        {busy ? <Button variant="outline" disabled={stopping} onClick={() => { setStopping(true); controller.current?.abort(); }}><Square className="size-4" /> {watching ? 'Stop checking / queue' : 'Stop queue'}</Button>
          : <><Button variant="outline" onClick={onClose}>{started ? 'Close' : 'Cancel'}</Button>
            {!started && <Button disabled={otherActive || accountSyncActive || (action === 'rebuild' && confirmation !== 'REBUILD')} onClick={() => void run()}>
              <CheckCircle2 className="size-4" /> {lifecycle ? 'Confirm and run' : watching ? 'Start monitoring' : 'Check status'}
            </Button>}</>}
      </div>
    </div>}>
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-56 flex-col gap-1 text-xs font-medium">Operation
          <select className="h-9 rounded-md border bg-background px-2 text-sm" disabled={started} value={action} onChange={e => { setAction(e.target.value as BulkAction); setConfirmation(''); }}>
            {actions.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        {watching && <label className="flex flex-col gap-1 text-xs font-medium">Interval after each round
          <select className="h-9 rounded-md border bg-background px-2 text-sm" disabled={started} value={interval} onChange={e => setIntervalSeconds(Number(e.target.value))}>
            {[1, 5, 15, 30, 60, 120].map(seconds => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
          </select>
        </label>}
        {lifecycle && <div className="flex flex-col gap-2 text-xs">
          <label className="flex items-center gap-2"><input type="checkbox" disabled={started || watchAfter} checked={checkAfter || watchAfter} onChange={e => setCheckAfter(e.target.checked)} /> Check status after all submissions</label>
          <label className="flex items-center gap-2"><input type="checkbox" disabled={started} checked={watchAfter} onChange={e => setWatchAfter(e.target.checked)} /> Keep checking after submissions</label>
        </div>}
      </div>
      <p className="text-xs text-muted-foreground">
        {lifecycle ? 'A fresh status check precedes each lifecycle action. Static, disabled and incompatible Spaces are skipped. Acceptance does not mean the runtime has finished transitioning.'
          : 'Checks synchronize the live provider status into the local inventory without starting or waking a Space. Monitoring continues only while this dialog remains open.'}
      </p>
      {action === 'rebuild' && <div className="rounded-md border border-amber-500/40 p-3 text-xs space-y-2">
        <p>Factory rebuild can cause downtime, start resources and clear the build cache. Type REBUILD to confirm.</p>
        <input className="h-8 rounded border bg-background px-2" aria-label="Confirm factory rebuild" placeholder="REBUILD" value={confirmation} disabled={started} onChange={e => setConfirmation(e.target.value)} />
      </div>}
      {lifecycle && !started && action !== 'stop' && <p className="text-xs text-amber-600 dark:text-amber-400">Starting or rebuilding paid hardware may incur provider charges.</p>}
      <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-md border bg-muted/30 p-2.5 text-xs tabular-nums">
        <span><b>{done}/{rows.length}</b> processed</span>
        <span className="text-emerald-600 dark:text-emerald-400">{accepted} accepted</span>
        <span className="text-emerald-600 dark:text-emerald-400">{checked} checked</span>
        <span className="text-destructive">{failed} failed</span>
        <span className="text-amber-600 dark:text-amber-400">{uncertain} unverified</span>
        <span>{skipped} skipped / cancelled</span>
        <span>{checks} checks · {checkErrors} check errors</span>
        {busy && <Loader2 className="size-4 animate-spin text-primary" />}
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: (rows.length ? done / rows.length * 100 : 0) + '%' }} /></div>
      <div className="rounded-md border overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-muted/40 text-left"><tr><th className="p-2">Space</th><th className="p-2">Runtime</th><th className="p-2">Result</th><th className="p-2">Last checked</th></tr></thead>
          <tbody>{rows.map(row => <tr key={bulkKey(row.space)} className="border-t align-top">
            <td className="p-2"><div className="font-medium break-all">{row.space.spaceId}</div><div className="text-muted-foreground">{row.space.managerAlias || row.space.sdk || 'Unknown SDK'}</div></td>
            <td className="p-2 whitespace-nowrap"><SpaceStatusBadge stage={row.stage} /></td>
            <td className="p-2 min-w-44"><div className={'font-medium ' + outcomeColor[row.outcome]}>{outcomeLabel[row.outcome]}</div><div className="text-muted-foreground break-words max-w-96">{row.message}</div>
              {row.checkError && row.checkError !== row.message && <div className="text-destructive break-words max-w-96">Last check: {row.checkError}</div>}</td>
            <td className="p-2 whitespace-nowrap">{row.checkedAt ? new Date(row.checkedAt).toLocaleTimeString() : '—'}<div className="text-muted-foreground">{row.checks} attempts</div></td>
          </tr>)}</tbody>
        </table>
      </div>
    </div>
  </AppModal>;
}
