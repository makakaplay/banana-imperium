import test from 'node:test';
import assert from 'node:assert/strict';
import {createBuildLocks,safeFocus} from '../src/comfort-locks.js';
import {createSave,createCoopSave,exportWorldFile,parseWorldFile} from '../src/save.js';
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
const world={player:[0,1,0],boat:{x:-156,z:0,yaw:1.55},economy:{money:335},sweet:{v:1,build:{owned:{}},life:{}}};
test('comfort upgrade pins exact 2.5.0 solo and shared save without overwriting on later writes',()=>{
 const s=storage(),solo=createSave(s),series=createCoopSave(s),campaign='b'.repeat(32),writer='c'.repeat(32);
 solo.save('normal',world);const old=s.getItem('banana-imperium/normal');
 assert.equal(solo.save('normal',{...world,comfort:1}),true);
 assert.equal(solo.save('normal',{...world,comfort:1,economy:{money:129}}),true);
 assert.equal(s.getItem('banana-imperium/normal/pre-comfort'),old);
 assert.equal(solo.load('normal').comfort,1);
 assert.equal(series.claim('host',campaign,writer),true);
 assert.equal(series.save('host',campaign,world,writer),true);
 const key='banana-imperium/coop/host',before=s.getItem(key);
 assert.equal(series.save('host',campaign,{...world,comfort:1},writer),true);
 assert.equal(s.getItem(key+'/pre-comfort'),before);
 const parsed=parseWorldFile(exportWorldFile({data:{...world,comfort:1},campaign}));
 assert.equal(parsed.data.comfort,1);assert.equal(parsed.data.economy.money,335);
});
test('simultaneous property edits are serialized; a vanished peer cannot strand a lock',()=>{
 let time=0;const locks=createBuildLocks(()=>time);
 assert.equal(locks.update('guest',{plot:'jungle',id:'b8'},()=>true),true);
 assert.equal(locks.update('host',{plot:'jungle',id:'b8'},()=>true),false);
 assert.equal(locks.conflict('host','move',['jungle','b8',1,1,0]),true);
 assert.equal(locks.conflict('host','undo',['jungle']),true);
 assert.equal(locks.conflict('host','place',['jungle','chair',0,0]),false);
 assert.equal(locks.conflict('host','paint',['rome','b8','#995500']),false);
 time=10001;
 assert.equal(locks.update('host',{plot:'jungle',id:'b8'},()=>true),true);
 assert.deepEqual(locks.other('guest'),{plot:'jungle',id:'b8'});
 locks.update('host',null);
 assert.equal(locks.other('guest'),null);
 assert.equal(safeFocus({plot:'__proto__',id:'b8'}),null);
 assert.equal(safeFocus({plot:'jungle',id:'b0'}),null);
});
test('a failed 2.5.0 backup aborts migration and preserves the working slot',()=>{
 const s=storage(),solo=createSave(s);
 assert.equal(solo.save('normal',world),true);
 const key='banana-imperium/normal',stored=s.getItem(key),real=s.setItem;
 s.setItem=(k,v)=>{if(k.endsWith('/pre-comfort'))throw Error('quota');real(k,v);};
 assert.equal(solo.save('normal',{...world,comfort:1}),false);
 assert.equal(s.getItem(key),stored);
 assert.equal(solo.load('normal').comfort,undefined);
 assert.throws(()=>exportWorldFile({data:{...world,comfort:2}}));
});
