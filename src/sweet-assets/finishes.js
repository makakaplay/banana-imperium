// Small, repeatable, linear-space masks. Reuse 1 texture and material per finish,
// rather than making 1 material per instance or one request per thumbnail.
import * as T from 'three';
import {MATERIALS} from '../sweet-build.js';

const cache=new Map();
export function takeFinishMaterials(){
 const previous=Array.from(cache.values());
 cache.clear();
 return previous;
}
const fract=x=>x-Math.floor(x);
const rand=(x,y)=>fract(Math.sin(x*17.27+y*31.16)*19534.81)-.5;
const {sin,cos,PI}=Math;
function pigment(key,u,v){
 const n=rand(u,v),r=PI*2;
 if(key==='teak'||key==='walnut'){
  const w=v*4,t=fract(w),board=Math.floor(w);
  if(t<.025||fract(u+.5*(board%2))<.006)return .44;
  const grain=sin(r*(v*32+sin(r*u)*.27+cos(r*(3*u+v))*.21+.21*sin(r*(8*v+u))));
  return .88+.09*grain+.075*sin(r*(v*88+sin(r*u)*1.3))+.05*n+.08*rand(0,board);
 }
 if(key==='brick'){
  const x=u*3+Math.floor(v*6)*.5,y=v*6;
  return fract(x)<.03||fract(y)<.07?.51:.85+.14*n+.23*rand(Math.floor(x),Math.floor(y));
 }
 if(key==='tile'){
  const x=fract(u*4),y=fract(v*4);
  return x<.028||y<.028?.47:x<.053||y<.053?1:.916+.08*cos(r*4*(u+v))+.04*n;
 }
 if(key==='linen')return .83+.105*cos(r*u*61)+.09*sin(r*v*63)+.11*n;
 if(key==='stone'){
  const h=sin(r*(2*v+u+.14*sin(r*(v+2*u))+.042*sin(r*(5*v+3*u))));
  return .82+Math.abs(h)*.08+.17*n-.33*Math.exp(-h*h*180)+.07*sin(r*(6*u-v));
 }
 return .91+.14*n+.03*sin(r*(4*u+6*v));
}
export function finish(root,key){
 if(!Object.hasOwn(MATERIALS,key))return root;
 let mat=cache.get(key);
 if(!mat){
  const n=128,bytes=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const a=Math.max(0,Math.min(255,Math.round(pigment(key,i/n,j/n)*255)));
   bytes.set([a,a,a,255],4*(j*n+i));
  }
  const map=new T.DataTexture(bytes,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.anisotropy=2;map.needsUpdate=true;
  mat=new T.MeshStandardMaterial({name:'Sweet Home • '+key,vertexColors:true,side:T.DoubleSide,map,
    roughness:key==='tile'?.32:key==='walnut'?.56:key==='teak'?.65:.93});
  cache.set(key,mat);
 }
 root.traverse(m=>{
  if(!m.isMesh||m.material?.name!=='Sweet Home • satin')return;
  m.material=mat;
  const {position:p,normal:n,uv}=m.geometry.attributes;
  for(let i=0;i<p.count;i++){
   const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),top=b>a&&b>c;
   uv.setXY(i,(!top&&a>c?p.getZ(i):p.getX(i))*.5,(top?p.getZ(i):p.getY(i))*.5);
  }
  uv.needsUpdate=true;
 });
 return root;
}
