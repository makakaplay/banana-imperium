import test from 'node:test';
import assert from 'node:assert/strict';
import { createEconomy } from '../src/economy.js';
import { commitChange } from '../src/universe-commit.js';
test('storage failure during guest harvest cannot consume fruit or notify success',()=>{
 const host=createEconomy(),guest=host.forGuest(),before=host.snapshot();
 const node={id:'jungle-test',grade:'ordinary',amount:4,regrow:25};
 const result=commitChange(()=>host.transaction(()=>guest.harvest(node),()=>false),()=>{});
 assert.equal(result.ok,false);assert.deepEqual(host.snapshot(),before);
 assert.equal(guest.count('bag'),0);assert.equal(host.count('bag'),0);
 assert.equal(host.transaction(()=>guest.harvest(node),()=>true).amount,4);
 assert.equal(guest.count('bag'),4);assert.equal(host.count('bag'),0);
});
test('rejected commits restore direct flags and treasure state through rollback',()=>{
 const set=new Set(), flags={seen:true};
 const result=commitChange(()=>{
  set.add('cache');delete flags.seen;flags.reward=true;
  return {ok:false,storage:true};
 },()=>{set.delete('cache');delete flags.reward;flags.seen=true;});
 assert.equal(result.storage,true);
 assert.deepEqual([...set],[]);assert.deepEqual(flags,{seen:true});
});
