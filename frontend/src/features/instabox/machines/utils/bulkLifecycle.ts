import type { Machine } from '../types/machine.types';

export type BulkAction = 'START' | 'STOP' | 'SUSPEND' | 'RESUME' | 'SYNC';
export type BulkPhase =
  | 'QUEUED' | 'CHECKING' | 'VERIFYING' | 'SUCCEEDED'
  | 'SKIPPED' | 'FAILED' | 'UNCONFIRMED' | 'CANCELLED';

export interface BulkResponse {
  outcome: 'ACCEPTED' | 'SYNCED' | 'SKIPPED';
  message: string;
  machine: Machine;
}

export interface BulkRow {
  machineId: string;
  name: string;
  organizationId?: string;
  state: string | null;
  phase: BulkPhase;
  message: string;
}

type RowUpdate = Partial<Pick<BulkRow, 'phase' | 'state' | 'message'>>;
interface Adapters {
  submit: (id: string, action: BulkAction) => Promise<BulkResponse>;
  refresh: (id: string) => Promise<Machine>;
  report: (id: string, update: RowUpdate) => void;
  stopped: () => boolean;
  disposed: () => boolean;
  describeError: (error: unknown) => string;
  retryAfterMs?: (error: unknown) => number | undefined;
  now?: () => number;
  wait?: (milliseconds: number) => Promise<void>;
}

export const BULK_WORKERS = 10;
const VERIFY_INTERVAL_MS = 5000;
const VERIFY_TIMEOUT_MS = 120000;
const MAX_POLLS = VERIFY_TIMEOUT_MS / VERIFY_INTERVAL_MS;
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export function initialBulkRows(machines: readonly Machine[]): BulkRow[] {
  return [...new Map(machines.map(machine => [machine.machineId, machine])).values()]
    .map(machine => ({
      machineId: machine.machineId,
      name: machine.name || machine.machineId,
      organizationId: machine.organizationId,
      state: machine.state,
      phase: 'QUEUED',
      message: 'Waiting to start.',
    }));
}

export function isTerminalPhase(phase: BulkPhase): boolean {
  return phase !== 'QUEUED' && phase !== 'CHECKING' && phase !== 'VERIFYING';
}

function normalize(state: string | null | undefined): string {
  const value = state?.trim().toLowerCase() || 'unknown';
  if (value === 'ready' || value === 'active') return 'running';
  if (value === 'paused') return 'suspended';
  return value;
}

export function targetReached(action: BulkAction, machine: Machine): boolean {
  if (action === 'SYNC') return false;
  const target = action === 'STOP' ? 'stopped' : action === 'SUSPEND' ? 'suspended' : 'running';
  const desired = normalize(machine.desiredState);
  return normalize(machine.state) === target
    && (!['running', 'stopped', 'suspended'].includes(desired) || desired === target)
    && (target !== 'running' || machine.runtimeReady !== false);
}

function statusOf(error: unknown): number | undefined {
  if (error && typeof error === 'object' && 'status' in error) {
    if (typeof error.status === 'number') return error.status;
    if ('originalStatus' in error && typeof error.originalStatus === 'number') return error.originalStatus;
  }
  return undefined;
}

function assertMachine(id: string, machine: Machine) {
  if (!machine || machine.machineId !== id || typeof machine.state !== 'string') {
    throw new Error('Invalid machine-state response.');
  }
}

export async function runBulkLifecycle(
  targets: readonly Pick<BulkRow, 'machineId'>[], action: BulkAction, adapters: Adapters,
): Promise<void> {
  const ids = [...new Set(targets.map(row => row.machineId))];
  const now = adapters.now ?? Date.now;
  const sleep = adapters.wait ?? wait;
  let next = 0;
  const report = (id: string, update: RowUpdate) => {
    if (!adapters.disposed()) adapters.report(id, update);
  };
  async function process(id: string) {
    report(id, { phase: 'CHECKING', message: 'Checking live state and submitting request…' });
    let result: BulkResponse;
    try {
      // Mutations are never automatically retried: a transport error does not prove rejection.
      result = await adapters.submit(id, action);
      assertMachine(id, result.machine);
      if (!['ACCEPTED', 'SYNCED', 'SKIPPED'].includes(result.outcome)
          || (result.outcome === 'SYNCED' && action !== 'SYNC')
          || (result.outcome === 'ACCEPTED' && action === 'SYNC')) {
        throw new Error('Invalid bulk action response.');
      }
    } catch (error) {
      const status = statusOf(error);
      const rejected = status !== undefined && status >= 400 && status < 500
        && ![408, 499].includes(status);
      const phase = rejected ? 'FAILED' : 'UNCONFIRMED';
      const advice = action === 'SYNC' ? 'Sync outcome unknown; you can sync again. ' : 'Request outcome unknown. Sync before retrying. ';
      report(id, { phase, message: (phase === 'UNCONFIRMED' ? advice : '') + adapters.describeError(error) });
      return;
    }
    if (result.outcome === 'SKIPPED' || result.outcome === 'SYNCED') {
      report(id, { phase: result.outcome === 'SKIPPED' ? 'SKIPPED' : 'SUCCEEDED',
        state: result.machine.state, message: result.message });
      return;
    }

    report(id, { phase: 'VERIFYING', state: result.machine.state,
      message: 'Provider accepted the request. Waiting for the target state…' });
    const deadline = now() + VERIFY_TIMEOUT_MS;
    let lastMessage = 'Target state not observed.';
    let delay = VERIFY_INTERVAL_MS;
    for (let poll = 0; poll < MAX_POLLS && now() < deadline; poll++) {
      if (adapters.disposed()) return;
      if (delay > deadline - now()) break;
      await sleep(delay);
      if (adapters.disposed()) return;
      try {
        const current = await adapters.refresh(id);
        assertMachine(id, current);
        if (targetReached(action, current)) {
          report(id, { phase: 'SUCCEEDED', state: current.state, message: 'Target state confirmed by provider.' });
          return;
        }
        delay = VERIFY_INTERVAL_MS;
        lastMessage = 'Live state: ' + current.state + (current.runtimeReady === false ? ' · runtime not ready' : '');
        report(id, { phase: 'VERIFYING', state: current.state, message: lastMessage });
      } catch (error) {
        lastMessage = adapters.describeError(error);
        report(id, { phase: 'VERIFYING', message: 'State check unavailable: ' + lastMessage });
        if ([401, 403, 404].includes(statusOf(error) ?? 0)) break;
        const retryAfter = adapters.retryAfterMs?.(error);
        delay = Math.max(VERIFY_INTERVAL_MS,
          statusOf(error) === 429 ? 10000 : 0,
          typeof retryAfter === 'number' && Number.isFinite(retryAfter) ? retryAfter : 0);
      }
    }
    report(id, { phase: 'UNCONFIRMED', message: 'Accepted, but target state could not be confirmed. ' + lastMessage });
  }

  async function worker() {
    while (!adapters.stopped() && !adapters.disposed() && next < ids.length) {
      const id = ids[next++];
      if (id !== undefined) await process(id);
    }
  }
  await Promise.all(Array.from({ length: Math.min(BULK_WORKERS, ids.length) }, worker));
  if (!adapters.disposed()) {
    for (const id of ids.slice(next)) report(id, { phase: 'CANCELLED', message: 'Not submitted.' });
  }
}
