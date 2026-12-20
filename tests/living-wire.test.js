import test from 'node:test';
import assert from 'node:assert/strict';
import {createCoopSave,createSave,exportWorldFile,importWorldFile,parseWorldFile,validLivingData} from '../src/save.js';
import {createTeamBridge,validTeamCommand} from '../src/team.js';
import {createEconomy} from '../src/economy.js';
import {emptyTycoon} from '../src/tycoon-core.js';
import {createSweetSync,fitSweetPacket} from '../src/sweet-sync.js';

const memory=()=>{
 const items=new Map();
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
};
const campaign='2'.repeat(32),writer='7'.repeat(32),id='c'.repeat(24);
const fresh=()=>({version:1,seed:0xfffeabcd,time:1234.125,discoveries:{nature_stars:{time:490,id:'nature_stars',by:'guest'}},
 wildlife:{a:{fed:1,pet:2,lastFed:43,lastPet:48,by:'host'}},events:{},reputation:{rome:5},rewards:{nature_5:1},ops:[id]});
const fixture=()=>({comfort:1,player:[-441,3,42],boat:{x:-156,z:0,yaw:1.55,aboard:false,vessel:'canoe'},
 flags:{},treasures:['reef'],economy:createEconomy({money:29000}).snapshot(),
 sweet:{v:1,build:{owned:{jungle:{kit:'hut',objects:[{id:'one',kind:'chair',x:2.5,z:0,rot:0}]}}},life:{pets:{capybara:{name:'Лея'}}}},
 adventure:{v:1,visited:{lagoon:true},found:{},done:{},fish:{},puzzles:{},best:{},camps:{},live:{},garage:{fleet:{quad:{owner:'host',paint:3}}}},
 tycoon:emptyTycoon()});

test('2.6.0 solo + host: migration pins exact bytes, file export includes living state, quota and invalid data abort',()=>{
 const storage=memory(),solo=createSave(storage),coop=createCoopSave(storage);
 const old=fixture(),world={...old,living:fresh()};old.tycoon.orgs.shared.cash=401;
 assert.ok(solo.save('normal',old));assert.ok(coop.claim('host',campaign,writer));assert.ok(coop.save('host',campaign,old,writer));
 const keys=['banana-imperium/normal','banana-imperium/coop/host'];
 const before=keys.map(k=>storage.getItem(k));
 const quota={...storage,setItem(k,v){if(!k.endsWith('/pre-living'))storage.setItem(k,v);}};
 assert.equal(createSave(quota).save('normal',world),false);
 assert.equal(createCoopSave(quota).save('host',campaign,world,writer),false);
 assert.deepEqual(keys.map(k=>storage.getItem(k)),before);
 for(const i of [1,2,3]){
  world.living.time+=i;
  assert.ok(solo.save('normal',world));assert.ok(coop.save('host',campaign,world,writer));
 }
 assert.deepEqual(keys.map(k=>storage.getItem(k+'/pre-living')),before);
 assert.deepEqual(solo.load('normal'),world);
 assert.deepEqual(coop.load('host',campaign).world.data,world);
 for(const room of [campaign,null]){
  const file=exportWorldFile({data:world,campaign:room});
  assert.deepEqual(parseWorldFile(file).data,world);
  assert.deepEqual(importWorldFile(storage,file).data,world);
  const oldFile=exportWorldFile({data:old,campaign:room});
  assert.deepEqual(parseWorldFile(oldFile).data,old);
 }
 const w=fresh();
 for(const bad of [null,{},[],{...w,version:2},{...w,seed:-1},{...w,time:-10},{...w,time:Infinity},
  {...w,ops:[id,id]},{...w,ops:['bad']},{...w,events:Array(50)},{...w,events:{ev_bananaFest_0:{by:1,step:1,started:-1}}},
  {...w,events:{ev_bananaFest_0:{by:2,step:1,started:1,extra:Array(20).fill('Я'.repeat(1024))}}},
  {...w,discoveries:{f:{by:'admin',id:'f',time:4}}},{...w,wildlife:{a:{lastFed:-1}}},{...w,reputation:{sea:1e6}},
  {...w,rewards:{chest:-1}},{...w,wildlife:JSON.parse('{"__proto__":{}}')}]){
  assert.equal(validLivingData(bad),false);
  assert.equal(solo.save('normal',{...old,living:bad}),false);
  assert.equal(coop.save('host',campaign,{...old,living:bad},writer),false);
  assert.throws(()=>exportWorldFile({data:{...old,living:bad}}));
 }
 assert.deepEqual(solo.load('normal'),world);assert.deepEqual(coop.load('host',campaign).world.data,world);
 assert.deepEqual(keys.map(k=>storage.getItem(k+'/pre-living')),before);
});

test('Migration recovers a valid rotating backup if the old primary is corrupt',()=>{
 const storage=memory(),key='banana-imperium/normal',world=fixture(),save=createSave(storage);
 assert.ok(save.save('normal',world));
 const expected=storage.getItem(key);
 storage.setItem(key+'/backup',expected);storage.setItem(key,'broken');
 assert.ok(save.save('normal',{...save.load('normal'),living:fresh()}));
 assert.equal(storage.getItem(key+'/pre-living'),expected);
});

test('Ledger command shape: no supplied reward, inventory, pose, time or weather; ordered reusable mailbox with one-use turns',()=>{
 const valid=(...args)=>validTeamCommand({id,op:'living',args});
 assert.ok(valid('event.action',['ev_bananaFest_0',1]));assert.ok(valid('wild.observe',['beach-03']));
 for(const bad of [['event.action',['ev_x_0',100]],['event.reward',['ev_x_0',500]],['event.claim',['ev_x_0',1]],
  ['event.action',['ev_x_0']],['event.action',['ev_x_0',0]],['event.action',['ev_x_0','index']],
  ['wild.pet',['__proto__']],['wild.pick',['constructor']],['wild.observe',[{x:0,z:0}]],['nature.observe',['rainbow',1]],
  ['nature.observe',['money']],['npc.talk',[]],['npc.buy',['a'.repeat(90)]]])assert.equal(valid(...bad),false);
 let i=0,stamp=1000;
 const journal=[],local=createEconomy();
 const newHost=()=>createTeamBridge({local,host:true,now:()=>stamp,execute(op,args,packet,tx){journal.push([op,args,tx]);return {ok:true};}});
 const client=createTeamBridge({local,host:false,now:()=>stamp,makeId:()=>String(++i).padStart(24,'0')});
 const server=newHost();client.receive(server.packet);
 assert.ok(client.request('living','event.claim',['ev_chest_0']).queued);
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

test('Four ACK streams converge with a full campaign, duplicate fragments, 20% loss, and relay-trim rotation',t=>{
 const bytes=o=>{const s=JSON.stringify(o);return Buffer.byteLength(s)+(s.match(/[,:]/g)||[]).length;};
 const e=createEconomy({money:8000}).snapshot();
 for(let i=0;i<200;i++)e.harvests['banana'+i]=123456.987343729;
 const common={x:-400,y:3,z:120,profile:{name:'Гость',color:'pink'},campaign,teamReply:{id,result:{ok:true,message:'д'.repeat(135)}},
   sharedEconomy:e,clock:{seconds:2000,run:true},lvV:1,tyTurn:id,stress:'x'.repeat(2700)};
 const keys=['sweet','adv','ty','lv'],seen={};
 const streams=keys.map((k,j)=>{
  const data={a:Array.from({length:450},(_,i)=>[i*i*Math.PI,(i+2)*j/13])};
  const host=createSweetSync({host:true,getState:()=>data}),guest=createSweetSync({host:false,onState:v=>{seen[k]=v;}});
  return {host,guest,k,data};
 });
 let peak=0,recv=0,trims=0;
 for(let i=0;i<240;i++){
  const p={...common};
  for(const {k,host,guest} of streams){
   host.receive(guest.publishExtra());
   const h=host.publishExtra(); if(h.sweet)p[k]=h.sweet;
  }
  const fitted=fitSweetPacket(p);
  assert.equal(fitted.teamReply.id,id);assert.equal(fitted.tyTurn,id);assert.equal(fitted.clock.seconds,2000);
  assert.ok(bytes(fitted)<=5950);
  if(keys.some(k=>p[k]&&!fitted[k]))trims++;
  peak=Math.max(peak,bytes(fitted));
  if(i%5!==0)for(const {k,guest} of streams)if(fitted[k]){guest.receive({sweet:fitted[k]});guest.receive({sweet:fitted[k]});}
  if(streams.every(s=>s.guest.ready)&&fitted.sharedEconomy){recv=i;break;}
 }
 assert.ok(trims>0&&recv>0);
 for(const {k,data} of streams)assert.deepEqual(seen[k],data);
 assert.equal(Object.keys(e.harvests).length,200);
 t.diagnostic('Four ledgers: '+recv+' polls with loss; '+trims+' polls trimmed; peak jsonb upper bound '+peak+' bytes.');
});
