import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDuration, splitDuration, nextAction, phaseLabel, formatTime, parseSecondsDuration, splitSecondsDuration, initialConfigDraft, serializeConfig } from '../src/features/instabox/manager/utils/schedule.ts';

test('7 hours 50 minutes maps to 470 minutes', () => {
  assert.equal(parseDuration('7', '50'), 470);
  assert.deepEqual(splitDuration(470), { hours: '7', minutes: '50' });
});
test('only valid whole durations between one minute and seven days are accepted', () => {
  assert.equal(parseDuration('0', '1'), 1);
  assert.equal(parseDuration('168', '0'), 10080);
  for (const [h, m] of [['0','0'],['168','1'],['7','60'],['-1','5'],['2.5','5'],['','5'],['1','']])
    assert.equal(parseDuration(h,m), null);
});
test('disabled or review targets never show an actionable schedule', () => {
  const row = { enabled: true, phase: 'IDLE', nextSuspendAt: '2026-01-01T07:50:00Z' };
  assert.equal(phaseLabel(row, false), 'Disabled');
  assert.equal(nextAction(row, false), '—');
  assert.equal(phaseLabel(row, true), 'Suspend scheduled');
  assert.ok(nextAction(row, true).startsWith('Suspend'));
  assert.equal(phaseLabel({ ...row, phase: 'REVIEW' }, true), 'Needs review');
  assert.equal(nextAction({ ...row, phase: 'REVIEW' }, true), '—');
});
test('dates handle missing and invalid times', () => {
  assert.equal(formatTime(null), '—');
  assert.equal(formatTime('invalid'), '—');
  assert.notEqual(formatTime('2026-01-01T00:00:00Z'), '—');
});

test('resume delay accepts one second and exact seven-day ceiling', () => {
  assert.equal(parseSecondsDuration('0','0','1'), 1);
  assert.deepEqual(splitSecondsDuration(301), {hours:'0',minutes:'5',seconds:'1'});
  assert.equal(parseSecondsDuration('168','0','0'), 604800);
  for (const values of [['0','0','0'],['0','0','60'],['168','0','1'],['0','0','-1'],['0','0','0.5'],['0','0','']])
    assert.equal(parseSecondsDuration(...values), null);
});
test('declarative job editor serializes name, durations, integers and switches', () => {
  const fields = [
    {key:'displayName',type:'TEXT',min:1,max:80},
    {key:'runMinutes',type:'DURATION_MINUTES',min:1,max:10080},
    {key:'resumeDelaySeconds',type:'DURATION_SECONDS',min:1,max:604800},
    {key:'batch',type:'INTEGER',min:1,max:10},
    {key:'dryRun',type:'BOOLEAN',min:null,max:null}
  ];
  const config = {displayName:'Nightly cycle',runMinutes:470,resumeDelaySeconds:1,batch:5,dryRun:false};
  const draft = initialConfigDraft(fields,config);
  assert.deepEqual(draft.resumeDelaySeconds,{hours:'0',minutes:'0',seconds:'1'});
  assert.deepEqual(serializeConfig(fields,draft), config);
  assert.equal(serializeConfig(fields,{...draft,displayName:'  '}),null);
  assert.equal(serializeConfig(fields,{...draft,batch:'11'}),null);
  assert.equal(serializeConfig(fields,{...draft,resumeDelaySeconds:{hours:'0',minutes:'0',seconds:'0'}}),null);
});
