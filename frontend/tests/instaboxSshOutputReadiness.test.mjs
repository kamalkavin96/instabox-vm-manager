import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterReaderStarted, afterTerminalOutput } from '../src/features/instabox/ssh/utils/terminalReadiness.ts';
import { eligibleTargetIds } from '../src/features/instabox/ssh/utils/terminal.utils.ts';

test('PTY acknowledgement is waiting for output, not connected', () => {
  assert.equal(afterReaderStarted('connecting'), 'waiting-output');
  assert.equal(afterReaderStarted('waiting-output'), 'waiting-output');
  assert.equal(afterTerminalOutput('waiting-output', 0), 'waiting-output');
});

test('first nonempty output starts the terminal and later acknowledgements do not reset it', () => {
  assert.equal(afterTerminalOutput('waiting-output', 'shell prompt'.length), 'connected');
  assert.equal(afterTerminalOutput('connecting', new Uint8Array([65]).length), 'connected');
  assert.equal(afterReaderStarted('connected'), 'connected');
  assert.equal(afterTerminalOutput('connected', 0), 'connected');
});

test('a terminal with a started reader but no output cannot receive bulk input', () => {
  const ids = ['waiting', 'ready', 'failed', 'queued'];
  const statuses = {waiting:'waiting-output',ready:'connected',failed:'error',queued:'queued'};
  assert.deepEqual(eligibleTargetIds('all', ids, [], null, statuses), ['ready']);
  assert.deepEqual(eligibleTargetIds('selected', ids, ['waiting','ready'], null, statuses), ['ready']);
});
