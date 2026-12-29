import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ListChecks, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { baseApi } from '@/store/api/baseApi';
import { useAppDispatch } from '@/store/hooks';
import { getInstaboxApiError } from '@/features/instabox/utils/instaboxApiError';
import { machineBulkApi } from '../services/machineBulkApi';
import type { Machine } from '../types/machine.types';
import { OrganizationParentLink } from '../../components/ParentReference';

import { initialBulkRows, isTerminalPhase, runBulkLifecycle, type BulkAction, type BulkPhase } from '../utils/bulkLifecycle';
import MachineStatusBadge from './MachineStatusBadge';

const ACTIONS: Record<BulkAction, { label: string; description: string }> = {
  START: { label: 'Start', description: 'Start stopped machines using their live compute and vault settings.' },
  STOP: { label: 'Stop', description: 'Gracefully stop running machines. Applications may become unavailable.' },
  SUSPEND: { label: 'Suspend', description: 'Suspend running machines. Applications may become unavailable.' },
  RESUME: { label: 'Resume', description: 'Resume suspended machines, preserving their vault setting.' },
  SYNC: { label: 'Sync', description: 'Refresh current machine configuration, state and ports from Instabox. No SSH connection.' },
};
const PHASES: Record<BulkPhase, { label: string; color: string }> = {
  QUEUED: { label: 'Queued', color: 'bg-muted text-muted-foreground' },
  CHECKING: { label: 'Submitting', color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' },
  VERIFYING: { label: 'Verifying', color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' },
  SUCCEEDED: { label: 'Succeeded', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
  SKIPPED: { label: 'Skipped', color: 'bg-muted text-muted-foreground' },
  FAILED: { label: 'Failed', color: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300' },
  UNCONFIRMED: { label: 'Unconfirmed', color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' },
  CANCELLED: { label: 'Not submitted', color: 'bg-muted text-muted-foreground' },
};

interface Props {
  targets: readonly Machine[];
  onClose: () => void;
}

export default function BulkMachineLifecycleDialog({ targets, onClose }: Readonly<Props>) {
  const dispatch = useAppDispatch();
  const [action, setAction] = useState<BulkAction>('SYNC');
  const [rows, setRows] = useState(() => initialBulkRows(targets));
  const [started, setStarted] = useState(false);
  const [running, setRunning] = useState(false);
  const [stopping, setStopping] = useState(false);
  const runLock = useRef(false);
  const stopped = useRef(false);
  const disposed = useRef(false);

  useEffect(() => {
    disposed.current = false;
    return () => { disposed.current = true; };
  }, []);

  useEffect(() => {
    if (!running) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [running]);

  const complete = rows.filter(row => isTerminalPhase(row.phase)).length;
  const active = rows.filter(row => row.phase === 'CHECKING' || row.phase === 'VERIFYING').length;
  const count = (phase: BulkPhase) => rows.filter(row => row.phase === phase).length;

  async function run() {
    if (runLock.current || started || !rows.length) return;
    runLock.current = true;
    stopped.current = false;
    setStarted(true);
    setRunning(true);
    try {
      await runBulkLifecycle(rows, action, {
        submit: (machineId, selectedAction) => dispatch(machineBulkApi.endpoints.bulkMachineAction.initiate(
          { machineId, action: selectedAction }, { track: false },
        )).unwrap(),
        refresh: machineId => dispatch(machineBulkApi.endpoints.refreshBulkMachineState.initiate(
          machineId, { track: false },
        )).unwrap(),
        report: (machineId, update) => setRows(previous => previous.map(
          row => row.machineId === machineId ? { ...row, ...update } : row,
        )),
        stopped: () => stopped.current,
        disposed: () => disposed.current,
        describeError: error => String(getInstaboxApiError(error).message || 'Request failed.').slice(0, 240),
        retryAfterMs: error => {
          const seconds = getInstaboxApiError(error).retryAfterSeconds;
          return typeof seconds === 'number' && seconds > 0 ? seconds * 1000 : undefined;
        },
      });
    } finally {
      // Avoid refetching the entire VM/port inventory during each state check.
      dispatch(baseApi.util.invalidateTags(action === 'SYNC' ? ['Machine', 'Port'] : ['Machine']));
      runLock.current = false;
      if (!disposed.current) setRunning(false);
    }
  }

  function stopQueued() {
    stopped.current = true;
    setStopping(true);
    setRows(previous => previous.map(row => row.phase === 'QUEUED'
      ? { ...row, phase: 'CANCELLED', message: 'Not submitted.' }
      : row));
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !runLock.current) onClose(); }}>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl gap-3"
        showCloseButton={!running}
        onEscapeKeyDown={event => { if (runLock.current) event.preventDefault(); }}
        onInteractOutside={event => { if (runLock.current) event.preventDefault(); }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ListChecks className="size-4 text-primary" />
            Bulk VM lifecycle
          </DialogTitle>
          <DialogDescription>{rows.length} selected virtual machines</DialogDescription>
        </DialogHeader>

        <div className="rounded-md border bg-muted/20 p-3 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="bulk-vm-action" className="text-xs font-medium">Operation</label>
            <select
              id="bulk-vm-action"
              value={action}
              disabled={started}
              onChange={event => setAction(event.target.value as BulkAction)}
              className="border-input bg-background h-8 min-w-32 rounded-md border px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70"
            >
              {Object.entries(ACTIONS).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
            </select>
            <span className="text-muted-foreground text-xs">{ACTIONS[action].description}</span>
          </div>
          <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
            Ineligible machines are skipped. Keep this page open; leaving stops unsent work, but submitted requests may continue.
          </div>
        </div>

        <div className="space-y-2" aria-live="polite">
          <div className="flex justify-between items-center text-xs">
            <span className="font-medium flex items-center gap-1.5">
              {running && <Loader2 className="size-3.5 animate-spin" />}
              {running ? (stopping ? 'Finishing active requests' : 'Running') : started ? 'Batch finished' : 'Ready'}
            </span>
            <span className="font-mono tabular-nums">{complete}/{rows.length} completed</span>
          </div>
          <Progress value={rows.length ? 100 * complete / rows.length : 0} aria-label="Bulk operation progress" className="h-2" />
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span>{count('QUEUED')} queued</span>
            <span>{active} active</span>
            {(['SUCCEEDED', 'SKIPPED', 'FAILED', 'UNCONFIRMED', 'CANCELLED'] as const).map(phase => (
              <span key={phase} className={cn('rounded px-1.5 py-0.5', PHASES[phase].color)}>
                {count(phase)} {PHASES[phase].label.toLowerCase()}
              </span>
            ))}
          </div>
        </div>

        <div className="max-h-[45vh] min-h-0 overflow-auto rounded-md border">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted sticky top-0 z-10">
              <tr>
                <th className="p-2 font-medium min-w-36">Machine</th>
                <th className="p-2 font-medium">State</th>
                <th className="p-2 font-medium">Progress</th>
                <th className="p-2 font-medium min-w-40">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.machineId} className="border-t align-top">
                  <td className="p-2">
                    <div className="font-medium break-words">{row.name}</div>
                    {row.name !== row.machineId && <div className="text-[10px] text-muted-foreground font-mono break-all">{row.machineId}</div>}
                    {row.organizationId && <OrganizationParentLink organizationId={row.organizationId} disabled={running} beforeNavigate={() => { if (runLock.current) return false; onClose(); return true; }} />}
                  </td>
                  <td className="p-2"><MachineStatusBadge state={row.state} /></td>
                  <td className="p-2">
                    <span className={cn('inline-flex items-center gap-1 rounded px-1.5 py-0.5 whitespace-nowrap', PHASES[row.phase].color)}>
                      {(row.phase === 'CHECKING' || row.phase === 'VERIFYING') && <Loader2 className="size-3 animate-spin" />}
                      {PHASES[row.phase].label}
                    </span>
                  </td>
                  <td className="p-2 text-muted-foreground break-words">{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DialogFooter>
          {running ? (
            <Button type="button" variant="outline" onClick={stopQueued} disabled={stopping}>Stop queued</Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={onClose}>{started ? 'Close' : 'Cancel'}</Button>
              {!started && (
                <Button type="button" variant={action === 'STOP' || action === 'SUSPEND' ? 'destructive' : 'default'} disabled={!rows.length} onClick={() => void run()}>
                  {ACTIONS[action].label} {rows.length} VM{rows.length === 1 ? '' : 's'}
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
