import {t} from './i18n.js';
import * as T from 'three';
import { Kit, seed, pick, at, between } from './jungle/kit.js';
import { disposeRenderResources } from './render-resources.js';

const PI=Math.PI, PHI=PI*(3-Math.sqrt(5));
const spec=[
 {id:'jungle-lodge',name:'Дом в деревне макак',sign:'ЛЕСНОЙ ДОМ',subtitle:'ДЕРЕВНЯ МАКАК',kind:'jungle',x:-421,z:22.64,dir:1,w:3.34,d:3.23,h:3.12,rise:1.75,bedX:.98,post:0x754622,wood:0x966134,warm:0xd9ac68,wall:0xb57e4a,edge:0x1e675b,accent:0xb85b40,textile:0x398574,deep:0x1c554b,light:0xffba70},
 {id:'rome-domus',name:'Гостевой дом Авентина',sign:'DOMUS AVĒNTĪNA',subtitle:'ГОСТЕВОЙ ДОМ',kind:'rome',x:230,z:72,dir:-1,w:4.19,d:3.76,h:3.62,rise:1.49,bedX:1.27,post:0x7d4729,wood:0x8e552f,warm:0xcfa26e,wall:0xe6c9a4,edge:0xf9e5bf,accent:0xae493d,textile:0x9c3d4c,deep:0x5a293c,light:0xffc28c},
 {id:'island-refuge',name:'Приют на Острове храма',sign:'ПРИЮТ МОРЕХОДОВ',subtitle:'ОСТРОВ ХРАМА',kind:'island',x:-54,z:-91.5,dir:1,w:3.41,d:3.13,h:2.99,rise:1.19,bedX:.95,post:0x604e3e,wood:0x8a6e52,warm:0xd2b898,wall:0xa4876b,edge:0x487877,accent:0x547e85,textile:0x356b78,deep:0x23455a,light:0xffc183},
];
export const HOMES=Object.freeze(spec.map(s=>Object.freeze({...s,label:s.name,yaw:s.dir===1?0:PI,bedZ:-s.d+.64+1.19})));
export const HOME_LANDMARKS=Object.freeze(HOMES.map(s=>Object.freeze({id:s.id,name:s.name,x:s.x,z:s.z+s.dir*(s.d+1.17)})));

const ivory=0xf5dfb9,brass=0xc79448,stem=0x5c5735,deep=0x4c372c,char=0x372c27;
const opening=1.94, bedW=2.57, bedL=2.38;
const heightBed=.733;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const p=(x,y,z)=>[x,y,z];
const rod=(k,a,b,r,c,rt=r)=>k.bar(a,b,r,rt,c,7,true);
function add(kit,group,material,name,shadow=true){
 if(!kit.xyz.length)return;
 const m=new T.Mesh(kit.geometry(),material);m.name=name;m.castShadow=shadow;m.receiveShadow=true;group.add(m);return m;
}
function layerTexture(){
 const n=96,rand=seed(37871),pixels=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n*2*PI,v=y/n*2*PI;
  const coarse=4*Math.sin(u*2+Math.sin(v*2)+Math.sin(u*3))+6*Math.sin(v*7+Math.sin(u*3));
  const grain=4*Math.cos(v*24+u*2)+2*Math.cos(v*37+u);
  const c=Math.trunc(224+coarse+grain+rand(-12,10));
  pixels.set([c,c,Math.min(255,c+2),255],(y*n+x)*4);
 }
 const t=new T.DataTexture(pixels,n,n);t.name='Homes • handworked grain';
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
function floorBoards(k,s){
 const {w,d,wall,wood,warm,kind}=s,r=seed(974+s.x);
 k.box(p(0,-.116,0),w*2+.09,.226,d*2+.09,kind==='rome'?0xa98866:deep);
 if(kind==='rome'){
  const n=13,m=12,sx=w*2/n,sz=d*2/m;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const x=-w+(i+.5)*sx,z=-d+(j+.5)*sz;
   const nearEdge=i===0||j===0||i===n-1||j===m-1;
   k.box(p(x,-.022,z),sx-.026,.043,sz-.024,
    nearEdge?0x9c7658:pick(r,[0xc2a082,0xd1ad88,0xe3c09d,0xc0ad8e,0xc99c77]),0,r(.91,1.08));
  }
  mosaic(k,-.08,.005,.34,2.4,1.13,s);
 }else{
  const n=19,sx=w*2/n;
  for(let i=0;i<n;i++){
   const x=-w+(i+.5)*sx,z=r(-.78,.78);
   const color=pick(r,[wood,wall,warm,0x87664a,0xb6875a]);
   k.box(p(x,-.033,(z-d)/2),sx-.026,.068,z+d-.016,color,0,r(.8,1.13));
   k.box(p(x,-.033,(z+d)/2),sx-.026,.068,d-z-.016,color,0,r(.83,1.08));
   for(const a of [-d+.12,z+.085,d-.1])
    k.post(p(x,-.001,a),.014,.016,deep,5);
  }
  for(const z of [-d,-d/2,d/2,d])k.box(p(0,-.18,z),w*2+.2,.19,.16,s.post);
 }
}
function mosaic(k,cx,y,cz,w,d,s){
 const a=0xdfc79e,b=0x474b43,c=0xa0654f,f=0x3d7771;
 const un=.13,n=Math.floor(w/un),m=Math.floor(d/un);
 for(let i=-n;i<=n;i++)for(let j=-m;j<=m;j++){
  const x=i*un,z=j*un,u=Math.abs(i),v=Math.abs(j);
  const span=Math.max(u/n,v/m), rim=Math.min(n-u,m-v);
  const wave=Math.abs(u*1.04+v*1.58-10);
  let color=rim===0?b:rim===1?a:rim===2?(i+j)%3===0?f:c:rim===3?b:a;
  if(rim>=4&&span<.83&&wave<1.6)color=u-2*v>5?b:c;
  if(rim>=4&&u<8&&v<5&&(u+v*1.7)%7<1.6)color=f;
  const q=(Math.sin(i*162+j*24)+1)*.025;
  // The adjoining tiles sit flush on the same walking plane. Only their
  // top faces are visible, keeping the inlay inexpensive at street range.
  const half=un*.458;
  k.quad(p(cx+x-half,y+.006,cz+z-half),p(cx+x-half,y+.006,cz+z+half),
    p(cx+x+half,y+.006,cz+z+half),p(cx+x+half,y+.006,cz+z-half),color,.96+q);
 }
}
function rug(k,cx,y,cz,w,d,s){
 const cols=28,rows=22;
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  const x0=cx+w*(i/cols-.5),x1=x0+w/cols,z0=cz+d*(j/rows-.5),z1=z0+d/rows;
  const u=Math.min(i,cols-i-1),v=Math.min(j,rows-j-1);
  const rim=Math.min(u,v),motif=Math.abs(13.5-i)*.8+Math.abs(10.5-j)*1.08;
  const color=rim===0?ivory:rim===1?s.deep:rim===2?s.warm:rim===3?s.deep:Math.abs(motif-7)<1?ivory:motif<3?s.warm:s.textile;
  const y0=y+.007*Math.sin(i*.7+j*.13);
  k.quad(p(x0,y0,z0),p(x0,y0,z1),p(x1,y0,z1),p(x1,y0,z0),color,.92+(i%3)*.035);
 }
 for(let i=0;i<34;i++){
  const x=cx+w*((i+.5)/34-.5),l=.04+.07*(i%3)/2;
  for(const z of [cz-d*.5,cz+d*.5])k.tri(p(x-.012,y,z),p(x+.012,y,z),p(x,y+.005,z+Math.sign(z-cz)*l),ivory,.79);
 }
}
function sideWall(k,s,side){
 const {w,d,h,kind}=s,x=side*w,edge=s.edge,r=seed(90212+side+s.x);
 if(kind==='rome'){
  k.box(p(x,h/2,0),.28,h,d*2,s.wall,0,.98);
  k.box(p(x-side*.15,.36,0),.057,.72,d*2,0xa65f51);
  k.box(p(x-side*.16,.741,0),.092,.071,d*2,0xe3ae71);
  for(const z of [-d*.57,0,d*.57]){
   k.box(p(x-side*.159,1.65,z),.061,1.48,d*.43,s.accent,0,.91);
   k.box(p(x-side*.198,1.65,z),.024,1.27,d*.35,0xc78667);
   k.box(p(x-side*.213,1.63,z),.019,.13,d*.18,ivory);
   k.box(p(x-side*.222,1.94,z),.015,.48,.13,0x987345);
  }
 }else{
  for(let i=0;i<20;i++){
   const dz=d*2/20,z=-d+dz*(i+.5);
   const c=pick(r,[s.wall,s.wood,s.warm,kind==='jungle'?0xaf7b45:0x9b8064]);
   if(kind==='island'){
    const y=.43+.19*(i%3);
    k.box(p(x,y/2,z),.245,y,dz*.99,c,0,r(.77,.95));
    k.box(p(x,(y+h)/2,z),.15,h-y,dz*.971,c,0,r(.87,1.1));
   }else{
    rod(k,p(x+r(-.026,.03),.06,z),p(x+r(-.023,.02),h-.058,z+.015),dz*.512,c,dz*.438);
   }
  }
  for(const y of [.22,h-.2,1.19])k.box(p(x,y,0),.29,.129,d*2,edge,0,.78);
 }
}
function rearWall(k,s){
 const {w,d,h,kind}=s,r=seed(-s.x*3);
 if(kind==='rome'){
  k.box(p(0,h/2,-d),w*2,h,.28,s.wall);
  for(const j of [0,.302,.987,2.679,3.151])
   k.box(p(0,j,-d+.17),w*2,.080,.072,j<1?0x98615a:brass,0,.8);
  const cx=s.bedX;
  k.box(p(cx,1.78,-d+.19),3.08,1.88,.055,0xa8684f);
  for(let j=0;j<3;j++){
   const x=cx+(j-1)*.98;
   k.box(p(x,1.77,-d+.227),.80,1.59,.036,0xe0b68a,0,1.02);
   const q=p(x,1.82,-d+.258);
   for(let i=0;i<12;i++){
    const a=2*PI*i/12,b=a+PI/6;
    k.tri(q,p(x+.284*Math.cos(a),q[1]+.284*Math.sin(a),q[2]),p(x+.284*Math.cos(b),q[1]+.284*Math.sin(b),q[2]),i%2?0xa6694d:0x9a7969,1);
   }
  }
 }else{
  for(let i=0;i<16;i++){
   const dx=w*2/16,x=-w+dx*(i+.5),c=pick(r,[s.wood,s.warm,s.wall,0xa17a5b]);
   k.box(p(x,h/2,-d),dx-.02,h,.182,c,0,r(.89,1.13));
  }
  for(const y of [.34,h-.34,1.36])k.box(p(0,y,-d+.115),w*2,.12,.17,s.post);
  const bx=s.bedX,bz=-d+.23;
  k.box(p(bx,h*.55,bz),2.82,1.32,.074,s.textile);
  for(const y of [h*.55-.54,h*.55+.54]){
   k.box(p(bx,y,bz+.048),2.71,.033,.026,ivory);
   for(let i=-7;i<=7;i++){const x=bx+i*.173,a=y+(y<h*.55?.076:-.076);
    k.tri(p(x-.058,y+.02,bz+.046),p(x+.058,y+.02,bz+.046),p(x,a,bz+.046),ivory,.85);}
  }
  for(let i=-2;i<=2;i++){
   const x=bx+.47*i,y=h*.55;
   k.quad(p(x-.142,y,bz+.051),p(x,y+.19,bz+.051),p(x+.142,y,bz+.051),p(x,y-.19,bz+.051),i%2?brass:ivory);
  }
 }
}
function column(k,x,z,h,s,cap=true){
 const color=s.kind==='rome'?s.edge:s.post;
 if(s.kind==='rome'){
  k.box(p(x,.082,z),.62,.168,.63,0xd4ae83);
  k.post(p(x,.16,z),.224,.28,s.edge,12,.182);
  k.post(p(x,.384,z),h-.626,.184,s.edge,14,.143);
  for(let i=0;i<11;i++){
   const a=i/11*2*PI;
   rod(k,p(x+.184*Math.sin(a),.40,z+.184*Math.cos(a)),
    p(x+.147*Math.sin(a),h-.23,z+.147*Math.cos(a)),.015,0xf5daba,.011);
  }
  k.post(p(x,h-.239,z),.148,.146,s.edge,12,.261);
  k.box(p(x,h-.052,z),.54,.122,.56,0xe1b78b);
  if(cap)for(const d of [-1,1])k.post(p(x+d*.219,h-.158,z),.127,.074,brass,8,.079);
 }else{
  k.post(p(x,-.21,z),h+.21,.133,color,8,.105);
  for(const y of [.18,h-.29,.86,h-.39])k.post(p(x,y,z),.047,.139,y===.86?s.edge:0xb99b6a,8,.137);
 }
}
function front(k,s){
 const {w,d,h,kind}=s,span=(w-opening/2)/2,wood=s.wood,trim=s.edge;
 for(const d0 of [-1,1]){
  const cx=d0*(opening/2+span),z=d;
  if(kind==='rome'){
   k.box(p(cx,.57,z),span*2,1.14,.28,s.wall);
   k.box(p(cx,h-.56,z),span*2,1.12,.28,s.wall);
   for(const d1 of [-1,1])k.box(p(cx+d1*span*.69,1.82,z),span*.61,1.36,.28,s.wall);
   k.box(p(cx,1.124,z+.119),span*1.24,.072,.178,s.edge);
   k.box(p(cx,2.51,z+.112),span*1.24,.12,.179,s.edge);
   for(let j=-3;j<=3;j++)k.box(p(cx+j*span/7,1.82,z+.006),.064,1.39,.084,s.post);
  }else{
   const n=15;
   for(let i=0;i<n;i++){
    const x=cx-span+span*2*(i+.5)/n;
    const c=i%3?wood:s.warm;
    const slit=i>4&&i<11;
    const r=span/n*.95;
    k.post(p(x,.032,z),slit?1.13:h-.065,r,c,6,r*.92);
    if(slit)k.post(p(x,2.10,z),h-2.11,r,c,6,r*.9);
   }
   for(const y of [1.207,2.014,h-.22,.204])
    k.box(p(cx,y,z+.036),span*2,.072,.14,trim,0,.92);
   for(let j=-3;j<=3;j++)k.box(p(cx+j*span/9,1.612,z+.015),.031,.8,.046,s.post);
  }
  column(k,d0*.998,z+.134,2.63,s,false);
  // Actual open shutter leaves, hinged back against the wall instead of a
  // dark quad which would make the door seem blocked.
  for(let i=0;i<5;i++){
   const j=(i+.5)/5,x=d0*(1.145+j*.612),z0=z+.196+j*.17;
   k.box(p(x,1.22,z0),.12,2.25,.071,s.wood,d0*.27,1+.046*i);
  }
  for(const y of [.41,1.93])k.box(p(d0*1.447,y,z+.284),.642,.104,.038,s.post,-d0*.28);
  k.post(p(d0*1.39,1.14,z+.329),.17,.036,brass,7);
 }
 k.box(p(0,2.78,d),opening+.23,.313,.32,trim);
 k.box(p(0,2.59,d+.161),opening+.26,.045,.086,kind==='rome'?brass:ivory);
 k.box(p(0,h-.19,d),w*2+.11,.207,.28,trim,0,.86);
 if(kind==='rome'){
  for(let i=-6;i<=6;i++)
   k.box(p(i*.53,h-.22,d+.166),.173,.12,.064,0xc99b69);
 }else{
  for(const d0 of [-1,1]){
   const x=d0*(w-.065),z=d+.28;
   rod(k,p(x,.26,z),p(x-d0*.68,1.52,z),.047,s.post);
  }
 }
}
function roof(k,s){
 const {w,d,h,rise,kind}=s,e=kind==='rome'?.52:kind==='island'?.43:.60;
 const rand=seed(s.x**2+7724);
 const pnt=(u,v,side,top=0)=>{
  const corrugation=kind==='jungle'?.21*u*u*Math.sin(PI*(.18+v*.49)) :
   kind==='island'?.11*Math.sin(6*u+v*4)-.07*Math.sin(PI*v):0;
  const y=h+rise*(1-v)**(kind==='jungle'?1.29:1)+corrugation+top;
  return p(side*(w+e)*v,y,(d+e)*u);
 };
 const rows=kind==='rome'?8:kind==='jungle'?6:12,cols=kind==='rome'?22:kind==='jungle'?34:16;
 for(const side of [-1,1]){
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const u=i/cols*2-1,v=(i+1)/cols*2-1,a=j/rows,b=(j+1)/rows;
   const jitter=kind==='jungle'?rand(.00,.051):0;
   const c=kind==='rome'?pick(rand,[0xa24b2d,0xad573c,0xbd6340,0x874329,0xcb7850]):
    kind==='jungle'?pick(rand,[0xbc8a4d,0xaa793f,0xc29154,0xd1aa6b,0x9d6c3e]):
    pick(rand,[0xd3be96,0xc6bea1,0xe1c7a2,0xb6b8a2,0xccb38c]);
   const t0=pnt(u,a,side,.024),t1=pnt(v,a,side,.024),
    t2=pnt(v,b,side,.023-jitter),t3=pnt(u,b,side,-jitter);
   k.quad(t0,t1,t2,t3,c,.96+rand(.0,.13),.79+rand(0,.15));
   if(kind==='rome'){
    if(j%2===0)rod(k,pnt(u,a,side,.082),pnt(u,b,side,.085),.042,c,.047);
    k.quad(t3,t2,at(t2,0,-.031,0),at(t3,0,-.031,0),0x6d392a,.71);
   }else if(kind==='jungle'){
    const p0=between(t0,t1,rand(.05,.46)),p1=between(t3,t2,rand(.23,.89));
    // Ridged raffia strips read better in silhouette than 408 hair-thin
    // capped cylinders; both halves share the same swept central fold.
    const tip=at(p1,side*rand(0,.069),-rand(0,.07),0);
    for(const dir of [-1,1])k.quad(at(p0,0,.017,0),at(tip,0,.016,0),at(tip,0,0,.016*dir),at(p0,0,0,.038*dir),c,dir<0?.93:1.142,.747);
    if(j===rows-1)k.tri(t3,t2,at(between(t3,t2,rand(.35,.8)),side*.045,-rand(.13,.25),0),c,.86);
   }else if(i%4===0)rod(k,t3,t2,.017,i%8?s.wood:s.warm,.014);
  }
  const ridge0=pnt(-1,0,side),ridge1=pnt(1,0,side);
  rod(k,ridge0,ridge1,kind==='rome'?.139:.101,kind==='rome'?0xb46647:s.post);
  for(const z0 of [-1,1]){
   const upper=pnt(z0,0,side),lower=pnt(z0,1,side);
   k.tri(p(0,h-.046,upper[2]),lower,upper,kind==='rome'?s.wall:s.edge,.86);
   rod(k,lower,upper,kind==='rome'?.089:.073,s.warm);
  }
  // Wooden understructure, visible when looking up inside.
  for(let j=1;j<=6;j++){
   const u=j/7*2-1,a=pnt(u,.008,side,-.11),b=pnt(u,.96,side,-.109);
   rod(k,a,b,.059,s.post,.057);
  }
 }
 const zz=d+e;
 for(const z of [-zz,zz]){
  k.box(p(0,h-.055,z),w*2+e*1.82,.129,.135,s.post,0,.88);
  if(kind==='rome'){
   k.box(p(0,h-.145,z),w*2+.37,.11,.187,s.edge);
   k.box(p(0,h+.66,z),.51,.22,.115,0xaa7851);
   k.post(p(0,h+rise+.08,z),.21,.066,ivory,8,.029);
  }else{
   rod(k,p(0,h+rise,z),p(0,h+rise+.35,z+Math.sign(z)*.195),.064,s.post,.026);
   for(let i=0;i<4;i++)k.post(p(0,h+rise+.025*i,z),.027,.073,brass,7,.073);
  }
 }
}
function porch(k,s,floorY,steps,bottom){
 const {w,d,h,kind}=s;
 const trim=kind==='rome'?s.edge:s.wood;
 if(kind!=='rome'){
  for(const x of [-w+.25,0,w-.25])for(const z of [-d+.22,d-.22]){
   const H=clamp(floorY-bottom+.28,.5,2.5);
   k.post(p(x,-H,z),H,.127,s.post,7,.135);
  }
 }else k.box(p(0,-Math.max(.35,floorY-bottom+.13)/2,0),w*2+.14,Math.max(.35,floorY-bottom+.13),d*2+.14,0xa38063);
 steps.forEach(({z,y,depth},i)=>{
  const width=kind==='rome'?2.63:2.09;
  const H=Math.max(.10,floorY+y-bottom+.10);
  k.box(p(0,y-H*.5,z),width,H,depth,trim,0,.92+.036*(i%3));
  k.box(p(0,y-.029,z+depth*.5-.035),width+.012,.044,.064,kind==='rome'?ivory:s.warm,0,.91);
 });
 const front=d+.81,span=kind==='rome'?2.179:1.46;
 for(const side of [-1,1]){
  const x=span*side;
  column(k,x,front,kind==='rome'?2.763:2.579,s);
  if(kind==='rome'){
   k.box(p(x,.118,front),.68,.22,.63,ivory);
  }else{
   rod(k,p(x,.848,front),p(x,.21,front-.61),.051,s.warm);
  }
 }
 const capH=kind==='rome'?2.871:2.688;
 k.box(p(0,capH,front),span*2+.452,.196,.222,kind==='rome'?s.edge:s.post);
 if(kind==='rome'){
  const z=front+.05;
  k.tri(p(-span-.244,capH+.098,z),p(span+.244,capH+.098,z),p(0,capH+.70,z),s.wall);
  for(const side of [-1,1])rod(k,p(side*(span+.293),capH+.097,z+.074),p(0,capH+.74,z+.071),.059,ivory);
  for(let i=-4;i<=4;i++)k.box(p(i*.404,capH+.005,z+.114),.183,.092,.057,0xc98c61);
 }else{
  const tone=kind==='jungle'?s.edge:0xd1c79f;
  for(let i=0;i<12;i++){
   const u=(i/12*2-1)*(span+.22),v=((i+1)/12*2-1)*(span+.22);
   k.quad(p(u,capH+.032,front+.16),p(v,capH+.032,front+.16),
    p(v,capH+.419,d-.05),p(u,capH+.419,d-.05),i%3===0?s.warm:tone,.92,1.04);
   k.tri(p(u,capH+.032,front+.16),p(v,capH+.032,front+.16),p((u+v)*.5,capH-.13,front+.17),tone,.69);
  }
 }
}
function pottery(k,x,y,z,sz=1,base=0xa8583c,band=0xdec394){
 const f=(a)=>a*sz;
 k.loft(p(x,y,z),[[0,f(.107)],[f(.10),f(.163)],[f(.26),f(.242)],[f(.435),f(.213)],
  [f(.52),f(.106)],[f(.58),f(.107)],[f(.612),f(.124)]],14,base);
 for(const a of [.18,.47,.588])k.post(p(x,y+f(a),z),f(.035),f(a===.18?.219:a===.47?.174:.124),band,14,undefined,false);
 k.post(p(x,y+f(.63),z),f(.011),f(.106),char,13);
 for(const d of [-1,1]){
  const loop=[[.095,.59],[.151,.58],[.201,.526],[.208,.447],[.168,.41]];
  for(let i=1;i<loop.length;i++){
   const ps=u=>p(x+d*f(u[0]),y+f(u[1]),z);
   rod(k,ps(loop[i-1]),ps(loop[i]),f(.026),base,f(.024));
  }
 }
}
function cushions(group,x,z,s,mat){
 // Rounded normals across the actual upholstery rather than boxes or a texture sheet.
 const soft=new T.SphereGeometry(1,16,10);
 // A flattened centre with stuffed corners and a welting seam.
 const p=soft.attributes.position;
 const plush=v=>Math.sign(v)*Math.pow(Math.abs(v),.67);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=1+.035*Math.exp(-y*y*60);
  p.setXYZ(i,plush(x)*w,plush(y)*(1-.18*Math.pow(Math.max(0,y),8)),plush(z)*w);
 }
 soft.computeVertexNormals();
 for(const side of [-1,1]){
  const m=new T.Mesh(soft,mat);
  m.name='Homes • embroidered pillow';
  m.position.set(x+side*.631,heightBed+.047,z-.832);
  m.scale.set(.516,.137,.325);m.rotation.y=side*.095;
  group.add(m);m.castShadow=true;m.receiveShadow=true;
 }
}
function blanket(k,x,z,s){
 const n=20,m=18,W=bedW*.466,L=bedL*.414;
 const pos=(u,v)=>{
  const y=heightBed+.03+.021*Math.sin(u*PI*3.8+v*1.35)*Math.sin(PI*(v+.07)*.86)+.015*Math.cos(u*11+v*12);
  return p(x+u*W,y-(Math.max(0,v-.82)*.36),z+.21+v*L);
 };
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const u=i/n*2-1,w=(i+1)/n*2-1,v=j/m*2-1,t=(j+1)/m*2-1;
  const lane=Math.min(i,n-i-1);
  const diamond=Math.abs(i-9.5)+Math.abs(j-8);
  const c=lane===0?s.deep:lane===1?ivory:j>m-4?(j%2?s.warm:s.deep):
   diamond<1.6||diamond===5.5?s.warm:diamond===4.5?ivory:diamond<5?s.deep:s.textile;
  k.quad(pos(u,v),pos(w,v),pos(w,t),pos(u,t),c,.94+(j%3)*.035);
 }
 const zf=z+bedL*.5+.066;
 for(let i=0;i<24;i++){
  const u=(i/24*2-1)*W,x0=x+u,x1=x+u+W*.085;
  const y=heightBed+.025*Math.cos(i*.51),q=y-.152-.03*Math.cos(i*1.4);
  k.quad(p(x0,y,zf),p(x1,y,zf),p(x1,q,zf+.033),p(x0,q,zf+.042),i%4?s.deep:s.warm,.89);
 }
}
function bed(k,cloth,group,s,mat){
 const x=s.bedX,z=s.bedZ;
 for(const d of [-1,1])for(const e of [-1,1]){
  const u=x+d*(bedW*.5-.084),v=z+e*(bedL*.5-.063),h=e<0?1.307:.56;
  k.post(p(u,.036,v),h,.087,s.post,10,.072);
  for(const a of [.021,.39,h-.043])k.post(p(u,a,v),.066,.099,a===.39?s.warm:brass,10,.094);
  k.post(p(u,h+.063,v),.133,.093,s.post,9,.022);
 }
 k.box(p(x,.382,z),bedW+.115,.194,bedL+.095,s.wood);
 for(const d of [-1,1]){
  k.box(p(x+d*(bedW*.5+.059),.418,z),.023,.031,bedL,brass);
  k.box(p(x,.429,z+d*(bedL*.5+.048)),bedW,.039,.023,s.warm);
 }
 const zz=z-bedL*.5-.014;
 k.box(p(x,.872,zz),bedW-.087,.657,.102,s.post,0,.92);
 k.box(p(x,.954,zz+.066),bedW-.318,.336,.043,s.wood);
 for(let i=-5;i<=5;i++){
  const xi=x+i*.204;
  k.quad(p(xi-.053,.952,zz+.093),p(xi,1.036,zz+.093),p(xi+.053,.952,zz+.093),p(xi,.868,zz+.093),i%2?ivory:brass,.95);
 }
 k.box(p(x,1.21,zz),bedW-.015,.084,.144,s.wood);
 k.box(p(x,1.25,zz+.005),bedW-.025,.028,.101,brass,0,.88);
 // Mattress seam & raised soft top, world anchor is exactly the top.
 const lo=.517,seam=.622,hi=heightBed;
 k.box(p(x,(lo+hi-.023)*.5,z),bedW-.054,hi-lo-.023,bedL-.046,ivory);
 k.box(p(x,hi-.017,z),bedW-.099,.034,bedL-.086,0xecd4aa);
 for(const d of [-1,1]){
  k.box(p(x+d*(bedW*.5-.023),seam,z),.018,.027,bedL-.02,s.warm);
  k.box(p(x,seam,z+d*(bedL*.5-.019)),bedW-.056,.027,.02,s.warm);
 }
 cushions(group,x,z,s,mat);
 blanket(cloth,x,z,s);
}
function wallLamp(k,glow,x,y,z,s,hang=false){
 const C=0x795b43;
 if(hang)rod(k,p(x,y+.51,z),p(x,y+.13,z),.017,C);
 else rod(k,p(x,y,z-.19),p(x,y,z+.03),.031,C);
 k.post(p(x,y-.283,z),.085,.137,C,9,.107);
 k.post(p(x,y+.132,z),.083,.116,C,8,.075);
 for(let i=0;i<5;i++){
  const a=i/5*2*PI,u=Math.sin(a),v=Math.cos(a);
  rod(k,p(x+.126*u,y-.196,z+.126*v),p(x+.109*u,y+.142,z+.109*v),.014,C);
 }
 glow.loft(p(x,y-.169,z),[[0,.079],[.118,.103],[.248,.092],[.302,.069]],8,0xffbb60);
 k.post(p(x,y+.207,z),.085,.041,brass,7,.009);
}
function stool(k,x,z,s,bench=false){
 const w=bench?.82:.35,d=bench?.27:.334;
 for(const sign of [-1,1])for(const side of [-1,1]){
  rod(k,p(x+w*sign,.048,z+d*side),p(x+w*.89*sign,.477,z+d*.88*side),.042,s.post);
  k.post(p(x+w*sign,.078,z+d*side),.052,.049,brass,7);
 }
 k.box(p(x,.483,z),w*2+.19,.141,d*2+.133,s.wood);
 k.box(p(x,.564,z),w*2+.09,.035,d*2+.072,bench?s.textile:s.warm);
}
function chest(k,x,z,s,h=.53,size=.82){
 k.box(p(x,h*.47,z),size,h*.89,.64,s.post);
 for(let i=0;i<4;i++)k.box(p(x,(i+.57)*h/4,z+.322),size-.04,h*.214,.016,i%2?s.wall:s.wood);
 for(const a of [-1,1]){
  k.box(p(x+a*size*.433,h*.53,z+.337),.076,h*.99,.044,brass,0,.81);
  k.box(p(x+a*size*.47,h*.51,z),.036,h*.93,.654,s.wood);
 }
 k.box(p(x,h,z),size+.045,.089,.69,s.wood);
 k.box(p(x,h*.726,z+.349),.135,.121,.046,brass);
 k.post(p(x,h*.702,z+.378),.059,.028,char,7,.027);
}
function furnishings(k,cloth,glow,group,s,{pillow}){
 bed(k,cloth,group,s,pillow);
 if(s.kind!=='rome')rug(cloth,-.16,.021,.84,3.54,2.4,s);
 const x=-s.w+.78, z=-s.d+.91;
 // A table with a scalloped apron and earthenware, not just decoration on the bed.
 for(const side of [-1,1])for(const end of [-1,1])
  rod(k,p(x+side*.43,.057,z+end*.31),p(x+side*.39,.87,z+end*.27),.056,s.post,.061);
 k.box(p(x,.833,z),1.01,.209,.678,s.post);
 k.box(p(x,.949,z),1.225,.097,.823,s.wood);
 k.box(p(x,1.002,z),1.152,.019,.737,s.warm);
 for(const a of [-1,1]){
  k.box(p(x,.769,z+a*.351),.932,.093,.052,s.wood);
  rod(k,p(x-.46,.723,z+a*.336),p(x-.35,.809,z+a*.334),.027,brass);
  rod(k,p(x+.46,.723,z+a*.336),p(x+.35,.809,z+a*.334),.027,brass);
 }
 pottery(k,x-.25,1.016,z-.147,.8,s.kind==='rome'?0xb66343:0xba7748,ivory);
 pottery(k,x+.273,1.015,z+.153,.39,s.edge,brass);
 const waxp=p(x+.205,1.016,z-.238);
 k.post(waxp,.138,.049,ivory,8,.039);k.post(at(waxp,0,-.015,0),.035,.088,brass,9,.075);
 glow.loft(at(waxp,0,.133,0),[[0,.017],[.047,.031],[.099,.003,.003,.017,0]],7,0xffd686);
 stool(k,x+.126,z+.946,s);
 chest(k,-s.w+.641,s.d-1.026,s,.569,1.02);
 stool(k,s.w-.964,s.d-.782,s,true);
 for(const side of [-1,1]){
  const u=side*(s.w-.35),v=s.d-1.099;
  pottery(k,u,.019,v,side===1?1.02:1.21,side===1?s.accent:0x9a6143,ivory);
 }
 const wallX=-s.w+.214;
 for(const h of [1.71,2.43]){
  k.box(p(wallX+.23,h,-.24),.591,.092,2.021,s.wood);
  for(const zz of [-.97,.471])rod(k,p(wallX-.08,h-.329,zz),p(wallX+.413,h-.044,zz),.029,s.post);
  for(let i=0;i<4;i++){
   const q=(i%2?h-.002:h+.001)+.049;
   pottery(k,wallX+.257,q,-.944+i*.45,.45+i%2*.119,i%2?s.accent:0xa06042,ivory);
  }
 }
 for(const side of [-1,1])wallLamp(k,glow,side*(s.w-.517),s.h-.476,-s.d+.504,s,true);
 wallLamp(k,glow,1.329,2.419,s.d+.514,s,true);
 // Tiny personalised accents are part of each house's identity.
 if(s.kind==='island'){
  const bx=-s.w+.214,bz=1.36;
  rod(k,p(bx,.237,bz-.516),p(bx,2.061,bz+.593),.023,s.post,.026);
  for(const side of [-1,1]){
   const y=side===1?1.847:.46,z=bz+side*.461;
   k.box(p(bx,y,z),.066,.418,.272,s.wood,0,.93);
  }
 }else if(s.kind==='jungle'){
  const cx=s.w-.47,cz=-s.d+1.16;
  k.loft(p(cx,.019,cz),[[0,.213],[.151,.28],[.425,.33],[.48,.315]],12,s.warm);
  for(const y of [.13,.244,.391,.49])k.post(p(cx,y,cz),.044,y>.36?.326:.278,s.post,12,undefined,false);
  for(let j=0;j<7;j++){
   const u=PHI*j,y=.471+j%3*.033,dx=.183*Math.cos(u),dz=.183*Math.sin(u);
   rod(k,p(cx+.43*dx,y,cz+.38*dz),p(cx+dx,y+.12,cz+dz),.036,0xe7be43,.046);
   rod(k,p(cx+dx,y+.12,cz+dz),p(cx+dx*1.3,y+.216,cz+dz*1.3),.043,0xf6da59,.019);
  }
 }
}
function sign(scene,s){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=192;
 const c=canvas.getContext('2d');if(!c)return;
 const palette=s.kind==='rome'?['#5b3327','#e7c093','#fff0d3']:s.kind==='jungle'?['#193e39','#c0915b','#ffe7b0']:['#284650','#c4a981','#fff3da'];
 c.fillStyle=palette[0];c.fillRect(0,0,640,192);
 c.beginPath();c.rect(7,7,626,178);c.strokeStyle=palette[1];c.lineWidth=3;c.stroke();
 c.beginPath();c.rect(17,17,606,158);c.lineWidth=1;c.stroke();
 for(const x of [32,608]){c.fillStyle=palette[1];c.beginPath();c.arc(x,96,7,0,PI*2);c.fill();}
 c.textBaseline='middle';c.textAlign='center';c.fillStyle=palette[2];
 c.font='bold 47px Georgia, serif';c.fillText(t(s.sign),320,75,540);
 c.font='bold 24px sans-serif';c.fillStyle=palette[1];c.fillText(t(s.subtitle),320,132,540);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshStandardMaterial({map:texture,roughness:.74,emissive:0xcfb681,emissiveIntensity:.125,emissiveMap:texture});
 const plaque=new T.Mesh(new T.PlaneGeometry(1.86,.55),material);
 plaque.name='Homes • entrance plaque';plaque.position.set(0,s.kind==='rome'?3.16:2.948,s.d+.258);
 scene.add(plaque);return plaque;
}
function makeOne(scene,s,y,steps,bottom,materials){
 const group=new T.Group();group.name='Homes • '+s.name;group.position.set(s.x,y,s.z);group.rotation.y=s.yaw;
 const shell=new Kit(),fa=new Kit(),eave=new Kit(),terrace=new Kit(),decor=new Kit(),cloth=new Kit(),g=new Kit();
 floorBoards(shell,s);
 sideWall(shell,s,-1);sideWall(shell,s,1);rearWall(shell,s);
 front(fa,s);roof(eave,s);porch(terrace,s,y,steps,bottom);
 const indoor=new T.Group();indoor.name='Homes • interior outfitting';group.add(indoor);
 furnishings(decor,cloth,g,indoor,s,materials);
 const facade=new T.Group();add(fa,facade,materials.graining,'Homes • open entrance');
 sign(facade,s);
 const roofMesh=add(eave,group,materials.graining,'Homes • ventilation and roof');
 add(shell,group,materials.graining,'Homes • solid walls and walking surfaces');
 add(terrace,group,materials.graining,'Homes • ascending porch');
 add(decor,indoor,materials.plaster,'Homes • carpenter and potter furnishing');
 add(cloth,indoor,materials.plaster,'Homes • woven cover and standing rug',false);
 add(g,indoor,materials.lantern,'Homes • amber flame',false);
 group.add(facade);scene.add(group);group.visible=false;
 return {group,facade,roofMesh,interior:indoor,y,s};
}
export function createHomes({scene,world}) {
 const grain=layerTexture();
 const materials={
  graining:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92,map:grain,bumpMap:grain,bumpScale:.044}),
  plaster:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82,map:grain}),
  pillow:new T.MeshStandardMaterial({color:0xe9d2a8,roughness:1,bumpMap:grain,bumpScale:.033}),
  lantern:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),
 };
 const entries=new Map(),root=new T.Group();root.name='Homes • shared residences';scene.add(root);
 const keyLight=new T.PointLight(0xffbf84,0,9.3,1.68);
 keyLight.name='Homes • near-field lamp';root.add(keyLight);
 const ww=(s,x,z)=>[s.x+s.dir*x,s.z+s.dir*z];
 const sample=(s,x,z)=>world.height(...ww(s,x,z));
 const atWorld=(e,x,y,z,yaw=e.s.yaw)=>({x:e.s.x+e.s.dir*x,y:e.y+y,z:e.s.z+e.s.dir*z,yaw});
 const local=(s,pos)=>[(pos.x-s.x)*s.dir,(pos.z-s.z)*s.dir];
 const insideXZ=(s,x,z,extra=0)=>Math.abs(x-s.x)<=s.w+extra&&Math.abs(z-s.z)<=s.d+extra;
 for(const s of HOMES){
  const sampleGrid=Array.from({length:25},(_,i)=>sample(s,s.w*((i%5)*.5-1),s.d*(Math.floor(i/5)*.5-1)));
  const bottom=Math.min(...sampleGrid,.08+sample(s,0,s.d+1.63));
  const y=Math.max(...sampleGrid)+.144,steps=[];
  for(let i=0;i<5;i++){
   const z=s.d+.078+i*.304,gy=sample(s,0,z),candidate=y+(gy-y)*(i/4);
   steps.push({z,y:Math.min(0,candidate-y),depth:.322});
  }
  const state=makeOne(root,s,y,steps,bottom,materials);entries.set(s.id,state);
  // Deck heights participate in the ordinary third-person physics; maps and
  // save restoration use the same positions. Walls and furniture are solid.
  const deck=(x,z,h,rx,rz)=>world.addHomeDeck(...ww(s,x,z),y+h,rx,rz);
  const wall=(x,z,hx,hz,h,by=-.055)=>world.addHomeCollider(...ww(s,x,z),Math.max(hx,hz),{halfX:hx,halfZ:hz,y:y+by,height:h});
  deck(0,0,0,s.w+.041,s.d+.041);
  for(const q of steps)deck(0,q.z,q.y,s.kind==='rome'?1.31:1.03,q.depth*.52);
  // A low collision cannot be accidentally climbed through the roof.
  for(const dir of [-1,1]){
   wall(dir*s.w,0,.139,s.d,.27+s.h);
   const gap=(s.w-opening*.5)*.5;
   wall(dir*(opening*.5+gap),s.d,gap,.139,.29+s.h);
   wall(dir*(s.kind==='rome'?2.18:1.46),s.d+.81,.128,.145,2.9);
  }
  wall(0,-s.d,s.w,.147,.26+s.h);
  wall(s.bedX,s.bedZ,bedW*.5,bedL*.5,heightBed+.052,0);
  wall(-s.w+.78,-s.d+.91,.57,.386,.965,0);
  wall(-s.w+.64,s.d-1.026,.513,.331,.61,0);
  // Use one enter/leave trigger on the threshold. It is not a teleport across
  // space, merely an alternative to walking through the unobstructed doorway.
  const [dx,dz]=ww(s,0,s.d+.16), [bx,bz]=ww(s,s.bedX,s.bedZ+1.566);
  world.addInteraction({id:s.id+'-door',type:'homeDoor',x:dx,z:dz,radius:1.94,label:'Дверь · '+s.name,data:{homeId:s.id}});
  world.addInteraction({id:s.id+'-bed',type:'homeBed',x:bx,z:bz,radius:1.79,label:'Двуспальная кровать · отдохнуть',data:{homeId:s.id},canAccess:(x,z)=>insideXZ(s,x,z,-.11)});
 }
 function inside(pos){
  if(!pos||!Number.isFinite(pos.x+pos.y+pos.z))return null;
  for(const {s,y} of entries.values())if(insideXZ(s,pos.x,pos.z,-.075)&&pos.y>=y-.21&&pos.y<y+s.h+1)return s;
  return null;
 }
 function door(id,pos){
  const e=entries.get(id);if(!e)return null;
  if(inside(pos)?.id===id){
   const out=atWorld(e,0,0,e.s.d+1.65,e.s.yaw);
   out.y=world.height(out.x,out.z);return out;
  }
  return atWorld(e,0,0,e.s.d-.84,e.s.yaw+PI);
 }
 function bedSlot(id,slot=0){
  const e=entries.get(id);if(!e||!(slot===0||slot===1))return null;
  return {...atWorld(e,e.s.bedX+(slot===0?-.635:.635),heightBed,e.s.bedZ),pitch:-PI/2};
 }
 function stand(id,slot=0){
  const e=entries.get(id);if(!e||!(slot===0||slot===1))return null;
  return atWorld(e,e.s.bedX+(slot===0?-.674:.674),0,e.s.bedZ+1.62,e.s.yaw+PI);
 }
 function update(pos,camera,time=0){
  const active=inside(pos),view=camera?.position??pos;
  let nearest=null,min=74;
  for(const e of entries.values()){
   const {s,y,group,facade,roofMesh,interior}=e;
   const distance=(view.x-s.x)**2+(view.z-s.z)**2;
   group.visible=distance<180*180;
   if(!group.visible)continue;
   const [cx,cz]=local(s,view),eye=view.y-y;
   const inThis=active?.id===s.id,camInside=Math.abs(cx)<s.w-.03&&Math.abs(cz)<s.d-.03;
   roofMesh.visible=!inThis||camInside&&eye<s.h-.21;
   facade.visible=!inThis||cz<s.d-.01||eye<s.h-.47&&Math.abs(cx)<.71;
   // Keep an open-door view, cull the hidden joinery behind solid walls.
   const sight=cz>s.d-.65&&Math.abs(cx)<s.w+cz*.51;
   const band=(sight?27:13)+(interior.visible?2:0);
   interior.visible=inThis||camInside||distance<band*band;
   if(distance<min||inThis){nearest=e;min=inThis?-1:distance;}
  }
  if(nearest){
   const {s,y}=nearest,isInside=active?.id===s.id;
   keyLight.color.setHex(s.light);
   keyLight.intensity=(isInside?14:4)*(1+.046*Math.sin(time*8.15+.6)+.024*Math.sin(time*14.25));
   keyLight.position.set(s.x-s.dir*(s.w-.75),y+s.h-.50,s.z-s.dir*(s.d-.76));
  }else keyLight.intensity=0;
 }
 return {group:root,inside,door,bed:bedSlot,stand,update,dispose(){scene.remove(root);disposeRenderResources(root,scene);}};
}
