import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Box3} from 'three';
import {VESSELS} from '../src/economy-config.js';
import {createSea,createVessel} from '../src/sea.js';
import {getHull} from '../src/marine/vessels.js';
import {navigation} from '../src/marine/navigation.js';
import {ISLETS} from '../src/marine/islets.js';
import {landSample,HARBORS} from '../src/world.js';

const sim=navigation(landSample);
const start=(vessel='fishing')=>({x:HARBORS.jungle.shipX,z:0,aboard:true,yaw:Math.PI/2,speed:0,vessel,weather:'clear',cargo:20});
function run(s,seconds,input,step=1/60){
  for(let i=0;i<Math.round(seconds/step);i++)sim.stepBoat(step,s,input);
}

test('Ships: hull dimensions and deck anchors match fleet registry',()=>{
  const counts=new Set();
  for(const [id,spec] of Object.entries(VESSELS)){
    const ship=createVessel(id,20);
    const size=new Box3().setFromObject(ship).getSize(new Vector3());
    assert.equal(ship.userData.id,id);
    assert.equal(ship.userData.length,spec.length);
    assert.equal(ship.userData.capacity,spec.capacity);
    assert.ok(ship.userData.deckY>0 && ship.userData.helmZ<0);
    assert.ok(size.z>=spec.length*.91&&size.z<spec.length*1.27);
    assert.ok(size.x>1.3&&size.y>(['jetski','speedboat','canoe','balsa'].includes(id)?.65:2.26),id);
    let qty=0;
    for(const obj of ship.children){
      const geometry=obj.geometry;
      for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
      qty+=geometry.attributes.position.count/3;
      geometry.dispose();obj.material.dispose();
    }
    assert.ok(qty<11000,'a detailed flagship must still fit a small triangle budget');
    counts.add(qty);
  }
  assert.equal(counts.size,Object.keys(VESSELS).length);
});

test('Registered vessels travel both ways, collide with docks, retain cargo and reverse out',()=>{
  for(const id of Object.keys(VESSELS)){
    for(const origin of ['rome','jungle']){
      const s=start(id),out=origin==='jungle',dir=out?1:-1;
      Object.assign(s,{x:HARBORS[origin].shipX,yaw:dir*Math.PI/2});
      const dest=HARBORS[out?'rome':'jungle'];
      const h=getHull(id);
      assert.ok(sim.valid(s.x,s.z,s.yaw,h));
      run(s,71,{forward:1,sprint:true},1/20);
      assert.ok(s.grounded,id);
      assert.ok(Math.abs(s.x-dest.x)<20&&Math.abs(s.z)<1e-4);
      assert.equal(s.speed,0);
      assert.equal(s.cargo,20);
      assert.ok(sim.valid(s.x,s.z,s.yaw,h));
      const prev=s.x;
      run(s,1.2,{forward:-1});
      assert.ok((s.x-prev)*dir<-.53);
    }
  }
});

test('A/D sea heading matches the camera; travel coasts, no autopilot; storms slow a loaded ship',()=>{
  const a=start(),b=start(),c=start();
  run(a,.5,{right:1});
  assert.ok(a.yaw<Math.PI/2&&a.x===HARBORS.jungle.shipX);
  run(a,1,{forward:1});
  assert.ok(a.z>0&&a.speed>0);
  const x=a.x,speed=a.speed;
  run(a,.3,{forward:0});
  assert.ok(a.x>x&&a.speed<speed);
  run(a,11,{});
  assert.equal(a.speed,0);
  c.weather='storm';
  run(b,9,{forward:1});run(c,9,{forward:1});
  assert.ok(c.x<b.x&&c.speed<b.speed);
  const saved=JSON.parse(JSON.stringify(b));saved.aboard=false;
  const before=JSON.stringify(saved);run(saved,5,{forward:1});
  assert.equal(JSON.stringify(saved),before);
  const d=start();run(d,9,{forward:1},1/30);
  assert.ok(Math.abs(d.x-b.x)<1e-5);
});

test('Coastal probing: all three islands offer playable landings without grounding the hull',()=>{
  for(const id of Object.keys(VESSELS)){
    for(const island of ISLETS){
      const s={...start(id),x:island.x,z:island.z+(island.z<0?1:-1)*(island.rz+22),yaw:island.z<0?Math.PI:0};
      run(s,10,{forward:1,sprint:true},1/15);
      assert.ok(s.grounded);
      const spot=sim.findLanding(s,12);
      assert.ok(spot&&spot.y>.21,island.name+' / '+id);
      assert.ok(Math.hypot(spot.x-s.x,spot.z-s.z)<=12.01);
      assert.ok(sim.valid(s.x,s.z,s.yaw,getHull(id)));
    }
  }
  assert.equal(sim.findLanding(start()),null);
});

test('Streaming vessel changes preserve player attachment, cargo and chest discovery state',()=>{
  const chests=[];
  const sea=createSea({height:landSample,quality:'low',interact:o=>chests.push(o)});
  assert.equal(chests.length,3);
  assert.equal(new Set(chests.map(o=>o.id)).size,3);
  const s=start();
  for(const id of Object.keys(VESSELS)){
    s.vessel=id;
    for(const n of [0,20,20,0]){
      s.cargo=n;
      sea.update(1/30,8,s);
      assert.equal(sea.boat.children.length,n?2:1);
      const u=sea.boat.userData;
      assert.equal(u.id,id);
      const p=sea.boat.localToWorld(new Vector3(0,u.deckY,u.helmZ));
      assert.ok(Number.isFinite(p.x+p.y+p.z));
    }
  }
  s.treasures=[chests[1].id];
  sea.update(1,9,s);
  const lids=chests.map(o=>sea.group.getObjectByName('Treasure • '+o.id).rotation.x);
  assert.ok(lids[1]<-1.2&&lids[0]===0&&lids[2]===0);
  sea.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
});
