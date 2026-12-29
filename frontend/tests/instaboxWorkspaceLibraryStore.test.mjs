import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkspaceLibraryStore } from '../src/features/instabox/ssh/state/workspaceLibraryStore.ts';
import { recipeInput, recipeSource } from '../src/features/instabox/ssh/utils/library.utils.ts';

function item(id, kind = 'command', extra = {}) {
  return {
    id, kind, name: id, category: 'Test', description: '', icon: kind === 'software' ? 'package' : 'terminal',
    version: '1.0.0', mode: 'plain', content: 'printf hello', pinned: false, steps: [],
    revision: 1, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', ...extra,
  };
}
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const describe = error => error.message;
function setup(initial = [item('command'), item('recipe', 'software')]) {
  const calls = { load: 0, save: 0, remove: 0 };
  let server = initial.slice();
  const api = {
    async load() { calls.load++; return server.slice(); },
    async save(draft, id) {
      calls.save++;
      const saved = { ...draft, id: id ?? 'new-' + calls.save, revision: 12, version: '2.0.0' };
      server = [...server.filter(i => i.id !== saved.id), saved];
      return saved;
    },
    async remove(id, revision) {
      calls.remove++;
      assert.equal(server.find(i => i.id === id)?.revision, revision);
      server = server.filter(i => i.id !== id);
    },
  };
  return { api, calls, store: createWorkspaceLibraryStore(api, describe) };
}

test('first terminal preloads both kinds; concurrent terminal mounts share one request', async () => {
  const wait = deferred();
  let loads = 0;
  const store = createWorkspaceLibraryStore({
    load() { loads++; return wait.promise; },
    save() { throw Error('unexpected'); },
    remove() { throw Error('unexpected'); },
  }, describe);
  assert.equal(store.getSnapshot().loading, true);
  const first = store.ensureLoaded();
  const second = store.ensureLoaded();
  assert.equal(first, second);
  await Promise.resolve();
  assert.equal(loads, 1);
  // A terminal closed before completion does not cancel loading for other VMs.
  const unsubscribe = store.subscribe(() => {});
  unsubscribe();
  wait.resolve([item('command'), item('recipe', 'software')]);
  await first;
  assert.equal(store.getSnapshot().loading, false);
  assert.equal(store.getSnapshot().items.length, 2);
  await store.ensureLoaded();
  await store.ensureLoaded();
  assert.equal(loads, 1);
});

test('new command, recipe edit, pin and delete update all subscribers without a GET', async () => {
  const { store, calls } = setup();
  await store.ensureLoaded();
  let observed = [];
  const unsubscribe = store.subscribe(() => { observed = store.getSnapshot().items; });
  const newCommand = await store.save(item('draft'));
  const edited = await store.save(item('recipe', 'software', { name: 'Updated script', pinned: true }), 'recipe');
  assert.equal(edited.revision, 12);
  assert.equal(edited.version, '2.0.0');
  assert.equal(observed.find(i => i.id === 'recipe').name, 'Updated script');
  assert.equal(observed.find(i => i.id === 'recipe').pinned, true);
  await store.remove(newCommand);
  assert.equal(store.getSnapshot().items.some(i => i.id === newCommand.id), false);
  await store.ensureLoaded();
  assert.deepEqual(calls, { load: 1, save: 2, remove: 1 });
  unsubscribe();
});

test('empty successful list remains cached and manual refresh is explicit', async () => {
  const { store, calls } = setup([]);
  await store.ensureLoaded();
  await store.ensureLoaded();
  assert.equal(calls.load, 1);
  assert.deepEqual(store.getSnapshot().items, []);
  await store.reload();
  assert.equal(calls.load, 2);
});

test('failed initial request stops spinner and retry can recover', async () => {
  let loads = 0;
  const { api } = setup();
  api.load = async () => {
    if (++loads === 1) throw Error('unavailable');
    return [item('recovered')];
  };
  const store = createWorkspaceLibraryStore(api, describe);
  await store.ensureLoaded();
  assert.equal(store.getSnapshot().loading, false);
  assert.equal(store.getSnapshot().error, 'unavailable');
  await store.reload();
  assert.equal(store.getSnapshot().error, '');
  assert.equal(store.getSnapshot().items[0].id, 'recovered');
});

test('mutations are serialized and failed writes preserve cache', async () => {
  const wait = deferred();
  const { api, calls } = setup();
  api.save = async () => wait.promise;
  const store = createWorkspaceLibraryStore(api, describe);
  await store.ensureLoaded();
  const before = store.getSnapshot().items;
  const pending = store.save(item('draft'));
  assert.equal(store.getSnapshot().busy, true);
  await assert.rejects(store.remove(before[0]), /busy/);
  await store.reload();
  assert.equal(calls.load, 1);
  wait.reject(Error('conflict'));
  await assert.rejects(pending, /conflict/);
  assert.equal(store.getSnapshot().busy, false);
  assert.equal(store.getSnapshot().items, before);
});

test('new authenticated scope starts empty; signed-out state never fetches', async () => {
  const { api, calls, store } = setup();
  await store.ensureLoaded();
  const other = createWorkspaceLibraryStore(api, describe);
  assert.deepEqual(other.getSnapshot().items, []);
  assert.equal(other.getSnapshot().loading, true);
  const anonymous = createWorkspaceLibraryStore(api, describe, false);
  await anonymous.ensureLoaded();
  assert.equal(anonymous.getSnapshot().loading, false);
  assert.equal(calls.load, 1);
  await assert.rejects(anonymous.save(item('draft')), /unavailable/);
});

test('software scripts and individual or all steps keep SSH encoding and size guard', () => {
  const recipe = item('recipe', 'software', {
    mode: 'steps', steps: [{ title: 'First', script: 'printf first' }, { title: 'Second', script: 'printf second' }],
  });
  const source = recipeSource(recipe);
  const step = recipeSource(recipe, 1);
  assert.equal(source, 'printf first\n\nprintf second');
  assert.equal(step, 'printf second');
  for (const script of [source, step, recipeSource(item('plain', 'software'))]) {
    const wire = recipeInput(script);
    const encoded = wire.match(/'([A-Za-z0-9+/=]+)' \| base64 -d/)[1];
    assert.equal(Buffer.from(encoded, 'base64').toString('utf8'), script);
    assert.ok(wire.endsWith('\r'));
  }
  assert.throws(() => recipeSource(recipe, 7), /Step not found/);
  assert.throws(() => recipeInput('x'.repeat(3500)), /Split it into smaller steps/);
});
