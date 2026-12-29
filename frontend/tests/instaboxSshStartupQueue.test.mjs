import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTerminalStartupQueue } from '../src/features/instabox/ssh/utils/terminalStartupQueue.ts';
import { parseWorkspaceIds, eligibleTargetIds } from '../src/features/instabox/ssh/utils/terminal.utils.ts';

test('restore preserves every VM ID, deduplicating without a hard cap', () => {
  const params = new URLSearchParams();
  const ids = Array.from({length: 100}, (_, n) => 'vm-' + n);
  for (const id of ids) params.append('vm', id);
  params.append('vm', 'vm-1');
  params.append('vm', ' ');
  assert.deepEqual(parseWorkspaceIds(params), ids);
});

test('all 26 VM startup requests eventually start, bounded to four at a time', async () => {
  const queue = createTerminalStartupQueue(4, 1, 0);
  const started = [];
  let active = 0, peak = 0;
  await Promise.all(Array.from({length:26}, (_, n) => new Promise(resolve => {
    queue.enqueue(finish => {
      started.push(n);
      peak = Math.max(peak, ++active);
      setTimeout(() => { active--; finish(true); resolve(); }, 6);
    });
  })));
  assert.equal(peak <= 4, true);
  assert.deepEqual(started, Array.from({length:26}, (_, n) => n));
});

test('cancel a queued terminal or an active startup without losing the next VM', async () => {
  const queue = createTerminalStartupQueue(1, 0, 0);
  const started = [];
  const cancelActive = queue.enqueue(() => started.push('active'));
  const cancelQueued = queue.enqueue(() => started.push('cancelled'));
  const next = new Promise(resolve => queue.enqueue(finish => {
    started.push('next'); finish(); resolve();
  }));
  cancelQueued();
  cancelActive();
  cancelActive();
  await next;
  assert.deepEqual(started, ['active', 'next']);
});

test('PTY acknowledgement retains a startup slot until grace expires or closes', async () => {
  const queue = createTerminalStartupQueue(1, 0, 20);
  const started = [];
  let doneFirst;
  queue.enqueue(finish => { started.push('first'); doneFirst = finish; finish(true); });
  const next = new Promise(resolve => queue.enqueue(finish => {
    started.push('second'); finish(); resolve();
  }));
  assert.deepEqual(started, ['first']);
  doneFirst(); // early close releases immediately; repeated finish is harmless
  doneFirst();
  await next;
  assert.deepEqual(started, ['first', 'second']);
});

test('broadcast never targets queued, connecting, disconnected or failed panes', () => {
  assert.deepEqual(eligibleTargetIds('all', ['a','b','c','d','e'], [], null,
    {a:'queued',b:'connecting',c:'connected',d:'error',e:'disconnected'}), ['c']);
});
