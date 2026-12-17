import * as T from 'three';
import {prng} from './kit.js';
import {causticField} from './littoral.js';

const {sin,cos,PI}=Math;
const blades=[0x35b086,0x3da469,0x5ca449,0x51bd8e,0x399187];
const fans=[0xe95766,0xe52357,0xff9638,0xc55dd2];

// Reserve a clear swimming channel around each real diving marker. Fan
// colonies, swaying eelgrass and tube sponges share the existing reef batch.
export function reefGarden(e){
 const {ctx,p,under:m,low,kelp,diveSpots}=e;
 const rng=prng(p.seed+940);
 function grass(x,y,z,scale){
  const first=m.vertexCount;
  for(let i=0;i<5;i++){
   const a=PI*2*i/5,r=scale*(.44+rng()*.49),h=scale*(.72+.34*rng());
   const P=(f,d)=>{
    const w=scale*(.016+.088*sin(f*PI))*d;
    const k=r*(.05+f*f*.61+.107*sin(PI*f*1.7));
    return [x+k*cos(a)-w*sin(a),y-.132+f*h,z+k*sin(a)+w*cos(a)];
   };
   const n=low?2:4;
   for(let j=0;j<n;j++){
    const u=j/n,v=(j+1)/n;
    m.quad(P(u,-1),P(u,1),P(v,1),P(v,-1),blades[i],.52+.71*v);
   }
  }
  if(!low)kelp.push([first,m.vertexCount,y,scale]);
 }
 function gorgonia(x,y,z,scale,color){
  const a=PI*2*rng(),c=cos(a),s=sin(a);
  const P=(u,v)=>[x+scale*(u*c+.068*sin(v*6)),y+v*scale,z+scale*(u*s-.13*v)];
  const n=low?4:7;
  m.rod(P(0,-.16),P(0,.35),scale*.093,color,.059*scale,5,false);
  for(let j=0;j<n;j++){
   const t=j/(n-1)-.5,u=t*1.48;
   const h=.68+.41*cos(t*PI)+.17*rng();
   const fork=P(u*.75,h*.75);
   m.rod(P(.0,.28),fork,scale*.048,color,.032*scale,4,false);
   for(const side of [-1,1]){
    const tip=P(u+side*.062,h-.154*rng());
    m.rod(fork,tip,.031*scale,side>0?color:0xff9a62,scale*.018,4,false);
   }
  }
 }
 function sponges(x,y,z,r){
  for(let j=0;j<4;j++){
   const a=j*2.39,b=[x+r*.143*cos(a),y-.142,z+r*.143*sin(a)];
   const q=[x+r*.265*cos(a),y+r*(.29+.44*rng()),z+r*.265*sin(a)];
   const tip=[q[0],q[1]+r*.056,q[2]];
   m.rod(b,q,r*.079,j%2?0xa64c8c:0xed7659,r*.129,5,false);
   m.rod(q,tip,r*.135,j%2?0xed8bbc:0xffc054,r*.119,5,false);
   m.rod(q,tip,r*.078,0x6a2f5e,r*.079,5,true);
  }
 }
 for(const [x,z] of diveSpots){
  if(ctx.height(x,z)>-1.42)continue;
  const vault=e.cave?.submerged&&Math.hypot(x-e.cave.x,z-e.cave.z)<1;
  const count=low?6:11;
  for(let i=0;i<count;i++){
   const a=i*PI*2/count+.39*rng(),r=3.26+2.86*rng();
   const u=vault?x+.74+3.46*rng():x+r*cos(a);
   const v=vault?z+(i%2?1:-1)*(1.65+.37*rng()):z+r*sin(a);
   const y=ctx.height(u,v);
   if(y> -1.86)continue;
   const size=Math.min(.91+.76*rng(),-y*.65)*(vault?.69:1);
   if(i%3===0)sponges(u,y,v,size);
   else gorgonia(u,y,v,size,fans[i%4]);
   grass(u-.39,ctx.height(u-.39,v-.48),v-.48,size*1.09);
  }
 }
}

export function reefFinish(mesh,kelp,low){
 const reefClock={value:0},reefDetail={value:low?.26:1};
 if(!low){
  const g=mesh.geometry,pos=g.attributes.position,w=new Uint8Array(pos.count);
  for(const [start,end,base,height] of kelp){
   for(let i=start;i<end;i++)w[i]=Math.round(255*T.MathUtils.clamp((pos.getY(i)-base)/height,0,1));
  }
  g.setAttribute('reefSway',new T.BufferAttribute(w,1,true));
  g.boundingSphere.radius+=.23;
 }
 const mat=mesh.material;
 mat.onBeforeCompile=shader=>{
  shader.uniforms.reefClock=reefClock;
  shader.uniforms.reefDetail=reefDetail;
  const pars='uniform float reefClock,reefDetail;varying vec3 vReef;\n';
  const drift=low?'':`
    if(reefSway>.001){
     float ripple=sin(position.x*.69+position.z*.28+reefClock*1.32);
     transformed.xz+=reefSway*reefDetail*ripple*vec2(.182,.073);
    }`;
  shader.vertexShader=pars+(low?'':'attribute float reefSway;\n')+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
    ${drift}
    vReef=transformed;`);
  shader.fragmentShader=pars+causticField+shader.fragmentShader.replace(
   '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec2 p=vReef.xz-vReef.y*vec2(.045,-.13);
    float lace=refractedLace(p,reefClock,reefDetail);
    float depth=smoothstep(.35,8.75,-vReef.y);
    diffuseColor.rgb*=vec3(1.,1.-.093*depth,1.)*(1.+lace*.72);
    totalEmissiveRadiance+=diffuseColor.rgb*(.106+.075*lace);`);
 };
 mat.customProgramCacheKey=()=>low?'reef-still':'reef-sway';
 return (seconds,quality)=>{
  reefClock.value=seconds;
  reefDetail.value=low?.26:quality;
 };
}
