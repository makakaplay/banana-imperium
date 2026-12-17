import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createEconomy} from '../src/economy.js';
import {VESSELS} from '../src/economy-config.js';
import {emptyGarage,cleanGarage,applyGarage,canPilot,canDrive,LAND_CATALOG,PARKING,hubLocation,rideSlot,metrics,resale,shopAt} from '../src/adventure-garage.js';
import {createLandTransport} from '../src/land-transport.js';
import {navigation} from '../src/marine/navigation.js';
function setup(money=5000,from){
 const economy=createEconomy(from?.economy??{money}), s=cleanGarage(from?.garage);
 const ctx={wallet:economy.state,position:{x:-169,z:0},author:'host',boat:{x:-156,z:0},height:()=>1};
 return {economy,s,ctx,run:(op,...args)=>applyGarage(s,'garage.'+op,args,ctx)};
}
test('legacy proprietary fleet keeps paint, mooring and invoices; former public loans grant no title',()=>{
 const old={garage:{fleet:{quad:{hub:1,call:6,paint:1,speed:true},yacht:{trim:true}},parked:{0:[1,1,1],[rideSlot('quad')]:[-223,12,2]}},economy:{money:14,ships:['yacht'],vessel:'yacht'}};
 const {economy:e,s,run}=setup(0,old);
 assert.equal(s.fleet.bike,undefined);
 assert.equal(s.parked[0],undefined);
 assert.deepEqual(s.parked[rideSlot('quad')],[-223,12,2]);
 assert.equal(s.fleet.quad.paint,1);assert.equal(s.fleet.quad.speed,true);assert.equal(s.fleet.yacht.trim,true);
 assert.equal(canDrive(s,'quad','guest'),true);assert.equal(canPilot(e.state,'yacht','guest'),true);
 assert.equal(resale(s.fleet.quad),66);assert.equal(resale(e.state.shipPapers.yacht),364);
 assert.ok(run('sell','quad').ok);assert.ok(run('sell','yacht').ok);
 assert.equal(e.state.money,14+66+364);assert.equal(e.state.vessel,'fishing');assert.equal(e.state.loan,true);
 assert.equal(run('sell','yacht').ok,false);
});
test('cash cannot be duplicated by double-buy, double-sale, stale recall, loan or invalid ownership',()=>{
 const {s,run,ctx,economy:e}=setup(149);
 assert.equal(run('acquire','bike').ok,false);assert.equal(e.state.money,149);
 assert.equal(run('sell','fishing').ok,false);assert.equal(run('acquire','toString').ok,false);
 ctx.position={x:-418,z:33};e.state.money=150;
 assert.equal(run('acquire','bike').ok,true);assert.equal(run('acquire','bike').ok,false);
 assert.equal(e.state.money,0);assert.equal(s.fleet.bike.hub,3);
 ctx.author='guest';assert.equal(run('sell','bike').ok,false);assert.equal(run('share','bike',false).ok,false);
 ctx.author='host';assert.ok(run('share','bike',false).ok);
 assert.equal(canDrive(s,'bike','guest'),false);assert.equal(canDrive(s,'bike','host'),true);
 ctx.author='guest';assert.equal(run('call','bike').ok,false);
 assert.equal(run('park',rideSlot('bike'),-418,33,1).ok,false);
 ctx.author='host';ctx.peer={ride:'bike'};assert.equal(run('sell','bike').ok,false);
 ctx.peer=null;assert.equal(run('sell','bike').ok,true);assert.equal(run('sell','bike').ok,false);
 assert.equal(e.state.money,105);assert.equal(run('call','bike').ok,false);
 assert.equal(run('park',rideSlot('bike'),-418,33,1).ok,false);
 ctx.position={x:-169,z:0};
 assert.equal(e.buy('trade').ok,false);
 e.state.money=VESSELS.trade.cost;
 assert.equal(e.buy('trade','guest').ok,true);assert.equal(e.state.shipPapers.trade.owner,'guest');
 assert.equal(run('sell','trade').ok,false);
 ctx.author='guest';assert.equal(run('share','trade',false).ok,true);
 assert.equal(canPilot(e.state,'trade','host'),false);assert.equal(canPilot(e.state,'trade','guest'),true);
 assert.equal(canPilot(e.state,'jetski','host'),false);
 ctx.boat.aboard=true;assert.equal(run('sell','trade').ok,false);ctx.boat.aboard=false;
 e.state.containers.cargo.choice=1;assert.equal(run('sell','trade').ok,false);e.moveAll('cargo','bag');
 assert.equal(run('sell','trade').ok,true);assert.equal(run('sell','trade').ok,false);
 assert.equal(e.state.money,Math.floor(VESSELS.trade.cost*7/10));assert.equal(e.state.loan,true);
});
test('ordinary displays require purchase, driver gets one unique vehicle; survey access is isolated',()=>{
 const {s,run,ctx}=setup();ctx.position={x:-418.35,z:33.52,y:1};const p=ctx.position;
 let shown=null;const opts={scene:new T.Scene(),world:{height:()=>1},openShop:id=>shown=id};
 const land=createLandTransport(opts),draw=()=>land.update(.02,{position:p,garage:s});
 draw();land.toggle(p);assert.equal(shown,'bike');assert.equal(land.mounted,false);
 assert.ok(run('acquire','bike').ok);draw();land.toggle(p);assert.equal(land.id,'bike');assert.equal(land.seat.slot,rideSlot('bike'));
 assert.equal(land.speed,metrics('bike').speed);
 assert.deepEqual(land.snapshotPark(p,.1),[rideSlot('bike'),p.x,p.z,.1]);
 land.toggle(p);assert.equal(land.mounted,false);assert.ok(run('park',...land.consumePark()).ok);
 const copy=cleanGarage(JSON.parse(JSON.stringify(s)));assert.deepEqual(copy,s);
 land.dispose();
 const survey=createLandTransport({...opts,survey:true});
 survey.update(.02,{position:p,garage:emptyGarage()});survey.toggle(p);assert.equal(survey.id,'bike');survey.dispose();
});
test('catalogue and simulation share transport speed, acceleration, seats and cargo; prices scale with speed',()=>{
 for(const category of [LAND_CATALOG,VESSELS]){
  let price=0;
  for(const [id,d] of Object.entries(category).sort((a,b)=>a[1].speed-b[1].speed)){
   const m=metrics(id);assert.equal(m.speed,d.speed);assert.equal(m.capacity,d.capacity??0);assert.equal(m.seats,2);
   assert.ok(d.cost>price,id);price=d.cost;
   assert.ok(m.seconds90>0&&m.turn>0);
   if(category===VESSELS){
    const sim=navigation(()=>-9),b={aboard:true,x:0,z:100,yaw:0,vessel:id,speed:0};
    for(let i=0;i<Math.round(m.seconds90*60);i++)sim.stepBoat(1/60,b,{forward:1,sprint:true});
    assert.ok(Math.abs(b.speed/d.speed-.9)<.005,id);
    for(let i=0;i<420;i++)sim.stepBoat(1/60,b,{forward:1,sprint:true});
    assert.ok(Math.abs(b.speed-m.speed)<.01,id);
   }else for(const hub of [1,2,3,4])assert.equal(hubLocation(id,hub).length,3);
  }
 }
 assert.equal(shopAt({x:-420,z:32}),3);assert.equal(shopAt({x:245,z:-6}),4);
});
test('borrowed loan remains available, active automatic routes and property cannot be sold out from under another driver',()=>{
 const {economy:e,ctx,s,run}=setup();
 assert.equal(canPilot(e.state,'fishing','guest'),true);assert.equal(e.buy('sail').ok,true);
 assert.ok(e.buy('land').ok&&e.plant().ok&&e.hire().ok&&e.assignRoute('market','sail').ok);
 assert.equal(run('sell','sail').ok,false);assert.equal(e.state.route.vessel,'sail');
 assert.ok(e.stopRoute().ok);assert.ok(run('acquire','moto').ok);assert.ok(run('paint','moto',3).ok);
 assert.ok(run('share','moto',false).ok);assert.ok(run('tune','moto','speed').ok);
 ctx.position={x:248,z:-6};assert.ok(run('call','moto').ok);assert.equal(s.fleet.moto.hub,4);
 const {s:copy,economy:after}=setup(0,{economy:e.snapshot(),garage:structuredClone(s)});
 assert.deepEqual(copy,s);assert.deepEqual(after.snapshot(),e.snapshot());
});
