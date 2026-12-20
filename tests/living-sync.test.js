import test from 'node:test';
import assert from 'node:assert/strict';
import {createEconomy} from '../src/economy.js';
import {createTeamBridge} from '../src/team.js';
import {createLivingSync,emptyLiving} from '../src/living-sync.js';
import {eventsAt,RESIDENTS,vendorOffer} from '../src/living-events.js';
import {weatherAt} from '../src/living-weather.js';
import {HABITATS,wildlifeAt} from '../src/living-fauna-data.js';
import {landSample} from '../src/world.js';
import {validLivingData} from '../src/save.js';

const coords={x:-420,z:32,y:2};
const setup=(t=0,seed=91)=>{
 const clock={time:t,wire:1000,dirty:true,commits:0,thermal:false};
 const wallet=createEconomy({money:102,containers:{bag:{ordinary:5}}});
 const poses={host:{...coords},guest:{...coords}};
 const now=()=>clock.time;
 const context=role=>({position:poses[role],peer:poses[role==='host'?'guest':'host'],height:landSample,
  wallet:wallet.state,weather:weatherAt(clock.time,seed,'jungle'),nearThermal:clock.thermal,region:'jungle'});
 const dirty=()=>{if(clock.dirty)clock.commits++;return clock.dirty;};
 const room={role:'host'},remote={role:'guest'};
 let server,replica,guest;
 const bridge=createTeamBridge({host:true,local:wallet,now:()=>clock.wire,execute:(op,args,p,id)=>{
  assert.equal(op,'living');return server.apply(args[0],args[1],'guest',id);
 }});
 const init=raw=>createLivingSync({coop:room,raw,team:bridge,now,context,dirty});
 server=init({living:emptyLiving(seed,t)});
 function connect(){
  replica=createTeamBridge({host:false,local:createEconomy(),now:()=>clock.wire});
  guest=createLivingSync({coop:remote,guest:true,raw:{living:emptyLiving(9,99)},team:replica,context});
 }
 connect();
 function poll(){
  clock.wire+=140;
  const packet={...replica.packet,...guest.extra()};
  server.receive(packet);bridge.receive(packet);
  const mirror={...bridge.packet,...server.extra(),clock:{seconds:clock.time,run:true}};
  guest.receive(mirror);
  const result=replica.receive(mirror);
  return {packet,mirror,result};
 }
 function settle(){
  for(let i=0;i<80;i++){
   const frame=poll();
   if(guest.ready&&!frame.packet.teamCommand&&!frame.mirror.lv)return;
  }
  assert.fail('living sync did not converge');
 }
 function reconnect(){
  server.receive(null);guest.receive(null);assert.equal(guest.ready,false);
  server=init({living:server.snapshot()});connect();settle();
 }
 return {get server(){return server;},get guest(){return guest;},get replica(){return replica;},
  poll,settle,reconnect,wallet,clock,poses,context};
};
test('Guest joins a 2.7 game, host clock jumps over sleep, weather and season agree without streaming each frame',()=>{
 const s=setup();
 assert.equal(s.guest.ready,false);
 assert.equal(s.guest.run('nature.observe',['rainbow']).ok,false);
 s.settle();
 const host=s.server,guest=s.guest;
 assert.equal(guest.state.seed,host.state.seed);assert.equal(guest.state.time,0);
 for(const t of [50,65,66.1,69.9,78,785.6,3200,7902.04]){
  s.clock.time=t;
  host.step(.1);const payload=s.poll();
  assert.ok(!payload.mirror.lv);assert.equal(guest.state.time,t);
  assert.deepEqual(weatherAt(guest.state.time,guest.state.seed,'sea'),weatherAt(t,host.state.seed,'sea'));
 }
 assert.equal(s.clock.commits,0);
 assert.equal(host.run('nature.observe',['thermal']).ok,false);
 assert.equal(s.guest.run('nature.observe',['thermal']).queued,true);
 assert.equal(s.poll().result.ok,false);
 s.clock.thermal=true;
 assert.equal(s.guest.run('nature.observe',['thermal']).queued,true);
 assert.equal(s.poll().result.ok,true);
 s.settle();assert.equal(guest.state.discoveries.nature_thermal.by,'guest');
 assert.equal(guest.state.ops.length,0);
 assert.equal(s.clock.commits,1);
 s.reconnect();
 assert.deepEqual(s.guest.state.discoveries,s.server.state.discoveries);
 assert.equal(s.server.run('nature.observe',['thermal']).ok,false);
});
test('Weather phenomena cannot be claimed out of season or duplicated by a repeated/late request',()=>{
 const s=setup();
 s.settle();
 for(const kind of ['stars','dawn','mist','rainbow']){
  assert.equal(s.server.run('nature.observe',[kind]).ok,false);
 }
 for(let t=0;t<780*75;t+=17){
  s.clock.time=t;
  const w=s.context('host').weather;
  const kind=w.rainbow>.3?'rainbow':w.fog>.52?'mist':w.clock>.84?'stars':w.clock>=.19&&w.clock<=.29?'dawn':'';
  if(!kind||s.server.state.discoveries['nature_'+kind])continue;
  const tx=String(t).padStart(24,'0');
  assert.ok(s.server.apply('nature.observe',[kind],'host',tx).ok);
  assert.ok(s.server.apply('nature.observe',[kind],'host',tx).repeated);
  assert.equal(s.server.run('nature.observe',[kind]).ok,false);
  if(s.clock.commits===4)break;
 }
 assert.equal(s.clock.commits,4);
 s.reconnect();assert.equal(Object.keys(s.guest.state.discoveries).length,4);assert.deepEqual(s.guest.state.rewards,{});
});
test('Joint event pays once, even with a failed save, competing clicks, stale packet and rejoin',()=>{
 const s=setup();s.settle();
 const ev=eventsAt(0,s.server.state.seed).find(e=>e.kind==='bananaFest');
 const id=ev.id,price=s.wallet.state.money;
 assert.equal(s.guest.run('event.claim',[id]).queued,true);assert.equal(s.poll().result.ok,false);
 const last=ev.stations.length-1;
 for(let i=0;i<last;i++){
  const role=i%2?'guest':'host';s.poses[role]=ev.stations[i];
  const op=i===0?'event.join':'event.action',args=i===0?[id]:[id,i];
  if(role==='host')assert.ok(s.server.run(op,args).ok);
  else{assert.ok(s.guest.run(op,args).queued);assert.ok(s.poll().result.ok);}
  s.settle();assert.deepEqual(s.guest.state.events,s.server.state.events);
  s.clock.time+=2;
 }
 s.poses.host=s.poses.guest=ev.stations[last];
 s.clock.dirty=false;
 const before=s.server.snapshot();
 assert.equal(s.server.run('event.claim',[id]).ok,false);
 assert.equal(s.wallet.state.money,price);assert.deepEqual(s.server.snapshot(),before);
 s.clock.dirty=true;
 assert.ok(s.guest.run('event.claim',[id]).queued);
 const first=s.poll();assert.ok(first.result.ok);
 assert.equal(s.server.run('event.claim',[id]).ok,false);
 const tx=first.packet.teamCommand.id;
 assert.ok(s.server.apply('event.claim',[id],'guest',tx).repeated);
 s.settle();assert.equal(s.wallet.state.money,price+ev.reward+3);
 assert.equal(s.guest.state.rewards.town_bananaFest,1);assert.equal(s.guest.state.reputation.jungle,3);
 s.reconnect();
 assert.ok(s.server.apply('event.claim',[id],'guest',tx).repeated);
 assert.equal(s.server.run('event.claim',[id]).ok,false);
 assert.equal(s.wallet.state.money,price+ev.reward+3);
 s.clock.time=ev.end+1;assert.equal(s.server.run('event.join',[id]).ok,false);
});
test('A guest consumes one real banana, journals are shared, 5/10-species rewards and animal state survive a restart',()=>{
 const s=setup(52,221);s.settle();
 const actor={time:52,clock:(.31+52/780)%1,weather:'clear',seed:221,height:landSample};
 const m=Object.values(HABITATS).find(h=>h.species==='macaque');
 s.poses.guest=wildlifeAt(m.id,actor);
 const start=s.wallet.state.containers.bag.ordinary;
 assert.ok(s.guest.run('wild.feed',[m.id]).queued);
 const first=s.poll();assert.ok(first.result.ok,first.result.message);
 s.settle();assert.equal(s.wallet.state.containers.bag.ordinary,start-1);
 assert.equal(s.guest.state.wildlife[m.id].fed,1);
 assert.ok(s.server.apply('wild.feed',[m.id],'guest',first.packet.teamCommand.id).repeated);
 assert.equal(s.wallet.state.containers.bag.ordinary,start-1);
 for(const h of Object.values(HABITATS)){
  const p=wildlifeAt(h.id,actor);
  if(!p||s.server.state.discoveries[h.species])continue;
  s.poses.host=p;
  s.server.run('wild.observe',[h.id]);
  if(s.server.state.rewards.nature_10)break;
 }
 assert.ok(validLivingData(s.server.snapshot()));
 assert.equal(s.server.state.rewards.nature_5,1);assert.equal(s.server.state.rewards.nature_10,1);
 s.reconnect();
 assert.equal(s.guest.state.rewards.nature_10,1);assert.equal(s.guest.state.wildlife[m.id].fed,1);
 assert.deepEqual(s.guest.state.discoveries,s.server.state.discoveries);
});
test('Vendor greeting is read-only. Purchase is atomic, once per player+day, including over a reconnect',()=>{
 const s=setup();s.settle();
 const merchant=RESIDENTS.find(m=>m.sells),args=[merchant.id];
 const offer=vendorOffer(s.server.state,merchant,'guest');
 const before=s.wallet.state.money;
 s.poses.host=s.poses.guest=offer;
 assert.ok(s.guest.run('npc.talk',args).queued);assert.ok(s.poll().result.ok);
 assert.equal(s.clock.commits,0);assert.equal(s.server.revision,0);
 s.clock.dirty=false;
 assert.equal(s.server.run('npc.buy',args).ok,false);
 assert.equal(s.wallet.state.money,before);assert.equal(s.wallet.state.containers.bag.choice,0);
 s.clock.dirty=true;
 assert.ok(s.guest.run('npc.buy',args).queued);assert.ok(s.poll().result.ok);
 s.settle();
 assert.equal(s.wallet.state.money,before-offer.price);assert.equal(s.wallet.state.containers.bag.choice,1);
 s.reconnect();
 assert.ok(s.guest.run('npc.buy',args).queued);assert.equal(s.poll().result.ok,false);
 assert.ok(s.server.run('npc.buy',args).ok);
 assert.equal(s.wallet.state.money,before-2*offer.price);
 assert.equal(s.wallet.state.containers.bag.choice,2);
 s.clock.time=500;
 assert.equal(s.server.run('npc.talk',args).ok,false);
 assert.equal(s.server.run('npc.buy',args).ok,false);
});
test('Crosses multiple seasons and keeps only bounded active event records and recent transaction IDs',()=>{
 const s=setup();
 s.settle();
 for(let day=0;day<208;day++){
  s.clock.time=day*780;
  const ev=eventsAt(s.clock.time,s.server.state.seed).find(e=>e.festival);
  s.poses.host=ev.stations[0];
  assert.ok(s.server.run('event.join',[ev.id]).ok);
  if(day%8===0)s.settle();
 }
 s.reconnect();
 assert.ok(validLivingData(s.server.state));
 assert.equal(s.server.state.ops.length,48);assert.equal(s.guest.state.ops.length,0);
 assert.equal(Object.keys(s.server.state.events).length,1);
 assert.deepEqual(s.guest.state.events,s.server.state.events);
});
