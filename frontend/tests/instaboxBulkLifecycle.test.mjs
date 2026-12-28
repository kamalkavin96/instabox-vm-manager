import test from 'node:test';
import assert from 'node:assert/strict';
import { BULK_WORKERS, initialBulkRows, runBulkLifecycle, targetReached } from '../src/features/instabox/machines/utils/bulkLifecycle.ts';

const machine = (machineId, state = 'stopped', extras = {}) => ({
  machineId, id: 1, name: machineId, state, desiredState: state, ...extras,
});
const harness = (overrides = {}) => {
  const rows = new Map();
  const updates = [];
  const submissions = [];
  let clock = 0;
  const adapters = {
    submit: async (id, action) => {
      submissions.push([id, action]);
      return { outcome: 'ACCEPTED', message: 'Accepted', machine: machine(id) };
    },
    refresh: async id => machine(id, 'running', { runtimeReady: true }),
    report: (id, update) => { updates.push([id, update]); rows.set(id, { ...rows.get(id), ...update }); },
    stopped: () => false,
    disposed: () => false,
    describeError: error => error?.message ?? 'Request failed',
    now: () => clock,
    wait: async ms => { clock += ms; },
    ...overrides,
  };
  return { rows, updates, submissions, adapters };
};

test('snapshot deduplicates machine identities', () => {
  const rows = initialBulkRows([machine('a'), machine('a'), machine('b')]);
  assert.equal(rows.length, 2);
  assert.ok(rows.every(row => row.phase === 'QUEUED'));
});

test('state confirmation respects lifecycle target and readiness', () => {
  assert.equal(targetReached('START', machine('a', 'running', { runtimeReady: false })), false);
  assert.equal(targetReached('RESUME', machine('a', 'active', { desiredState: 'suspended' })), false);
  assert.equal(targetReached('START', machine('a', 'ready', { runtimeReady: true })), true);
  assert.equal(targetReached('STOP', machine('a', 'stopped')), true);
  assert.equal(targetReached('SUSPEND', machine('a', 'paused')), true);
});

test('acceptance is not success; actual state must be observed', async () => {
  let polls = 0;
  const h = harness({ refresh: async id => ++polls === 1 ? machine(id, 'starting') : machine(id, 'running', { runtimeReady: true }) });
  await runBulkLifecycle([{ machineId: 'a' }], 'START', h.adapters);
  assert.equal(polls, 2);
  assert.equal(h.submissions.length, 1);
  assert.deepEqual(h.updates.map(([, update]) => update.phase), ['CHECKING', 'VERIFYING', 'VERIFYING', 'SUCCEEDED']);
});

test('verification timeout is unconfirmed, with no duplicate mutation', async () => {
  let polls = 0;
  const h = harness({ refresh: async id => { polls++; return machine(id, 'starting'); } });
  await runBulkLifecycle([{ machineId: 'a' }], 'START', h.adapters);
  assert.equal(polls, 24);
  assert.equal(h.rows.get('a').phase, 'UNCONFIRMED');
  assert.equal(h.submissions.length, 1);
});

test('bounded concurrency and one submission per distinct VM', async () => {
  let active = 0, peak = 0;
  const submitted = [];
  const h = harness({ submit: async id => {
    submitted.push(id);
    active++;
    peak = Math.max(peak, active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    return { outcome: 'SYNCED', message: 'Synced', machine: machine(id) };
  }});
  const ids = Array.from({ length: 23 }, (_, index) => 'machine-' + index);
  await runBulkLifecycle([...ids, ids[0]].map(machineId => ({ machineId })), 'SYNC', h.adapters);
  assert.equal(BULK_WORKERS, 10);
  assert.equal(peak, 10);
  assert.equal(submitted.length, 23);
  assert.equal(new Set(submitted).size, 23);
  assert.ok([...h.rows.values()].every(row => row.phase === 'SUCCEEDED'));
});

test('skip is distinct from success, with no verification poll', async () => {
  const h = harness({
    submit: async id => ({ outcome: 'SKIPPED', message: 'Already running', machine: machine(id, 'running') }),
    refresh: async () => { throw new Error('Skipped VM must not be polled'); },
  });
  await runBulkLifecycle([{ machineId: 'a' }], 'START', h.adapters);
  assert.equal(h.rows.get('a').phase, 'SKIPPED');
});

test('definite HTTP rejection fails; ambiguous network error is unconfirmed', async () => {
  let count = 0;
  const h = harness({ submit: async id => { count++; throw id === 'a' ? { status: 403 } : { status: 'TIMEOUT_ERROR' }; } });
  await runBulkLifecycle([{ machineId: 'a' }, { machineId: 'b' }], 'STOP', h.adapters);
  assert.equal(h.rows.get('a').phase, 'FAILED');
  assert.equal(h.rows.get('b').phase, 'UNCONFIRMED');
  assert.equal(count, 2);
});

test('stopping queued work leaves submitted work intact', async () => {
  let stop = false;
  const h = harness({ stopped: () => stop,
    submit: async id => { stop = true; return { outcome: 'ACCEPTED', message: 'Accepted', machine: machine(id) }; },
  });
  await runBulkLifecycle(['a', 'b', 'c', 'd'].map(machineId => ({ machineId })), 'START', h.adapters);
  assert.equal(h.rows.get('a').phase, 'SUCCEEDED');
  for (const id of ['b', 'c', 'd']) assert.equal(h.rows.get(id).phase, 'CANCELLED');
});

test('unmount stops new submissions and verification', async () => {
  let disposed = false, refreshes = 0;
  const h = harness({
    disposed: () => disposed,
    submit: async id => { disposed = true; return { outcome: 'ACCEPTED', message: 'Accepted', machine: machine(id) }; },
    refresh: async id => { refreshes++; return machine(id, 'running'); },
  });
  await runBulkLifecycle(['a', 'b', 'c'].map(machineId => ({ machineId })), 'START', h.adapters);
  assert.equal(refreshes, 0);
  assert.equal(h.updates.length, 1);
});

test('malformed response is never treated as success', async () => {
  const h = harness({ submit: async () => ({ outcome: 'ACCEPTED', message: 'Accepted', machine: machine('wrong') }) });
  await runBulkLifecycle([{ machineId: 'a' }], 'START', h.adapters);
  assert.equal(h.rows.get('a').phase, 'UNCONFIRMED');
});

test('rate limited verification backs off without retrying the lifecycle mutation', async () => {
  let polls = 0;
  let clock = 0;
  const waits = [];
  const h = harness({
    now: () => clock,
    wait: async ms => { waits.push(ms); clock += ms; },
    refresh: async id => {
      if (++polls === 1) throw { status: 429 };
      return machine(id, 'running');
    },
    retryAfterMs: () => 25000,
  });
  await runBulkLifecycle([{ machineId: 'a' }], 'START', h.adapters);
  assert.deepEqual(waits, [5000, 25000]);
  assert.equal(h.submissions.length, 1);
  assert.equal(h.rows.get('a').phase, 'SUCCEEDED');
});
