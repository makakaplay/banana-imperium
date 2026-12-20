import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bindSceneBudget} from '../src/scene-budget.js';
import {createLandTransport,LAND_PARKING} from '../src/land-transport.js';

function setup(name){
 const camera=new T.PerspectiveCamera(54,1,.1,65),scene=new T.Scene(),group=new T.Group();
 scene.add(group);group.name=name;
 const renderer={shadowMap:{enabled:false}};
 const budget=bindSceneBudget(scene);
 function render(callback){
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  scene.onBeforeRender(renderer,scene,camera);
  try{callback(budget.report);}finally{scene.onAfterRender(renderer,scene,camera);}
 }
 return {camera,group,budget,render};
}
test('A mixed crowd packet carries pose, life and expression channels with visible residents',()=>{
 const {camera,group,render}=setup('Жители • два побережья');
 const geo=new T.BoxGeometry();
 for(const key of ['npcPose','npcLife','npcFace'])
  geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(12),4));
 const o=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),3);
 o.name='Толпа · citizen:street';o.frustumCulled=false;group.add(o);
 for(let i=0;i<3;i++){
  o.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,i===1?-8:8));
  o.setColorAt(i,new T.Color(i+1,0,0));
  for(const [j,key] of ['npcPose','npcLife','npcFace'].entries())geo.attributes[key].setXYZW(i,i+1,j+1,7,9);
 }
 const pose=geo.attributes.npcPose.array;
 render(r=>{
  assert.equal(r.instances,2);
  assert.equal(o.count,1);assert.equal(o.instanceColor.array[0],2);
  assert.deepEqual([...geo.attributes.npcPose.array.slice(0,4)],[2,1,7,9]);
  assert.deepEqual([...geo.attributes.npcLife.array.slice(0,4)],[2,2,7,9]);
  assert.deepEqual([...geo.attributes.npcFace.array.slice(0,4)],[2,3,7,9]);
 });
 assert.equal(o.count,3);assert.equal(geo.attributes.npcPose.array,pose);
 geo.attributes.npcLife.setX(1,50);geo.attributes.npcLife.needsUpdate=true;
 render(()=>assert.equal(geo.attributes.npcLife.getX(0),50));
 camera.lookAt(0,0,1);render(()=>assert.equal(o.count,2));
 assert.equal(geo.attributes.npcFace.getX(0),1);
});
test('Ocean culling follows the camera-local wave grid, rewires a replaced grid and restores indices',()=>{
 const {camera,group,render}=setup('Mare incognitum');
 const grid=n=>new T.PlaneGeometry(80,80,n,n).rotateX(-Math.PI/2);
 const o=new T.Mesh(grid(32),new T.ShaderMaterial());
 o.name='Mare • shelf and open sea';o.frustumCulled=false;group.add(o);
 function check(){
  const src=o.geometry.index.array;
  let index;
  render(r=>{
   const n=o.geometry.drawRange.count;
   assert.ok(n>0&&n<src.length*.65);assert.ok(r.pages>0);
   index=o.geometry.index.array.slice(0,n);
   assert.ok(index.every(i=>i<o.geometry.attributes.position.count));
  });
  assert.equal(o.geometry.index.array,src);assert.equal(o.geometry.drawRange.count,Infinity);
  return index;
 }
 camera.position.set(0,5,0);camera.lookAt(0,0,-12);
 const first=check();camera.position.set(415,5,-170);assert.deepEqual(check(),first);
 o.geometry.dispose();o.geometry=grid(56);const other=check();
 assert.ok(other.length>first.length);
 camera.lookAt(415,0,-158);assert.notDeepEqual(check(),other);
});
test('Coastal terrain pages smaller than a continent are still culled, including short tails',()=>{
 const {camera,group,render}=setup('Terrain • archipelago');
 const geo=new T.PlaneGeometry(80,80,26,24).rotateX(-Math.PI/2);
 const obj=new T.Mesh(geo,new T.MeshBasicMaterial());obj.name='terrain-reef-distant';group.add(obj);
 camera.position.y=3;camera.lookAt(0,0,-8);
 render(r=>{assert.ok(r.pages>0);assert.ok(geo.drawRange.count>0&&geo.drawRange.count<geo.index.count);});
});
test('Far dealership models keep the same wheelbase and pivot; near and mounted rides retain all moving parts',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),garage={fleet:{},parked:{}};
 const transport=createLandTransport({scene,world:{height:()=>1},survey:true});
 const update=position=>transport.update(.02,{position,garage,camera,quality:'low',distance:44});
 const triangleCount=obj=>{let n=0;obj.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return n};
 for(const spot of new Map(LAND_PARKING.map(v=>[v.id,v])).values()){
  const {x,z,id}=spot;
  const obj=()=>scene.children[0].children.find(o=>Math.abs(o.position.x-x)<.01&&Math.abs(o.position.z-z)<.01&&o.visible);
  const position={x,y:1,z};camera.position.set(x,3,z+5);update(position);
  const near=obj(),count=triangleCount(near),box=new T.Box3().setFromObject(near);
  assert.ok(count>2500,id);
  const far={x:x+23,y:1,z};camera.position.set(x+25,3,z+5);update(far);
  const low=obj(),proxy=new T.Box3().setFromObject(low);
  assert.ok(triangleCount(low)<count*.4,id);
  assert.ok(low.position.equals(near.position));
  assert.ok(Math.abs(proxy.min.y-box.min.y)<.06);
  assert.ok(Math.abs(proxy.max.y-box.max.y)<.35,id+' silhouette');
  assert.equal(transport.interaction(position).vehicle,id);
  transport.toggle(position);
  assert.equal(transport.id,id);
  assert.ok(transport.vehicle.getObjectByName('Wheel contact'));
  assert.equal(triangleCount(transport.vehicle),count);
  transport.toggle(position);
 }
 transport.dispose();assert.equal(scene.children.length,0);
});
test('Replacing and shutting down a display releases its instance buffers, not shared templates',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const transport=createLandTransport({scene,world:{height:()=>1},survey:true});
 const {x,z}=LAND_PARKING[0],player={x,y:1,z};
 function move(p){
  camera.position.set(p.x,2,z+2);
  transport.update(.02,{position:p,quality:'low',camera,distance:44});
  return scene.children[0].children.find(o=>Math.abs(o.position.x-x)<.01&&Math.abs(o.position.z-z)<.01&&o.visible);
 }
 const geometry=new T.BoxGeometry(),material=new T.MeshBasicMaterial();
 let released=0,shared=0;
 geometry.addEventListener('dispose',()=>shared++);
 function wheels(){
  const wheel=new T.InstancedMesh(geometry,material,4);
  wheel.addEventListener('dispose',()=>released++);
  return wheel;
 }
 move(player).add(wheels());
 move({x:x+23,y:1,z}).add(wheels());
 assert.equal(released,1);assert.equal(shared,0);
 transport.dispose();
 assert.equal(released,2);assert.equal(shared,0);
 geometry.dispose();material.dispose();
});
