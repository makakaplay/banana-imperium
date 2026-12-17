import * as T from 'three';
import {TAU} from './kit.js';
import {harvestMap} from './harvest.js';

// One indexed batch per shop row / district and distance band. Geometry stays
// entirely regional: no per-particle actors or clocks survive region disposal.
const resources = new WeakMap();
function surfaces(k) {
  if(resources.has(k))return resources.get(k);
  const clothTime={value:0},gust={value:.2};
  const facets={side:T.DoubleSide,vertexColors:true,map:k.material?.map||null};
  const relief = !k.high ? new T.MeshLambertMaterial(facets)
    : new T.MeshStandardMaterial({...facets,roughness:.83,metalness:.036});
  const cloth = relief.clone();
  cloth.name='woven linen · dyed sailcloth';
  relief.name='terracotta · mineral wash';
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.uVelaTime=clothTime;
    shader.uniforms.uVelaGust=gust;
    shader.vertexShader='uniform float uVelaTime; uniform float uVelaGust; attribute float flutter;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      float gust = (.3+uVelaGust*.7)*flutter;
      float wave = sin(position.x*1.72 + position.z*.39 - uVelaTime*(1.71+uVelaGust));
      transformed.z += gust * (.074*wave + .036*sin(4.32*position.x+uVelaTime*4.23));
      transformed.y += gust * wave*.043;`);
  };
  const harvest=cloth.clone();
  harvest.name='Ager · grain and vine';
  harvest.map=harvestMap(k.low);
  harvest.alphaTest=.37;
  harvest.onBeforeCompile=cloth.onBeforeCompile;
  // Faded ovals directly underneath fixed furniture give contact in the
  // shadowless preset too; no extra lamp, dynamic occlusion pass or texture.
  const penumbra=new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1,
    side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
  penumbra.name='contact · indirect light';
  const pool={relief,cloth,harvest,penumbra,clothTime,gust,details:[]};
  resources.set(k,pool);
  return pool;
}
export function portsTime(k,time){
  const pool=resources.get(k);
  if(!pool)return;
  pool.clothTime.value=time;
  pool.gust.value=k.ctx.wind?.()??.21;
  const detail=k.ctx.detail?.();
  const scale=typeof detail==='number'?Math.max(.8,Math.min(1.22,.72+.45*detail)):1;
  if(scale!==pool.scale){
    pool.scale=scale;
    for(const [lod,r] of pool.details)lod.levels[1].distance=r*scale;
  }
}
const colors=new Map();
export class Relief {
  constructor(k,name,x,z,range,surface='relief',cast=false) {
    Object.assign(this,{k,name,x,z,range,surface,cast});
    this.pos=[];this.uv=[];this.col=[];this.tris=[];this.wind=[];
  }
  vertex(f,p,c,shade=1,weight=0) {
    const [x,y,z]=p,px=f.x+x*f.c+z*f.s-this.x,py=f.y+y,pz=f.z-x*f.s+z*f.c-this.z;
    const i=this.pos.length/3;
    this.pos.push(px,py,pz);
    this.uv.push((px+pz*.47)*.7,(py+pz*.83)*.7);
    if(!colors.has(c))colors.set(c,new T.Color(c));
    const col=colors.get(c);
    if(this.surface==='penumbra')this.col.push(col.r,col.g,col.b,shade);
    else this.col.push(col.r*shade,col.g*shade,col.b*shade);
    if(this.surface==='cloth'||this.surface==='harvest')this.wind.push(weight);
    return i;
  }
  // Atlas cells: ears of wheat, individual vine leaf, tiled grape bower.
  blade(f,points,col,slot=0,weight=1){
    const i=this.pos.length/3,dx=slot/3;
    for(let j=0;j<4;j++){
      const tip=j>1;
      this.vertex(f,points[j],col,tip?1.32:.78,tip?weight:.011);
      this.uv[this.uv.length-2]=dx+(j===0||j===3?.002:.331);
      this.uv[this.uv.length-1]=tip?.995:.004;
    }
    this.strip(i,i+1,i+2,i+3);
  }
  // One shop row remains one draw. Its contiguous section range is narrowed
  // against the camera frustum rather than drawing every apple behind it.
  section(f,w,h,d){
    const first=this.sections?this.sections[this.sections.length-1].last:0,last=this.tris.length;
    const center=new T.Vector3(f.x-this.x,f.y+h*.5,f.z-this.z);
    const box=new T.Box3().setFromCenterAndSize(center,new T.Vector3(w,h,d)).expandByScalar(.24);
    (this.sections??=[]).push({first,last,box});
  }
  tri(f,a,b,c,color,shade=1){
    const i=this.vertex(f,a,color,shade);
    this.vertex(f,b,color,shade);this.vertex(f,c,color,shade);
    this.tris.push(i,i+1,i+2);
  }
  quad(f,a,b,c,d,color,shade=1) {
    const i=this.vertex(f,a,color,shade);
    this.vertex(f,b,color,shade);this.vertex(f,c,color,shade);this.vertex(f,d,color,shade);
    this.tris.push(i,i+1,i+2,i,i+2,i+3);
  }
  strip(a,b,c,d) {this.tris.push(a,b,c,a,c,d);}
  // Vertical lathe with an independently tinted rim, foot and slip. Common
  // vertices between segments allow visibly rounded clay at a small cost.
  pot(f,profile,col,n=9) {
    let prev=null;
    for(const [y,r,tint=col,q=1] of profile){
      const ids=[];
      for(let j=0;j<n;j++){
        const a=TAU*j/n;
        ids.push(this.vertex(f,[Math.sin(a)*r,y,Math.cos(a)*r],tint,q));
      }
      if(prev)for(let j=0;j<n;j++){
        const next=(j+1)%n;this.strip(prev[j],prev[next],ids[next],ids[j]);
      }
      prev=ids;
    }
  }
  // Slim cords and rods, with no invisible end caps, in one merged mesh.
  rod(f,a,b,r,c,segments=5,end=r) {
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
    const l=Math.hypot(dx,dy,dz);
    if(l<1e-5)return;
    const h=Math.hypot(dx,dz);
    const ux=h>1e-5?dz/h:1,uz=h>1e-5?-dx/h:0;
    const vx=dy*uz/l,vy=(dz*ux-dx*uz)/l,vz=-dy*ux/l;
    const st=this.pos.length/3;
    for(let i=0;i<segments;i++){
      const a=i*TAU/segments,cs=Math.cos(a),sn=Math.sin(a);
      const tx=ux*cs+vx*sn,ty=vy*sn,tz=uz*cs+vz*sn;
      this.vertex(f,[x+tx*r,y+ty*r,z+tz*r],c,.87);
      this.vertex(f,[b[0]+tx*end,b[1]+ty*end,b[2]+tz*end],c,1);
    }
    for(let i=0;i<segments;i++){
      const q=st+i*2,p=st+((i+1)%segments)*2;
      this.strip(q,p,p+1,q+1);
    }
  }
  // Soft variable-size ovals on flat paving for shop counters & arcades.
  shadow(f,w,d,opacity=.39) {
    const n=14,i=this.vertex(f,[0,0,0],0x291913,opacity);
    for(let j=0;j<n;j++){
      const a=TAU*j/n;
      for(const r of [.61,1]){
        const x=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.52)*r*w*.5;
        const z=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.52)*r*d*.5;
        this.vertex(f,[x,0,z],0x2d1f1b,r===1?0:opacity*.72);
      }
    }
    for(let j=0;j<n;j++){
      const p=i+1+j*2,q=i+1+(j+1)%n*2;
      this.tris.push(i,q,p);this.strip(q,q+1,p+1,p);
    }
  }
  finish(){
    if(!this.pos.length)return;
    const pool=surfaces(this.k),g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,this.surface==='penumbra'?4:3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    if(this.wind.length)g.setAttribute('flutter',new T.Float32BufferAttribute(this.wind,1));
    g.setIndex(this.tris);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,pool[this.surface]);
    mesh.name=this.name;mesh.receiveShadow=this.surface!=='penumbra';
    const sections=this.sections;
    if(sections?.length>1&&sections[sections.length-1].last===g.index.count){
      const frustum=new T.Frustum(),pv=new T.Matrix4();
      mesh.onBeforeRender=(renderer,scene,camera)=>{
        pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
        frustum.setFromProjectionMatrix(pv);
        let first=g.index.count,last=0;
        for(const s of sections)if(frustum.intersectsBox(s.box)){
          if(s.first<first)first=s.first;
          last=s.last;
        }
        g.setDrawRange(first,Math.max(0,last-first));
      };
      // Restore the full buffer before the next shadow pass.
      mesh.onAfterRender=()=>g.setDrawRange(0,Infinity);
    }
    mesh.castShadow=this.cast&&!this.k.low;
    const lod=new T.LOD();lod.name=this.name;lod.position.set(this.x,0,this.z);
    lod.addLevel(mesh,0);lod.addLevel(new T.Group(),this.range,.1);
    if(this.range<100)pool.details.push([lod,this.range]);
    this.k.group.add(lod);
    this.pos=this.col=this.tris=this.uv=this.wind=null;
    return lod;
  }
}
