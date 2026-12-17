import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { HOMES, HOME_LANDMARKS, createHomes } from '../src/homes.js';
import { createWorld, landSample, LANDMARKS } from '../src/world.js';
import { createController } from '../src/engine.js';
import { createIslets } from '../src/marine/islets.js';

function setup() {
 const scene=new T.Scene(),world=createWorld(scene,{quality:'low'}),homes=createHomes({scene,world});
 // The sea adds real collision objects for palms and the existing temple.
 createIslets({height:landSample,quality:'low',interact:world.addInteraction,collider:world.addCollider});
 return {scene,world,homes};
}

test('Each home has genuine doors, double mattress positions, and surveyed entrance markers', () => {
 const {world,homes}=setup();
 assert.equal(HOMES.length,3);
 for(const s of HOMES){
  const entry=homes.door(s.id,{}),exit=homes.door(s.id,entry);
  assert.equal(homes.inside(entry)?.label,s.name);
  assert.equal(homes.inside(exit),null);
  for(const p of [entry,exit,homes.stand(s.id,0),homes.stand(s.id,1)]){
   assert.equal(world.solid(p.x,p.z,.32,p.y),false,s.id+' endpoint must be walkable');
   assert.ok(Math.abs(world.height(p.x,p.z)-p.y)<.001,s.id+' endpoint sits on physical floor');
  }
  const [a,b]=[homes.bed(s.id,0),homes.bed(s.id,1)];
  assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-1.27)<.001);
  assert.equal(a.y,b.y);assert.equal(a.yaw,b.yaw);assert.equal(a.pitch,-Math.PI/2);
  assert.ok(a.y-world.height(a.x,a.z)>.65 && a.y-world.height(a.x,a.z)<.80);
  const marker=HOME_LANDMARKS.find(x=>x.id===s.id);
  assert.ok(marker && LANDMARKS.includes(marker));
  assert.equal(world.nearby(marker.x,marker.z)?.type,'homeDoor');
  assert.equal(world.nearby(s.x,s.z)?.type,'homeBed');
  assert.equal(world.nearby(s.x+s.w+.065,s.z)?.type==='homeBed',false);
 }
 assert.equal(homes.bed('missing'),null);
 assert.equal(homes.bed(HOMES[0].id,2),null);
 homes.dispose();
});

test('Characters can physically walk through each door and cannot through its walls', () => {
 const {world,homes}=setup();
 for(const s of HOMES){
  const enter=homes.door(s.id,{}),out=homes.door(s.id,enter);
  assert.equal(world.solid(s.x+s.w,s.z,.32,enter.y),true);
  assert.equal(world.solid(s.x,s.z-s.d*s.dir,.32,enter.y),true);
  const c=createController({camera:new T.PerspectiveCamera(),height:world.height,solid:world.solid,
   obstacles:world.obstacles,position:new T.Vector3(out.x,out.y,out.z),yaw:enter.yaw});
  c.input.forward=1;
  for(let i=0;i<45;i++)c.update(1/60);
  assert.equal(homes.inside(c.position)?.id,s.id,'WASD entry: '+s.id);
  c.input.forward=-1;
  for(let i=0;i<75;i++)c.update(1/60);
  assert.equal(homes.inside(c.position),null,'WASD exit: '+s.id);
  c.dispose();
 }
 homes.dispose();
});

test('Cutaway roof follows an indoor player with a high/external camera and is restored outside', () => {
 const {scene,homes}=setup();
 const s=HOMES[0],entry=homes.door(s.id,{}),out=homes.door(s.id,entry);
 const cam=new T.PerspectiveCamera();
 const obj=scene.getObjectByName('Homes • '+s.name);
 const roof=obj.getObjectByName('Homes • ventilation and roof');
 cam.position.set(out.x,out.y+4,out.z);
 homes.update(entry,cam,22);
 assert.equal(roof.visible,false);
 homes.update(out,cam,23);
 assert.equal(roof.visible,true);
 cam.position.x=0;homes.update(out,cam,23);
 assert.equal(obj.visible,false);
 homes.dispose();assert.equal(obj.parent.parent,null);
});
