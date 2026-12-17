import test from 'node:test';
import assert from 'node:assert/strict';
import {
 VENUES,romanDoors,romanRoomAt,romanStations,romanInPool,romanBedAt,romanVenuePose,showAt,
 emptyRomanVenues,cleanRomanVenues,validRomanVenues,applyRomanVenue,ROOM_RATES
} from '../src/roman-venues.js';

function harness(){
 const state=emptyRomanVenues(),ctx={now:150,clock:.54,role:'host',position:null,
  wallet:{money:470,containers:{bag:{ordinary:0,choice:0,gold:0}}},bagCapacity:30};
 function run(op,...args){return applyRomanVenue(state,'venue.'+op,args,ctx);}
 function ok(op,...args){const result=run(op,...args);assert.ok(result.ok,op+' '+args+' '+result.message);return result;}
 function no(op,...args){
  const before=structuredClone([state,ctx.wallet]);assert.equal(run(op,...args).ok,false);
  assert.deepEqual([state,ctx.wallet],before,op+' must be atomic');
 }
 function at(id,key){
  const hit=romanStations(id).find(p=>p.data.station===key);
  assert.ok(hit,key);ctx.position={x:hit.x,z:hit.z,y:6};return hit;
 }
 function enter(id){
  const v=VENUES[id];ctx.position={x:v.x,y:3,z:v.z};
  return ctx.position=ok('enter',id).move;
 }
 return {state,ctx,enter,run,ok,no,at};
}

test('Venue registry · unique reachable cells, entrance and exit restore streets',()=>{
 const {state,ctx,ok,enter,no,at}=harness();
 assert.ok(romanDoors().length>=18);
 for(const v of Object.values(VENUES)){
  assert.equal(romanRoomAt(v.x,v.z),null);
  const p=enter(v.id);
  assert.equal(romanRoomAt(p.x,p.z),v.id);
  assert.equal(state.rooms.host,v.id);assert.equal(p.y,6);
  no('enter',v.id);at(v.id,'door');
  const {move}=ok('exit',v.id);
  assert.deepEqual([move.x,move.z],[v.x,v.z]);
  assert.ok(!state.rooms.host);assert.ok(validRomanVenues(state));
 }
 ctx.position={x:0,z:0};no('enter','palace');no('enter','__proto__');
 no('exit','constructor');no('enter','romeInn','door');
 assert.equal(romanRoomAt(NaN,1),null);
});

test('Two actual diners, separate seats and a single debit each, reject replay and wrong coordinates',()=>{
 const {state,ctx,ok,enter,no,at}=harness(),id='romeCafe';
 enter(id);no('meal',id,'west','smoothie');
 at(id,'west');no('meal',id,'west','arbitrary');no('meal',id,'west','smoothie',-250);
 const price=ok('meal',id,'west','smoothie').cost;
 no('meal',id,'west','smoothie');const host={...ctx.position};
 ctx.role='guest';no('meal',id,'west','smoothie');enter(id);
 at(id,'west');ok('meal',id,'west','smoothie');assert.equal(ctx.wallet.money,470-price*2);
 assert.equal(state.served[id],2);
 const a=romanVenuePose(state,'host',host,155),b=romanVenuePose(state,'guest',ctx.position,155);
 assert.ok(Math.abs(a.x-b.x)>1.5);assert.equal(a.kind,'eat');
 assert.equal(romanVenuePose(state,'guest',{...ctx.position,z:ctx.position.z+1},155),null);
 assert.equal(romanVenuePose(state,'host',host,205),null);
 assert.deepEqual(cleanRomanVenues(JSON.parse(JSON.stringify(state))),state);
 assert.equal(validRomanVenues({...state,visits:{evil:62}}),false);
 assert.equal(validRomanVenues({...state,rooms:{guest:'constructor'}}),false);
});

test('All inn tiers share a validated sleeping anchor until checkout; no auto-renewal',()=>{
 assert.equal(Object.keys(ROOM_RATES).length,5);
 for(const id of ['romeInn','ostiaInn','pompeiInn'])for(const tier of Object.keys(ROOM_RATES)){
  const {state,ctx,ok,enter,no,at}=harness();
  enter(id);const p=VENUES[id],foot={x:p.roomX,z:p.roomZ-2.45,y:6};
  assert.equal(romanBedAt(state,foot,150),null);
  at(id,'desk');no('rent',id,'desk','invalid');
  const cost=ok('rent',id,'desk',tier).cost;
  assert.ok(romanBedAt(state,foot,150));no('rent',id,'desk',tier);
  ctx.role='guest';enter(id);at(id,'desk');no('rent',id,'desk',tier);
  assert.equal(ctx.wallet.money,470-cost);
  assert.deepEqual(cleanRomanVenues(state),state);
  const until=state.rentals[id].until;
  assert.ok(romanBedAt(state,foot,until-.1));assert.equal(romanBedAt(state,foot,until),null);
  ctx.now=until;at(id,'door');ok('exit',id);assert.equal(ctx.wallet.money,470-cost);
 }
});

test('Shop room: no free fruit, replay, capacity overflow, or overdraft',()=>{
 const {state,ctx,ok,enter,no,at}=harness(),id='ostiaShop';
 enter(id);at(id,'counter');ctx.wallet.money=1;no('goods',id,'counter','ordinary');
 ctx.wallet.money=100;ctx.bagCapacity=0;no('goods',id,'counter','ordinary');
 ctx.bagCapacity=30;ok('goods',id,'counter','ordinary');
 assert.ok(ctx.wallet.containers.bag.ordinary>0);
 no('goods',id,'counter','ordinary');assert.equal(state.served[id],1);
});

test('Shows charge once per seat holder; baths region is bounded',()=>{
 const {state,ctx,ok,enter,no,at}=harness(),id='romeTheatre';
 enter(id);at(id,'stalls');ok('ticket',id,'stalls',showAt(ctx.now).id);
 no('ticket',id,'stalls',showAt(ctx.now).id);
 at(id,'dance');ok('seat',id,'dance','dance');
 assert.ok(validRomanVenues(state));
 const p=VENUES.pompeiBaths;
 assert.ok(romanInPool(p.roomX-4,p.roomZ-2));assert.equal(romanInPool(p.roomX,p.roomZ+6),false);
});
test('Open arcade: a real vendor with a proximity check and no room transition',()=>{
 const {state,ctx,ok,no}=harness();
 ctx.position={x:348,y:2.35,z:-27};
 ok('goods','romeShop','arena','choice');assert.equal(ctx.wallet.containers.bag.choice,1);
 assert.ok(validRomanVenues(state));assert.deepEqual(state.rooms,{});
 ctx.position.x+=10;ctx.now+=2;no('goods','romeShop','arena','choice');
});
test('Lazy interior kit • exit and every interaction reachable by 32 cm on-foot controller',async()=>{
 const {buildRomanInterior}=await import('../src/roman-interiors.js');
 const {Scene,PerspectiveCamera,Vector3}=await import('three');
 const {createController}=await import('../src/engine.js');
 const {romanPoolLevel}=await import('../src/roman-venues.js');
 for(const v of Object.values(VENUES)){
  const state={time:120,quests:{chapter:3},venues:emptyRomanVenues()};
  if(v.kind==='inn')state.venues.rentals[v.id]={tier:'panorama',until:900};
  const decks=[],hits=[],walls=[];
  const height=(x,z)=>Math.max(-3,...decks.filter(d=>Math.abs(x-d.x)<=d.rx&&Math.abs(z-d.z)<=d.rz).map(d=>d.y));
  const solid=(x,z,r=.32,y=height(x,z))=>walls.some(b=>!b.gateOpen&&y<b.y+b.height&&
   Math.hypot(Math.max(0,Math.abs(b.x-x)-b.halfX),Math.max(0,Math.abs(b.z-z)-b.halfZ))<r);
  const a=buildRomanInterior({quality:'low',roman:()=>state,height,interact:p=>hits.push(p),
   deck:(x,z,y,rx,rz)=>decks.push({x,z,y,rx,rz}),collider:(x,z,r,b)=>{const a={x,z,r,y:height(x,z),...b};walls.push(a);return a;}},v.id);
  const scene=new Scene();scene.add(a.group);
  const ox=v.roomX,oz=v.roomZ;
  a.update?.(.1,120,ox,oz+5.25);
  let faces=0;
  a.group.traverse(g=>{
   if(!g.isMesh||!g.geometry)return;
   assert.ok(Number.isFinite(g.geometry.boundingSphere?.radius??1),g.name+' has invalid geometry');
   faces+=(g.geometry.index?.count??g.geometry.attributes.position.count)/3*(g.count||1);
  });
  assert.ok(faces>500&&faces<145000,v.id+' room triangles '+faces);
  assert.equal(hits.length,romanStations(v.id).length);
  assert.equal(height(ox,oz+5.25),6);assert.ok(!solid(ox,oz+5.25),v.id+' spawn');
  const controller=createController({camera:new PerspectiveCamera(),height,solid,obstacles:walls,
   position:new Vector3(ox,6,oz+5.25),yaw:Math.PI,water:romanPoolLevel});
  controller.input.forward=1;
  for(let i=0;i<75;i++)controller.update(1/60);
  assert.ok(controller.position.z<oz+2,v.id+' centre aisle blocked');
  if(v.kind==='baths'){
   controller.setPosition(ox-4,oz+2);controller.input.forward=1;
   for(let i=0;i<59;i++)controller.update(1/60);
   assert.ok(controller.state.swimming,v.id+' swimmers can enter');
   controller.input.forward=-1;
   for(let i=0;i<106;i++)controller.update(1/60);
   assert.ok(!controller.state.swimming&&controller.position.z>oz+1,v.id+' swimmers can leave');
  }
  controller.dispose();
  const queue=[[0,21]],seen=new Set(),pending=new Set(hits);
  while(queue.length){
   const [dx,dz]=queue.pop(),key=dx*1000+dz;
   if(seen.has(key)||Math.abs(dx)>41||Math.abs(dz)>33)continue;
   seen.add(key);
   const x=ox+.25*dx,z=oz+.25*dz;
   if(solid(x,z)||height(x,z)<5)continue;
   for(const hit of pending)if(Math.hypot(hit.x-x,hit.z-z)<=hit.radius)pending.delete(hit);
   queue.push([dx+1,dz],[dx-1,dz],[dx,dz+1],[dx,dz-1]);
  }
  assert.ok(!pending.size,[...pending].map(h=>h.id).join(', '));
  a.dispose?.();
 }
});
