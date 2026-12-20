import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bindSceneBudget} from '../src/scene-budget.js';

function setup(name='Roma • portus, fora et ager'){
 const camera=new T.PerspectiveCamera(54,1,.1,65),scene=new T.Scene(),group=new T.Group();
 scene.add(group);group.name=name;
 const renderer={shadowMap:{enabled:false,autoUpdate:true}};
 const priorBefore=scene.onBeforeRender,priorAfter=scene.onAfterRender,budget=bindSceneBudget(scene);
 function render(callback){
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  scene.onBeforeRender(renderer,scene,camera);
  try{callback(budget.report);}finally{scene.onAfterRender(renderer,scene,camera);}
 }
 return {camera,scene,group,renderer,budget,priorBefore,priorAfter,render};
}
function cubes(group,coords){
 const geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
 mat.userData.wind={value:0};
 geo.setAttribute('roman',new T.InstancedBufferAttribute(Uint8Array.from(coords,(_,i)=>i+1),1));
 const o=new T.InstancedMesh(geo,mat,coords.length);group.add(o);
 coords.forEach(([x,z],i)=>{
  o.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,z));
  o.setColorAt(i,new T.Color(i+1,0,1));
 });
 o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;
 return o;
}

test('Instance culling preserves material atlas/channel order and source indices, reuses static buffers',()=>{
 const {camera,scene,group,budget,priorBefore,priorAfter,render}=setup();
 const o=cubes(group,[[17,-5],[1,-10],[2,9],[0,-4]]);
 const m=o.instanceMatrix.array, c=o.instanceColor.array, k=o.geometry.attributes.roman.array;
 render(r=>{
  assert.equal(o.count,2);assert.equal(r.instances,2);assert.equal(r.triangles,24);
  assert.deepEqual(Array.from(o.geometry.attributes.roman.array.slice(0,2)),[2,4]);
  assert.equal(o.instanceColor.array[3],4);assert.equal(o.instanceMatrix.array[14],-10);
 });
 assert.equal(o.count,4);assert.equal(m,o.instanceMatrix.array);assert.equal(c,o.instanceColor.array);
 assert.equal(k,o.geometry.attributes.roman.array);assert.deepEqual([...k],[1,2,3,4]);
 render(r=>assert.equal(r.uploads,0));
 camera.lookAt(0,0,8);
 render(()=>{assert.equal(o.count,1);assert.equal(o.geometry.attributes.roman.array[0],3);});
 camera.lookAt(-15,0,-1);
 render(()=>assert.equal(o.visible,false));assert.equal(o.visible,true);
 camera.lookAt(0,0,-1);
 budget.setEnabled(false);render(()=>assert.equal(o.count,4));
 budget.setEnabled(true);render(()=>assert.equal(o.count,2));
 budget.dispose();
 assert.equal(scene.onBeforeRender,priorBefore);assert.equal(scene.onAfterRender,priorAfter);
});

test('Moving plant batches refresh bounds; one slot can change without corruption of other harvest slots',()=>{
 const {group,render}=setup('Тропический континент');
 const o=cubes(group,[[14,-2],[0,-6],[-8,-5]]);
 o.name='Jungle • swift';
 render(()=>assert.equal(o.count,1));
 o.setMatrixAt(2,new T.Matrix4().makeTranslation(0,0,-4));
 o.setColorAt(2,new T.Color(.2,.3,.4));o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;
 render(()=>{assert.equal(o.count,2);assert.ok(Math.abs(o.instanceColor.array[3]-.2)<1e-5);});
 o.count=1;o.instanceMatrix.needsUpdate=true;render(()=>assert.equal(o.visible,false));
 assert.equal(o.count,1);assert.equal(o.visible,true);
});

test('Sunlit offscreen casters survive a shadow refresh and leave again when shadow map is retained',()=>{
 const {group,scene,renderer,render}=setup();
 const obj=cubes(group,[[1,-7],[-2,2],[50,-8]]);obj.castShadow=true;
 const sun=new T.DirectionalLight();
 sun.position.set(1,20,1);sun.castShadow=true;scene.add(sun,sun.target);
 renderer.shadowMap.enabled=true;
 render(()=>assert.equal(obj.count,2));
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=false;
 render(()=>assert.equal(obj.count,1));
 sun.shadow.needsUpdate=true;
 render(()=>assert.equal(obj.count,2));
 const extra=new T.PointLight();extra.castShadow=true;scene.add(extra);
 render(()=>assert.equal(obj.count,3));
});

test('Terrain pages keep a final short tail, one draw, and the original index array outside rendering',()=>{
 const {group,render}=setup('Terrain • archipelago');
 const geo=new T.PlaneGeometry(90,65,101,63);
 geo.translate(-24,0,-12);
 const obj=new T.Mesh(geo,new T.MeshBasicMaterial());obj.name='terrain-rome';group.add(obj);
 const src=geo.index.array;
 render(r=>{
  const n=geo.drawRange.count;
  assert.ok(n>0&&n<src.length);assert.equal(n%3,0);
  assert.equal((src.length-n)/3,r.triangles);
 });
 assert.equal(src,geo.index.array);assert.equal(geo.drawRange.count,Infinity);
 render(r=>assert.equal(r.uploads,0));
});

test('No accidental pruning of similarly styled dynamic actors outside designated regions',()=>{
 const {group,render}=setup('Жители • два побережья');
 const o=cubes(group,[[100,-1],[0,-6]]);
 render(r=>{assert.equal(r.batches,0);assert.equal(o.count,2);});
});

test('Three r180 shadow upload epoch never aliases the next color pass; public frame and draw counters are exact',()=>{
 const {camera,scene,renderer,group}=setup();
 cubes(group,[[0,-5],[80,55]]);
 renderer.info={render:{frame:52,triangles:190,calls:9}};
 camera.updateMatrixWorld();scene.updateMatrixWorld();
 let previousShadow;
 for(let i=0;i<4;i++){
   scene.onBeforeRender(renderer,scene,camera);
   const info=renderer.info.render;
   assert.notEqual(info.frame,previousShadow);
   previousShadow=++info.frame;
   scene.onAfterRender(renderer,scene,camera);
   assert.deepEqual(info,{frame:53+i,triangles:190,calls:9});
 }
});

test('An opaque wall can hide complete batches, never a protruding sliver, and a disappearing wall restores them',()=>{
 const {camera,group,render}=setup();
 const wall=cubes(group,[[0,-5]]);
 wall.name='Porticus / box:0';
 wall.setMatrixAt(0,new T.Matrix4().makeScale(5,5,.5).setPosition(0,0,-5));
 wall.instanceMatrix.needsUpdate=true;
 const targets=cubes(group,[[0,-10],[4.7,-10],[0,-3]]);
 render(()=>{
  assert.equal(wall.visible,true);assert.equal(targets.count,2);
  assert.deepEqual([...targets.geometry.attributes.roman.array.slice(0,2)],[2,3]);
 });
 wall.visible=false;
 render(()=>assert.equal(targets.count,3));
 wall.visible=true;wall.material.transparent=true;
 render(()=>assert.equal(targets.count,3));
 wall.material.transparent=false;camera.position.set(0,0,-4.75);
 render(()=>assert.equal(targets.count,1));
});

test('Rotated non-cardinal geometry and non-box approximations must not become occluders',()=>{
 const {group,render}=setup();
 const wall=cubes(group,[[0,-5]]);wall.name='Insula / box:0';
 wall.setMatrixAt(0,new T.Matrix4().makeRotationY(.42).scale(new T.Vector3(8,6,.47)).setPosition(0,0,-5));
 wall.instanceMatrix.needsUpdate=true;
 const target=cubes(group,[[0,-10]]);
 render(()=>assert.equal(target.visible,true));
});
