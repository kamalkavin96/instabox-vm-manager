import test from 'node:test';
import assert from 'node:assert/strict';
import { machineDetailPath, organizationDetailPath, resolveOrganization, resolveMachine } from '../src/features/instabox/utils/parentNavigation.ts';

test('machine routes preserve IDs and safely encode route segments', () => {
  assert.equal(machineDetailPath('vm-123'), '/instabox/machines/vm-123');
  assert.equal(machineDetailPath('vm/#? x'), '/instabox/machines/vm%2F%23%3F%20x');
  for (const bad of [null, undefined, '', ' ', '.', '..', '\ud800']) assert.equal(machineDetailPath(bad), undefined);
});
test('organization route uses local numeric ID, not provider ID', () => {
  assert.equal(organizationDetailPath(123), '/instabox/organizations/123');
  for (const bad of [null, undefined, 0, -1, '123', 'org-123', 1.5, Infinity]) assert.equal(organizationDetailPath(bad), undefined);
});
test('provider organization ID takes precedence over local numeric ID', () => {
  const rows = [{id: 42, organizationId: 'org-other'}, {id: 19, organizationId: '42'}];
  assert.equal(resolveOrganization(rows, '42')?.id, 19);
  assert.equal(resolveOrganization(rows, '19')?.id, 19);
  assert.equal(resolveOrganization(rows, 'org-other')?.id, 42);
  assert.equal(resolveOrganization(rows, 'unknown'), undefined);
  assert.equal(resolveOrganization(undefined, '42'), undefined);
  assert.equal(resolveOrganization([...rows, {id: 88, organizationId: '42'}], '42'), undefined);
});
test('machine name fallback resolves only matching provider ID', () => {
  const rows = [{id: 1, machineId:'vm-123', name:'Test VM'}];
  assert.equal(resolveMachine(rows,'vm-123')?.name,'Test VM');
  assert.equal(resolveMachine(rows,'1'),undefined);
  assert.equal(resolveMachine(undefined,'vm-123'),undefined);
});
