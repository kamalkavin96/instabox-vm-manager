import type { HuggingFaceSpace } from '../types/space.types';

export type LifecycleAction = 'start' | 'resume' | 'wake' | 'stop' | 'restart' | 'rebuild';
export type BulkAction = 'check' | 'watch' | 'activate' | LifecycleAction;
export type Outcome = 'queued' | 'checking' | 'submitting' | 'accepted' | 'checked' | 'failed' | 'unverified' | 'skipped' | 'cancelled';
export type BulkRow = {
  space: HuggingFaceSpace;
  stage: string;
  outcome: Outcome;
  message: string;
  checkedAt?: string;
  checkError?: string;
  checks: number;
};
export type BulkOptions = {
  action: BulkAction;
  targets: HuggingFaceSpace[];
  intervalMs: number;
  checkAfter: boolean;
  watchAfter: boolean;
};
export type BulkTransport = {
  sync: (space: HuggingFaceSpace) => Promise<HuggingFaceSpace>;
  lifecycle: (space: HuggingFaceSpace, action: LifecycleAction) => Promise<{ accepted: boolean; synced: boolean }>;
};

export const bulkKey = (space: HuggingFaceSpace) => JSON.stringify([space.accountId, space.spaceId]);
export const runtimeStage = (space: HuggingFaceSpace) =>
  space.sdk?.trim().toLowerCase() === 'static' ? 'STATIC' : space.stage?.trim().toUpperCase() || 'UNKNOWN';
export const offStages = ['PAUSED', 'SLEEPING', 'STOPPED'];
export const activeStages = ['RUNNING', 'RUNNING_BUILDING', 'BUILDING', 'STARTING'];
const restartable = ['RUNNING', 'RUNNING_BUILDING', 'BUILD_ERROR', 'RUNTIME_ERROR', 'CONFIG_ERROR', 'NO_APP_FILE'];
export const actions: { value: BulkAction; label: string }[] = [
  { value: 'check', label: 'Check status / sync' },
  { value: 'watch', label: 'Keep checking status' },
  { value: 'activate', label: 'Start / Resume / Wake' },
  { value: 'start', label: 'Start stopped Spaces' },
  { value: 'resume', label: 'Resume paused Spaces' },
  { value: 'wake', label: 'Wake sleeping Spaces' },
  { value: 'stop', label: 'Stop / Pause' },
  { value: 'restart', label: 'Restart' },
  { value: 'rebuild', label: 'Factory rebuild' },
];

export function initialRows(targets: HuggingFaceSpace[]): BulkRow[] {
  return [...new Map(targets.map(s => [bulkKey(s), s])).values()]
    .map(space => ({ space, stage: runtimeStage(space), outcome: 'queued', message: 'Waiting', checks: 0 }));
}

export function lifecycleFor(space: HuggingFaceSpace, action: BulkAction): LifecycleAction | null {
  if (space.disabled || !space.sdk?.trim() || runtimeStage(space) === 'STATIC') return null;
  const stage = runtimeStage(space);
  switch (action) {
    case 'activate': return stage === 'PAUSED' ? 'resume' : stage === 'SLEEPING' ? 'wake' : stage === 'STOPPED' ? 'start' : null;
    case 'start': return stage === 'STOPPED' ? 'start' : null;
    case 'resume': return stage === 'PAUSED' ? 'resume' : null;
    case 'wake': return stage === 'SLEEPING' ? 'wake' : null;
    case 'stop': return [...activeStages, ...restartable].includes(stage) || stage === 'SLEEPING' ? 'stop' : null;
    case 'restart': return restartable.includes(stage) ? 'restart' : null;
    case 'rebuild': return stage !== 'UNKNOWN' ? 'rebuild' : null;
    default: return null;
  }
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    if (signal.aborted) { resolve(); return; }
    const finish = () => { clearTimeout(timer); signal.removeEventListener('abort', finish); resolve(); };
    const timer = setTimeout(finish, ms);
    signal.addEventListener('abort', finish, { once: true });
  });
}

/** A single request at a time, including runtime reads. Never retry a lifecycle POST.
 * Cancellation preserves in-flight results; no further requests are launched. */
export async function runSpaceBulk(
  options: BulkOptions,
  transport: BulkTransport,
  signal: AbortSignal,
  publish: (row: BulkRow) => void,
  phase: (text: string) => void,
  describeError: (error: unknown) => string,
  sleep: (ms: number, signal: AbortSignal) => Promise<void> = wait,
): Promise<BulkRow[]> {
  const rows = initialRows(options.targets);
  const update = (row: BulkRow, patch: Partial<BulkRow>) => {
    Object.assign(row, patch);
    publish({ ...row });
  };
  async function check(row: BulkRow, preserveOutcome = false): Promise<HuggingFaceSpace | null> {
    if (!preserveOutcome) update(row, { outcome: 'checking', message: 'Reading provider status…' });
    try {
      const fresh = await transport.sync(row.space);
      if (!fresh || bulkKey(fresh) !== bulkKey(row.space)) throw new Error('Unexpected sync response');
      const stage = runtimeStage(fresh);
      if (stage === 'UNKNOWN') throw new Error('Provider did not return a runtime stage');
      update(row, { space: fresh, stage, checkedAt: new Date().toISOString(), checks: row.checks + 1,
        checkError: undefined, ...(preserveOutcome ? {} : { outcome: 'checked', message: stage === 'STATIC' ? 'Static Space synchronized' : 'Status synchronized' }) });
      return fresh;
    } catch (error) {
      const message = describeError(error);
      update(row, { checks: row.checks + 1, checkError: message,
        ...(preserveOutcome ? {} : { outcome: 'failed', message }) });
      return null;
    }
  }
  const lifecycle = options.action !== 'check' && options.action !== 'watch';
  phase(lifecycle ? 'Checking and submitting one Space at a time' : 'Checking selected Spaces');
  for (const row of rows) {
    if (signal.aborted) break;
    if (lifecycle && (row.stage === 'STATIC' || row.space.disabled === true)) {
      update(row, { outcome: 'skipped', message: 'Static or disabled Space; no lifecycle request' });
      continue;
    }
    const fresh = await check(row);
    if (!fresh || !lifecycle) continue;
    if (signal.aborted) {
      update(row, { outcome: 'cancelled', message: 'Stopped before lifecycle submission' });
      break;
    }
    const action = lifecycleFor(fresh, options.action);
    if (!action) {
      update(row, { outcome: 'skipped', message: 'Action not applicable to current status / SDK' });
      continue;
    }
    update(row, { outcome: 'submitting', message: 'Submitting ' + action + '…' });
    try {
      const receipt = await transport.lifecycle(fresh, action);
      if (receipt?.accepted === true) {
        update(row, { outcome: 'accepted', message: action + ' accepted' +
          (receipt.synced === true ? '; provider transition may still be in progress' : '; local sync not confirmed') });
      } else if (receipt?.accepted === false) {
        update(row, { outcome: 'failed', message: action + ' rejected' });
      } else {
        update(row, { outcome: 'unverified', message: 'Unexpected response; check status before retrying' });
      }
    } catch (error) {
      // A timeout, transport failure or post-operation sync failure may occur
      // after the remote action was applied. Do not automatically retry.
      const status = typeof error === 'object' && error && 'status' in error ? error.status : undefined;
      const rejected = typeof status === 'number' && [400, 401, 403, 404, 409, 422, 429].includes(status);
      update(row, { outcome: rejected ? 'failed' : 'unverified', message: describeError(error) });
    }
  }
  for (const row of rows) if (row.outcome === 'queued') update(row, { outcome: 'cancelled', message: 'Not submitted' });

  const watching = options.action === 'watch' || (lifecycle && options.watchAfter);
  const follow = lifecycle && (options.checkAfter || options.watchAfter);
  const monitored = rows.filter(row => lifecycle
    ? row.outcome === 'accepted' || row.outcome === 'unverified'
    : row.stage !== 'STATIC');
  if ((watching || follow) && monitored.length && !signal.aborted) {
    do {
      phase(watching ? 'Monitoring · waiting for next status round' : 'Waiting for post-action status check');
      await sleep(options.intervalMs, signal);
      if (signal.aborted) break;
      phase('Checking runtime status sequentially');
      for (const row of monitored) {
        if (signal.aborted) break;
        await check(row, lifecycle);
      }
    } while (watching && !signal.aborted);
  }
  phase(signal.aborted ? 'Stopped · in-flight requests may have completed' : 'Finished');
  return rows;
}
