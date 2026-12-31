import test from 'node:test';
import assert from 'node:assert/strict';
import { hasServiceNotes, serviceNotesPreview } from '../src/features/aiven/services/utils/serviceNotes.utils.ts';

test('empty notes do not show the filled indicator', () => {
  for (const value of [null, undefined, '', ' \n  \t']) {
    assert.equal(hasServiceNotes(value), false);
    assert.equal(serviceNotesPreview(value), '');
  }
});
test('multiline note preview is compact', () => {
  assert.equal(serviceNotesPreview(' Infrastructure Manager\nDatabase: infra_db '), 'Infrastructure Manager Database: infra_db');
});
test('large notes are shortened only in the preview', () => {
  const notes = 'Database: infra_db\n' + 'details '.repeat(20000);
  assert.equal(hasServiceNotes(notes), true);
  assert.equal(serviceNotesPreview(notes).length, 120);
  assert.ok(serviceNotesPreview(notes).endsWith('…'));
  assert.ok(notes.length > 120);
});
