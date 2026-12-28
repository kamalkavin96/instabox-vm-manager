import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import type { CycleMachine } from '../types/manager.types';
import { formatTime } from '../utils/schedule';

interface Props {
  machine: CycleMachine;
  onClose: () => void;
  onReset: () => void;
  busy: boolean;
}
export default function CycleTraceDialog({ machine: m, onClose, onReset, busy }: Readonly<Props>) {
  const fields = [
    ['State', m.state], ['Desired state', m.desiredState], ['Automation', m.enabled ? 'Enabled' : 'Disabled'],
    ['Phase', m.phase], ['Phase since', formatTime(m.phaseSince)], ['Run started', formatTime(m.runStartedAt)],
    ['Current cycle run', formatTime(m.cycleRunStart)], ['Last completed cycle run', formatTime(m.lastCycledRunStart)],
    ['Next suspend', formatTime(m.nextSuspendAt)], ['Next resume', formatTime(m.nextResumeAt)],
    ['Current cooldown ends', formatTime(m.cooldownUntil)], ['Last reported cooldown', formatTime(m.lastCooldownUntil)],
    ['Suspend requested', formatTime(m.lastSuspendRequestedAt)], ['Suspend accepted', formatTime(m.lastSuspendAcceptedAt)],
    ['Suspend confirmed', formatTime(m.lastSuspendedAt)], ['Resume requested', formatTime(m.lastResumeRequestedAt)],
    ['Resume accepted', formatTime(m.lastResumeAcceptedAt)], ['Resume confirmed', formatTime(m.lastResumedAt)],
    ['Next state check', formatTime(m.nextCheckAt)], ['Last state check', formatTime(m.lastCheckedAt)],
    ['Runtime ready', m.runtimeReady == null ? 'Unknown' : m.runtimeReady ? 'Yes' : 'No'],
    ['Vault', m.vault == null ? 'Unknown' : m.vault ? 'Enabled' : 'Disabled'],
    ['Provider max run (minutes)', m.maxRunMinutes], ['Provider auto-suspend (seconds)', m.autoSuspendAfterSeconds],
    ['Provider revision', m.providerRevision], ['Provider operation ID', m.providerOperationId],
    ['Pending operation ID', m.pendingOperationId], ['Suspend operation ID', m.suspendOperationId],
    ['Last suspend operation ID', m.lastSuspendOperationId], ['Last resume operation ID', m.lastResumeOperationId],
    ['Last failure', m.lastFailureMessage], ['Last failure time', formatTime(m.lastFailureAt)],
    ['Confirmed suspensions', m.confirmedSuspensions], ['Confirmed resumes', m.confirmedResumes], ['Completed cycles', m.completedCycles], ['Consecutive read failures', m.readFailures],
    ['Updated', formatTime(m.updatedAt)],
  ];
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{m.name || m.machineId}</DialogTitle>
          <DialogDescription className="break-all font-mono text-xs">{m.machineId}</DialogDescription>
        </DialogHeader>
        {m.message && <div className="rounded-md border bg-muted/30 p-3 text-xs">{m.message}</div>}
        {m.lastError && <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">{m.lastError}</div>}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {fields.map(([label, value]) => (
            <div className="min-w-0 border-b pb-1.5" key={String(label)}>
              <dt className="text-muted-foreground text-[11px]">{label}</dt>
              <dd className="font-medium break-all">{value ?? '—'}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <Button asChild variant="outline" size="sm"><Link to={'/instabox/machines/' + encodeURIComponent(m.machineId)}>Open VM</Link></Button>
          {m.phase === 'REVIEW' && <Button variant="outline" size="sm" disabled={busy} onClick={onReset}>Reset review</Button>}
          <Button variant="outline" size="sm" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
