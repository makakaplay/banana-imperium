// Deterministic independent ray / box check of every rejected corner.
import * as T from 'three';
import {createRomanCover} from '../src/roman-cover.js';
const cam=new T.PerspectiveCamera(68,1.6,.1,640);
const cover=createRomanCover(),view=new T.Matrix4(),W=new T.Matrix4();
const wall=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),1);
wall.name='Wall / box:0';wall.material.userData.wind={value:0};
wall.setMatrixAt(0,W.makeScale(14,8,.72));
wall.updateMatrixWorld();
const Wbox=new T.Box3(new T.Vector3(-7,-4,-.36), new T.Vector3(7,4,.36));
const target=new T.Vector3(),forward=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray();
const identity=new T.Matrix4().elements;
let seed=433,culled=0,samples=0;
function rnd(a,b){seed=(1664525*seed+1013904223)>>>0;return a+(b-a)*seed/4294967296;}
for(let k=0;k<224;k++){
 cam.position.set(rnd(-17,17),rnd(-9,9),rnd(.61,19)*(k%2?1:-1));cam.lookAt(0,0,0);cam.updateMatrixWorld();
 view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 cover.begin(view,cam);cover.consider(wall);cover.seal();
 for(let j=0;j<310;j++){
   const X=rnd(-20,20),Y=rnd(-14,14),Z=rnd(-32,32),b=[X,Y,Z,X+rnd(.02,5),Y+rnd(.02,6),Z+rnd(.02,4)];
   samples++;
   if(!cover.hides(b,0,identity))continue;
   culled++;
   for(let i=0;i<8;i++){
     target.set(b[i&1?3:0],b[i&2?4:1],b[i&4?5:2]);
     forward.copy(target).sub(cam.position);const distance=forward.length();
     ray.set(cam.position,forward.normalize());
     if(!ray.intersectBox(Wbox,hit)||hit.distanceTo(cam.position)>=distance)throw Error('Invalid cull '+[k,j,i]);
   }
 }
}
console.log({samples,culled,verifiedCorners:8*culled});
