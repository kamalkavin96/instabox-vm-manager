import type { AivenService } from '../types/aivenService.types';
import type { AivenServicePowerResponse } from '../types/aivenServiceLifecycle.types';

export type BulkServiceAction = 'power-on' | 'power-off' | 'refresh-status' | 'remove-local';
export type BulkStatus = 'queued' | 'working' | 'completed' | 'accepted' | 'failed' | 'skipped' | 'uncertain';
export type BulkPhase = 'submitting' | 'monitoring' | 'finished';

export interface BulkJob {
  service: AivenService;
  userId?: string;
}
export interface BulkResult {
  service: AivenService;
  status: BulkStatus;
  state?: string;
  message: string;
}
export interface BulkTransport {
  power: (job: BulkJob, action: 'power-on' | 'power-off') => Promise<AivenServicePowerResponse>;
  status: (job: BulkJob) => Promise<AivenServicePowerResponse>;
  remove: (job: BulkJob) => Promise<unknown>;
}
export interface RunBulkOptions {
  action: BulkServiceAction;
  jobs: BulkJob[];
  transport: BulkTransport;
  stopped: () => boolean;
  onUpdate: (result: BulkResult) => void;
  onPhase: (phase: BulkPhase) => void;
  onSubmitted?: () => void;
  errorMessage: (error: unknown) => string;
  // Monitoring clock and interval are overridable for tests.
  // Submission concurrency is fixed at exactly one.
  pollIntervalMs?: number;
  monitorTimeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

export const normalizeServiceState = (state?: string | null) => state?.trim().toUpperCase() || 'UNKNOWN';

export function serviceIdentity(service: AivenService) {
  return JSON.stringify([service.projectId, service.serviceName]);
}

export function uniqueServices(services: AivenService[]) {
  const rows = new Map<string, AivenService>();
  for (const service of services) if (!rows.has(serviceIdentity(service))) rows.set(serviceIdentity(service), service);
  return [...rows.values()];
}

export function bulkCandidates(services: AivenService[], action: BulkServiceAction) {
  const unique = uniqueServices(services);
  if (action === 'power-on') return unique.filter(s => normalizeServiceState(s.state) === 'POWEROFF');
  if (action === 'power-off') return unique.filter(s => normalizeServiceState(s.state) === 'RUNNING');
  return unique;
}

export function isTarget(state: string | undefined, action: BulkServiceAction) {
  return (action === 'power-on' && normalizeServiceState(state) === 'RUNNING') ||
    (action === 'power-off' && normalizeServiceState(state) === 'POWEROFF');
}

export function summarizeBulk(results: BulkResult[]) {
  const counts: Record<BulkStatus, number> = {
    queued: 0, working: 0, completed: 0, accepted: 0, failed: 0, skipped: 0, uncertain: 0,
  };
  for (const result of results) counts[result.status]++;
  return { ...counts, total: results.length, processed: results.length - counts.queued - counts.working };
}

function numericHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object' || !('status' in error)) return undefined;
  return typeof error.status === 'number' ? error.status : undefined;
}

function validResponse(job: BulkJob, reply: AivenServicePowerResponse) {
  if (!reply || reply.projectId !== job.service.projectId ||
      reply.serviceName !== job.service.serviceName || reply.organizationId !== job.service.organizationId ||
      typeof reply.state !== 'string' || !reply.state.trim()) {
    throw new Error('Provider response did not match the requested service.');
  }
}

// Await each settled request (including errors handled by work) before
// starting another. Do not wait for a service to reach RUNNING/POWEROFF;
// accepted operations are monitored only after all submissions complete.
async function sequential<T>(items: T[], work: (item: T) => Promise<void>) {
  for (const item of items) {
    await work(item);
  }
}

/** Never retry a mutation automatically. Polling only performs read requests. */
export async function runBulkServiceOperation(options: RunBulkOptions): Promise<BulkResult[]> {
  const { action, transport, stopped, onUpdate, onPhase, errorMessage } = options;
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)));
  const interval = options.pollIntervalMs ?? 10_000;
  const jobs = [...new Map(options.jobs.map(job => [serviceIdentity(job.service), job])).values()];
  const results = new Map<string, BulkResult>();
  const accepted = new Map<string, BulkJob>();
  function record(job: BulkJob, status: BulkStatus, message: string, state?: string) {
    const key = serviceIdentity(job.service);
    const result: BulkResult = { service: job.service, status, message, state: state ?? results.get(key)?.state ?? normalizeServiceState(job.service.state) };
    results.set(key, result);
    onUpdate(result);
  }
  for (const job of jobs) record(job, 'queued', 'Waiting');
  onPhase('submitting');
  await sequential(jobs, async job => {
    if (stopped()) { record(job, 'skipped', 'Stopped before request was sent.'); return; }
    if (action !== 'remove-local' && !job.userId) { record(job, 'skipped', 'No eligible account selected for this organization.'); return; }
    record(job, 'working', action === 'refresh-status' ? 'Checking live state…' : 'Submitting request…');
    try {
      if (action === 'remove-local') {
        await transport.remove(job);
        record(job, 'completed', 'Removed from local inventory only.');
      } else if (action === 'refresh-status') {
        const response = await transport.status(job);
        validResponse(job, response);
        record(job, 'completed', response.localStateUpdated ? 'Live state refreshed.' : 'Live state read; local cache could not be updated.', response.state);
      } else {
        // The existing backend performs a fresh provider-state check under its
        // per-service lock before sending any power change.
        const response = await transport.power(job, action);
        validResponse(job, response);
        if (isTarget(response.state, action)) {
          record(job, 'completed', (response.commandSubmitted ? 'Target state confirmed.' : 'Already in target state; no change needed.') + (response.localStateUpdated ? '' : ' Local cache could not be updated.'), response.state);
        } else if (response.commandSubmitted) {
          accepted.set(serviceIdentity(job.service), job);
          record(job, 'accepted', 'Request accepted; waiting for the target state.', response.state);
        } else {
          record(job, 'uncertain', 'No target state confirmed; check live status.', response.state);
        }
      }
    } catch (error) {
      const code = numericHttpStatus(error);
      const explicitRejection = code !== undefined && code >= 400 && code < 500 && code !== 408;
      record(job, action === 'refresh-status' || explicitRejection ? 'failed' : 'uncertain',
        errorMessage(error) + (action !== 'refresh-status' && !explicitRejection ? ' — outcome not confirmed; check before retrying.' : ''));
    }
  });
  options.onSubmitted?.();
  if (accepted.size && !stopped()) {
    onPhase('monitoring');
    const deadline = now() + (options.monitorTimeoutMs ?? 5 * 60_000);
    while (accepted.size && !stopped() && now() < deadline) {
      await sleep(Math.min(interval, Math.max(0, deadline - now())));
      if (stopped() || now() >= deadline) break;
      await sequential([...accepted.values()], async job => {
        if (stopped() || now() >= deadline) return;
        const key = serviceIdentity(job.service);
        try {
          const response = await transport.status(job);
          validResponse(job, response);
          if (isTarget(response.state, action)) {
            accepted.delete(key);
            record(job, 'completed', response.localStateUpdated ? 'Target state confirmed.' : 'Target state confirmed; local cache could not be updated.', response.state);
          } else if (normalizeServiceState(response.state) === 'ERROR') {
            accepted.delete(key);
            record(job, 'failed', 'Provider reported ERROR after accepting the request.', response.state);
          } else {
            record(job, 'accepted', 'Request accepted; target state not reached yet.', response.state);
          }
        } catch (error) {
          accepted.delete(key);
          record(job, 'accepted', 'Request accepted; status check failed: ' + errorMessage(error) + '. Check live state again.');
        }
      });
    }
  }
  for (const job of accepted.values()) record(job, 'accepted',
    stopped() ? 'Request accepted; monitoring stopped. Provider operation may continue.' : 'Request accepted; monitoring timed out. Check live state again.');
  onPhase('finished');
  return jobs.map(job => results.get(serviceIdentity(job.service))!);
}
