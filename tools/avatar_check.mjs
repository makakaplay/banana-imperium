/** Run: node tools/avatar_check.mjs [path/to/macaque.glb].
 * Check the committed GLB in Three.js, not Blender's source animation channels. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationMixer, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createAvatar } from '../src/avatar.js';

const bytes = await readFile(process.argv[2] || new URL('../public/assets/macaque-universe.glb',import.meta.url));
const asset = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const {scene,animations}=asset;
const meshes=[], bones=[];
scene.traverse(o=> {
  if (o.isSkinnedMesh) meshes.push(o);
  if (o.isBone) bones.push(o);
});
assert.equal(bones.length,24,'Marinus rig compatibility');
assert(meshes.length);
assert.equal(animations.length,15);
let triangles=0;
for (const mesh of meshes) {
  const geo=mesh.geometry, weights=geo.attributes.skinWeight;
  triangles += geo.index.count/3;
  for(let i=0;i<weights.count;i++) {
    const w=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i);
    assert(Math.abs(w-1)<.001,'Invalid skin weights at '+mesh.name+'#'+i);
    // A soft selection at knee height must never leak onto the hanging hands.
    const influence=[];
    for (let j=0;j<4;j++) if(weights.getComponent(i,j)>0) {
      influence.push(mesh.skeleton.bones[geo.attributes.skinIndex.getComponent(i,j)].name);
    }
    const drivesArm=influence.some(n=>/^(Arm|Elbow|Hand)_/.test(n));
    const drivesLeg=influence.some(n=>/^(Foot|Knee|Thigh)_/.test(n));
    assert(!(drivesArm&&drivesLeg),'Arm/leg spike at '+mesh.name+'#'+i);
    const {position:p}=geo.attributes;
    if(mesh.name.includes('Fur') && p.getY(i)<1.02 && p.getY(i)>.62) {
      if(Math.abs(p.getX(i)-.026)>.434) assert(drivesArm && influence.every(n=>/^(Arm|Elbow|Hand)_/.test(n)));
      if(Math.abs(p.getX(i)-.026)<.278) assert(!drivesArm);
    }
  }
}
console.log({bones:bones.length,meshes:meshes.length,triangles,bytes:bytes.length});
const get=name=>scene.getObjectByName(name);
const pos=name=>get(name).getWorldPosition(new Vector3());
const mixer = new AnimationMixer(scene);
const names = 'idle walk run sprint jump land climb swim harvest lift carry board steer interact happy'.split(' ');
for(const key of names) {
  const clip=animations.find(c=>c.name === key);
  assert(clip && clip.duration > 0,'Missing clip '+key);
  const a=mixer.clipAction(clip).play();
  let prev=null,travel=0,minFoot=10,maxFoot=-10;
  const paws=meshes.find(m=>m.name.includes('dermis'));
  const v=new Vector3();
  for(let j=0;j<20;j++){
    mixer.setTime(clip.duration*j/20);
    scene.updateMatrixWorld(true);
    const p=pos('Hand_R');
    if(prev) travel+=prev.distanceTo(p);
    prev=p;
    for (const b of bones) assert(b.matrixWorld.elements.every(Number.isFinite));
    let low=10;
    for(let i=0;i<paws.geometry.attributes.position.count;i+=2){
      paws.getVertexPosition(i,v);
      low=Math.min(low,v.y);
    }
    minFoot=Math.min(minFoot,low);
    maxFoot=Math.max(maxFoot,low);
    if (j===0 && key==='carry') {
      console.log('Carrying pose:', ['Hand_L','Hand_R','Hold'].map(n=> [n,...pos(n).toArray().map(x=>+x.toFixed(3))]));
    }
  }
  console.log(key, 'wrist travel:',travel.toFixed(2), 'lowest sole:',minFoot.toFixed(3)+'…'+maxFoot.toFixed(3));
  assert(travel>.01,'Static clip '+key);
  if(['walk','idle','run','sprint','carry'].includes(key)) assert(minFoot>-.04&&minFoot<.01);

  a.stop();
}
const lid=get('MarinusLids');
assert.equal(lid?.morphTargetDictionary?.Blink,0);
const blink=mixer.clipAction(animations.find(a=>a.name==='idle')).play();
mixer.setTime(0);
assert(Math.abs(lid.morphTargetInfluences[0])<1e-6);
mixer.setTime(28/30);
assert(lid.morphTargetInfluences[0]>.98,'Upper/lower lids should meet');
mixer.setTime(1.17);
assert(lid.morphTargetInfluences[0]<.02,'Eyes should reopen');
blink.stop();
const avatar = await createAvatar(asset);
for (const state of [{speed:1.4},{speed:4.4},{sprint:true,speed:8.3},{speed:4.4,carrying:true},{airborne:true},{moving:false},{climbing:true,verticalSpeed:-2.5},{swimming:true},{mode:'boat'}]) {
  for(let step=0;step<60;step++) avatar.update(1/60,state);
}
for (const k of names) {
  avatar.act(k);for(let i=0;i<90;i++)avatar.update(1/60,{});
}
assert.equal(avatar.group.position.length(),0,'Mixer changed external root');
const crate=avatar.group.getObjectByName('BananaBasket');
assert(crate);
for(const carrying of [true,false,true,false]) {
  avatar.update(.25,{carrying,speed:4.4,moving:true});
  assert.equal(crate.visible,carrying);
}
avatar.update(.2,{carrying:true,mode:'boat'});
assert.equal(crate.visible,false);
const hair=avatar.group.getObjectByName('Pelt_|_Cobalt_guard_hairs');
for (const tier of ['low','medium','high','ultra']) {
  avatar.setQuality(tier);
  assert.equal(hair.visible,tier!=='low');
  const coat=avatar.group.getObjectByName('Pelt_|_Indigo_tail_nap').material;
  assert.equal(coat.customProgramCacheKey()==='marinus-nap-2',tier!=='low');
  assert.equal(avatar.group.getObjectByName('Pelt_|_Indigo_tail_nap').visible,true);
}
const moving={speed:4.4,moving:true};
for(let i=0;i<60;i++) {
  avatar.group.rotation.y+=.078;
  avatar.update(1/60,moving);
}
const tracked=['Head','Spine','Tail0','Tail4'].map(n=>avatar.group.getObjectByName(n));
const rotations=tracked.map(b=>b.quaternion.clone());
for(let i=0;i<120;i++) avatar.update(0,moving);
for(const [i,b] of tracked.entries()) {
  const d=rotations[i].toArray().map((x,k)=>x-b.quaternion.toArray()[k]);
  assert(Math.hypot(...d)<1e-6,'Pose drift on pause: '+b.name);
}
avatar.dispose();

console.log('PASS: skinned GLB, 15 actions, controller transitions, lids, quality, pause');
