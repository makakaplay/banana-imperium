import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCoopSave,createSave} from '../src/save.js';
function memory(){
 const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),keys:()=>Array.from(m.keys())};
}
const a='a'.repeat(32),b='b'.repeat(32);
const payload=(money,x=-420)=>({player:[x,4,32],yaw:1,boat:{x:-156,z:0,yaw:0,aboard:false},flags:{dayOffset:780},treasures:['reef'],economy:{money}});
test('The host world, guest progress, and solo game are isolated',()=>{
 const storage=memory(),solo=createSave(storage),s=createCoopSave(storage);
 assert(solo.save('normal',payload(4)));
 assert(s.save('host',a,payload(20)));
 assert(s.save('guest',a,payload(35,230)));
 assert(s.save('guest',b,payload(80,40)));
 assert.equal(createCoopSave(storage).load('host').world.campaign,a);
 assert.equal(s.load('host').world.data.economy.money,20);
 assert.equal(s.load('guest',a).world.data.economy.money,35);
 assert.equal(s.load('guest',b).world.data.player[0],40);
 assert.equal(solo.load('normal').economy.money,4);
 assert.equal(s.load('guest','not-a-world').world,null);
 assert(!s.save('guest','normal',payload(999)));
 assert(!s.save('host',a,payload(100,99999)));
});
test('Restores the last valid backup when the world save is corrupt',()=>{
 const storage=memory(), s=createCoopSave(storage);
 s.save('host',a,payload(10));s.save('host',a,payload(12));
 const key=storage.keys().find(k=>!k.endsWith('/backup'));
 storage.setItem(key,'{"corrupt":true}');
 const out=s.load('host');
 assert.equal(out.world.data.economy.money,10);
 assert.match(out.warning,/резервн/i);
 assert(s.save('host',a,payload(13)));
 assert.equal(s.load('host').world.data.economy.money,13);
});
test('An unavailable storage area never falls through to solo',()=>{
 const s=createCoopSave({getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}});
 assert.equal(s.load('host').world,null);
 assert.equal(s.save('host',a,payload(7)),false);
});
test('A stale browser tab cannot overwrite the resumed world',()=>{
 const storage=memory(),old=createCoopSave(storage),active=createCoopSave(storage);
 const oldTab='1'.repeat(32),newTab='2'.repeat(32);
 assert(old.claim('host',a,oldTab));
 assert(old.save('host',a,payload(70),oldTab));
 assert(active.claim('host',a,newTab));
 assert(active.save('host',a,payload(80),newTab));
 assert(!old.save('host',a,payload(1),oldTab));
 assert.equal(active.load('host').world.data.economy.money,80);
 assert(active.claim('guest',a,newTab));
 assert(old.claim('guest',b,oldTab));
 assert(active.save('guest',a,payload(60),newTab));
 assert(old.save('guest',b,payload(42),oldTab));
});
