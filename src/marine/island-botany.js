import {prng} from './kit.js';
import {littoral} from './littoral.js';

const {cos,sin,PI}=Math;
// Folded combs, torn apart along their veins towards the trailing edge.
// Draw both LODs from the same spine so the crown does not jump on approach.
export function palmFan(m,far,head,a,reach,level,color,low){
 const dx=cos(a),dz=sin(a),curl=.115*sin(3.2*a);
 const rib=t=>{
  const arch=sin(t*PI),x=reach*t,b=reach*curl*t*t;
  const h=reach*(arch*(.28+level*.071)+t*(.615*level-.46));
  return [head[0]+x*dx-b*dz,head[1]+h,head[2]+x*dz+b*dx];
 };
 function edge(t,d){
  const w=Math.pow(Math.max(.0,sin(PI*t)),.69);
  const width=reach*.161*w*(1+.08*sin(4*a+t*22));
  const p=rib(Math.min(1,t+.147*w));
  return [p[0]-dz*d*width,p[1]-width*(.63+d*curl*2.7),p[2]+dx*d*width];
 }
 const n=low?6:11;
 for(let j=0;j<n;j++){
  const t=j/n,v=(j+1)/n;
  for(const d of [-1,1]){
   const light=(.65+.223*level+.26*t+.06*cos(j*2.6+a))*(d===1?1.18:.91);
   const p=edge(t+(j?.12/n:0),d),q=edge(v,d);
   if(j===0)m.tri(rib(t),rib(v),q,color,light);
   else if(j===n-1)m.tri(rib(t),rib(v),p,color,light);
   else{
    m.tri(rib(t),rib(v),q,color,light*.86);
    m.tri(rib(t),q,p,color,light*1.14);
   }
  }
 }
 for(let j=0;j<3;j++){
  const t=j/3,v=(j+1)/3;
  if(j===0)far.tri(head,edge(v,-1),edge(v,1),color,.76+.14*level);
  else if(j===2)far.tri(edge(t,-1),rib(1),edge(t,1),color,.89+.18*level);
  else far.quad(edge(t,-1),edge(v,-1),edge(v,1),edge(t,1),color,.83+.17*level);
 }
}

const palettes={
  lagoon:[0x449a42,0x2d9455,0x177966,0x9cbc34,0x6daa3a],
  temple:[0x287a55,0x428746,0x69a032,0x67963e,0x2f794c],
  pirates:[0x90a036,0x577d39,0x98b03a,0x6b8f34,0x5e8033],
  hearts:[0x649b45,0x317344,0x98b948,0x77ae42,0x5e8b3c]
 };
const coast=[0x368853,0x689845,0x44784a,0x81b73e,0x60a749];
export const frondColors=id=>palettes[id]||coast;

// Wind-combed hummocks live in existing detail batches. Keep shore access
// and observation marks open. A local generator never advances the map seed.
export function coastalTufts(model,island,height,low,blocked){
 const {id,x,z,rx,rz}=island;
 if(id==='volcano')return;
 const [,,rock,accent]=littoral[id],leaves=frondColors(id);
 const roll=prng(9145+Math.round(x*157+z*119));
 const n=low?13:33;
 for(let i=0;i<n;i++){
  const a=PI*2*(i+roll())/n,depth=.61+.21*roll();
  const u=x+rx*cos(a)*depth,v=z+rz*sin(a)*depth;
  if(Math.abs(x-u)<3.54||blocked?.(u,v,3.8))continue;
  const ground=height(u,v);
  if(ground<.23||ground>3.64)continue;
  const count=low?7:13;
  for(let j=0;j<count;j++){
   const phi=j*2.399,b=roll()*.51;
   const X=u+cos(phi)*b,Z=v+sin(phi)*b,Y=height(X,Z);
   if(Y<.17)continue;
   const length=.48+roll()*.68,d=phi+roll();
   const s=.168*length*sin(d),t=.168*length*cos(d);
   const tip=[X+t*4.12,Y+length*(.21+roll()*.49),Z+s*4.12];
   const p=[X+t*2.33,Y+.63*length,Z+s*2.33];
   const c=leaves[j%5];
   model.quad([X,Y-.097,Z],[p[0]+s,p[1]-.02,p[2]-t],tip,p,c,.97);
   model.quad([X,Y-.097,Z],p,tip,[p[0]-s,p[1]-.05,p[2]+t],c,.73);
   if(i%3===0&&j<2){
    for(let k=0;k<4;k++){
     const a=k*1.57,dx=.19*cos(a),dz=.19*sin(a);
     model.tri(tip,[tip[0]+dx,tip[1]+.14,tip[2]+dz],
      [tip[0]+dz*.54,tip[1]+.08,tip[2]-dx*.54],accent,1.14);
    }
   }
  }
  if(i%2===1){
   const b=[u,ground-.08,v],size=.24+roll()*.48;
   model.rod(b,[u+.08,ground+size*.24,v],size,rock,size*.66,5,true);
  }
 }
}
