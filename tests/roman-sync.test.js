import test from 'node:test';
import assert from 'node:assert/strict';
import {createEconomy} from '../src/economy.js';
import {createTeamBridge} from '../src/team.js';
import {createRomanSync,emptyRoman,validateWorldRome} from '../src/roman-sync.js';
import {VENUES,romanStations,romanVenuePose,ROOM_RATES,MEALS,PROVISIONS} from '../src/roman-venues.js';
import {ROMAN_STOPS,transportAt} from '../src/roman-transit.js';
import {ROMAN_CHAPTERS} from '../src/roman-quests.js';
import {ROMAN_GARMENTS} from '../src/roman-wardrobe.js';

function setup(money=500){
 const clock={time:1,wire:1000,save:true,commits:0,log:[],readOnly:false};
 const wallet=createEconomy({money,containers:{bag:{ordinary:5}}});
 const poses={host:{x:-440,y:2,z:33},guest:{x:-431,y:3,z:35}};
 const now=()=>clock.time;
 const context=role=>({position:poses[role],peer:poses[role==='host'?'guest':'host'],height:x=>x>680?6:2,
  wallet:wallet.state,economy:wallet.state,living:{seed:15},tycoon:{orgs:{}},adventure:{best:{}},
  mode:clock.readOnly?'survey':'normal',nearWardrobe:Math.hypot(poses[role].x-416,poses[role].z+14)<4});
 let saved=null,host,bridge,guest,replica;
 const dirty=()=>{if(!clock.save)return false;clock.commits++;saved=host.snapshot();return true;};
 function start(raw){
  bridge=createTeamBridge({host:true,local:wallet,now:()=>clock.wire,execute:(op,args,p,id)=>{
   assert.equal(op,'roman');return host.apply(args[0],args[1],'guest',id);
  }});
  host=createRomanSync({coop:{role:'host'},raw,team:bridge,now,context,dirty,
   result(op,role,args,r){clock.log.push([op,role]);if(r.move)poses[role]=r.move;}});
 }
 function connect(){
  replica=createTeamBridge({host:false,local:createEconomy(),now:()=>clock.wire});
  guest=createRomanSync({coop:{role:'guest'},guest:true,raw:{roman:{...emptyRoman(),cities:{ostia:true}}},team:replica,context});
 }
 function poll(){
  clock.wire+=140;
  const packet={...replica.packet,...guest.extra()};
  host.receive(packet);bridge.receive(packet);bridge.receive(packet);
  const mirror={...bridge.packet,...host.extra(),clock:{seconds:clock.time,run:true}};
  guest.receive(mirror);
  const result=replica.receive(mirror);
  return {packet,mirror,result};
 }
 function settle(){
  for(let i=0;i<80;i++){
   const frame=poll();
   if(guest.ready&&!frame.packet.teamCommand&&!frame.mirror.rm)return;
  }
  assert.fail('Roman sync did not converge');
 }
 function reconnect(reload=false){
  host.receive(null);guest.receive(null);assert.equal(guest.ready,false);
  if(reload)start({roman:saved});connect();settle();
 }
 function go(role,p){poses[role]={y:2,yaw:0,...p};}
 function ask(role,op,args=[],expect=true){
  if(role==='guest'){
   const r=guest.run(op,args);if(!expect&&r.ok===false)return r;assert.ok(r.queued,[op,...args,r.message].join(' '));
   const exchange=poll();assert.equal(exchange.result.ok,expect,[op,...args,exchange.result.message].join(' '));
   settle();return exchange.packet.teamCommand;
  }
  const r=host.run(op,args);assert.equal(r.ok,expect,[op,...args,r.message].join(' '));settle();return r;
 }
 function enter(role,id){
  const v=VENUES[id];go(role,{x:v.x,z:v.z});ask(role,'venue.enter',[id]);
  assert.equal(guest.state.venues.rooms[role],id);assert.deepEqual(saved.last[role],poses[role]);
 }
 function station(role,id,key){
  const {x,z}=romanStations(id).find(q=>q.data.station===key);go(role,{x,y:6,z});
 }
 start({living:{seed:9}});connect();
 return {get host(){return host;},get guest(){return guest;},get replica(){return replica;},get saved(){return saved;},
  poll,settle,reconnect,wallet,clock,poses,context,go,ask,enter,station};
}

test('Two cities at once, no frame-by-frame journal traffic, authoritatively named wardrobe per player',()=>{
 const s=setup();s.host.resume();assert.equal(s.clock.commits,1);
 assert.equal(s.guest.ready,false);assert.equal(s.guest.run('city.visit',['ostia']).ok,false);
 s.settle();assert.deepEqual(s.guest.state.cities,{});
 s.go('host',ROMAN_STOPS.pompei);s.go('guest',ROMAN_STOPS.capua);
 s.host.step(.1);s.settle();
 assert.deepEqual(s.guest.state.cities,{pompei:true,capua:true});assert.equal(s.clock.commits,3);
 assert.deepEqual(s.saved.last,s.host.state.last);
 assert.equal(s.saved.last.guest.x,ROMAN_STOPS.capua.x);
 for(let i=0;i<50;i++){
  s.clock.time+=.1;s.host.step(.1);
  assert.equal(s.poll().mirror.rm,undefined);assert.equal(s.guest.state.time,s.clock.time);
 }
 assert.equal(s.clock.commits,3);assert.equal(s.guest.state.ops.length,0);
 s.ask('guest','city.visit',['ostia'],false);
 s.ask('guest','wardrobe.buy',['civicTunic'],false);s.go('guest',{x:416,z:-14});
 s.ask('guest','wardrobe.buy',['courtToga'],false);s.ask('guest','wardrobe.buy',['civicTunic',-900],false);
 const tx=s.ask('guest','wardrobe.buy',['civicTunic']);
 assert.ok(s.host.apply(tx.args[0],tx.args[1],'guest',tx.id).repeated);
 s.ask('guest','wardrobe.equip',['civicTunic']);
 s.ask('host','wardrobe.equip',['civicTunic'],false);
 s.reconnect(true);
 assert.ok(s.host.apply(tx.args[0],tx.args[1],'guest',tx.id).repeated);
 assert.equal(s.guest.state.clothes.guest.wear,'civicTunic');assert.equal(s.guest.state.clothes.host.wear,null);
 assert.equal(s.wallet.state.money,500-ROMAN_GARMENTS.civicTunic.price);
});

test('Two diners, remote replay, exact assigned cell and simultaneous shared suite rental',()=>{
 const s=setup();s.settle();const id='romeCafe';
 s.ask('guest','venue.enter',[id],false);
 s.enter('host',id);s.station('host',id,'west');s.station('guest',id,'west');
 const meal=[id,'west','smoothie'];s.ask('guest','venue.meal',meal,false);
 s.enter('guest',id);s.station('guest',id,'west');
 s.ask('guest','venue.meal',[...meal,0],false);
 s.ask('host','venue.meal',meal);
 const tx=s.ask('guest','venue.meal',meal);
 s.ask('guest','venue.meal',meal,false);
 assert.equal(s.wallet.state.money,500-2*MEALS.smoothie.price);
 assert.equal(s.guest.state.venues.served[id],2);
 const a=romanVenuePose(s.host.state.venues,'host',s.poses.host,s.clock.time+5);
 const b=romanVenuePose(s.guest.state.venues,'guest',s.poses.guest,s.clock.time+5);
 assert.equal(a.kind,'eat');assert.equal(b.kind,'eat');assert.ok(Math.abs(a.x-b.x)>1.5);
 s.reconnect(true);assert.ok(s.host.apply(tx.args[0],tx.args[1],'guest',tx.id).repeated);
 const bed='pompeiInn',rent=[bed,'desk','suite'];
 for(const role of ['host','guest']){
  s.station(role,id,'door');s.ask(role,'venue.exit',[id]);
  s.enter(role,bed);s.station(role,bed,'desk');
 }
 const before=s.wallet.state.money;
 assert.ok(s.guest.run('venue.rent',rent).queued);
 assert.ok(s.host.run('venue.rent',rent).ok);
 assert.equal(s.poll().result.ok,false);s.settle();
 assert.equal(s.wallet.state.money,before-ROOM_RATES.suite.price);
 s.reconnect(true);assert.equal(s.guest.state.venues.rentals[bed].tier,'suite');
 assert.deepEqual(s.guest.state.venues.rooms,{host:bed,guest:bed});
});

test('Goods, stock and money roll back on failed write. No exploits on guests or with stale IDs',()=>{
 const s=setup();s.settle();const id='ostiaShop',args=[id,'counter','ordinary'];
 s.enter('guest',id);s.station('guest',id,'counter');
 const old=s.host.snapshot(),stock=s.wallet.state.containers.bag;
 s.clock.save=false;s.ask('guest','venue.goods',args,false);
 assert.deepEqual(s.host.snapshot(),old);assert.equal(stock.ordinary,5);assert.equal(s.wallet.state.money,500);
 s.clock.save=true;stock.ordinary=30;s.ask('guest','venue.goods',args,false);
 stock.ordinary=5;s.wallet.state.money=1;s.ask('guest','venue.goods',args,false);
 s.wallet.state.money=500;
 assert.equal(s.guest.apply('venue.goods',args,'host').ok,false);
 const t=s.ask('guest','venue.goods',args);
 assert.equal(stock.ordinary,5+PROVISIONS.ordinary.amount);assert.equal(s.wallet.state.money,500-PROVISIONS.ordinary.price);
 s.reconnect(true);s.clock.time+=50;
 assert.ok(s.host.apply('venue.goods',args,'guest',t.id).repeated);
 assert.equal(stock.ordinary,7);assert.equal(s.replica.api.state.money,s.wallet.state.money);
 assert.ok(validateWorldRome({roman:s.saved}));
 for(const change of [
  d=>d.venues.rooms.guest='fiction',
  d=>d.quests.chapter=8,
  d=>d.transit.routes['rome:nowhere']=true,
  d=>d.clothes.guest.owned.mine=true,
  d=>d.clothes.host.wear='civicTunic'
 ]){
  const forged=structuredClone(s.saved);change(forged);assert.equal(validateWorldRome({roman:forged}),false);
 }
});

test('Shared coach round trip: two fares, reconnect en route, no premature exit or third purchase',()=>{
 const s=setup();s.settle();const args=['rome','pompei'];
 for(const role of ['host','guest']){
  s.go(role,ROMAN_STOPS.rome);s.ask(role,'transit.express',args,false);
  s.ask(role,'transit.ticket',args);s.ask(role,'transit.board');
  s.ask(role,'transit.ticket',args,false);s.ask(role,'transit.leave',[],false);
  s.ask(role,'wardrobe.equip',['base-hat'],false);
 }
 const t=s.host.state.transit.tickets.host,cash=500-2*t.fare;
 assert.equal(s.wallet.state.money,cash);assert.equal(t.depart,s.guest.state.transit.tickets.guest.depart);
 s.clock.time=(t.depart+t.arrive)/2;s.reconnect(true);
 const a=transportAt(s.host.state,'host',s.clock.time),b=transportAt(s.guest.state,'guest',s.clock.time);
 assert.equal(a.stage,'moving');assert.equal(a.coachX,b.coachX);assert.equal(a.coachZ,b.coachZ);
 assert.notEqual(a.x+','+a.z,b.x+','+b.z);
 s.clock.time=t.arrive+.2;
 for(const role of ['guest','host']){
  s.go(role,ROMAN_STOPS.pompei);s.ask(role,'transit.leave');s.ask(role,'transit.leave',[],false);
 }
 assert.equal(s.wallet.state.money,cash);s.reconnect(true);assert.deepEqual(s.guest.state.transit.routes,{'pompei:rome':true});
 assert.deepEqual(s.guest.state.transit.tickets,{});
 s.ask('guest','transit.express',args.toReversed());
 s.ask('guest','transit.leave');s.ask('guest','transit.leave',[],false);assert.equal(s.wallet.state.money,cash);
});

test('Imperial story on alternating stations: concurrent final step, no repeated award, guest shopping and treasury gated by the actual palace door',()=>{
 const s=setup();s.settle();
 const [first,second,third]=ROMAN_CHAPTERS;
 const act=(role,q,i,expected=true)=>{
  const {x,z,room}=q.steps[i];s.go(role,{x,y:room?6:2,z});
  s.clock.time++;
  return s.ask(role,'quest:step',[q.id,i],expected);
 };
 const paid=()=>s.wallet.state.money;
 act('host',second,0,false);act('host',first,0);act('guest',first,1);
 s.go('guest',first.steps[2]);s.go('host',first.steps[2]);
 assert.ok(s.guest.run('quest:step',[first.id,2]).queued);
 s.clock.save=false;assert.equal(s.host.run('quest:step',[first.id,2]).ok,false);
 assert.equal(paid(),500);s.clock.save=true;
 assert.ok(s.host.run('quest:step',[first.id,2]).ok);
 assert.equal(s.poll().result.ok,false);s.settle();
 assert.equal(paid(),500+first.reward+3);assert.equal(s.guest.state.quests.chapter,1);
 s.reconnect(true);act('guest',first,2,false);
 assert.equal(paid(),500+first.reward+3);
 for(let i=0;i<second.steps.length;i++)act(i%2?'host':'guest',second,i);
 assert.equal(s.wallet.state.containers.bag.ordinary,0);
 const total=500+first.reward+second.reward+6;assert.equal(paid(),total);
 act('host',third,0);act('guest',third,1,false);
 s.enter('guest','palace');act('guest',third,1);
 act('host',third,2);act('guest',third,3);
 assert.equal(s.guest.state.quests.chapter,3);
 assert.equal(paid(),total+third.reward+3);
 assert.ok(validateWorldRome({roman:s.saved}));
 s.reconnect(true);act('guest',third,3,false);
 assert.equal(paid(),total+third.reward+3);
});

test('Failed room load: only the assigned actor who is still outside its cell may release it; no refunds',()=>{
 const s=setup();s.settle();
 const id='pompeiInn';
 s.enter('guest',id);s.enter('host',id);
 s.station('guest',id,'desk');s.ask('guest','venue.rent',[id,'desk','family']);
 const balance=s.wallet.state.money;
 s.ask('guest','venue.abort',[id],false);
 s.go('guest',VENUES[id]);s.ask('guest','venue.abort',['ostiaInn'],false);
 s.ask('guest','venue.abort',[id]);s.ask('guest','venue.abort',[id],false);
 assert.equal(s.wallet.state.money,balance);
 assert.deepEqual(s.guest.state.venues.rooms,{host:id});
 assert.equal(s.guest.state.venues.activity.guest,undefined);
 assert.ok(s.guest.state.venues.rentals[id]);assert.equal(s.saved.last.guest.x,VENUES[id].x);
 s.reconnect(true);assert.deepEqual(s.guest.state.venues.rooms,{host:id});
});

test('Street fruit stalls charge only at their actual location; no double-entry during a lazy doorway load',()=>{
 const s=setup();s.settle();
 s.go('guest',{x:348,y:2.35,z:-27});
 s.ask('guest','venue.goods',['romeShop','gallery','ordinary'],false);
 s.ask('guest','venue.goods',['romeShop','counter','ordinary'],false);
 s.ask('guest','venue.goods',['romeShop','arena','ordinary']);
 s.go('guest',{x:416,y:2.35,z:-18});
 s.ask('guest','venue.goods',['romeShop','gallery','gold']);
 assert.equal(s.wallet.state.money,500-PROVISIONS.ordinary.price-PROVISIONS.gold.price);
 assert.equal(s.guest.state.venues.served.romeShop,2);
 s.enter('guest','romeCafe');
 s.go('guest',{x:VENUES.romeCafe.x,z:VENUES.romeCafe.z});
 s.ask('guest','venue.enter',['romeCafe'],false);
 assert.equal(s.guest.state.venues.visits.romeCafe,1);
 s.go('guest',{x:348,y:2.35,z:-27});
 s.ask('guest','venue.goods',['romeShop','arena','ordinary'],false);
 assert.equal(s.guest.state.venues.served.romeShop,2);
});
