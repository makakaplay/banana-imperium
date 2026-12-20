import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from 'three';
import {PLOTS,BUNDLES,applyBuild,cleanBuild,emptyBuild,previewEdit} from '../src/sweet-build.js';
import {CATALOG,makeSweetObject,makeSweetKit} from '../src/sweet-assets.js';
import {normalizeSweet} from '../src/sweet-home.js';
import {emptyLife} from '../src/sweet-life.js';
import {safeFocus} from '../src/comfort-locks.js';
import {landSample} from '../src/world.js';

test('Roman homes • nine furnished deeds, shared atomic purchase, editable and restorable',()=>{
 const homes=PLOTS.filter(p=>p.estate);assert.equal(homes.length,9);
 assert.equal(homes.find(p=>p.id==='pompei')?.estate.kit,'villa');
 const state=emptyBuild(),wallet={money:1e6},ctx={wallet};
 assert.equal(applyBuild(state,'plotBuy',['jungle','estate'],ctx).ok,false);
 for(const p of homes){
  assert.ok(safeFocus({plot:p.id,id:'floor'}));assert.equal(landSample(p.x,p.z),p.y,p.id);
  const old=structuredClone(state),start=wallet.money;
  assert.equal(applyBuild(state,'plotBuy',[p.id,'estate'],{wallet:{money:p.estate.price-1}}).ok,false);
  assert.deepEqual(state,old);
  const preview=previewEdit(state,'plotBuy',[p.id,'estate']);
  const r=applyBuild(state,'plotBuy',[p.id,'estate'],ctx);assert.ok(r.ok,p.id+': '+r.message);
  assert.equal(wallet.money,start-p.estate.price);
  assert.equal(applyBuild(state,'plotBuy',[p.id,'estate'],ctx).ok,false);
  assert.equal(wallet.money,start-p.estate.price);
  const deed=state.owned[p.id];assert.equal(deed.estate,p.id);assert.deepEqual(deed,preview.after);
  assert.ok(deed.objects.some(o=>CATALOG[o.kind].affordance==='sleep'));
  assert.ok(deed.objects.some(o=>o.kind==='stove'));
  assert.ok(deed.objects.some(o=>/^r[A-Z]/.test(o.kind)));
  const mesh=makeSweetKit(deed.kit,deed);
  assert.ok(mesh.getObjectByName('roof'));
  assert.ok(Number.isFinite(new Box3().setFromObject(mesh).max.y));
  const piece=deed.objects[0];assert.ok(applyBuild(state,'paint',[p.id,piece.id,'#3b8765','stone'],ctx).ok);
  assert.deepEqual(cleanBuild(state),state);
 }
 const home={v:1,build:state,life:emptyLife()};assert.deepEqual(normalizeSweet(JSON.parse(JSON.stringify(home))),home);
});
test('Roman catalogue • unique bounded meshes, editable and colliding properly',()=>{
 const items=Object.values(CATALOG).filter(d=>/^r[A-Z]/.test(d.id));assert.ok(items.length>=30);
 const sig=new Set();
 for(const d of items){
  const m=makeSweetObject(d.id),b=new Box3().setFromObject(m);let n=0,calls=0;
  m.traverse(o=>{if(o.isMesh){calls++;n+=o.geometry.attributes.position.count/3;}});
  assert.ok(n>12&&n<5500&&calls<=3,d.id+' budget: '+n);
  assert.ok(Math.max(Math.abs(b.min.x),Math.abs(b.max.x))<=d.width/2+.011,d.id+' width');
  assert.ok(Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<=d.depth/2+.011,d.id+' depth');
  assert.ok(b.max.y<2.8&&b.min.y>=-.025,d.id+' height');
  sig.add(JSON.stringify([b.min,b.max,n]));
  const state=emptyBuild(),ctx={wallet:{money:800}};
  assert.ok(applyBuild(state,'plotBuy',['jungle'],ctx).ok);
  assert.ok(applyBuild(state,'place',['jungle',d.id,0,0,1,'#297b75'],ctx).ok);
  assert.equal(applyBuild(state,'place',['jungle',d.id,0,0,1],ctx).ok,false);
  assert.deepEqual(cleanBuild(state),state);
 }
 assert.equal(sig.size,items.length);
 assert.ok(BUNDLES.filter(k=>k.id.startsWith('roman-')).length>=5);
});

test('Roman homes • all furnished entrances, beds and raised galleries are reachable from the garden and back',async()=>{
 const T=await import('three');
 const {createWorld}=await import('../src/world.js');
 const {createSweetScene}=await import('../src/sweet-scene.js');
 const {createController}=await import('../src/engine.js');
 const {raisedLoggia}=await import('../src/sweet-assets/roman-estates.js');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),world=createWorld(scene,{quality:'low'});
 const visuals=createSweetScene({scene,world,quality:'low'}),b=emptyBuild();
 for(const p of PLOTS.filter(p=>p.estate)){
  assert.ok(applyBuild(b,'plotBuy',[p.id,'estate'],{wallet:{money:10000}}).ok);
  const entrance=visuals.coord(p.id,0,p.size/2+1.15);
  visuals.frame(entrance,camera,b,emptyLife(),7);
  const walking=createController({camera,height:world.height,solid:world.solid,obstacles:world.obstacles,
    position:new T.Vector3(entrance.x,world.height(entrance.x,entrance.z),entrance.z),yaw:Math.PI});
  walking.input.forward=1;
  for(let i=0;i<220&&walking.position.z>p.z+.64;i++)walking.update(1/60);
  assert.ok(walking.position.z<p.z+1.2,p.id+' entry blocked');
  assert.ok(visuals.nearest(walking.position,'sleep',3)?.id.startsWith(p.id+'/'),p.id+' bed out of reach');
  walking.dispose();
  if(!raisedLoggia(p.id))continue;
  const pos=visuals.coord(p.id,-5.164,3.8);
  visuals.frame(pos,camera,b,emptyLife(),7);
  const start=new T.Vector3(pos.x,world.height(pos.x,pos.z),pos.z);
  const controller=createController({camera,height:world.height,solid:world.solid,obstacles:world.obstacles,position:start,yaw:Math.PI});
  controller.input.forward=1;
  for(let i=0;i<220&&controller.position.z>p.z-4.9;i++)controller.update(1/60);
  assert.ok(controller.position.y>pos.y+3&&controller.position.z<p.z-4.8,p.id+' blocked at '+controller.position.toArray());
  controller.input.forward=-1;
  for(let i=0;i<220&&controller.position.z<p.z+3.8;i++)controller.update(1/60);
  assert.ok(controller.position.y<pos.y+.15&&controller.position.z>=p.z+3.7,p.id+' return blocked at '+controller.position.toArray());
  controller.dispose();
 }
 visuals.dispose();
});
