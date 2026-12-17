import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/save.js';
import {createEconomy} from '../src/economy.js';
import {emptyTogether} from '../src/together-sync.js';
import {emptyTycoon} from '../src/tycoon-core.js';

const solo='banana-imperium/normal',hostKey='banana-imperium/coop/host';
const campaign='a'.repeat(32),writer='b'.repeat(32),when=1797465600123;
const memory=()=>{
 const items=new Map();
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k),keys:()=>Array.from(items.keys())};
};
function game(money=30,world=campaign){
 const economy=createEconomy({money});
 economy.forGuest().harvest({id:'mine',amount:7,grade:'choice',regrow:80});
 const together=emptyTogether(world),tycoon=emptyTycoon();
 tycoon.savedAt=when;
 return {player:[-418,2,41],flags:{found:true},treasures:['reef'],boat:{x:-156,z:0,yaw:1.55,aboard:false,vessel:'canoe'},
  economy:economy.snapshot(),tycoon,together};
}
const legacy=(data,coop=false)=>JSON.stringify({version:1,savedAt:when,...(coop?{kind:'coop-host',campaign}:{}),data});
test('2.9 → Universe pins exact bytes for each role; prepared data cannot erase unknown fields',()=>{
 for(const mode of ['normal','host','guest']){
  const storage=memory(),coop=mode!=='normal',k=coop?mode==='host'?hostKey:'banana-imperium/coop/guest/'+campaign:solo;
  const start=game();
  start.futureFeature={unlock:'original',deadline:when};
  start.economy.permit={owner:'guest',paid:150};
  const source=JSON.stringify({...JSON.parse(legacy(start,coop)),...(mode==='guest'?{kind:'coop-guest'}:{}),featureFlag:'kept'},null,2);
  storage.setItem(k,source);
  const api=coop?S.createCoopSave(storage):S.createSave(storage);
  if(coop)assert.ok(api.claim(mode,campaign,writer));
  const read=()=>coop?api.load(mode,campaign).world?.data:api.load(mode);
  const write=data=>coop?api.save(mode,campaign,data,writer):api.save(mode,data);
  assert.deepEqual(read(),start);
  assert.equal(api.lastSavedAt,when);
  const next=structuredClone(start);
  delete next.futureFeature;delete next.economy.permit;delete next.flags.found;
  for(let i=1;i<=3;i++){
   next.economy.money+=5;
   assert.ok(write(next),api.warning);
   const env=JSON.parse(storage.getItem(k));
   assert.equal(env.version,2);assert.equal(env.revision,i);assert.match(env.checksum,/^[0-9a-f]{8}$/);
   assert.equal(api.revision,i);assert.equal(api.lastSavedAt,env.savedAt);
   assert.deepEqual(env.data.futureFeature,start.futureFeature);assert.deepEqual(env.data.economy.permit,start.economy.permit);
   assert.equal(env.featureFlag,'kept');assert.equal(env.data.flags.found,undefined);
   assert.equal(env.data.tycoon.savedAt,when);assert.deepEqual(env.data.together,start.together);
   assert.deepEqual(env.data.economy.guestBag,start.economy.guestBag);
   assert.equal(storage.getItem(k+'/pre-universe'),source);
  }
 }
});
test('Checksummed saves reject plausible damage, recover via backup, refuse future schemas and preserve prior bytes',()=>{
 const storage=memory(),api=S.createSave(storage);
 const old=game(),fresh=structuredClone(old);fresh.economy.money=45;
 assert.ok(api.save('normal',old));assert.ok(api.save('normal',fresh));
 const corrupted=storage.getItem(solo).replace('"money":45','"money":999');
 storage.setItem(solo,corrupted);
 assert.equal(api.load('normal').economy.money,30);assert.match(api.warning,/резерв/i);
 assert.ok(api.save('normal',old));assert.equal(storage.getItem(solo+'/damaged'),corrupted);
 storage.setItem(solo,JSON.stringify({version:9,data:old}));
 assert.equal(api.load('normal'),null);assert.match(api.warning,/новой/i);
 assert.equal(api.save('normal',fresh),false);assert.equal(JSON.parse(storage.getItem(solo)).version,9);
});
test('Silent writes, quota and invalid migrations never claim success or replace a valid primary',()=>{
 for(const suffix of ['/pre-universe','/backup','']){
  const storage=memory(),old=legacy(game());storage.setItem(solo,old);
  const s=S.createSave({...storage,setItem(k,v){if(k!==solo+suffix)storage.setItem(k,v);}});
  s.load('normal');assert.equal(s.save('normal',game(50)),false);assert.ok(s.warning);
  assert.equal(s.lastSavedAt,when);assert.equal(storage.getItem(solo),old);
 }
 const storage=memory(),api=S.createSave(storage);
 const old=legacy(game());storage.setItem(solo,old);
 const bad=game();bad.economy.money=-10;
 assert.equal(api.save('normal',bad),false);assert.equal(storage.getItem(solo),old);
});
test('Portable signatures detect edits and stale tabs cannot overwrite an imported world',()=>{
 const storage=memory(),api=S.createSave(storage);
 assert.ok(api.save('normal',game()));api.load('normal');
 const data={...game(66),futureQuests:{vote:when},room:'never exported',token:'never exported'};
 const text=S.exportWorldFile({data,savedAt:when});
 assert.doesNotMatch(text,/never exported/);
 assert.equal(S.parseWorldFile(text).data.futureQuests.vote,when);
 assert.throws(()=>S.parseWorldFile(text.replace('"money":66','"money":888')));
 S.importWorldFile(storage,text);
 assert.equal(api.save('normal',game(2)),false);assert.match(api.warning,/вкладке|заменён/);
 assert.equal(S.createSave(storage).load('normal').economy.money,66);
});
test('Named worlds: separate slots, reversible restore and a verified local export; one damaged archive cannot erase another',()=>{
 const storage=memory(),soloSave=S.createSave(storage),coop=S.createCoopSave(storage);
 const lib=S.createWorldLibrary(storage);
 const one=game(10),two=game(25,'f'.repeat(32)),pair=game(88);
 assert.ok(soloSave.save('normal',one));assert.ok(coop.save('host',campaign,pair));
 const a=lib.archive('normal','Джунгли'),b=lib.archive('coop-host','Наш Рим');
 assert.equal(lib.list('normal').length,1);assert.equal(lib.list('coop-host').length,1);
 assert.equal(lib.list('normal')[0].savedAt,soloSave.lastSavedAt);
 assert.deepEqual(S.parseWorldFile(lib.export('coop-host',b)).data,pair);
 assert.ok(soloSave.save('normal',two));const saved=storage.getItem(solo);
 lib.rename('normal',a,'Мой остров');lib.restore('normal',a);
 assert.equal(lib.current('normal').name,'Мой остров');
 assert.equal(storage.getItem(solo+'/pre-import'),saved);
 assert.deepEqual(soloSave.load('normal'),one);assert.deepEqual(coop.load('host').world.data,pair);
 lib.recover('normal','pre-import');assert.deepEqual(soloSave.load('normal'),two);
 lib.remove('normal',a);assert.equal(lib.list('normal').length,0);
 assert.equal(lib.list('coop-host').length,1);
 assert.throws(()=>lib.restore('normal','../../normal'));
 assert.throws(()=>lib.archive('survey','Не трогать'));
});
test('Changing the active label never overwrites it before the new game commits',()=>{
 const s=memory(),lib=S.createWorldLibrary(s),live=S.createSave(s);
 const first=game(77);
 assert.ok(live.save('normal',first,{name:'«Волна»'}));
 assert.equal(lib.current('normal').name,'«Волна»');
 assert.ok(live.save('normal',first));assert.equal(lib.current('normal').name,'«Волна»');
 assert.equal(live.save('normal',{...first,player:[]},{name:'Другое'}),false);
 assert.equal(lib.current('normal').name,'«Волна»');
 const id=lib.archive('normal');
 assert.ok(live.save('normal',game(5,'a1'.repeat(16)),{name:'Дальние края'}));
 assert.equal(lib.current('normal').name,'Дальние края');
 lib.restore('normal',id);assert.equal(lib.current('normal').name,'«Волна»');
 assert.equal(S.createSave(s).load('normal').economy.money,77);
 const exported=lib.export('normal');assert.equal(JSON.parse(exported).name,'«Волна»');
 assert.ok(lib.recoveries('normal').find(v=>v.id==='pre-import'&&v.name==='Дальние края'));
});
test('Switching two similarly named worlds does not duplicate snapshots or overwrite a manual checkpoint',()=>{
 const storage=memory(),lib=S.createWorldLibrary(storage);
 const a=game(10),b=game(40,'f'.repeat(32)),kind='normal';
 const write=data=>assert.ok(S.createSave(storage).save(kind,data,{name:'Остров'}));
 write(a);const manual=lib.archive(kind,'Остров'),auto=lib.archive(kind);
 assert.notEqual(manual,auto);
 write(b);const other=lib.archive(kind);assert.notEqual(other,auto);
 for(let i=0;i<16;i++){
  lib.restore(kind,auto);
  const old=S.createSave(storage).load(kind);
  assert.equal(old.economy.money,10+i);
  old.economy.money++;write(old);
  assert.equal(lib.archive(kind),auto);
  lib.restore(kind,other);
  assert.equal(S.createSave(storage).load(kind).economy.money,40);assert.equal(lib.archive(kind),other);
 }
 assert.equal(S.parseWorldFile(lib.export(kind,manual)).data.economy.money,10);
 assert.equal(S.parseWorldFile(lib.export(kind,auto)).data.economy.money,26);
 assert.ok(lib.recoveries(kind).some(r=>r.id==='pre-archive'));
});
test('First identical file import still pins the exact primary, subsequent selections preserve other recoveries',()=>{
 for(const kind of ['normal','coop-host']){
  const storage=memory(),lib=S.createWorldLibrary(storage);
  if(kind==='normal')assert.ok(S.createSave(storage).save(kind,game()));
  else assert.ok(S.createCoopSave(storage).save('host',campaign,game()));
  const k=kind==='normal'?solo:hostKey;
  const raw=storage.getItem(k),file=lib.export(kind);
  S.importWorldFile(storage,file);
  assert.equal(storage.getItem(k+'/pre-import'),raw);
  assert.equal(storage.getItem(k),raw);
  const old=legacy(game(1),kind==='coop-host');storage.setItem(k+'/pre-import',old);
  S.importWorldFile(storage,file);
  assert.equal(storage.getItem(k+'/pre-import'),old);
  assert.equal(storage.getItem(k),raw);
 }
});
