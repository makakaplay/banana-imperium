import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {emptyGarage,cleanGarage,applyGarage} from '../src/adventure-garage.js';
import {createLandVehicle,LAND_PARKING,normalizeLandSeat,placeLandRider} from '../src/land-transport.js';
import {createVessel} from '../src/sea.js';
import {getHull} from '../src/marine/vessels.js';
import {navigation} from '../src/marine/navigation.js';
function ctx(){return {author:'guest',position:{x:-169,z:0},wallet:{money:800,ships:['jetski']},boat:{x:-156,z:0}};}
test('garage changes require dock access and ownership; one-time upgrades cannot drain twice',()=>{
 const s=emptyGarage(),c=ctx(),run=(op,...args)=>applyGarage(s,'garage.'+op,args,c);
 assert.equal(run('paint','canoe',1).ok,false);
 assert.equal(run('paint','jetski',1).ok,true);
 assert.equal(run('tune','jetski','speed').ok,true);const paid=c.wallet.money;
 assert.equal(run('tune','jetski','speed').ok,false);
 assert.equal(c.wallet.money,paid);
 assert.equal(run('rename','jetski','Калипсо').ok,true);
 assert.equal(run('acquire','chariot').ok,true);
 assert.equal(run('acquire','chariot').ok,false);
 c.position.x=400;assert.equal(run('acquire','jeep').ok,false);
 assert.deepEqual(cleanGarage(JSON.parse(JSON.stringify(s))),s);
 assert.deepEqual(cleanGarage({fleet:{__proto__:[],wheel:{money:9}}}),emptyGarage());
});
test('four new land models provide stable, distinct, two-seat anchors and network leases',()=>{
 const counts=new Set();
 for(const id of ['quad','dune','chariot','jeep']){
  const v=createLandVehicle(id),a=new T.Group(),b=new T.Group();
  v.position.set(1,2,3);v.rotation.y=.72;
  assert.ok(placeLandRider(a,v,id,false));assert.ok(placeLandRider(b,v,id,true));
  assert.ok(a.position.distanceTo(b.position)>.65);
  let count=0;v.traverse(n=>{if(n.geometry){count+=n.geometry.attributes.position.count;assert.ok(n.geometry.attributes.position.array.every(Number.isFinite));}});
  counts.add(count);
  const slot=LAND_PARKING.find(o=>o.id===id).slot;
  assert.equal(normalizeLandSeat({role:'driver',key:'f'.repeat(24),slot,type:id}).type,id);
 }
 assert.equal(counts.size,4);
});
test('new sea vehicles have appropriate decks, finite buoyancy, and working acceleration and brakes',()=>{
 for(const vessel of ['canoe','jetski','speedboat','balsa','yacht']){
  const h=getHull(vessel),mesh=createVessel(vessel,4);
  assert.equal(mesh.userData.id,vessel);assert.ok(Math.hypot(h.passengerX,h.passengerZ)>.67);
  mesh.billow(14,.8);
  mesh.traverse(o=>{if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));});
  const sim=navigation(()=>-9),s={aboard:true,x:0,z:0,yaw:0,vessel,speed:0};
  for(let i=0;i<60;i++)sim.stepBoat(.05,s,{forward:1,sprint:true});
  assert.ok(s.speed>h.speed*.93);assert.ok(s.speed<=30);
  for(let i=0;i<130;i++)sim.stepBoat(.05,s,{forward:0});
  assert.ok(s.speed<.09);
 }
});
