import test from 'node:test';
import assert from 'node:assert/strict';
import {createCoopSave,createSave,exportWorldFile,importWorldFile,parseWorldFile,validRomanData} from '../src/save.js';
import {createTeamBridge,validTeamCommand} from '../src/team.js';
import {createEconomy} from '../src/economy.js';
import {emptyTycoon} from '../src/tycoon-core.js';
import {emptyLiving} from '../src/living-sync.js';
import {createSweetSync,fitSweetPacket} from '../src/sweet-sync.js';

const memory=()=>{
 const items=new Map();
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
};
const campaign='2'.repeat(32),writer='7'.repeat(32),id='c'.repeat(24);
const fresh=()=>({version:1,time:1234.125,cities:{pompei:true},last:{host:{x:532,y:6,z:105,yaw:3}},
 venues:{rooms:{},visits:{},activity:{},rentals:{}},quests:{},transit:{tickets:{},routes:{}},
 clothes:{host:{owned:{},wear:null,hat:null},guest:{owned:{},wear:null,hat:null}},ops:[id]});
const fixture=()=>({comfort:1,player:[-441,3,42],boat:{x:-156,z:0,yaw:1.55,aboard:false,vessel:'canoe'},
 flags:{},treasures:['reef'],economy:createEconomy({money:29000}).snapshot(),
 sweet:{v:1,build:{owned:{jungle:{kit:'hut',objects:[{id:'one',kind:'chair',x:2.5,z:0,rot:0}]}}},life:{pets:{capybara:{name:'Лея'}}}},
 adventure:{v:1,visited:{lagoon:true},found:{},done:{},fish:{},puzzles:{},best:{},camps:{},live:{},garage:{fleet:{quad:{owner:'host',paint:3}}}},
 tycoon:emptyTycoon(),living:emptyLiving(148,990)});

test('2.7.0 host + solo: exact pre-Rome pin, corrupt-primary recovery, no partial migration on quota loss',()=>{
 for(const mode of ['host','normal']){
  const storage=memory(),host=mode==='host',k='banana-imperium/'+(host?'coop/host':mode),old=fixture();
  const write=(d,s=storage)=>host?createCoopSave(s).save('host',campaign,d,writer):createSave(s).save(mode,d);
  const read=()=>host?createCoopSave(storage).load('host',campaign).world?.data:createSave(storage).load(mode);
  if(host)assert.ok(createCoopSave(storage).claim('host',campaign,writer));
  old.living.rewards.nature_5=1;old.tycoon.orgs.shared.cash=499;
  assert.ok(write(old));
  const before=storage.getItem(k),world={...old,roman:fresh()};
  const quota={...storage,setItem(k,v){if(!k.endsWith('/pre-roman'))storage.setItem(k,v);}};
  assert.equal(write(world,quota),false);
  assert.equal(storage.getItem(k),before);
  storage.setItem(k+'/backup',before);storage.setItem(k,'bad primary');
  for(let i=0;i<3;i++){world.roman.time++;assert.ok(write(world));}
  assert.equal(storage.getItem(k+'/pre-roman'),before);
  assert.deepEqual(read(),world);
  const file=exportWorldFile({data:world,campaign:host?campaign:null});
  assert.deepEqual(parseWorldFile(file).data,world);
  const copy=memory();assert.deepEqual(importWorldFile(copy,file).data,world);
  const w=fresh();
  for(const bad of [null,{},[],{...w,version:2},{...w,time:-10},{...w,time:Infinity},
   {...w,ops:[id,id]},{...w,ops:['bad']},{...w,cities:{pompei:1}},{...w,cities:{unknown:true}},
   {...w,last:{host:{x:4000,y:0,z:0,yaw:0}}},{...w,last:{admin:w.last.host}},
   {...w,clothes:{host:{owned:{},hat:22,wear:null}}},{...w,quests:Array(5)},
   {...w,venues:{rooms:{},large:Array(13).fill('Я'.repeat(3900))}},{...w,transit:JSON.parse('{"__proto__":{}}')}]){
   assert.equal(validRomanData(bad),false);
   assert.equal(write({...old,roman:bad}),false);
   assert.throws(()=>exportWorldFile({data:{...old,roman:bad}}));
  }
  assert.deepEqual(read(),world);
 }
});

test('Bounded Roman args, shared turn sequencing, retry and stale replay across restarts',()=>{
 const valid=(...args)=>validTeamCommand({id,op:'roman',args});
 assert.ok(valid('transit.board',[]));assert.ok(valid('venue.enter',['hotel']));assert.ok(valid('quest:step',['A',1]));
 for(const bad of [['quest:claim',['imperial',1]],['transit.ticket',['rome','ostia',-80]],['venue.meal',['romeCafe','west','smoothie','coin']],['venue.enter',[{x:3,z:4}]],['transit.ticket',['__proto__','rome']],['wardrobe.equip',['constructor']],
  ['quest:start',[NaN]],['quest:claim',Array(9).fill(1)],['city.visit',['\t']],['city.visit',['z'.repeat(81)]],['nonsense',['shop']]])
   assert.equal(valid(...bad),false);
 let i=0,stamp=1000;
 const journal=[],local=createEconomy();
 const newHost=()=>createTeamBridge({local,host:true,now:()=>stamp,execute(op,args,packet,tx){journal.push([op,args,tx]);return {ok:true};}});
 const client=createTeamBridge({local,host:false,now:()=>stamp,makeId:()=>String(++i).padStart(24,'0')});
 const server=newHost();client.receive(server.packet);
 assert.ok(client.request('roman','wardrobe.buy',['toga']).queued);
 const first=structuredClone(client.packet);
 assert.ok(client.request('tycoon','fund',['shared','wallet',1]).queued);
 function send(req=client.packet){
  stamp+=150;server.receive(req);server.receive(req);assert.equal(client.receive(server.packet).ok,true);
 }
 send();send();
 for(let n=0;n<105;n++){assert.ok(client.request('living','npc.talk',['rome']).queued);send();}
 assert.equal(journal.length,107);assert.equal(journal[0][2],first.teamCommand.id);assert.equal(journal[1][0],'tycoon');
 stamp+=150;server.receive(first);newHost().receive(first);
 assert.equal(journal.length,107);
});

test('14 furnished properties and five ACK streams converge with a full campaign, duplicate fragments, 20% loss and trim rotation',t=>{
 const bytes=o=>{const s=JSON.stringify(o);return Buffer.byteLength(s)+(s.match(/[,:]/g)||[]).length;};
 const e=createEconomy({money:8000}).snapshot();
 for(let i=0;i<200;i++)e.harvests['banana'+i]=123456.987343729;
 const common={x:-400,y:3,z:120,profile:{name:'Гость',color:'pink'},campaign,teamReply:{id,result:{ok:true,message:'д'.repeat(135)}},
   sharedEconomy:e,clock:{seconds:2000,run:true},lvV:1,rmV:1,tyTurn:id,stress:'x'.repeat(2700)};
 const keys=['sweet','adv','ty','lv','rm'],seen={};
 const home={v:1,life:{},build:{owned:Object.fromEntries(Array.from({length:14},(_,j)=>['city'+j,{objects:Array.from({length:64},(_,i)=>({
   id:'o'+(64*j+i),kind:'courtyard_'+i%13,x:Math.sin(i)*4,z:Math.cos(j)*4,rot:i%4,material:'bronze',color:'#cc894c',free:true
  }))}]))}};
 const homeBytes=Buffer.byteLength(JSON.stringify(home));
 assert.ok(homeBytes>96*1024&&homeBytes<192*1024);
 const world={...fixture(),sweet:home,roman:fresh()};
 assert.deepEqual(parseWorldFile(exportWorldFile({data:world})).data,world);
 const streams=keys.map((k,j)=>{
  const data=j?{a:Array.from({length:450},(_,i)=>[i*i*Math.PI,(i+2)*j/13])}:home;
  const host=createSweetSync({host:true,getState:()=>data}),guest=createSweetSync({host:false,onState:v=>{seen[k]=v;}});
  return {host,guest,k,data};
 });
 let peak=0,recv=0,trims=0,firstEconomy=Infinity;
 for(let i=0;i<240;i++){
  const p={...common};
  for(const {k,host,guest} of streams){
   host.receive(guest.publishExtra());
   const h=host.publishExtra(); if(h.sweet)p[k]=h.sweet;
  }
  const fitted=fitSweetPacket(p);
  assert.equal(fitted.teamReply.id,id);assert.equal(fitted.tyTurn,id);assert.equal(fitted.clock.seconds,2000);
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
 t.diagnostic('Home '+homeBytes+' B. Five ledgers: '+recv+' polls with loss; '+trims+' polls trimmed; peak jsonb upper bound '+peak+' bytes.');
});
