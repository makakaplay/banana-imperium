import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Vector3,Box3} from 'three';
import {resident} from '../src/npc-models.js';
import {geometryFor} from '../src/living-fauna-models.js';
import {createAvatar} from '../src/avatar.js';
import {createWardrobe} from '../src/wardrobe.js';
import {createLandVehicle,animateLandVehicle,findLandPassengerExit,poseRider,placeLandRider} from '../src/land-transport.js';
import {dancePose,DUO_TEMPOS} from '../src/duo-dances.js';

const b=await readFile(new URL('../public/assets/macaque-universe.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const actor=()=>createAvatar(asset);
const bone=(a,name)=>a.group.getObjectByName(name);
const joint=(a,name,x=0,y=0,z=0)=>bone(a,name).localToWorld(new Vector3(x,y,z));
const paw=(a,side)=>joint(a,'Hand_'+side,side==='L'?-.03:.03,-.12,.035);

test('Low keeps two separate wardrobe colours, skinned hands and lit faces while reducing the old 50,506 triangle budget',async()=>{
 const actors=await Promise.all([actor(),actor()]);
 const outfits=actors.map(a=>createWardrobe(a,{showName:false}));
 try{
  for(const [i,a] of actors.entries()){
   a.setQuality('low');outfits[i].apply({color:i?'pink':'blue'});
   let count=0,calls=0;
   a.group.traverseVisible(o=>{if(o.isMesh){
    calls++;count+=o.geometry.index.count/3;
    assert.equal(o.skeleton?.bones?.length,24);
   }});
   assert.ok(count<39500,'Low: '+count+' triangles');assert.ok(calls<=11);
   const p=bone(a,'MarinusLids');assert.ok(p.visible&&p.morphTargetInfluences);
  }
  function body(a){
   let found;
   a.group.traverseVisible(o=>{if(o.name.includes('painted_ultramarine'))found=o;});
   return found;
  }
  assert.notDeepEqual(body(actors[0]).geometry.attributes.color.array.subarray(0,20),
    body(actors[1]).geometry.attributes.color.array.subarray(0,20));
  const n=body(actors[1]).geometry.index.count;
  actors[1].setQuality('high');assert.ok(body(actors[1]).geometry.index.count>n);
  assert.ok(body(actors[1]).material.roughness>.80);
  actors[1].setQuality('low');assert.equal(body(actors[1]).geometry.index.count,n);
  outfits[1].apply({color:'blue'});
  assert.deepEqual(body(actors[0]).geometry.attributes.color.array,body(actors[1]).geometry.attributes.color.array);
 }finally{outfits.forEach(o=>o.dispose());actors.forEach(a=>a.dispose());}
});

test('A continuous walk can blink and shift gaze. Pausing never integrates a second look or loses eye highlights.',async()=>{
 const a=await actor(),state={moving:true,speed:1.4};
 try{
  const eye=bone(a,'Eye_R'),blink=bone(a,'MarinusLids');
  let lo=Infinity,hi=-Infinity,closed=0;
  for(let i=0;i<420;i++){
   a.update(1/60,state);
   if(i<30)continue;
   lo=Math.min(lo,eye.position.x);hi=Math.max(hi,eye.position.x);
   if(blink.morphTargetInfluences[0]>.7)closed++;
  }
  assert.ok(closed>0&&closed<36,'in-motion blink frames '+closed);
  assert.ok(hi-lo>.008,'eyes follow gaze');
  const p=eye.position.clone();
  for(let i=0;i<100;i++)a.update(0,state);
  assert.ok(p.distanceTo(eye.position)<1e-6);
  assert.ok(a.group.children[0].getObjectByProperty('name','12_•_Eye_highlights').visible);
 }finally{a.dispose();}
});

test('A happy reaction shapes the mouth before co-op; sleep closes both eyes and clears on returning to the mixer',async()=>{
 const a=await actor(),mouth=bone(a,'Face_•_mulberry_smile'),lid=bone(a,'MarinusLids');
 try{
  a.act('happy');for(let i=0;i<28;i++)a.update(1/60,{});
  assert.ok(mouth.morphTargetInfluences?.[0]>.5);
  a.poseDuo('sleep',1,1.3,false);
  assert.ok(lid.morphTargetInfluences[0]>.97);
  a.update(0,{});assert.ok(lid.morphTargetInfluences[0]<.95);
  for(let i=0;i<95;i++)a.update(1/60,{});
  assert.ok(mouth.morphTargetInfluences[0]<.24);
 }finally{a.dispose();}
});

test('Stepping up raises the uphill foot, does not move the controller, and ignores invalid or cliff-like samples',async()=>{
 const [flat,step,bad]=await Promise.all([actor(),actor(),actor()]);
 try{
  let gain=0;
  for(let i=0;i<55;i++){
   flat.update(1/60,{speed:1.4});
   step.update(1/60,{speed:1.4,floor:(x,z)=>z>.11?.15:0});
   bad.update(1/60,{speed:1.4,floor:(x,z)=>z>.11?NaN:22});
   for(const name of ['Foot_L','Foot_R']){
    const p=joint(flat,name);
    if(p.z>.11)gain=Math.max(gain,joint(step,name).y-p.y);
    assert.ok(p.distanceTo(joint(bad,name))<.0001);
   }
  }
  assert.ok(gain>.04,'uphill foot lift '+gain);
  assert.equal(step.group.position.length(),0);
 }finally{flat.dispose();step.dispose();bad.dispose();}
});

test('Linked walk keeps near palms joined while the two free arms swing with opposite feet',async()=>{
 const [lead,follow]=await Promise.all([actor(),actor()]);
 try{
  follow.group.position.x=.94;
  const samples=new Box3();
  for(let i=0;i<100;i++){
   const t=1+i/60;
   for(const a of [lead,follow]){
    a.update(1/60,{speed:1.4,moving:true});
    a.poseDuo('hands',1,t,a===lead);
   }
   samples.expandByPoint(paw(lead,'L'));
   assert.ok(paw(lead,'R').distanceTo(paw(follow,'L'))<.11,'broken link');
  }
  assert.ok(samples.max.z-samples.min.z>.12,'free arm appears pinned');
 }finally{lead.dispose();follow.dispose();}
});

test('No salsa arm teleport at entry to or exit from an underarm turn',async()=>{
 const a=await actor();
 try{
  const dt=1/120;let max=0,prev;
  for(let i=0;i<270;i++){
   const t=2.026*60/DUO_TEMPOS.salsa+i*dt;
   a.update(dt,{});a.poseDuo('salsa',1,t,true,dancePose('salsa',t,true));
   const p=paw(a,'R');if(prev)max=Math.max(max,p.distanceTo(prev));prev=p;
  }
  assert.ok(max<.08,'wrist jump '+max);
 }finally{a.dispose();}
});

test('A front wheel turns with the chassis; reversing rolls back, straight driving recentres steering',()=>{
 const bike=createLandVehicle('bike');
 const wheels=bike.children.filter(o=>o.name==='Wheel').sort((a,b)=>a.position.z-b.position.z);
 const [rear,front]=wheels;
 animateLandVehicle(bike,.1,3);
 animateLandVehicle(bike,.1,-3);
 assert.ok(Math.abs(rear.rotation.x)<1e-5,'reverse wheel travel');
 bike.rotation.y=.27;animateLandVehicle(bike,.1,4);
 assert.ok(Math.abs(front.rotation.y)>.025);assert.ok(Math.abs(rear.rotation.y)<.001);
 for(let i=0;i<35;i++)animateLandVehicle(bike,.02,4);
 assert.ok(Math.abs(front.rotation.y)<.01);
});

test('Exiting a passenger seat rejects gaps in the footprint, not just at the centre',()=>{
 const edge={height:(x,z)=>x===1&&z===1?1:NaN};
 assert.equal(findLandPassengerExit(edge,null,{x:1,y:1,z:1}),null);
 assert.deepEqual(findLandPassengerExit({height:()=>1},null,{x:1,y:1,z:1}),{x:1,y:1,z:1});
});

test('Four-wheel roll/steer pivots around each hub without moving the back axle or a second clone',()=>{
 const original=createLandVehicle('jeep'),jeep=original.clone();
 const wheel=jeep.children.find(o=>o.isInstancedMesh);
 assert.ok(wheel&&wheel.count===4,'one draw for all four wheels');
 const originalWheels=original.children.find(o=>o.isInstancedMesh);
 const basis=originalWheels.instanceMatrix.array.slice();
 animateLandVehicle(jeep,.016,8);jeep.rotation.y=.27;animateLandVehicle(jeep,.12,8);
 const next=wheel.instanceMatrix.array;
 let turned=0;
 for(let i=0;i<64;i+=16){
  for(const k of [12,13,14])assert.equal(next[i+k],basis[i+k],'hub translation');
  assert.ok(Math.abs(next[i+6])>.01,'roll');
  if(basis[i+14]>0){assert.ok(Math.abs(next[i+2])>.01,'front wheel steering');turned++;}
  else assert.ok(Math.abs(next[i+2])<.001,'fixed rear axle');
 }
 assert.equal(turned,2);
 assert.deepEqual(originalWheels.instanceMatrix.array,basis,'clone cannot steer parked sibling');
});

test('Grip deforms fingers and nails together for a moving rider and a cast; it releases without altering skin weights',async()=>{
 const a=await actor();
 try{
  a.setQuality('low');a.update(.2,{mode:'boat'});
  poseRider(a.group,'bike',1/60,4);
  const hands=[];
  a.group.traverseVisible(o=>{if(/stone_blue_dermis|smoky_nail/.test(o.name))hands.push(o);});
  assert.equal(hands.length,2);
  for(const m of hands){
   assert.ok(m.morphTargetInfluences?.every(n=>n>.55),'closed hands hold the bars');
   const p=m.geometry.attributes.position;
   for(const t of m.geometry.morphAttributes.position){
    let delta=0;
    for(let i=0;i<t.count;i++){
     const d=Math.hypot(t.getX(i),t.getY(i),t.getZ(i));
     if(p.getY(i)<.25)assert.equal(d,0,'toes never curl with the fingers');
     delta=Math.max(delta,d);
    }
    assert.ok(delta>.032&&delta<.18);
   }
  }
  poseRider(a.group,null);a.update(.2,{});
  a.poseDuo('casting',1,.14,true);
  for(const m of hands)assert.ok(m.morphTargetInfluences[1]>.55&&m.morphTargetInfluences[0]<.3);
  a.update(.2,{});for(const m of hands)assert.ok(m.morphTargetInfluences.every(n=>n<.2));
 }finally{a.dispose();}
});

test('Jeep and dune forward seats have clear head space. A rear luggage canopy leaves the jeep open over both hats.',()=>{
 for(const id of ['jeep','dune']){
  const vehicle=createLandVehicle(id),p=vehicle.getObjectByName('Coachwork').geometry.attributes.position;
  let high=0;
  for(let n=0;n<p.count;n++){
   const x=Math.abs(p.getX(n)),y=p.getY(n),z=p.getZ(n);
   if(y>1.91)high++;
   assert.ok(!(y>1.24&&y<1.9&&x<.74&&z>-.35&&z<.49),id+' visor blocks a rider');
   if(id==='jeep'&&y>1.9&&x<.735)assert.ok(z<-.42||z>.52,'luggage crosses open cockpit');
  }
  assert.ok(high>30,'keeps protective cage');
 }
});

test('Brows do not collapse into the eyeballs when a resident blinks',()=>{
 for(const role of ['livia','citizen','dock','potter','guard','matron']){
  const g=resident(role,true);
  try{
   const {position:p,npcPart:tag}=g.attributes;
   let lid=0;
   for(let i=0;i<p.count;i++)if(tag.getX(i)===2){
    assert.ok(p.getY(i)<1.618,role+' brow incorrectly rigged to eyelid');lid++;
   }
   assert.ok(lid>100);
  }finally{g.dispose();}
 }
});

test('Near and distant anatomy use the same joints: spots belong to the coat, flippers to the water, flukes to the spine',()=>{
 for(const near of [false,true])for(const id of ['deer','seaTurtle','dolphin','whale']){
  const g=geometryFor(id,near,1);
  try{
   const {position:p,npcPart:t}=g.attributes;
   const joints=new Set();
   for(let i=0;i<p.count;i++){
    const j=t.getX(i);joints.add(j);
    if(id==='deer'&&p.getY(i)>.916){
     if(j===3)assert.ok(p.getZ(i)<-.35&&Math.abs(p.getX(i))<.08,'only the narrow tail may sway');
     else assert.ok(j===0||j===5,'spotted coat weights');
    }
    if((id==='whale'||id==='dolphin')&&p.getZ(i)<-.755)assert.equal(j,10,id+' tail joint');
   }
   if(id==='deer')assert.ok(joints.has(3),'missing tail');
   if(id==='seaTurtle')for(const j of [14,-14,15,-15])assert.ok(joints.has(j),'missing flipper');
   if(id==='whale'||id==='dolphin')for(const j of [13,-13])assert.ok(joints.has(j),'missing pectoral fin');
  }finally{g.dispose();}
 }
});

test('The chariot wall contains both sets of toes; quad feet stay outside the rear tyre',async()=>{
 const actors=await Promise.all([actor(),actor()]);
 try{
  for(const id of ['quad','chariot']){
   const car=createLandVehicle(id);
   for(const [i,a] of actors.entries()){
    a.update(.2,{mode:'boat',speed:4});
    poseRider(a.group,id,1/60,4,!!i,true);placeLandRider(a.group,car,id,!!i);a.group.updateMatrixWorld(true);
    const m=bone(a,'Hands_|_stone_blue_dermis'),p=m.geometry.attributes.position,u=new Vector3();
    let outer=0,clearance=Infinity;
    for(let n=0;n<p.count;n+=3)if(p.getY(n)<.25){
     m.localToWorld(m.getVertexPosition(n,u));
     outer=Math.max(outer,Math.hypot(u.x/.783,u.z/.672));
     if(Math.abs(u.x)>.34)clearance=Math.min(clearance,Math.hypot(u.y-.347,u.z+.7));
    }
    if(id==='quad')assert.ok(clearance>.405,'passenger leg through rear tyre '+clearance);
    else assert.ok(outer<.989,'toe through painted shell '+outer);
    poseRider(a.group,null);
   }
  }
 }finally{actors.forEach(a=>a.dispose());}
});
