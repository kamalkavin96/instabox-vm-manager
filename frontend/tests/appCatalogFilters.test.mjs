import test from 'node:test';
import assert from 'node:assert/strict';
import {myAppDefaults,usefulAppDefaults,countActive,commonQuery,optionalBoolean,binaryOptions,favoriteOptions,searchPlaceholder} from '../src/features/tools/apps/components/appCatalogFilters.ts';

test('default filters preserve old unfiltered behavior',()=>{
  const f=myAppDefaults();
  assert.equal(countActive(f,myAppDefaults()),0);
  assert.equal(commonQuery(f).pinned,false);
  assert.equal(commonQuery(f).favorite,undefined);
  assert.equal(commonQuery(f).hasLogo,undefined);
  assert.equal(commonQuery(f).searchField,undefined);
  assert.equal(commonQuery(f).searchMatch,undefined);
});

test('precise and negative filters remain explicit',()=>{
  const f={...myAppDefaults(),searchField:'url',searchMatch:'exact',favorite:'unpinned',hasLogo:'no',hasDescription:'yes',account:'example',monitor:'no'};
  assert.equal(countActive(f,myAppDefaults()),7);
  const q=commonQuery(f);
  assert.equal(q.searchField,'url');
  assert.equal(q.searchMatch,'exact');
  assert.equal(q.favorite,'unpinned');
  assert.equal(q.hasLogo,false);
  assert.equal(q.hasDescription,true);
  assert.equal(optionalBoolean(f.monitor),false);
  assert.equal(optionalBoolean(''),undefined);
});

test('counts are global and missing data does not fabricate zeros',()=>{
  assert.deepEqual(binaryOptions('With','Without',3,8),[{value:'yes',label:'With',count:3},{value:'no',label:'Without',count:5}]);
  assert.equal(binaryOptions('With','Without',undefined,8)[1].count,undefined);
  assert.equal(favoriteOptions(2,5)[1].count,3);
  assert.equal(favoriteOptions(6,5)[1].count,0);
});

test('useful catalog defaults and search prompt update correctly',()=>{
  const defaults=usefulAppDefaults();
  assert.equal(countActive({...defaults,tag:'git',sort:'updated'},defaults),2);
  assert.equal(searchPlaceholder('url','exact'),'Exact search: URL…');
  assert.equal(searchPlaceholder('tag','contains'),'Search tag…');
});
