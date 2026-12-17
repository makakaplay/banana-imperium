import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Vector3,Box3} from 'three';
import {createAvatar} from '../src/avatar.js';
import {createDuo,DUO_GROUPS,DUO_DANCES} from '../src/duo.js';
import {dancePose,DUO_TEMPOS,scheduleDuoScore} from '../src/duo-dances.js';

const buf=await readFile(new URL('../public/assets/macaque-universe.glb',import.meta.url));
const asset=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
function simulator(avatars){
 const A={x:0,y:0,z:-.58,yaw:0},B={x:0,y:0,z:.58,yaw:Math.PI};
 let t=1000;
 const opt={now:()=>t,bed:()=>({id:'J',x:0,y:.73,z:0,yaw:0}),fixture:k=>({id:'B',x:0,y:k==='sit'?.48:.64,z:0,yaw:0})};
 const host=createDuo({...opt,role:'host',local:()=>A,peer:()=>B});
 const guest=createDuo({...opt,role:'guest',local:()=>B,peer:()=>A});
 function sync(){A.duo=host.snapshot();B.duo=guest.snapshot();host.update();guest.update();}
 sync();sync();
 return {start(kind){
   if(['gift','proposal','rings'].includes(kind))host.play(kind,'cue','host');
   else{
    assert(host.request(kind),kind);sync();
    if(kind==='sleep')guest.request(kind);else assert(guest.respond(true));
    sync();sync();sync();sync();
   }
   assert(host.busy);
  },at(ms){
   t+=ms-host.elapsed;sync();
   avatars.forEach((v,i)=>{
    const p=i?B:A;v.group.position.copy(p);v.group.rotation.set(0,p.yaw,0);
    v.update(.016,{speed:0,carrying:false});host.postPose(v,i?'remote':'local');v.group.updateMatrixWorld(true);
   });
  }};
}
function point(a,bone,x=0,y=0,z=0){
 return a.group.getObjectByName(bone).localToWorld(new Vector3(x,y,z));
}
const paw=(a,side)=>point(a,'Hand_'+side,side==='L'?-.03:.03,-.12,.035);
test('GLB: all body transforms remain finite, and every overlay returns to an unmodified mixer pose',async()=>{
 const actors=await Promise.all([createAvatar(asset),createAvatar(asset)]);
 for(const kind of [...Object.values(DUO_GROUPS).flat(),'proposal','rings','gift']){
  const sim=simulator(actors);sim.start(kind);
  for(const time of [180,690,1100,1620,2250]){
   sim.at(time);
   for(const a of actors)a.group.traverse(o=>{if(o.isBone)assert(o.matrixWorld.elements.every(Number.isFinite),kind+' '+o.name);});
  }
 }
 const a=actors[0];a.update(0,{});const before=a.group.getObjectByName('Arm_R').quaternion.clone();
 a.poseDuo('hug',1,1.3,true);a.update(0,{});
 assert.deepEqual(a.group.getObjectByName('Arm_R').quaternion.toArray(),before.toArray());
 assert.equal(a.group.getObjectByName('Duo • gift').visible,false);
 assert.equal(a.group.getObjectByName('Duo • proposal').visible,false);
 assert.equal(a.group.getObjectByName('Duo • rings').visible,false);
 actors.forEach(a=>a.dispose());
});
test('GLB: face clearance, linked palms, held gifts and passenger position',async()=>{
 const actors=await Promise.all([createAvatar(asset),createAvatar(asset)]);
 const [a,b]=actors;
 for(const kind of ['hands','hug','wave','kiss','backhug','highfive','slow','waltz','gift','proposal','rings','carry','piggyback','sleep','hammock']){
  const sim=simulator(actors);sim.start(kind);sim.at(kind==='highfive'?910:1480);
  const pa=point(a,'Head',0,.28,.05),pb=point(b,'Head',0,.28,.05);
  const joined=paw(a,'R').distanceTo(paw(b,'L')),far=paw(a,'L').distanceTo(paw(b,'R'));
  if(process.env.DUO_INSPECT){
   const mins=actors.map(v=>{
    const mesh=v.group.getObjectByName('Hands_|_stone_blue_dermis');
    const box=new Box3(),temp=new Vector3();
    for(let i=0;i<mesh.geometry.attributes.position.count;i+=2)box.expandByPoint(mesh.localToWorld(mesh.getVertexPosition(i,temp)));
    return box.min.y;
   });
   console.log(kind,'face',pa.distanceTo(pb).toFixed(3),'hands',joined.toFixed(3),far.toFixed(3),'floor',mins.map(f=>f.toFixed(3)));
  }
  assert(pa.distanceTo(pb)>.51,'head clearance '+kind);
  if(['hands','slow','waltz','rings'].includes(kind))assert(joined<.128,'palm distance '+kind+' '+joined);
  if(kind==='highfive')assert(far<.12,'high five '+far);
  if(kind==='carry'){
   const px=point(b,'Pelvis'),driver=point(a,'Pelvis');
   assert(Math.abs(px.x-driver.x)<.22&&px.y>driver.y+.15&&px.z>driver.z+.27,'passenger must be cradled, not floating off to one side');
  }
  if(kind==='gift')assert(a.group.getObjectByName('Duo • gift').visible);
  if(kind==='proposal')assert(a.group.getObjectByName('Duo • proposal').visible);
 }
 actors.forEach(v=>v.dispose());
});
test('Nine styles have different spatial patterns at the same beat, with shared orbit and tempo for both partners',()=>{
 const patterns=[];
 for(const style of DUO_DANCES){
  const pattern=[];
  for(let i=0;i<64;i++){
   const t=i*.125*60/DUO_TEMPOS[style];
   const p=dancePose(style,t,true),q=dancePose(style,t,false);
   for(const k of ['turn','radius','right','forward','lift','beat'])assert.equal(p[k],q[k]);
   assert(Math.abs(p.beat-i*.125)<1e-6);assert(p.radius>=.45);
   pattern.push([p.turn,p.radius,p.tilt,p.stride,p.spin,p.raise].map(v=>v.toFixed(3)).join(','));
  }
  patterns.push(pattern.join(';'));
 }
 assert.equal(new Set(patterns).size,DUO_DANCES.length);
});
test('Score schedules the same notes at 20 and 60 fps, skips late notes, no duplicate bursts',()=>{
 function score(kind,hz){
  const values=[];let cursor=0;
  for(let j=0;j<5*hz;j++){
   const elapsed=j/hz-.28;
   cursor=scheduleDuoScore({kind,elapsed,remaining:4-elapsed},cursor,elapsed,(part,t,n)=>values.push([part,t.toFixed(4),n]));
  }
  return values;
 }
 const tunes=new Set();
 for(const kind of [...DUO_DANCES,'proposal','rings','gift']){
  const low=score(kind,20),fast=score(kind,60);
  assert.deepEqual(low,fast);assert(low.length>=8,kind+' note count '+low.length);tunes.add(JSON.stringify(low));
  const resumed=[];
  scheduleDuoScore({kind,elapsed:8,remaining:2},0,20,(...row)=>resumed.push(row));
  assert(resumed.length<7);assert(resumed.every(n=>n[1]>=20));
 }
 assert.equal(tunes.size,DUO_DANCES.length+3);
});

test('The bed and hammock support the resting tails. Joined hands meet without crossing the other torso.',async()=>{
 const actors=await Promise.all([createAvatar(asset),createAvatar(asset)]);
 try{
  for(const kind of ['sleep','hammock','picnic','sunset']){
   const sim=simulator(actors);sim.start(kind);
   const plane=kind==='sleep'?.73:kind==='hammock'?.64:0;
   for(const time of [775,1560,2160]){
    sim.at(time);
    for(const a of actors){
     const u=new Vector3();
     for(const name of ['Pelt_|_Indigo_tail_nap','Hands_|_stone_blue_dermis']){
      const m=a.group.getObjectByName(name);
      let min=Infinity;
      for(let i=0;i<m.geometry.attributes.position.count;i+=3){
       m.localToWorld(m.getVertexPosition(i,u));min=Math.min(min,u.y);
      }
      assert.ok(min>=plane-.024,kind+' '+name+' through support '+(plane-min));
     }
    }
    const [a,b]=actors;
    if(plane)assert.ok(Math.min(paw(a,'R').distanceTo(paw(b,'L')),paw(a,'L').distanceTo(paw(b,'R')))<.11,kind+' inner palms');
   }
  }
 }finally{actors.forEach(a=>a.dispose());}
});
