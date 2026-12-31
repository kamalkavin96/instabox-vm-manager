import assert from 'node:assert/strict';
import test from 'node:test';

const url = new URL('../src/features/instabox/machines/utils/machinePortInventory.ts', import.meta.url);
let utils;
try {
  utils = await import(url.href);
} catch (error) {
  if (error?.code !== 'ERR_UNKNOWN_FILE_EXTENSION') throw error;
  const { readFileSync } = await import('node:fs');
  const { default: ts } = await import('typescript');
  const js = ts.transpileModule(readFileSync(url, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  utils = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
}
const { indexMachinePorts, machinePortCount } = utils;
const port = (machineId, portNumber, portName = 'app') => Object.freeze({
  machineId, portNumber, portName, portId: String(machineId) + '-' + String(portNumber),
});

test('groups by machine ID and never mixes VMs with the same port', () => {
  const original = Object.freeze([port('vm-a', 8080), port('vm-b', 8080), port('vm-a', 3000)]);
  const index = indexMachinePorts(original);
  assert.deepEqual(index.get('vm-a').map(p => p.portNumber), [3000, 8080]);
  assert.equal(machinePortCount(index, true, 'vm-a'), 2);
  assert.equal(machinePortCount(index, true, 'vm-b'), 1);
  assert.deepEqual(original.map(p => p.portNumber), [8080, 8080, 3000]);
});

test('distinguishes a valid empty inventory from an unloaded inventory', () => {
  const index = indexMachinePorts(undefined);
  assert.equal(machinePortCount(index, false, 'vm-a'), undefined);
  assert.equal(machinePortCount(index, true, 'vm-a'), 0);
});

test('handles incomplete rows, null port numbers, and prototype-like ids', () => {
  const index = indexMachinePorts([null, port('', 5000), port('__proto__', null), port('__proto__', 9000)]);
  assert.deepEqual(index.get('__proto__').map(p => p.portNumber), [9000, null]);
  assert.equal(machinePortCount(index, true, ''), 0);
  assert.equal(index.size, 1);
});

test('port list changes produce new counts after add, delete or sync', () => {
  const first = indexMachinePorts([port('vm-1', 3000), port('vm-1', 8080)]);
  const second = indexMachinePorts([port('vm-1', 8080), port('vm-2', 9000)]);
  assert.equal(machinePortCount(first, true, 'vm-1'), 2);
  assert.equal(machinePortCount(second, true, 'vm-1'), 1);
  assert.equal(machinePortCount(second, true, 'vm-2'), 1);
});
