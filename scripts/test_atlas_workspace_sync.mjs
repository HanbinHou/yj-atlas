import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot, rebase, same, validated } from '../src/scripts/atlas/sync.js';

const allowed=new Set(['C','P','C001','A01-02','C-S1']);
const base={name:'我的场地',facts:'老厂区',saved:['C','P']};

test('only curated reference ids and approved site fields are portable',()=>{
  const input={...base, saved:['C','P','C001','A01-02','C-S1','U1234','C001','UNKNOWN'],
    notes:['private'],draft:'private',uploads:[{id:'U1234'}],photos:'local',messages:['private']};
  assert.deepEqual(snapshot(input,allowed),{...base,saved:[...allowed]});
});

test('rebase preserves remote deletions alongside new local references',()=>{
  const local={...base,name:'东侧',saved:['C001','C','P']};
  const remote={...base,facts:'本期先开放一楼',saved:['A01-02','P']};
  const {value,conflicts}=rebase(base,local,remote);
  assert.deepEqual(value,{name:'东侧',facts:'本期先开放一楼',saved:['C001','A01-02','P']});
  assert.deepEqual(conflicts,[]);
});

test('local unsave survives unrelated concurrent changes',()=>{
  const local={...base,saved:['P']}, remote={...base,saved:['C-S1','C','P']};
  const {value}=rebase(base,local,remote);
  assert.deepEqual(value.saved,['C-S1','P']);
  assert.ok(same(rebase(remote,value,value).value,value));
});

test('competing changes to one text field require a decision',()=>{
  const local={...base,name:'新园区',facts:'方案甲'};
  const remote={...base,name:'新园区',facts:'方案乙'};
  assert.deepEqual(rebase(base,local,remote).conflicts,['facts']);
  assert.deepEqual(rebase(base,local,local).conflicts,[]);
});

test('reject snapshots from other users and malformed or unrecognized payloads',()=>{
  const cloud={...base,userId:5,revision:1};
  assert.deepEqual(validated(cloud,5,allowed),cloud);
  assert.throws(()=>validated(cloud,6,allowed));
  assert.throws(()=>validated({...cloud,revision:-1},5,allowed));
  assert.throws(()=>validated({...cloud,saved:['C','U1']},5,allowed));
});
