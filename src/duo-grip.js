import {BufferGeometry,Float32BufferAttribute,MathUtils} from 'three';

// Two small *relative* targets, driven independently. Hands and their contact
// nails are in the same bind space. The wrist/foot joints and skin weights are
// untouched, and the same two target arrays work with the reduced Low index.
const cache=new WeakMap(),actors=new WeakMap();
function gestures(base){
 if(cache.has(base))return cache.get(base);
 const geo=new BufferGeometry(),p=base.attributes.position;
 for(const [key,value] of Object.entries(base.attributes))geo.setAttribute(key,value);
 geo.setIndex(base.index);geo.boundingBox=base.boundingBox;geo.boundingSphere=base.boundingSphere;
 geo.morphTargetsRelative=true;
 geo.morphAttributes.position=[-1,1].map(s=>{
  const data=new Float32Array(p.count*3);
  const x0=s<0?-.489:.509,y0=s<0?.700:.725;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i);
   if(y<.3||x*s<=0)continue;
   const reach=y0-y;
   const curl=MathUtils.smoothstep(reach,.133,.322);
   const thumb=MathUtils.smoothstep((x0-x)*s,.065,.104)*(1-MathUtils.smoothstep(reach,.232,.305));
   // Fingers wrap first, then the opposed thumb meets the side of the
   // index. A shorter little finger closes less than the middle finger.
   const wrap=curl*(1-thumb);
   data[i*3]=s*(.026*thumb-.073*wrap);
   data[i*3+1]=.093*wrap*wrap-.009*thumb;
   data[i*3+2]=.009*wrap-.026*thumb;
  }
  const key=new Float32BufferAttribute(data,3);
  key.name=s<0?'Grip_L':'Grip_R';return key;
 });
 cache.set(base,geo);
 return geo;
}

export function prepareGrip(group,model){
 const meshes=[];
 model.traverse(o=>{
  if(!o.isSkinnedMesh||!/stone_blue_dermis|smoky_nail/.test(o.name))return;
  o.geometry=gestures(o.geometry);
  o.updateMorphTargets();
  meshes.push(o);
 });
 actors.set(group,meshes);
}

export function setGrip(group,left=0,right=left){
 const meshes=actors.get(group);
 if(!meshes)return;
 for(const mesh of meshes){
  mesh.morphTargetInfluences[0]=left;
  mesh.morphTargetInfluences[1]=right;
 }
}
