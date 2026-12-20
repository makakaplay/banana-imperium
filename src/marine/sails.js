import * as T from 'three';
import {clamp,prng} from './kit.js';

// A shipwright's device printed into the cloth itself: one banana-shaped
// crescent, its stem and a sprig, circled by a pair of copper laurels. There
// are no hover decals or additional draw calls. The mask is shared as RAM
// only; each rig owns the lifecycle of its own GPU texture.
const size=192;
let pixels;
function insignia(){
  if(!pixels) {
    pixels=new Uint8Array(size*size*4).fill(255);
    const blue=0x18485a,ink=0x183638,copper=0xc59148,bright=0xffdb75,cream=0xfff8de,straw=0xeaa53d;
    const paint=(i,c)=>{pixels[i]=c>>16;pixels[i+1]=(c>>8)&255;pixels[i+2]=c&255;};
    const leaves=[];
    for(const s of [-1,1]) for(let i=0;i<7;i++){
      const a=i*.298-1;
      const x=s*Math.cos(a)*.885,y=Math.sin(a)*.885;
      const theta=s*(-a+.7);
      leaves.push([x,y,Math.cos(theta),Math.sin(theta)]);
    }
    for(let row=0;row<size;row++)for(let col=0;col<size;col++){
      const i=4*(row*size+col);
      const x=2*(col+.5)/size-1,y=2*(row+.5)/size-1,d=Math.hypot(x,y);
      if(d>.998)continue;
      if(d<.813)paint(i,ink);
      if(d<.784)paint(i,copper);
      if(d<.733)paint(i,blue);
      if(d<.66&&d>.645)paint(i,copper);
      if(d>.813) {
        for(const [a,b,c,s] of leaves){
          const u=(x-a)*c+(y-b)*s,v=(y-b)*c-(x-a)*s;
          if((u/.047)**2+(v/.113)**2<1)paint(i,v>0?blue:copper);
        }
      }
      const u=x*.91-y*.414,v=x*.414+y*.91;
      // Convex belly and narrow curved tip.
      const outer=(u/.567)**2+((v-.215)/.603)**2,inside=((u+.036)/.573)**2+((v-.609)/.566)**2;
      if(outer<1&&inside>1.0&&v<.344){
        paint(i,outer>.815?straw:bright);
        if(inside<1.17)paint(i,cream);
      }
      if(u>.39&&v>.185&&v<.516&&Math.abs(u-.462+(v-.279)*.36)<.061)paint(i,bright);
      if(v>.42&&v<.496&&u>.336&&u<.492)paint(i,copper);
      if((Math.abs(u+.126)+Math.abs(v-.327))<.108)paint(i,cream);
      if((Math.abs(u-.109)+Math.abs(v-.411))<.055)paint(i,bright);
      if(Math.abs(x)+Math.abs(y-.895)<.072||Math.abs(x)+Math.abs(y+.895)<.072)paint(i,copper);
    }
  }
  return pixels;
}

// Bake the crest onto the whole cut of the sail instead of clamping UVs of
// each triangle to its edges. The printing respects the taper of a lateen;
// a strip of unprinted linen on the same atlas serves the foresail.
const atlasCache=new Map();
function canvas(id,patch){
  const w=384,h=512;
  if(!atlasCache.has(id)){
    const cloth=new Uint8Array(w*h*4).fill(255),ink=insignia(),rand=prng(213);
    const {ratio,lateen}=patch,center=lateen?.347:.516,diameter=lateen?.419:.557;
    for(let i=0;i<w*h;i++){
      const row=Math.floor(i/w),col=i%w;
      const main=row<384;
      const u=(col+.5)/w,v=main?(row+.5)/384:(row-384+.5)/128;
      const x=.5+(u-.5)*ratio*(lateen?1-.97*v:1-.095*v)/diameter;
      const y=.5+(v-center)/diameter;
      const printed=main&&id!=='raft'&&x>=0&&x<1&&y>=0&&y<1;
      const off=4*(Math.floor(x*size)+Math.floor(y*size)*size);
      const thread=.911+.052*(col%2)+.043*(row%2)+.078*(rand()-.5);
      const gore=Math.abs(((u*8+.5)%1)-.5);
      const seam=gore<.019?((row%5)<3?.83:.69):gore<.044?1.073:1;
      const edge=Math.min(v,1-v,u,1-u);
      const gain=thread*seam*(edge<.018?.72:edge<.025?1.073:1);
      const k=i*4;
      for(let j=0;j<3;j++)cloth[k+j]=clamp((printed?ink[off+j]:255)*gain,0,255);
    }
    for(let k=0;k<12;k++)cloth[k]=255;
    atlasCache.set(id,cloth);
  }
  const map=new T.DataTexture(atlasCache.get(id),w,h,T.RGBAFormat);
  map.name='Velum • '+id;
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  return map;
}

export function printRig(rig,patches,flags,id){
  const geom=rig.geometry,pos=geom.attributes.position,rest=pos.array.slice();
  const uv=new Float32Array(pos.count*2),weights=new Float32Array(pos.count);
  const displaced=[];
  // The cut cloth is quads for UV and dye purposes. Smooth lighting between
  // coincident corners of each patch while preserving separate trim colours.
  const normals=geom.attributes.normal,shared=new Map();
  for(const {start,a,b,c,d,lateen,W,main} of patches){
    let idx=start;
    for(const [u,v] of [[a,c],[b,c],[b,d],[a,c],[b,d],[a,d]]){
      const key=(main?0:1048576)+Math.round(u*256)*512+Math.round(v*256);
      if(!shared.has(key))shared.set(key,[]);
      shared.get(key).push(idx);
      uv[idx*2]=.003+u*.994;
      uv[idx*2+1]=main?.003+v*.741:.759+.23*v;
      weights[idx]=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)*.0142*W*(lateen?1-.88*v:1);
      if(weights[idx]>.0001)displaced.push(idx);
      idx++;
    }
  }
  const N=new T.Vector3(),sum=new T.Vector3();
  for(const indices of shared.values()){
    sum.set(0,0,0);
    for(const i of indices)sum.add(N.fromBufferAttribute(normals,i));
    sum.normalize();
    for(const i of indices)normals.setXYZ(i,sum.x,sum.y,sum.z);
  }
  for(const {i,w} of flags) {
    weights[i]=w;
    displaced.push(i);
  }
  geom.setAttribute('uv',new T.BufferAttribute(uv,2));
  rig.material.map=canvas(id,patches[0]);
  rig.material.roughness=.942;
  rig.material.name='Velum • stitched linen';
  pos.setUsage(T.DynamicDrawUsage);
  let last=-Infinity;
  // Cloth and trim share the very same vertices: the screen-print, seams and
  // shadow silhouette cannot detach. No upload while the scene is paused.
  return function billow(seconds,storm=0) {
    if(Math.abs(seconds-last)<1/60)return;
    last=seconds;
    const wind=clamp(Number(storm)||0);
    const phase=seconds*(2.63+wind*1.67);
    for(const i of displaced) {
      const t=phase+rest[i*3]*1.18+rest[i*3+1]*1.49;
      pos.array[i*3+2]=rest[i*3+2]+(Math.sin(t)+.37*Math.sin(t*1.43-phase*3.1))*weights[i]*(.86+.84*wind);
    }
    pos.needsUpdate=true;
  };
}
