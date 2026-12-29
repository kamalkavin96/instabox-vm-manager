import test from 'node:test';
import assert from 'node:assert/strict';
import { filterSoftwareEntries, softwarePage, inventorySize } from '../src/features/instabox/machines/utils/softwareInventory.utils.ts';

function entry(name, group, extra = {}) {
  return { name, group, version: null, architecture: null, path: null, kind: 'package',
    permissions: null, owner: null, sizeBytes: null, state: null, preset: null, ...extra };
}

test('search combines case-insensitive fields with real package sections', () => {
  const rows = [entry('nginx', 'web', { version: '1.2.3' }), entry('curl', 'net'), entry('wget', 'net')];
  assert.deepEqual(filterSoftwareEntries(rows, 'NGINX', '').map(i => i.name), ['nginx']);
  assert.deepEqual(filterSoftwareEntries(rows, '1.2', '').map(i => i.name), ['nginx']);
  assert.deepEqual(filterSoftwareEntries(rows, '', 'net').map(i => i.name), ['curl', 'wget']);
  assert.deepEqual(filterSoftwareEntries(rows, 'nginx', 'net'), []);
});

test('search handles paths and nullable service metadata', () => {
  const rows = [entry('my tool', '/opt', { path: '/opt/my tool', kind: 'directory' }),
    entry('ssh.service', 'systemd', { state: 'enabled', kind: 'service' })];
  assert.equal(filterSoftwareEntries(rows, '/opt/', '').length, 1);
  assert.equal(filterSoftwareEntries(rows, 'enabled', '').length, 1);
});

test('pagination caps page and handles empty inventory', () => {
  const rows = Array.from({ length: 123 }, (_, n) => entry('package-' + n, 'utils'));
  assert.equal(softwarePage(rows, 1).rows.length, 50);
  assert.equal(softwarePage(rows, 99).page, 3);
  assert.equal(softwarePage(rows, 99).rows.length, 23);
  assert.deepEqual(softwarePage([], 10), {page: 1, total: 1, rows: []});
});

test('files report formatted sizes and missing sizes are not zero', () => {
  assert.equal(inventorySize(null), '—');
  assert.equal(inventorySize(0), '0 B');
  assert.equal(inventorySize(2048), '2.0 KiB');
  assert.equal(inventorySize(1048576), '1.0 MiB');
});
