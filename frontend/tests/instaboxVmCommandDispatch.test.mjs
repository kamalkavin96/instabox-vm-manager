import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatchConfirmedCommand } from '../src/features/instabox/ssh/utils/singleTerminalCommand.ts';

function makeSession(machineId, result = true) {
  const sent = [];
  return {
    machineId, sent,
    sendText(text) { sent.push(text); return result; },
    focus() {},
  };
}

test('confirmed input is sent only to the captured VM connection', () => {
  const session = makeSession('vm-1');
  assert.equal(dispatchConfirmedCommand(session, session, 'vm-1', 'uptime\r'), 'queued');
  assert.deepEqual(session.sent, ['uptime\r']);
});

test('same VM with a new WebSocket session cannot receive stale confirmation', () => {
  const previous = makeSession('vm-1');
  const next = makeSession('vm-1');
  assert.equal(dispatchConfirmedCommand(previous, next, 'vm-1', 'uptime\r'), 'session-changed');
  assert.deepEqual(previous.sent, []);
  assert.deepEqual(next.sent, []);
});

test('closed connection or a different VM never receives the command', () => {
  const previous = makeSession('vm-1');
  const second = makeSession('vm-2');
  for (const current of [null, second]) {
    assert.equal(dispatchConfirmedCommand(previous, current, 'vm-1', 'uptime\r'), 'session-changed');
  }
  assert.equal(dispatchConfirmedCommand(previous, previous, 'vm-2', 'uptime\r'), 'session-changed');
  assert.deepEqual(previous.sent, []);
  assert.deepEqual(second.sent, []);
});

test('empty input and socket failure are not reported as queued', () => {
  const blocked = makeSession('vm-1', false);
  assert.equal(dispatchConfirmedCommand(blocked, blocked, 'vm-1', ''), 'not-sent');
  assert.equal(dispatchConfirmedCommand(blocked, blocked, 'vm-1', 'uptime\r'), 'not-sent');
  const throwing = { machineId: 'vm-1', sendText() { throw new Error('socket closed'); }, focus() {} };
  assert.equal(dispatchConfirmedCommand(throwing, throwing, 'vm-1', 'uptime\r'), 'not-sent');
});
