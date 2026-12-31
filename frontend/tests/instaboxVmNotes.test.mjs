import assert from 'node:assert/strict';
import test from 'node:test';
// Node 22+ can read these type-only annotations directly. For older Node,
// use the already installed project TypeScript compiler (no new dependency).
const url = new URL('../src/features/instabox/machines/utils/machineNotes.ts', import.meta.url);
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
const { countMachineNoteLines, normalizeMachineNote, noteRevisionMatches, MACHINE_NOTE_MAX_LENGTH } = utils;

test('preserves multiline text and indentation', () => {
  const note = 'first\n  second\n';
  assert.equal(normalizeMachineNote(note), note);
  assert.equal(countMachineNoteLines(note), 3);
  assert.equal(countMachineNoteLines('one\r\ntwo'), 2);
});
test('clears empty notes and counts no empty lines', () => {
  assert.equal(normalizeMachineNote('  \n'), '');
  assert.equal(countMachineNoteLines(''), 0);
});
test('distinguishes initial, stale and current revisions', () => {
  assert.equal(noteRevisionMatches(null, null), true);
  assert.equal(noteRevisionMatches(null, 0), false);
  assert.equal(noteRevisionMatches(3, 4), false);
  assert.equal(noteRevisionMatches(4, 4), true);
  assert.equal(MACHINE_NOTE_MAX_LENGTH, 1_000_000);
});
