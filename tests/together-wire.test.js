import test from 'node:test';
import assert from 'node:assert/strict';
import {createCoopSave,createSave,exportWorldFile,importWorldFile,parseWorldFile,validTogetherData} from '../src/save.js';
import {createTeamBridge,validTeamCommand} from '../src/team.js';
import {createEconomy} from '../src/economy.js';
import {emptyRoman} from '../src/roman-sync.js';
import {createSweetSync,fitSweetPacket} from '../src/sweet-sync.js';

const memory=()=>{
 const items=new Map();
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
};
const campaign='2'.repeat(32),writer='7'.repeat(32),id='c'.repeat(24);
const fresh=()=>({version:1,world:campaign,participants:{host:id,guest:'d'.repeat(24)},bond:{status:'partners'},home:{goals:[]},ops:[id]});
const historical=separate=>{
 const economy=createEconomy({money:349,bagLevel:1,containers:{bag:{ordinary:12}}});
 if(separate)economy.forGuest().harvest({id:'mine',amount:7,grade:'choice',regrow:80});
 const roman=emptyRoman(128);
 roman.clothes.host.owned.civicTunic=true;
 return {player:[-441,3,42],boat:{x:-156,z:0,yaw:1.55,aboard:false,vessel:'canoe'},flags:{},
  treasures:['reef'],economy:economy.snapshot(),roman,
  sweet:{v:1,build:{owned:{jungle:{kit:'hut',objects:[{id:'one',kind:'chair',x:2.5,z:0,rot:0}]}}},life:{pets:{capybara:{name:'Лея'}},purse:{host:123,guest:26}}}};
};
test('2.8.0 and 2.8.1: original slot preserved, fallback survives quota failure, both bags survive portable roundtrip',()=>{
 for(const old of [historical(false),historical(true)])for(const mode of ['host','normal']){
  const storage=memory(),host=mode==='host',k='banana-imperium/'+(host?'coop/host':mode);
  const write=(d,s=storage)=>host?createCoopSave(s).save('host',campaign,d,writer):createSave(s).save(mode,d);
  const read=()=>host?createCoopSave(storage).load('host',campaign).world?.data:createSave(storage).load(mode);
  if(host)assert.ok(createCoopSave(storage).claim('host',campaign,writer));
  assert.ok(write(old));
  const before=storage.getItem(k),world={...old,together:fresh()};
  const quota={...storage,setItem(k,v){if(!k.endsWith('/pre-together'))storage.setItem(k,v);}};
  assert.equal(write(world,quota),false);
  assert.equal(storage.getItem(k),before);
  storage.setItem(k+'/backup',before);storage.setItem(k,'bad primary');
  for(let i=0;i<3;i++){world.roman.time++;assert.ok(write(world));}
  assert.equal(storage.getItem(k+'/pre-together'),before);
  assert.deepEqual(read(),world);
  const file=exportWorldFile({data:world,campaign:host?campaign:null});
  assert.deepEqual(parseWorldFile(file).data,world);
  const copy=memory();assert.deepEqual(importWorldFile(copy,file).data,world);
  const w=fresh();
  for(const bad of [null,{},[],{...w,version:2},{...w,world:'nick'},{...w,participants:{host:id,guest:id}},
   {...w,ops:[id,id]},{...w,ops:['bad']},{...w,home:null},{...w,bond:[]},{...w,chat:[]},{...w,marker:null},
   {...w,home:{large:Array(13).fill('Я'.repeat(3900))}},{...w,bond:JSON.parse('{"__proto__":{}}')}]){
   assert.equal(validTogetherData(bad),false);
   assert.equal(write({...old,together:bad}),false);
   assert.throws(()=>exportWorldFile({data:{...old,together:bad}}));
  }
  assert.deepEqual(read(),world);
 }
});
test('Guest Together commands are typed and size-bound; stale turns cannot spend after queue or host restart',()=>{
 const valid=(...args)=>validTeamCommand({id,op:'together',args});
 assert.ok(valid('chat.send',['Смотри, что я нашёл!']));assert.ok(valid('chat.mark',[42,120,'Пикник']));
 assert.ok(valid('gift.buy',['ring']));assert.equal(valid('home.gesture',['hug']),false);
 for(const bad of [['chat.send',['']],['chat.send',['\u202e']],['chat.send',['a'.repeat(161)]],['chat.mark',[0,5000,'Х']],
  ['gift.buy',[{money:9000}]],['gift.buy',['rose',NaN]],['gift.buy',['ring',-1]],['game.join',[123]],['chat.send',['\ud800']],['gift.send',['constructor']],['wedding.claim',['x']],
  ['goal.set',Array(13).fill(1)],['game.play',['\t']],['memory.add',Array(4).fill('Я'.repeat(160))],['home.unknown',[]],['other',[]]])
  assert.equal(valid(...bad),false);
 let counter=0,stamp=1000;
 const journal=[],local=createEconomy();
 const newHost=()=>createTeamBridge({local,host:true,now:()=>stamp,execute(op,args,packet,tx){journal.push([op,args,tx]);return {ok:true};}});
 const client=createTeamBridge({local,host:false,now:()=>stamp,makeId:()=>String(++counter).padStart(24,'0')});
 const server=newHost();client.receive(server.packet);
 assert.ok(client.request('together','gift.buy',['ring']).queued);
 const first=structuredClone(client.packet);
 assert.ok(client.request('roman','wardrobe.buy',['toga']).queued);
 function send(req=client.packet){
  stamp+=150;server.receive(req);server.receive(req);assert.equal(client.receive(server.packet).ok,true);
 }
 send();send();
 for(let n=0;n<105;n++){assert.ok(client.request('together','chat.send',['Пойдём гулять']).queued);send();}
 assert.equal(journal.length,107);assert.equal(journal[0][2],first.teamCommand.id);assert.equal(journal[1][0],'roman');
 stamp+=150;server.receive(first);newHost().receive(first);
 assert.equal(journal.length,107);
});
test('Six ledgers + pair choreography converge under loss, duplicate parts and oversized snapshots; pose and turn survive',t=>{
 const bytes=o=>{const s=JSON.stringify(o);return Buffer.byteLength(s)+(s.match(/[,:]/g)||[]).length;};
 const e=createEconomy({money:8000}).snapshot();
 for(let i=0;i<200;i++)e.harvests['banana'+i]=123456.987343729;
 const duo={bed:'b'.repeat(96),c:[999999999,999999999,999999999],zone:'Z'.repeat(48),
  run:{id:'b'.repeat(24),kind:'hammock',by:'guest',at:999999999,a:[-434.663,555.126,-378.974,-3.141],target:'f'.repeat(96)}};
 const common={x:-400,y:3,z:120,profile:{name:'Гость',color:'pink'},campaign,teamReply:{id,result:{ok:true,message:'д'.repeat(135)}},
   sharedEconomy:e,clock:{seconds:2000,run:true},lvV:1,rmV:1,tfV:1,tyTurn:id,duo,stress:'x'.repeat(2200)};
 const keys=['sweet','adv','ty','lv','rm','tf'],seen={};
 const streams=keys.map((k,j)=>{
  const data={a:Array.from({length:450},(_,i)=>[i*i*Math.PI,(i+2)*(j+1)/13])};
  const host=createSweetSync({host:true,getState:()=>data}),guest=createSweetSync({host:false,onState:v=>{seen[k]=v;}});
  return {host,guest,k,data};
 });
 let peak=0,recv=0,trims=0,firstEconomy=Infinity;
 for(let i=0;i<330;i++){
  const p={...common};
  for(const {k,host,guest} of streams){
   host.receive(guest.publishExtra());
   const h=host.publishExtra(); if(h.sweet)p[k]=h.sweet;
  }
  const fitted=fitSweetPacket(p);
  assert.equal(fitted.teamReply.id,id);assert.equal(fitted.tyTurn,id);assert.equal(fitted.duo,duo);
  assert.ok(bytes(fitted)<=5950);
  if(i%5!==0&&fitted.sharedEconomy)firstEconomy=Math.min(firstEconomy,i);
  if(keys.some(k=>p[k]&&!fitted[k]))trims++;
  peak=Math.max(peak,bytes(fitted));
  if(i%5!==0)for(const {k,guest} of streams)if(fitted[k]){guest.receive({sweet:fitted[k]});guest.receive({sweet:fitted[k]});}
  if(streams.every(s=>s.guest.ready)&&fitted.sharedEconomy){recv=i;break;}
 }
 assert.ok(trims>0&&recv>0);assert.ok(firstEconomy<=6,'economy mirror withheld for '+firstEconomy+' polls');
 for(const {k,data} of streams)assert.deepEqual(seen[k],data);
 assert.equal(Object.keys(e.harvests).length,200);
 t.diagnostic('Six ledgers: '+recv+' polls with loss; '+trims+' polls trimmed; peak jsonb upper bound '+peak+' bytes.');
 assert.ok(bytes(fitSweetPacket({tf:{d:'y'.repeat(644)},duo,stress:'x'.repeat(5200)}))<=5950);
});
