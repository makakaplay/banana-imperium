// Original cut-stone, shell, leaf and rigging meshes. Geometry is built only
// after a craft/player approaches an island. One dry batch and one reef batch.
import {Model,prng} from './marine/kit.js';
import {coastalTufts,frondColors,palmFan} from './marine/island-botany.js';
import {reefGarden} from './marine/reef-garden.js';
import * as T from 'three';
const {sin,cos,PI,abs,hypot,max,min}=Math,TWO=2*PI;
const amber=0xe6b956,teak=0x9b5931,wood=0x663b25,cord=0xc6a06b,cream=0xffedc4,teal=0x238e89,jade=0x5caea3;
const stone=[0x88826b,0x56655f,0x90896c,0x786952],basalt=[0x3c364d,0x65525b,0x554455,0x393b4e],leaves=[0x3a9d54,0x217456,0x9abb45,0x5f9735];
function shell(m,x,y,z,w,h,d,c,n=8,segments=4,dist=.05,seed=0){
 const point=(i,j)=>{
  const t=i/segments, b=(t-.5)*PI,a=j/n*TWO+.24*t+seed;
  const r=cos(b)*(1+dist*(sin(a*3+seed+i*.39)+cos(a*5+i*.84)));
  return [x+w*r*cos(a),y+h*sin(b),z+d*r*sin(a)];
 };
 for(let i=0;i<segments;i++)for(let j=0;j<n;j++){
  const a=point(i,j),b=point(i+1,j),v=point(i+1,j+1),f=point(i,j+1);
  const k=.70+.32*i/segments+.09*cos(j*2.9+seed);
  if(i<segments-1)m.tri(a,b,v,c,k);
  if(i)m.tri(a,v,f,c,k+.045);
 }
}
function rock(m,x,y,z,w,h,d,c,n=7){
 const seed=x*.864+z*.74;
 const ring=(i,j)=>{
  const t=i*.25,a=j/n*TWO+t*.34,r=[.69,.99,.94,.78,.39][i]*(1+.124*sin(3*a+seed)+.04*cos(i*2+a*3));
  return [x+cos(a)*r*w+w*t*.12,y+h*(t-.19+.052*sin(2*a+seed+t)),z+sin(a)*d*r];
 };
 for(let i=0;i<4;i++)for(let j=0;j<n;j++){
  const a=ring(i,j),b=ring(i+1,j),q=ring(i+1,j+1),f=ring(i,j+1);
  m.quad(a,b,q,f,c,.69+.078*i+.13*sin(j+seed));
  if(i===3)m.tri(b,[x+.06*w,y+h*.922,z],q,c,1.14);
 }
}
function spray(m,x,y,z,s,c=leaves){
 for(let j=0;j<7;j++){
  const a=j*2.399+x*.02,r=s*(.76+.18*sin(j*6.2+z)),v=s*(.4+.23*cos(j*1.6));
  const p=[x,y-.068,z],q=[x+cos(a)*r,y+v,z+sin(a)*r],b=[x+cos(a)*r*.62,y+.54*s,z+sin(a)*r*.62];
  for(const d of [-1,1]){
   const edge=[b[0]+sin(a)*r*.21*d,b[1]-.14*s,b[2]-cos(a)*r*.21*d];
   m.tri(p,b,edge,c[j%c.length],d===1?.79:1);
   m.tri(b,edge,q,c[j%c.length],d===1?.94:1.13);
  }
 }
}
function garland(m,g,x,y,z,s=.64){
 const stem=[x,y+s*.5,z];
 m.rod([x,y+s*1.1,z],stem,.021,wood,.025,5);
 m.rod(stem,[x,y+s*.40,z],.05*s,amber,.27*s,7);
 m.rod([x,y,z],[x,y+s*.09,z],.19*s,wood,.22*s,7);
 g.rod([x,y+s*.08,z],[x,y+s*.41,z],.187*s,0xffcb71,.17*s,7);
 for(let i=0;i<4;i++)m.rod([x+s*.186*cos(i*PI*.5),y,z+s*.186*sin(i*PI*.5)],[x+s*.18*cos(i*PI*.5),y+s*.42,z+s*.18*sin(i*PI*.5)],.013,wood,.015,4,false);
}
function pennant(m,x,y,z,width,height,colour,a=0){
 const P=(u,v)=>[x+width*u*cos(a)+.11*sin(v*4+u*3),y-v*height-.09*sin(u*PI),z+width*u*sin(a)+.23*sin(u*4.3+v*.78)];
 for(let i=0;i<5;i++){
  const u=i*.2,v=u+.2;
  m.quad(P(u,0),P(v,0),P(v,.85),P(u,.85),colour,.88+.13*cos(i));
  m.tri(P(u,.85),P(v,.85),P((u+v)/2,1.05),amber);
 }
}
function forest(e){
 const {ctx,p,m,detail,low,coll,blocked,figure}=e;
 const flower=p.id==='hearts',rng=prng(p.seed+818);
 const src=new Model(),far=new Model(),transforms=[];
 if(flower){
  for(let i=0;i<6;i++){
   const a=i*2.39997,r=1.13+.48*cos(i),w=1.72+.38*sin(i*7),h=5.1+.63*sin(a*3+1),x=cos(a)*r,z=sin(a)*r;
   const shade=[0xfaa198,0xffb7af,0xe56882,0xffe6d2,0xf4829b,0xffb79d][i];
   src.rod([.13,2.1,0],[x*.75,3.8,z*.75],.14,wood,.105,6);
   src.rod([x*.75,3.8,z*.75],[x,h,z],.11,teak,.048,5);
   shell(src,x,h,z,w,1.2,w*.91,shade,8,4,.074,i);
   for(let j=0;j<6;j++){
    const phi=j*2.4+i;
    shell(src,x+w*.82*cos(phi),h+.46*sin(phi*3.1),z+w*.75*sin(phi),.54,.48,.52,shade,5,3,.12,i);
   }
   shell(far,x,h,z,w,1.31,w*.91,shade,6,3,.07,i);
  }
 }else{
  const colors=frondColors(p.id);
  for(let i=0;i<11;i++){
   const a=i*2.39996,r=3.12+.78*sin(i*1.8);
   palmFan(src,far,[.46,6.1,0],a,r,i/11,colors[i%5],low);
  }
  for(const a of [1,3.1,5.2])shell(src,.43+.28*cos(a),5.78,.24*sin(a),.18,.24,.18,0x87602e,6,3);
 }
 const n=p.id==='temple'?21:flower?22:p.id==='lagoon'?29:15;
 const anchors=[];
 for(let i=0;i<n*3&&transforms.length<n;i++){
  const a=rng()*TWO,f=.40+rng()*.446,x=p.x+p.rx*cos(a)*f,z=p.z+p.rz*sin(a)*f,h=ctx.height(x,z);
  if(h<.50||blocked(x,z,3.26)||anchors.some(([u,v])=>hypot(x-u,z-v)<4.4))continue;
  if(e.cave&&hypot(x-e.cave.x,z-e.cave.z)<7)continue;
  if(flower&&(abs(x-2)<8&&abs(z-158)<8||abs(x+3)<8&&abs(z-167)<8||abs(x-23)<9&&abs(z-171)<5))continue;
  if(p.id==='pirates'&&abs(x-p.x)<14.5&&z<p.z)continue;
  if(p.id==='temple'&&abs(x-p.x)<12&&abs(z-p.z)<15)continue;
  const s=.62+rng()*.8,phi=rng()*TWO;
  anchors.push([x,z]);transforms.push(new T.Matrix4().makeRotationY(phi).scale(new T.Vector3(s,s,s)).setPosition(x,h,z));
  const trunk=t=>{
   const bend=.46*t*t+.36*sin(t*PI);
   return [x+cos(phi)*bend*s,h+t*(flower?4.5:6.11)*s,z-sin(phi)*bend*s];
  };
  for(let k=0;k<6;k++){
   const v=k/6;
   m.rod(trunk(v-.018),trunk(v+1/6),(.27-.12*v)*s,k%2?0x8e572b:0x815430,(.25-.125*v)*s,6,false);
   if(k<5)detail.rod(trunk(v+.125),trunk(v+.15),(.275-.118*v)*s,0xb98551,(.25-.119*v)*s,6,false);
  }
  coll(x,z,.238*s,s*(flower?3.5:5.74),true);
  spray(detail,x,h,z,s*.96,frondColors(p.id));
 }
 for(const [model,near,distant] of [[src,0,low?48:82],[far,low?48:82,180]]){
  const mesh=model.mesh('Leaf template');
  const g=new T.InstancedMesh(mesh.geometry,mesh.material,transforms.length);
  g.name=(flower?'Сакуры':'Пальмовая роща')+(near?' · силуэт':' · кроны');
  transforms.forEach((v,i)=>g.setMatrixAt(i,v));
  g.computeBoundingSphere();g.castShadow=!low&&!near;g.receiveShadow=true;figure(g,near,distant);
 }
}
function cavePortal(e,x,z,face,y=0,key=''){
 const {ctx,m,glow,gate,slab}=e,a=face*PI/2,c=cos(a),s=sin(a);
 const b=new Model();
 const pos=(u,h,v)=>[x+c*u+s*v,y+h,z-s*u+c*v];
 if(key){
  for(let k=-4;k<=4;k++){
   const p=pos(k*.39,0,0);
   b.rod(p,pos(k*.39,3.07,0),.064,0x835338,.067,7);
   for(const h of [.46,2.41])b.box(...pos(k*.39,h,.09),.13,.13,.073,amber,a);
  }
  for(const h of [.42,1.42,2.44,2.81])b.box(...pos(0,h,0),3.88,.153,.17,0x754634,a);
  b.rod(pos(0,1.42,.09),pos(0,1.42,.19),.418,amber,.38,8);
  b.rod(pos(0,1.42,.2),pos(0,1.42,.23),.24,teal,.22,6);
  const block=slab(x,z,abs(c)>0.5?3.92:.32,abs(c)>0.5?.32:3.92,y-.48,3.82);
  gate(key,b.mesh('Подъёмная решётка · '+key),block);
 }
 for(const side of [-1,1]){
  const X=side*2.02;
  m.box(...pos(X,1.28,0),.43,3.84,.58,0x777566,a);
  for(const h of [.1,2.82])m.box(...pos(X,h,0),.68,.22,.77,0xc0ad81,a);
  if(key!=='cache')garland(m,glow,...pos(X,1.8,.47),.78);
 }
 for(const [h,w,d,co] of [[3.06,4.76,.42,0x7d7159],[3.32,5.02,.16,0xba9463],[3.52,5.29,.21,0x948164]])
  m.box(...pos(0,h,0),w,d,.88,co,a);
}
function cavern(e){
 const {ctx,p,m,under,glow,detail,cave,slab,coll}=e;
 const {x,z,face,submerged}=cave;
 const a=face*PI*.5,c=cos(a),s=sin(a),ground=ctx.height(x,z);
 const arch=p.id==='rome'||p.id==='temple';
 const lava=p.id==='volcano',key={temple:'relic',volcano:'obsidian',hearts:'gem',pirates:'cache'}[p.id];
 const pos=(u,h,v)=>[x+c*u+s*v,ground+h,z-s*u+c*v];
 const material=lava?basalt:stone,batch=submerged?under:m,door=pos(0,0,3.54);
 const H=submerged?3.9:max(ground+4.4,ctx.height(door[0],door[2])+3.9)-ground;
 const at=(u,v)=>{const [i,,j]=pos(u,0,v);return ctx.height(i,j);};
 const ceiling=new Model();
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   const u=side*3.13,v=j*1.63-3.1,q=pos(u,0,v),h=at(u,v);
   if(arch){
    m.box(...pos(u,1.25,v),1.1,H+2.3,1.61,material[j%4],a);
    for(let i=0;i<5;i++)m.box(...pos(u-.54*side,.59*i+.47,v),.13,.53,1.56,material[(i+j+2)%4],a);
    if(j%2===0){m.rod(pos(side*2.56,-.11,v),pos(side*2.56,H-.2,v),.264,0xb0a18a,.193,9);m.box(...pos(side*2.56,3.4,v),.64,.36,.63,0xa48f68,a);}
   }else{
    rock(batch,q[0],min(ground,h)-.18,q[2],1.27,H*1.42+max(0,ground-h),1.25,material[(j+1)%4]);
    if(!submerged&&!lava)spray(detail,...pos(u,H*1.05,v),1.32);
   }
   if(!submerged)coll(q[0],q[2],arch?.88:1.04,H+3.1);
  }
  for(const v of [-2,1.59]){
   const co=lava?0xff7a37:submerged?0x83ffdd:0xffdf8b;
   for(let j=0;j<3;j++){
    const u=side*(1.93+.37*cos(j));
    const b=pos(u,0,v+j*.24);
    const y=at(u,v+j*.24);
    glow.rod([b[0],y-.02,b[2]],[b[0]+.064,y+.38+.51*sin(j+.2),b[2]-.16],.155,co,.023,5);
   }
  }
 }
 if(arch){
  for(let j=0;j<9;j++){
   const a0=j/9*PI,a1=(j+1)/9*PI,P=(b,t)=>pos(3.21*cos(b),H-.61+sin(b)*1.46,t);
   ceiling.quad(P(a0,-4),P(a1,-4),P(a1,4.24),P(a0,4.24),material[j%4]);
   for(const v of [-3.35,.2,3.51])ceiling.rod(P(a0,v),P(a1,v),.16,0xbaaa81,.16,7);
  }
  for(let j=0;j<6;j++){
   for(let i=0;i<4;i++)m.box(...pos((i-1.5)*1.5,j*.72,-3.54),1.47,.7,.62,material[(i+j)%4],a);
  }
  // Copper and jade keys sit flush on the two masonry ribs.
  for(const sign of [-1,1])for(let i=0;i<8;i++){
   const b=(.115+i*.111)*PI;
   const P=(d,r)=>pos(r*cos(b+d),H-.61+sin(b+d)*(1.46+r-3.14),sign<0?-3.51:3.71);
   ceiling.quad(P(-.049,3.14),P(0,3.32),P(.049,3.14),P(0,2.95),i%2===0?amber:teal);
  }
  const b=pos(0,0,-3.54);slab(b[0],b[2],6.1,.78,ground-.3,H+1);
  // A second Roman storey forms a roof over the walk-in hypogeum.
  if(p.id==='rome'){
   for(let i=-1;i<=1;i++)for(let j of [-1,1]){
    const f=pos(3*i,H+1.36,j*3.55);
    ceiling.rod(f,[f[0],f[1]+2.7,f[2]],.266,0xe3c69d,.2,10);
   }
   ceiling.box(...pos(0,H+1.36,0),7.6,.33,8.3,0xe8c99e,a);
   ceiling.box(...pos(0,H+4.11,0),7.8,.26,8.6,0xc0ad8e,a);
   for(const side of [-1,1])ceiling.quad(pos(0,H+5.73,-4.6),pos(0,H+5.73,4.6),pos(side*4.44,H+4.22,4.6),pos(side*4.44,H+4.22,-4.6),0xac5136);
  }
 }else{
  for(const v of [-2.4,-.23,1.92]){
   const q=pos(0,H+.05,v);rock(ceiling,...q,abs(c)>.5?4.7:2.4,2.4,abs(c)>.5?2.4:4.7,material[v>0?1:2]);
  }
  for(let j=-1;j<2;j++){
   const q=pos(j*2.08,0,-3.11);
   rock(batch,...q,1.63,H*1.5,1.61,material[(j+2)%4]);
   if(!submerged)coll(q[0],q[2],1.3,H+2);
  }
 }
 if(!arch){
  // Crystals hang from the same hideable roof, never over the path.
  // Lower mineral seams remain visible with a camera inside the grotto.
  const mineral=lava?0xdb582b:submerged?0x75dfc5:p.id==='hearts'?0xeb8d9c:0x539f73;
  for(const d of [-1,1]){
   for(let j=0;j<11;j++){
    const u=d*(1.55+.58*cos(j*.76)),v=-2.56+j*.59;
    const h=H-.54-.76*(.55+.45*sin(j*2.3+d));
    ceiling.rod(pos(u,H+.74,v),pos(u+.084*d,h,v-.09),.18+.064*sin(j),j%3===0?mineral:material[j%4],.012,5,false);
   }
   for(let j=0;j<9;j++){
    const v=-1.87+j*.66,u=d*(2.03+.09*sin(j*2.56));
    const h=.14+.76*(.5+.5*cos(j*2.6+d));
    const y=at(u,v)-ground;
    const base=pos(u,y-.11,v),tip=pos(u-.22*d,y+h,v-.07);
    batch.rod(base,tip,.11,j%2===0?mineral:material[2],.024,5,false);
   }
  }
 }
 const top=ceiling.mesh('Свод · '+p.id);
 // Keep a low third-person camera clear under the vault while leaving the
 // roof visible to anyone approaching it from outside.
 e.animate(top,(mesh,t,w,px,pz)=>{mesh.visible=abs((px-x)*c-(pz-z)*s)>3.84||abs((px-x)*s+(pz-z)*c)>4.47;},135);
 if(!submerged){
  cavePortal(e,door[0],door[2],face,at(0,3.54),key);
  for(const d of [-1,1]){
   const q=pos(d*2.16,0,3.5);
   coll(q[0],q[2],.42,5);
  }
 }
}
function mat(e,x,z){
 const {ctx,m}=e;
 for(let i=0;i<15;i++){
  const u=x+(i-7)*.185;
  const P=(d,v)=>[u+d,ctx.height(u+d,z+v)+.089,z+v];
  m.quad(P(-.093,-1.03),P(-.093,1.03),P(.093,1.03),P(.093,-1.03),i%3===0?cream:i%3===1?0xae514d:0xc96254);
 }
}
function temple(e){
 const {m,ctx,slab,coll,detail,glow}=e,x=-104,z=-164,y=ctx.height(x,z);
 function statue(x,z,s){
  const y=ctx.height(x,z),p=(u,h,v)=>[x+u*s,y+h*s,z+v*s];
  const base=(h,w,c)=>m.box(...p(0,h,0),w*s,.36*s,w*s,c);
  base(.1,2.14,stone[0]);base(.43,1.83,0x978762);base(.66,1.65,stone[2]);
  for(const d of [-1,1]){
   shell(m,...p(d*.68,2.72,-.06),s*.32,s*.37,s*.22,0x99805b);
   m.rod(p(d*.47,2,.02),p(d*.68,1.12,.43),s*.23,stone[0],s*.185,8);
   shell(m,...p(d*.43,1.1,.34),s*.34,s*.4,s*.42,0x796c52);
  }
  shell(m,...p(0,1.74,0),s*.67,s*.89,s*.55,0x797662);
  shell(m,...p(0,2.78,0),s*.78,s*.71,s*.6,stone[2]);
  shell(m,...p(0,2.56,.424),s*.51,s*.35,s*.36,0xbdaa83);
  for(const d of [-1,1]){shell(m,...p(d*.265,2.91,.54),s*.145,s*.093,s*.073,0x2b3132,7,3);shell(glow,...p(d*.265,2.93,.612),s*.059,s*.035,s*.019,0x7adac3,5,3);}
  m.rod(p(0,3.24,0),p(0,3.41,0),s*.55,amber,s*.54,10);
  for(const i of [-1,0,1])m.rod(p(i*.28,3.293,.33),p(i*.31,3.66+(i?0:.18),.31),s*.15,amber,.014,5);
  coll(x,z,s*.98,s*3.72);
 }
 for(const s of [-1,1]){
  statue(x+s*4.36,z+5.9,1.17);
  for(let j=0;j<5;j++){
   const u=x+s*5.22,v=z+3.5-j*3.06,h=ctx.height(u,v);
   m.box(u,h+.15,v,1.56,.48,1.53,stone[1]);
   for(let k=0;k<6;k++)m.rod([u,h+.39+k*.785,v],[u,h+1.15+k*.785,v],.549-.029*k,stone[(j+k)%4],.533-.029*k,9);
   m.box(u,h+5.1,v,1.55,.47,1.55,0xb2a47e);
   coll(u,v,.6,5.48,true);
   const v1=v+.66;
   for(let i=0;i<4;i++){
    const w=2.55*s+x+s*.29*i;
    const k=ctx.height(w,v1);
    detail.box(w,k+.091,v1,.223,.118,.41,i%2?jade:amber);
   }
  }
  for(const j of [1,2,3]){
   const q=x+s*(j*.92+1.94);
   m.box(q,y+2.36,z+4.15,.88,5.46,.86,stone[j%4]);slab(q,z+4.15,.88,.86,y-.4,5.65);
   m.box(q,y+5.32,z+4.15,1.06,.53,1.07,0xa19674);
  }
  for(let i=0;i<4;i++){
   const q=x+s*(8.1+i*2.66),v=z-5.8-.51*i,h=ctx.height(q,v);
   for(let j=0;j<4-i;j++)m.box(q,h+.396+j*.83,v,2.6,.796,1.17,stone[(i+j)%4]);
   coll(q,v,1.06,.84*(4-i),true);spray(detail,q,h+.79*(4-i),v,1.15);
  }
 }
 cavePortal(e,x,z+4.15,0,y,'seal');
 for(let i=0;i<4;i++)m.box(x,y+5.67+i*.42,z+4.15,12.76-2.67*i,.411,1.96,stone[(i+2)%4]);
 for(let i=-8;i<=8;i++)m.box(x+i*.65,y+5.61,z+5.143,.31,.23,.123,i%3===0?amber:jade);
 for(let i of [-1,1])pennant(m,x+5.36*i,y+4.9,z+4.72,-1.46*i,2.6,teal);
}
function volcano(e){
 const {m,ctx,detail,glow,coll}=e,cx=16,cz=-181;
 const P=(a,r,dy)=>e.point(cx+cos(a)*r,cz+sin(a)*r,dy);
 const at=(a,r,d)=>P(a+sin(r*.45)*.13+d/r,r,.086);
 for(const a of [-1.22,-.28,2.66]){
  for(let j=0;j<47;j++){
   const r=3.24+j*.52,w=.731+.254*cos(r*.82),b=r+.52;
   for(const side of [-1,1]){
    glow.quad(at(a,r,side*w),at(a,b,side*w),at(a,b,0),at(a,r,0),side===1?0xff6a20:0xffae33);
    m.quad(at(a,r,side*(w+.38)),at(a,b,side*(w+.38)),at(a,b,side*w),at(a,r,side*w),0x6a231f);
   }
  }
 }
 for(let i=0;i<18;i++){
  const a=i/18*TWO;
  if(sin(a)>.28&&cos(a)>.15||sin(a)<-.54&&cos(a)<-.23)continue;
  const q=P(a,3.46+.47*sin(3*a),0);
  rock(m,...q,.74,.94+.78*cos(a*3.06),.71,basalt[i%4]);
 }
 // Exposed scoria below the hiking loop catches a few cooling seams.
 // All fragments sit low on existing ground; the checkpoint lane stays dry.
 const rubble=prng(13298);
 for(const a of [.39,.94,1.77,2.34]){
  const n=e.low?8:15;
  for(let i=0;i<n;i++){
   const r=19.4+11*i/n,w=.035+.341*rubble(),b=r+11/n;
   const crack=(j,s)=>at(a,r+11*j/n,.38*sin(2.07*(i+j)+a*8)+s*w);
   const left=crack(0,-1),right=crack(0,1),tip=crack(1,.54);
   glow.quad(left,right,tip,crack(1,-.54),i%4?0xc44a21:0xff8927,.71);
   if(i%4===2)glow.tri(right,tip,at(a,b+.38,1.42),0xed6237,.69);
   const v=at(a,r,(i%2?1:-1)*(.5+1.36*rubble()));
   const size=.21+.63*rubble();
   if(v[1]>.61&&!e.blocked(v[0],v[2],2.96)){
    rock(detail,v[0],v[1]-.18,v[2],size,Math.min(.6,size),size*.69,basalt[i%4],5);
   }
  }
 }
 // A staked hiking track follows the six actual timed checkpoints.
 const track=[[3,-173],[8,-165],[19,-165],[29,-173],[24,-182],[16,-181]];
 for(let i=1;i<track.length;i++){
  const [u,v]=track[i-1],[X,Z]=track[i],n=Math.ceil(hypot(X-u,Z-v)/1.21),tan=Math.atan2(Z-v,X-u);
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,x=u+(X-u)*t,z=v+(Z-v)*t;
   for(const d of [-1,1]){
    const Q=e.point(x-sin(tan)*1.41*d,z+cos(tan)*1.41*d,.035);
    detail.box(...Q,.37,.11,.21,j%2?0xa99274:0x9f846e,-tan);
   }
   if(j===0){
    const q=e.point(x-sin(tan)*1.91,z+cos(tan)*1.91,0);
    m.rod(q,[q[0],q[1]+1.9,q[2]],.064,wood,.052,6);
    pennant(m,q[0],q[1]+1.84,q[2],.92,.56,0xda5436,-tan);
   }
  }
 }
 for(let i=0;i<25;i++){
  const a=3.08+i*.124,r=21+3.7*sin(i*3.2),q=P(a,r,-.12);
  if(e.blocked(q[0],q[2],4.6))continue;
  const h=2.3+3.8*(.5+.5*cos(i*2.14));
  rock(m,...q,1.3,h,1.23,basalt[i%4]);coll(q[0],q[2],.96,h*.82,true);
 }
 const spring=[-4,-170],Y=ctx.height(...spring)+.17;
 for(let j=0;j<29;j++){
  const a=j*TWO/29,b=(j+1)*TWO/29,Q=t=>[spring[0]+2.71*cos(t),Y,spring[1]+1.64*sin(t)];
  glow.tri([spring[0],Y,spring[1]],Q(a),Q(b),0x459fa3,.81+.09*cos(j));
  const q=Q(a);rock(m,q[0],min(Y,ctx.height(q[0],q[2])),q[2],.34,.53,.42,basalt[j%4],5);
 }
}
function waterFeature(e,x,z,h){
 const {m,glow,detail,ctx,coll}=e,y=ctx.height(x,z);
 for(const d of [-1,1])for(let i=0;i<4;i++){
  const u=x+d*(2.88+i*.92),v=z+sin(i)*1.6,j=ctx.height(u,v);
  const height=h*(1.3-.13*i)+1;
  rock(m,u,j-.62,v,1.66,height,2.1,stone[i]);coll(u,v,1.23,height*.75,true);
  spray(detail,u,j+height*.83,v,1.4);
 }
 rock(m,x,y-.76,z-1.42,3.8,h+2.56,2.2,0x59645f);coll(x,z-1.42,2.53,h+1.6,true);
 const film=new Model();
 for(let i=0;i<12;i++){
  const u=x+(i-5.5)*.291;
  const P=(d,t)=>[u+d+.056*sin(t*8+i),y+h*(1-t*t)-1.21*t,z+.46+2.83*t];
  for(let j=0;j<10;j++)film.quad(P(-.156,j/10),P(.156,j/10),P(.156,(j+1)/10),P(-.156,(j+1)/10),[0x8dd6d5,0xa9dacc,0x47b0b9,0x65cacf][i%4],.88+.12*sin(j*6.37+i));
 }
 const W=film.mesh('Завеса водопада');W.castShadow=false;
 e.animate(W,(f,t)=>{f.position.z=.087*sin(3.2*t);f.position.x=.052*cos(2*t);},92);
 const mist=new Model();
 for(let i=0;i<18;i++){
  const u=x+2.15*sin(i*2.39),v=z+3.46+.63*cos(i*2.39);
  shell(mist,u,ctx.height(u,v)+.163,v,.46,.31,.48,0xb6ece2,6,3);
 }
 const foam=mist.mesh('Пена у основания');foam.castShadow=false;
 e.animate(foam,(f,t)=>f.position.y=.12*sin(t*5.36),72);
}
function bridge(e,x,z,span,y,across=0){
 const {m,ctx,glow}=e;
 const P=(u,d,h=0)=>[x+u,y+.08*cos(u*.6)+h,z+d];
 const n=Math.floor(span/.49);
 for(let i=0;i<n;i++){
  const t=(i+.5)/n,u=(t-.5)*span,Q=P(u,0);
  m.box(...Q,span/n-.032,.155,1.94,i%2?teak:0xc0864b);
  ctx.deck(Q[0],Q[2],Q[1]+.077,span/n*.501,.97);
 }
 for(const s of [-1,1])for(let j=0;j<=4;j++){
  const u=(j/4-.5)*span,q=P(u,.91*s);
  m.rod(P(u,.91*s,-.63),P(u,.91*s,1.12),.071,wood,.063,6);
  if(j<4)m.rope(P(u,.91*s,.87),P(u+span/4,.91*s,.87),.038,cord,.17,6);
  if(j===0||j===4)garland(m,glow,q[0],q[1]+1.02,q[2],.54);
 }
}
function treeRoute(e){
 const {ctx,m,coll,slab,glow}=e,x=-3,z=167,y=ctx.height(x,z);
 const top=y+4.4;
 const base=[x,y-.46,z];
 m.rod(base,[x,top+.87,z],.49,wood,.345,10);coll(x,z,.452,5.12,true);
 for(let j=0;j<11;j++){
  m.rod([x-.25,y+j*.407,z+.45],[x+.25,y+j*.407,z+.45],.048,j%3===0?amber:cord,.048,6);
 }
 for(let i=0;i<7;i++){
  const a=i*2.39997,r=1.89+.672*sin(i*2.11),u=x+cos(a)*r,v=z+sin(a)*r,h=top+2.61+.62*sin(i);
  m.rod([x,top+.5,z],[u,h,v],.195,wood,.079,6);
  shell(m,u,h,v,1.81,1.03,1.5,i%2?0xdd7e89:0xf8b5a3,7,4,.09,i);
 }
 const platforms=[[x,z+2.56,3.25,2.29],[-7.31,z+2.56,2.61,2.13],[-11.14,z+2.56,2.46,2.42]];
 for(const [u,v,w,d] of platforms){
  for(let i=0;i<8;i++)m.box(u,top-.084,v+(i-3.5)*d/8,w,.168,d/8-.015,i%2?teak:0xc89862);
  slab(u,v,w,d,top-.168,.168);
  m.rod([u,ctx.height(u,v)-.24,v],[u,top-.1,v],.146,wood,.149,6);
  m.rod([u,top-1.78,v],[u-w*.39,top-.12,v],.083,wood,.075,6);
  m.rod([u,top-1.78,v],[u+w*.39,top-.12,v],.083,wood,.075,6);
  garland(m,glow,u,top+.69,v+1.12,.96);
 }
 const u=-11.14,v=z+3.79,bottom=ctx.height(u,v+5.52),rise=top-bottom;
 for(let i=0;i<19;i++){
  const q=v+i*.31,h=top-rise*(i+1)/19;
  m.box(u,h-.065,q,1.54,.13,.32,i%3?teak:0xc98644);
  ctx.deck(u,q,h,.777,.158);
 }
}
function hearts(e){
 const {m,ctx,glow,detail}=e;
 waterFeature(e,2,158,5.26);
 mat(e,4,177);treeRoute(e);
 const y=max(ctx.height(18,171),ctx.height(28,171))+.16;
 bridge(e,23,171,10.22,y);
 const swing=(x,z,d)=>{
  const y=ctx.height(x,z);
  for(const s of [-1,1]){
   const u=x+s*1.67;
   for(const a of [-1,1])m.rod([u,y-.3,z+a*.98],[u,y+3.28,z],.12,wood,.087,6);
   garland(m,glow,u,y+2.63,z+.21);
  }
  m.rod([x-2,y+3.28,z],[x+2,y+3.28,z],.127,teak,.14,7);
  const chair=new Model();
  for(const s of [-1,1]){
   chair.rope([s*.986,0,0],[s*.88,-2.36,0],.033,cord,.02,3);
   if(d)chair.rope([s*1.61,-1.62,0],[s*1.21,-2.08,0],.043,cord,.11);
  }
  if(d){
   const Q=(u,v)=>[u,(-2.51+.297*u*u+.148*v*v),v];
   for(let j=0;j<14;j++){
    const u=j*.17-1.19;
    chair.quad(Q(u,-.52),Q(u,.52),Q(u+.17,.52),Q(u+.17,-.52),j%3===0?cream:0x42a6a4);
   }
  }else for(const i of [-1,0,1])chair.box(0,-2.41,.181*i,1.966,.10,.176,i?teak:cream);
  const mesh=chair.mesh(d?'Подвесной гамак':'Качели');mesh.position.set(x,y+3.28,z);
  e.animate(mesh,(q,t,w)=>q.rotation.x=.06*sin(t*1.3+x)*(.7+w),65);
 };
 swing(-3,179,false);swing(11,184,true);
 const start=[1,176],end=[25,181],h=4.21;
 for(const [x,z] of [start,end])m.rod(e.point(x,z,-.38),e.point(x,z,h+.22),.116,teak,.074,7);
 const q=e.point(start[0],start[1],h),u=e.point(end[0],end[1],h);
 m.rope(q,u,.027,wood,.81,26);
 for(let i=1;i<=13;i++){
  const t=i/14;garland(m,glow,q[0]+t*(u[0]-q[0]),q[1]+t*(u[1]-q[1])-.81*sin(t*PI)-.45,q[2]+t*(u[2]-q[2]),.41);
 }
}
function wreck(e,x,y,z,depth=0){
 const m=depth?e.under:e.m;
 const P=(i,s,v)=>[x+i,y+v+(.072*i)+.28*s,z+s*(1.36+1.08*v)*(1-(i/6.1)**2)];
 for(const s of [-1,1]){
  for(let i=-5;i<5;i++){
   for(let j=0;j<5;j++){
    if(i>1&&s>0&&j>=3||i===-3&&j===3)continue;
    const r=j*.215;
    m.quad(P(i,s,r),P(i+1,s,r),P(i+1,s,r+.185),P(i,s,r+.185),[0x87512c,0x72432a,0x805034][j%3]);
   }
   m.rod(P(i,s,.02),P(i,s,.99),.102,wood,.08,6);
  }
 }
 for(const i of [-4,-3,-2,2,3])m.box(x+i,y+.82+i*.072,z,.77,.13,2.65,teak);
 m.rod([x-2.57,y-.1,z],[x-3.82,y+4.64,z-.15],.152,wood,.097,8);
 m.rod([x-5.1,y+3.21,z],[x-1.84,y+3.67,z],.072,wood,.07,6);
 m.rope([x-5.07,y+3.21,z],[x+4.6,y+1.02,z-.4],.034,cord,.72,8);
 for(let i=0;i<6;i++)m.tri([x-5.1+i*.485,y+3.21+i*.071,z],[x-4.615+i*.485,y+3.28+i*.071,z],[x-4.89+i*.48,y+1.27+.54*sin(i*2.9),z+.23],i%2?0xbc9361:0xaa8459);
}
function pirates(e){
 const {m,glow,detail,ctx,coll,slab}=e;
 const y=ctx.height(91,55);
 for(let j=0;j<12;j++){
  const z=55-j*.53,h=ctx.height(91,z)+.1;
  m.box(91,h-.05,z,3.8,.14,.479,j%3?teak:0xb58043);
  ctx.deck(91,z,h+.02,1.89,.267);
  for(const s of [-1,1])if(j%3===0)m.rod([91+1.8*s,h-1.05,z],[91+1.8*s,h+.76,z],.107,wood,.118,7);
 }
 for(const [x,z] of [[85,57],[95,59],[77,65]]){
  const h=ctx.height(x,z);
  for(const d of [-1,1])for(const s of [-1,1]){
   const X=x+d*2.18,Z=z+s*1.65;
   m.rod([X,ctx.height(X,Z)-.42,Z],[X,h+3.28,Z],.131,wood,.112,7);coll(X,Z,.154,3.12);
   m.quad([x,h+4.68,z-2.16],[x,h+4.68,z+2.16],[x+d*2.68,h+3,z+2.16],[x+d*2.68,h+3,z-2.16],d===1?0xab6142:0xb57a4a);
  }
  for(let j=0;j<12;j++){
   const X=x+(j-5.5)*.363;
   m.box(X,h+1,z-1.56,.35,3.42+.41*sin(j),.13,j%2?0xb1794a:teak);
  }
  slab(x,z-1.56,4.35,.17,h-1,4.23);
  garland(m,glow,x+1.79,h+2.31,z+1.64,.72);
  for(const d of [-1,1]){
   const X=x+d*1.27,Z=z+.82,Y=ctx.height(X,Z);
   m.rod([X,Y,Z],[X,Y+1.17,Z],.393,0x9b6839,.412,9);
   for(const v of [.18,.86])m.rod([X,Y+v,Z],[X,Y+v+.11,Z],.434,0x4c4947,.43,9);
   coll(X,Z,.388,1.16);
  }
 }
 m.rod([86,y-.77,56],[86,y+9.74,56],.197,wood,.083,8);
 pennant(m,86,y+9.64,56,4.3,2.4,0x252632,.07);
 shell(m,88.18,y+8.54,56.22,.496,.53,.076,cream,8,4);
 for(const d of [-1,1])m.rod([87.36,y+8.36+d*.64,56.37],[89.04,y+8.36-d*.64,56.37],.075,cream,.074,7);
 wreck(e,90,-.62,95);wreck(e,91,ctx.height(91,111)+.02,111,true);
}
function lagoon(e){
 const {m,glow,ctx,detail}=e;
 mat(e,-113,98);
 for(const [x,z,col] of [[-117,97,teal],[-108,102,0xd66c43],[-102,100,0x428e88],[-83,96,0xdda441]]){
  const y=ctx.height(x,z);
  m.rod([x,y-.09,z],[x,y+3.22,z],.05,wood,.052,6);
  for(let i=0;i<12;i++){
   const P=t=>[x+2.07*cos(t*TWO/12),y+2.36,z+2.07*sin(t*TWO/12)];
   m.tri([x,y+3.21,z],P(i),P(i+1),i%2?cream:col);
   const v=P(i+.5);v[1]-=.22;detail.tri(P(i),P(i+1),v,i%2?cream:col);
  }
  e.coll(x,z,.074,2.51);
  for(const s of [-1,1]){
   const u=x+s*.9,v=z+.88,h=ctx.height(u,v);
   m.box(u,h+.25,v,.76,.092,2.11,cream);
   for(const d of [-1,1])m.rod([u+d*.337,h-.14,v+1],[u+d*.337,h+.51,v-.98],.049,teak,.041,6);
   for(let j=-1;j<2;j++)detail.box(u+j*.201,h+.301,v,.086,.02,1.8,col);
  }
 }
 // Sparse shore pools on the inner hook of the cove.
 for(let j=0;j<8;j++){
  const x=-76+.96*j,z=79+.55*sin(j*.7),y=ctx.height(x,z);
  rock(m,x,y-.085,z,.68,.78+.44*cos(j),.74,stone[j%4]);spray(detail,x,y+.31,z,.73);
 }
}
function reef(e){
 const {ctx,p,m,under,low,glow,blocked,animate}=e;
 const rnd=prng(p.seed+7),coral=[0xfa765e,0xeca447,0xca6681,0xa07cc4,0xe3724f],kelp=[0x287a5e,0x21916e,0x479c6e,0x357267];
 reefGarden(e);
 const locs=[];
 for(let i=0;i<32;i++){
  const a=TWO*i/32+(.5-rnd())*.09,t=1.03+rnd()*.26,x=p.x+p.rx*cos(a)*t,z=p.z+p.rz*sin(a)*t,y=ctx.height(x,z);
  if(y> -1.88||blocked(x,z,3.8))continue;
  const h=.55+.86*rnd(),co=coral[i%5];
  if(i%3===0)rock(under,x,y-.12,z,h*1.25,h*.79,h*.91,stone[i%4],6);
  for(let j=0;j<3;j++){
   const u=x+2.55*cos(j*2.39),v=z+2.55*sin(j*2.39);
   spray(under,u,ctx.height(u,v),v,.84+.76*rnd(),kelp);
  }
  if(i%2===0){
   const b=[x,y-.13,z],v=[x+.14,y+h*.67,z-.06];
   under.rod(b,v,.113,co,.084,5,false);
   for(let j=0;j<4;j++){
    const a=2.39*j,q=[x+.55*cos(a),y+.85*h+.41*rnd(),z+sin(a)*.481];
    under.rod(v,q,.079,co,.048,5,false);
    for(const d of [-1,1])under.rod(q,[q[0]+d*.14,q[1]+.27,q[2]+.15*cos(a)],.051,co,.028,5);
   }
  }else if(i%3===0){
   for(let j=0;j<4;j++){
    const s=h*(.98-.17*j);
    shell(under,x,y+.17+j*.24,z,s,.172,s*.78,co,7,3,.127,j);
   }
  }else{
   const P=t=>[x+cos(t)*.67,y+.125,z+sin(t)*.67];
   for(let j=0;j<5;j++){
    const a=j*TWO/5;
    under.tri([x,y+.238,z],P(a),[x+.26*cos(a+.68),y+.082,z+.26*sin(a+.68)],0xeb7345);
    under.tri([x,y+.238,z],P(a),[x+.26*cos(a-.68),y+.082,z+.26*sin(a-.68)],0xf29051);
   }
  }
  if(i%6===0&&y< -3.2)locs.push([x,y,z]);
 }
 for(const [idx,[x,y,z]] of locs.slice(0,low?3:5).entries()){
  const animal=new Model(350);
  let name='Рыбья стая';
  if(idx===1){
   name='Зелёная черепаха';
   shell(animal,0,0,0,.62,.284,.842,0x719454,9,5);
   shell(animal,0,-.047,.821,.224,.19,.276,0x99b674,8,4);
   for(const s of [-1,1]){
    shell(animal,s*.137,.024,.99,.049,.043,.049,0x182b24,6,3);
    animal.tri([s*.31,0,.7],[s*1.03,-.21,.43],[s*.5,0,.02],0x659168);
    animal.tri([s*.25,0,-.41],[s*.72,-.16,-.95],[s*.4,0,-.56],0x719269);
   }
   for(let j=0;j<5;j++)shell(animal,.264*cos(j*2.41),.24,.42*sin(j*2.41),.179,.07,.224,0x93af67,6,3);
  }else if(idx===2){
   name='Колокол медузы';
   shell(animal,0,.1,0,.52,.32,.52,0xc17dc6,9,5);
   for(let j=0;j<7;j++){
    const a=TWO*j/7;
    animal.rope([.4*cos(a),0,.4*sin(a)],[.24*cos(a+.6),-1.11+.28*sin(a),.28*sin(a+.5)],.024,0xecaae2,.11,4);
   }
  }else if(idx===3){
   name='Мраморный краб';
   shell(animal,0,.15,0,.43,.20,.25,0xde633e,8,4);
   for(const d of [-1,1]){
    shell(animal,d*.19,.28,.13,.057,.063,.071,0x261e28,6,3);
    for(let i=0;i<4;i++){const a=i*.14-.22;animal.rod([d*.21,.19,a],[d*.63,.08,a*1.64],.048,0xc64527,.023,4);}
    shell(animal,d*.46,.312,.27,.15,.13,.143,0xf27742,6,3);
   }
  }else{
   for(let i=0;i<(low?5:12);i++){
    const u=2.84*(rnd()-.5),v=2.2*(rnd()-.5),h=.69*rnd();
    shell(animal,u,h,v,.121,.211,.357,i%2?0xf9bd54:0x42c7b1,6,3);
    animal.tri([u,h,v-.22],[u,h-.213,v-.534],[u,h+.226,v-.521],0xe8a23d);
    for(const s of [-1,1])animal.tri([u,h,v+.04],[u+s*.26,h-.048,v-.17],[u,h+.07,v-.11],0x128191);
   }
  }
  const mesh=animal.mesh(name);mesh.castShadow=false;mesh.receiveShadow=false;
  animate(mesh,(f,t)=>{
   const a=t*(idx===2?.39:.43)+x*.19,r=idx===3?.42:idx===2?.83:1.55;
   const X=x+cos(a)*r,Z=z+sin(a)*r;
   const h=ctx.height(X,Z);
   f.visible=h< -1.85;
   f.position.set(X,idx===3?h+.038:min(-1.36,max(y+1.24,h+1.4)+.44*sin(a*1.74)),Z);
   f.rotation.y=-a;f.rotation.z=.074*sin(4*a);if(idx===2)f.scale.y=.94+.15*sin(t*3);
  },p.rx+42);
 }
}
export function sculptDiscovery(e){
 const {p,ctx,m,detail,low}=e;
 if(p.id==='jungle'||p.id==='rome'){
  cavern(e);
  const a=e.cave,s=p.id==='rome'?-1:1;
  for(let i=5;i<23;i++){
   const x=a.x+sin(i*.28)*1.44,z=a.z+i*s;
   const y=ctx.height(x,z);
   for(const d of [-1,1])rock(detail,x+d*1.34,y+.04,z,.21,.17,.22,stone[i%4],5);
   if(i%5===0){
    const u=x+1.44;
    m.rod([u,y-.18,z],[u,y+1.61,z],.081,wood,.054,6);garland(m,e.glow,u,y+1.31,z,.73);
   }
  }
  return;
 }
 if(p.id!=='volcano')forest(e);
 if(e.cave)cavern(e);
 if(p.id==='temple')temple(e);
 if(p.id==='volcano')volcano(e);
 if(p.id==='pirates')pirates(e);
 if(p.id==='hearts')hearts(e);
 if(p.id==='lagoon')lagoon(e);
 coastalTufts(detail,p,ctx.height,low,e.blocked);
 const rng=prng(p.seed*11);
 for(let i=0;i<(low?27:78);i++){
  const a=rng()*TWO,f=.55+rng()*.39,x=p.x+p.rx*cos(a)*f,z=p.z+p.rz*sin(a)*f,h=ctx.height(x,z);
  if(h<.24||e.blocked(x,z,2.77))continue;
  if(i%3===0||p.id==='volcano')rock(detail,x,h-.14,z,.22+rng()*.55,.21+rng()*.50,.42,p.id==='volcano'?basalt[i%4]:stone[i%4],5);
  else spray(detail,x,h,z,.48+rng()*.69);
 }
 reef(e);
}
