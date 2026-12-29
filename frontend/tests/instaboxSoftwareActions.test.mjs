import test from 'node:test';
import assert from 'node:assert/strict';
import { availableActions, actionTarget, serviceMatches, PREVIEW_ACTIONS, CONFIRM_TARGET_ACTIONS } from '../src/features/instabox/machines/utils/softwareActions.utils.ts';
function row(name,extra={}) { return {name,kind:'package',state:null,activeState:null,...extra}; }
test('package actions support previews and destructive confirmation', () => {
  const a=availableActions('installed',row('nginx'));
  assert.deepEqual(a.primary,['upgrade']);
  assert.ok(a.more.includes('remove') && a.more.includes('purge'));
  assert.ok(PREVIEW_ACTIONS.has('remove') && CONFIRM_TARGET_ACTIONS.has('remove'));
  assert.equal(actionTarget('installed',row('g++',{architecture:'amd64'})),'g++:amd64');
  assert.deepEqual(availableActions('installed',row('bad;cmd')),{primary:[],more:[]});
});
test('services show state-appropriate start stop enable disable', () => {
  assert.deepEqual(availableActions('services',row('ssh.service',{state:'enabled',activeState:'active'})).primary,['stop','disable']);
  assert.deepEqual(availableActions('services',row('ssh.service',{state:'disabled',activeState:'inactive'})).primary,['start','enable']);
  assert.ok(availableActions('services',row('ssh.service',{state:'masked'})).primary.includes('unmask'));
  assert.ok(!availableActions('services',row('foo@.service',{state:'disabled'})).primary.includes('start'));
  assert.ok(serviceMatches(row('ssh.service',{state:'enabled-runtime'}),'enabled'));
  assert.ok(serviceMatches(row('ssh.service',{state:'disabled',activeState:'active'}),'active'));
});
test('local entries use local path, no package uninstall or runtime commands', () => {
  const local=row('tool',{kind:'directory',path:'/opt/tool'});
  assert.equal(actionTarget('local',local),'/opt/tool');
  assert.deepEqual(availableActions('local',local),{primary:['details'],more:['rename','delete']});
  assert.deepEqual(availableActions('local',row('special',{kind:'other',path:'/opt/special'})).more,['rename']);
  assert.equal(actionTarget('installed',null),'@apt');
});
