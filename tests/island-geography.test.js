import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ISLANDS} from '../src/adventure-world.js';
import {landSample,LAND,LANDMARKS} from '../src/world.js';
test('All five new islands have dry centers, real navigation marks and clear blue-water approaches',()=>{
 assert.equal(ISLANDS.length,5);
 for(const p of ISLANDS){
  const {x,z,rx,rz,id}=p;
  assert.ok(LAND.some(v=>v[0]===id)&&LANDMARKS.some(v=>v.id===id),id);
  assert.ok(landSample(x,z)>.5,id);
  assert.ok(landSample(x+rx*1.1,z)<0&&landSample(x,z+rz*1.1)<0,id);
 }
 for(let x=-156;x<=136;x++)assert.ok(landSample(x,0)<-.18,'trade lane '+x);
});
import * as T from 'three';
import {createWorld} from '../src/world.js';
import {CAVERNS,RESERVATIONS,islandAt} from '../src/adventure-world.js';
import {createController} from '../src/engine.js';
import {navigation} from '../src/marine/navigation.js';
function route(w,start,p){
 const D=.5, W=p.rx*4+8,H=p.rz*4+8,X=p.x-W/4,Z=p.z-H/4,visited=new Uint8Array(W*H);
 const queue=new Int32Array(W*H);
 const addr=(x,z)=>Math.round((z-Z)/D)*W+Math.round((x-X)/D);
 const initial=addr(start.x,start.z);queue[0]=initial;visited[initial]=1;
 let head=0,n=1;
 while(head<n){
  const i=queue[head++],x=X+(i%W)*D,z=Z+Math.floor(i/W)*D,y=w.height(x,z);
  for(const d of [1,-1,W,-W]){
   const j=i+d;
   if(visited[j]||j<0||j>=visited.length)continue;
   const u=X+(j%W)*D,v=Z+Math.floor(j/W)*D,h=w.height(u,v);
   if(h>.025&&Math.abs(h-y)<.92&&!w.solid(u,v,.34)){visited[j]=1;queue[n++]=j;}
  }
 }
 return (x,z)=>visited[addr(x,z)]===1;
}
const unlocked={puzzles:{gate:true,echo:true,ore:true,chart:true,dusk:true},found:{seal:true,wreck:true}};
test('Island Adventures: real landings, sloped routes to all land objectives, accessible dives and finite geometry',async()=>{
 const world=createWorld(new T.Scene(),{quality:'low',onError:e=>{throw e;}});
 world.setDiscovery(unlocked);
 const sea=navigation(world.height,world.solid);
 for(const p of ISLANDS){
  const {api}=await world.ensure(p.id);api.update(.1,2,p.x,p.z);
  assert.equal(islandAt(p.x,p.z)?.id,p.id);
  let faces=0;
  api.group.traverse(o=>{if(o.geometry){
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name);
    if(o.visible)faces+=o.geometry.attributes.position.count/3*(o.count||1);
  }});
  assert.ok(faces<60000&&faces>7000,p.id+' triangle budget: '+faces);
  const hull={x:p.x,z:p.z+(p.z<0?1:-1)*(p.rz+18),vessel:'fishing',speed:0,aboard:true,yaw:p.z<0?Math.PI:0};
  for(let j=0;j<390&&!hull.grounded;j++)sea.stepBoat(.033,hull,{forward:1});
  const landing=sea.findLanding(hull,12);
  assert.ok(landing,p.id+' needs a valid landing');
  const reaches=route(world,landing,p);
  for(const [x,z] of RESERVATIONS[p.id]){
   const h=world.height(x,z);
   assert.ok(!world.solid(x,z,.43),p.id+' '+[x,z]+' blocked');
   if(h<0){assert.ok(h< -3&&h> -8.56,p.id+' dive can be reached');continue;}
   assert.ok(reaches(x,z),p.id+' route unavailable: '+[x,z]);
  }
 }
});
test('Temple, vault, grotto, mineral and pirate thresholds open in response to host state',async()=>{
 const world=createWorld(new T.Scene(),{quality:'high',onError:e=>{throw e;}});
 for(const p of ISLANDS)await world.ensure(p.id);
 const doors=world.obstacles.filter(c=>c.gateOpen!==undefined);
 assert.equal(doors.length,5);
 for(const c of doors)assert.equal(world.solid(c.x,c.z,.32),true,c.region+' closed');
 world.setDiscovery(unlocked);
 for(const c of doors)assert.equal(world.solid(c.x,c.z,.32),false,c.region+' opened');
 for(const id of ['roman-vault','ridge-vault'])await world.ensure(id);
 for(const p of CAVERNS)assert.ok(!world.solid(p.x,p.z,.32),p.id+' treasure point');
});
test('Hearts climbing tree and aerial platform form a traversable W + jump route',async()=>{
 const w=createWorld(new T.Scene(),{quality:'low'});await w.ensure('hearts');
 const f=w.obstacles.find(o=>o.x===-3&&o.z===167&&o.climbable);
 const c=createController({camera:new T.PerspectiveCamera(),height:w.height,solid:w.solid,obstacles:w.obstacles});
 assert.ok(f);c.setPosition(-3,167.88);c.snapCamera(Math.PI);c.setPaused(false);
 c.press('forward');c.press('jump');c.update(1/60);c.release('jump');
 assert.ok(c.state.climbing,'W + jump should grab the marked trunk');
 for(let i=0;i<120;i++)c.update(1/60);
 c.release('forward');c.press('jump');c.update(1/60);c.release('jump');
 for(let i=0;i<60;i++)c.update(1/60);
 assert.ok(c.position.y>f.y+4,'should land above ground: '+c.position.toArray());
 assert.ok(!c.state.airborne&&!c.state.climbing);
 c.dispose();
});
