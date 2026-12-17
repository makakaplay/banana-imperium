import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,createCoopSave,exportWorldFile,parseWorldFile,importWorldFile} from '../src/save.js';
import {createTeamBridge,validTeamCommand} from '../src/team.js';
import {createEconomy} from '../src/economy.js';
import {fitSweetPacket,createSweetSync} from '../src/sweet-sync.js';
const campaign='2'.repeat(32),writer='7'.repeat(32),key='banana-imperium/coop/host';
const memory=()=>{
 const items=new Map();
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
};
const home={v:1,build:{owned:{jungle:{kit:'villa',objects:[{id:'one',kind:'bench',x:0,z:2,rot:3}]}}},life:{stock:{mango:7}}};
const old={player:[-429,3,42],boat:{x:-156,z:0,yaw:1.55,aboard:false,vessel:'fishing'},flags:{dayOffset:100},treasures:['reef'],economy:createEconomy({money:267}).snapshot(),sweet:home};
const bare={v:1,visited:{lagoon:true},found:{},done:{},fish:{},puzzles:{},best:{},camps:{},live:{}};
const world={...old,adventure:bare};
test('2.4.1 solo / shared world pinned before migration and portable after multiple writes',()=>{
 const storage=memory(),solo=createSave(storage),coop=createCoopSave(storage);
 assert.ok(coop.claim('host',campaign,writer));assert.ok(coop.save('host',campaign,old,writer));
 assert.ok(solo.save('normal',old));
 for(const n of [281,304]){
  const update={...world,economy:{...old.economy,money:n}};
  assert.ok(coop.save('host',campaign,update,writer));assert.ok(solo.save('normal',update));
 }
 for(const slot of [key,'banana-imperium/normal']){
  assert.deepEqual(JSON.parse(storage.getItem(slot+'/pre-adventure')).data,old);
  assert.equal(JSON.parse(storage.getItem(slot)).data.economy.money,304);
 }
 for(const campaignId of [campaign,null]){
  const text=exportWorldFile({data:world,campaign:campaignId});
  assert.deepEqual(parseWorldFile(text).data,world);
  const loaded=importWorldFile(storage,text);
  assert.deepEqual(loaded.data.sweet,home);assert.deepEqual(loaded.data.adventure,bare);
 }
 assert.deepEqual(coop.load('host',campaign).world.data.adventure,bare);
 assert.equal(coop.canWrite('host',campaign,writer),false);
});
test('Refuse unknown/malformed adventure saves and failed migration backups atomically',()=>{
 const storage=memory(),solo=createSave(storage);
 assert.ok(solo.save('normal',old));
 const badStorage={...storage,setItem(k,v){if(k.endsWith('/pre-adventure'))throw Error('quota');storage.setItem(k,v);}};
 assert.equal(createSave(badStorage).save('normal',world),false);
 for(const a of [null,{},[],{...bare,v:2},{...bare,found:[]},{...bare,live:5},{...bare,found:{item:'x'.repeat(4200)}}]){
  const val={...world,adventure:a};
  assert.equal(solo.save('normal',val),false);
  assert.throws(()=>exportWorldFile({data:val}));
 }
 assert.deepEqual(solo.load('normal'),old);
});
test('Commands are bounded and untrusted object/array args are rejected',()=>{
 const valid=(...args)=>validTeamCommand({id:'3'.repeat(24),op:'adventure',args});
 assert.ok(valid('visit',['lagoon']));assert.ok(valid('garage.paint',['quad','#aabbcc']));
 for(const bad of [['x',[[]]],['__proto__',[]],['y',[NaN]],['test',['x'.repeat(81)]],['cast',[{money:9}]],['cast',[...Array(10).keys()]]])assert.equal(valid(...bad),false);
});
test('Actor positions, underwater validation, repeat ACKs and garage ownership are authoritative even after a guest leaves',async()=>{
 const {createAdventureSync}=await import('../src/adventure-sync.js');
 const economy=createEconomy({money:5000}), local={x:-169,y:1,z:0},remote={x:-169,y:1,z:0};
 let stamp=400,opIndex=0,saveCount=0;
 const opt={notify(){},now:()=>stamp,makeId:()=>String(++opIndex).padStart(24,'0')};
 const server=createTeamBridge({...opt,host:true,local:economy,execute(op,[name,args],p){
  assert.equal(op,'adventure'); return host.apply(name,args,'guest',p);
 }});
 const client=createTeamBridge({...opt,host:false,local:createEconomy()});
 const shared={coop:{teamVersion:1},timer:()=>stamp/1000,height:()=>-10,boat:()=>({x:-156,z:0}),wallet:()=>economy.state};
 const host=createAdventureSync({...shared,guest:false,team:server,local:()=>local,peer:()=>remote,dirty:()=>saveCount++});
 const guest=createAdventureSync({...shared,guest:true,team:client,local:()=>remote,peer:()=>local,raw:{adventure:bare}});
 function roundTrip(){
  let reply;
  for(let i=0;i<80;i++){
   stamp+=255;
   const cmd=structuredClone({...remote,...client.packet,...guest.extra()});
   host.receive(cmd);server.receive(cmd);server.receive(cmd);
   const frame=structuredClone(fitSweetPacket({...local,...server.packet,...host.extra()}));
   guest.receive(frame);reply=client.receive(frame)??reply;
   if(!frame.adv&&!client.packet.teamCommand&&guest.ready)break;
  }
  assert.equal(client.api.state.money,economy.state.money);
  assert.deepEqual(guest.state,host.state);
  return reply;
 }
 assert.equal(guest.ready,false); assert.equal(guest.run('garage.acquire',['quad']).ok,false);
 roundTrip();assert.ok(guest.ready);assert.ok(Math.abs(host.now()-guest.now())<.05);
 assert.equal(guest.apply('garage.acquire',['quad']).ok,false);
 assert.equal(host.apply('garage.acquire',['quad'],'guest',{x:0,z:0,y:-250}).ok,false);
 assert.ok(guest.run('garage.acquire',['quad']).queued);
 assert.ok(host.run('garage.acquire',['quad']).ok);assert.equal(roundTrip().ok,false);
 assert.equal(economy.state.money,3600);assert.equal(saveCount,1);
 assert.ok(guest.run('garage.paint',['quad',3]).queued);assert.equal(roundTrip().ok,true);
 assert.equal(guest.state.garage.fleet.quad.paint,3);
 assert.ok(guest.run('garage.trim',['quad',true]).queued);assert.equal(roundTrip().ok,true);
 const previous=guest.revision;
 roundTrip();assert.equal(guest.revision,previous);
 guest.receive(null);host.receive(null);assert.equal(guest.ready,false);
 roundTrip();assert.equal(guest.ready,true);assert.equal(guest.state.garage.fleet.quad.trim,true);
 const snapshot=host.snapshot(),app=createAdventureSync({...shared,guest:false,raw:{adventure:snapshot}});
 assert.deepEqual(app.snapshot(),snapshot);
 assert.deepEqual(parseWorldFile(exportWorldFile({data:{...old,adventure:snapshot},savedAt:1})).data.adventure,snapshot);
});
test('Concurrent treasure, split puzzle, two simultaneous casts and resume cannot replay a reward or inherit live timers',async()=>{
 const {createAdventureSync}=await import('../src/adventure-sync.js');
 const economy=createEconomy({money:1000}),local={x:-100,y:1,z:88},remote={x:-100,y:1,z:88};
 let stamp=400,opIndex=0;
 const opt={notify(){},now:()=>stamp,makeId:()=>String(++opIndex).padStart(24,'0')};
 const server=createTeamBridge({...opt,host:true,local:economy,execute(op,[name,args],p){
  assert.equal(op,'adventure'); return host.apply(name,args,'guest',p);
 }});
 const client=createTeamBridge({...opt,host:false,local:createEconomy()});
 const shared={coop:{teamVersion:1},timer:()=>stamp/1000,height:(x,z)=>z>109?-9:1,boat:()=>({x:-156,z:0}),wallet:()=>economy.state};
 const host=createAdventureSync({...shared,guest:false,team:server,local:()=>local,peer:()=>remote});
 const guest=createAdventureSync({...shared,guest:true,team:client,local:()=>remote,peer:()=>local});
 function roundTrip(){
  let reply;
  for(let i=0;i<80;i++){
   stamp+=190;
   const cmd=structuredClone({...remote,...client.packet,...guest.extra()});
   host.receive(cmd);server.receive(cmd);server.receive(cmd);
   const frame=structuredClone(fitSweetPacket({...local,...server.packet,...host.extra()}));
   guest.receive(frame);reply=client.receive(frame)??reply;
   if(!frame.adv&&!client.packet.teamCommand&&guest.ready)break;
  }
  assert.equal(client.api.state.money,economy.state.money);
  assert.deepEqual(guest.state,host.state);
  return reply;
 }
 const both=(op,id,ok=true)=>{
  assert.ok(guest.run(op,[id]).queued);
  assert.equal(host.run(op,[id]).ok,ok);
  const gold=economy.state.money;
  assert.equal(roundTrip().ok,false);assert.equal(economy.state.money,gold);
 };
 const guestRun=(op,...args)=>{assert.ok(guest.run(op,args).queued);assert.equal(roundTrip()?.ok,true);};
 roundTrip();
 both('visit','lagoon');
 both('discover','shell',false);
 Object.assign(local,{x:-100,y:-7,z:128,diving:true});Object.assign(remote,local);both('discover','shell');
 const current=host.snapshot(),restarted=createAdventureSync({...shared,guest:false,local:()=>local,raw:{adventure:current}});
 assert.equal(restarted.run('discover',['shell']).ok,false);
 Object.assign(local,{x:-111,y:1,z:-158,diving:false});Object.assign(remote,{x:-97,y:1,z:-158,diving:false});
 assert.ok(host.run('discover',['gateA']).ok);roundTrip();
 guestRun('discover','gateB');assert.equal(guest.state.puzzles.gate,true);assert.equal(guest.state.duets.gate,true);
 Object.assign(local,{x:-166,y:1,z:2.4});Object.assign(remote,local);
 assert.ok(host.run('cast',['reed']).ok);guestRun('cast','reed');
 const casts=host.state.live.cast;
 const ids=[casts.host.id,casts.guest.id];
 stamp=(Math.max(casts.host.bite,casts.guest.bite)+.1)*1000;
 assert.ok(host.run('reel',[ids[0]]).ok);
 guestRun('reel',ids[1]);assert.equal(Object.values(guest.state.fish).reduce((a,c)=>a+c.count,0),2);
 assert.ok(guest.run('reel',[ids[1]]).queued);assert.equal(roundTrip().ok,false);
 guestRun('cast','reed');assert.ok(host.state.live.cast.guest);
 assert.deepEqual(host.snapshot().live.cast,{});
 host.receive(null);guest.receive(null);roundTrip();
 assert.deepEqual(guest.state.live.cast,{});
 assert.equal(guest.state.found.shell,true);
 assert.equal(guest.state.puzzles.gate,true);
});
test('Replacing a guest between polls clears half-finished actions, keeps collections and avoids writing saves for countdowns',async()=>{
 const {createAdventureSync}=await import('../src/adventure-sync.js');
 const economy=createEconomy({money:1000}),local={x:-111,y:1,z:-158};
 let writes=0,stamp=20;
 const ctx={coop:{},team:{ready:true},wallet:()=>economy.state,local:()=>local,peer:()=>({x:-97,y:1,z:-158}),height:()=>1,timer:()=>stamp,dirty:()=>writes++};
 const host=createAdventureSync(ctx),a=createAdventureSync({...ctx,guest:true}),b=createAdventureSync({...ctx,guest:true});
 function deliver(to){
  for(let i=0;i<5;i++){stamp+=.1;host.receive(to.extra());to.receive(host.extra());}
 }
 deliver(a);
 assert.ok(host.run('visit',['temple']).ok);
 assert.equal(writes,1);
 assert.ok(host.run('discover',['gateA']).ok);
 deliver(a);assert.ok(a.state.live.switches.gate);
 assert.equal(writes,1);
 deliver(b);
 assert.ok(b.state.visited.temple);
 assert.deepEqual(b.state.live.switches,{});
 assert.deepEqual(host.state,b.state);
 Object.assign(local,{x:3,z:-173});
 assert.ok(host.run('race',['parkour']).ok);
 assert.ok(host.run('quitRace',[]).ok);
 assert.equal(writes,1);
});
test('Home and expedition chunks share one bounded packet budget, ACK recovery and duplicate suppression',async t=>{
 const {createAdventureSync}=await import('../src/adventure-sync.js');
 const {emptyActivities,ISLAND_ROUTES,ADVENTURE_POINTS,RACES,FISH,PUZZLES,ADVENTURE_QUESTS}=await import('../src/adventure-activities.js');
 const {emptyGarage,LAND_CATALOG}=await import('../src/adventure-garage.js');
 const one=rows=>Object.fromEntries(rows.map(v=>[v.id,true]));
 const ledger={...emptyActivities(),found:one(ADVENTURE_POINTS),visited:one(ISLAND_ROUTES),puzzles:one(PUZZLES),
  done:one(ADVENTURE_QUESTS),duets:one(PUZZLES),gear:true,garage:emptyGarage()};
 for(const [i,r] of RACES.entries())ledger.best[r.id]={host:43954+i*788,guest:231983+i*897};
 for(const [i,f] of FISH.entries())ledger.fish[f.id]={count:200+i*177,stock:7+i,cm:f.max};
 for(const k of Object.keys(LAND_CATALOG))ledger.garage.fleet[k]={hub:1,call:99,paint:3,trim:true};
 const state={...home,build:{owned:{jungle:{objects:Array.from({length:320},(_,i)=>({id:i,name:'кровать',x:i/3,color:(2938761*i).toString(16)}))}}}};
 const homes=createSweetSync({host:true,getState:()=>state}),six=createSweetSync({host:false});
 let time=150;
 const economy=createEconomy({money:3000}),local={x:1,y:2,z:3};
 const ctx={coop:{},team:{ready:true},wallet:()=>economy.state,local:()=>local,height:()=>1,timer:()=>time};
 const host=createAdventureSync({...ctx,raw:{adventure:ledger}}),guest=createAdventureSync({...ctx,guest:true});
 const large=economy.snapshot();for(let i=0;i<220;i++)large.harvests['banana'+i]=123456.987343729;
 const common={...local,campaign,profile:{name:'Капитан',color:'pink',hat:'captain'},sharedEconomy:large,
   boat:{x:-156,z:0,vessel:'fishing',speed:0,helm:'host'},teamReply:{id:'3'.repeat(24),result:{ok:true,message:'Т'.repeat(135)}}};
 const wire=o=>{const s=JSON.stringify(o);return Buffer.byteLength(s)+(s.match(/[,:]/g)||[]).length;};
 let max=0,broken=false,parts=0;
 assert.ok(!host.extra().adv,'no repeated chunks to 2.4 clients');
 for(let i=1;i<=180;i++){
  time+=.2;
  const g={...guest.extra(),...six.publishExtra()};
  homes.receive(g);host.receive(g);
  const p=structuredClone(fitSweetPacket({...common,...host.extra(),...homes.publishExtra()}));
  max=Math.max(max,wire(p));assert.ok(max<=6000);
  if(p.adv)parts=Math.max(parts,p.adv.n);
  if(p.adv&&!broken){broken=true;p.adv.h='123abc45';guest.receive(p);assert.ok(!guest.ready);continue;}
  if(i%5!==0){six.receive(p);guest.receive(p);guest.receive(p);}
  if(!p.adv&&!p.sweet&&guest.ready&&six.ready)break;
 }
 assert.ok(parts>1&&broken);assert.ok(guest.ready&&six.ready);
 assert.deepEqual(guest.state,host.state);
 assert.ok(host.run('marker',[12,33]).ok);
 const small=host.extra();assert.equal(small.adv?.n,1);
 guest.receive(small);assert.deepEqual(guest.state.marker,host.state.marker);
 t.diagnostic('Expedition parts: '+parts+', combined max wire incl spacing: '+max+' bytes, 1 small marker delta.');
});
