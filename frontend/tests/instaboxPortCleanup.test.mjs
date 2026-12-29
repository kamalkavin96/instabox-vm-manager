import test from 'node:test';
import assert from 'node:assert/strict';
import { createCleanupRows, preselect, selectable, selectedRows, groupByMachine, runCleanupPool } from '../src/features/instabox/ports/utils/portCleanup.utils.ts';
function port(machineId,portId) {return { machineId,portId,portNumber:8090 };}
function result(outcome,status,reviewToken=null) {return {outcome,status,reviewToken,message:''};}
test('only exact backend candidates with 502 and signed receipt are selected', () => {
  const rows=createCleanupRows([port('a','1'),port('a','2'),port('b','1'),port('c','1')]);
  rows[0].scan=result('CANDIDATE',502,'token');
  rows[1].scan=result('KEEP',502);
  rows[2].scan=result('CANDIDATE',200,'token');
  rows[3].scan=result('CANDIDATE',502);
  assert.deepEqual([...preselect(rows)],[rows[0].key]);
  assert.ok(selectable(rows[0])&&!selectable(rows[1]));
});
test('deselection, duplicates and same port ID on different VMs stay independent', () => {
  const rows=createCleanupRows([port('a','x'),port('b','x'),port('a','x')]);
  assert.equal(rows.length,2);
  for(const row of rows) row.scan=result('CANDIDATE',502,'token');
  const selected=preselect(rows); selected.delete(rows[0].key);
  assert.deepEqual(selectedRows(rows,selected),[rows[1]]);
  assert.equal(groupByMachine(rows).length,2);
});
test('worker pool is bounded, no duplicate processing, and stops new work on cancellation', async () => {
  let inFlight=0,max=0,active=true;
  const seen=[];
  await runCleanupPool([1,2,3,4,5,6,7,8],3,()=>active,async x=>{
    inFlight++; max=Math.max(max,inFlight); seen.push(x);
    await new Promise(resolve=>setTimeout(resolve,2));
    if(x===2)active=false;
    inFlight--;
  });
  assert.ok(max<=3); assert.equal(new Set(seen).size,seen.length);
  assert.ok(seen.length<8);
});
