// Sweet Home • shared metre-scale, baked vertex-colour mesh workshop.
// One draw for a solid object; only lamps/fire receive a second emissive pass.
// No texture downloads, imported models or per-object dynamic lights.
import * as T from 'three';
import { Kit, seed, at, between } from '../jungle/kit.js';
export {seed,at,between};
export const pi=Math.PI, turn=pi*2,s=Math.sin,c=Math.cos,pm=[-1,1];
export const wood=0x875332,cedar=0xab6d40,oak=0xd39857,dark=0x543a2a,
 rope=0xd9b782,gold=0xd4a249,bronze=0x96663a,coal=0x343030,ink=0x1c342f,
 linen=0xffe6b6,cream=0xfff0d7,teal=0x267875,red=0xb34a37,green=0x568348,
 clay=0xb9583d,yellow=0xffb835,sea=0x55aca7,leaf=0x375c3c;
const accents={jade:teal,teal,green:0x68844f,terracotta:clay,clay,blue:0x4879ae,ocean:0x36688b,
  pink:0xce7481,rose:0xc16877,sand:0xe9c887,cream,white:cream,red,gold,plum:0x86506b,
  bluegrey:0x556875,yellow,black:coal,brown:wood,natural:oak,wood,oak,cedar,ivory:linen,bamboo:0xc69657,
  stone:0xb8a284,marble:0xe7d3b5,plaster:0xe2bc8e,walnut:0x774632,tile:0xbd7655,terracottaTile:0xbc5c38,
  teak:0x9e6643,palm:0xbdb373,mosaic:0xf0cd91,slate:0x706f6b,pearl:0xf4e4cc,coral:0xdd7062};
export function tint(value,fallback){
 if(typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=0xffffff)return value;
 if(typeof value==='string'){
  if(Object.hasOwn(accents,value))return accents[value];
  if(/^#?[0-9a-f]{6}$/i.test(value))return parseInt(value.replace('#',''),16);
 }
 return fallback;
}
let mats;
// Called once when leaving the game, never when closing the editor.
export function takeStudioMaterials(){
 const previous=Object.values(mats||{});
 mats=undefined;
 return previous;
}
function shared(){
 if(mats)return mats;
 const r=seed(5711),size=128,bytes=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*turn/size,v=y*turn/size;
  const ridge=v*19+2.25*s(3*u+v)+.8*s(u*4-v)+.5*s(u*5+3*v);
  const a=Math.round(230+4*c(2*u+3*v)+5*s(ridge)+6*s(ridge*2)+r(-10,10));
  bytes.set([a,a,Math.min(255,a+2),255],4*(x+y*size));
 }
 const grain=new T.DataTexture(bytes,size,size);
 grain.name='Sweet Home • fibre';grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipMapLinearFilter;grain.anisotropy=2;
 grain.generateMipmaps=true;grain.needsUpdate=true;
 mats={
  solid:new T.MeshStandardMaterial({name:'Sweet Home • satin',map:grain,vertexColors:true,roughness:.8,metalness:.028,side:T.DoubleSide}),
  glow:new T.MeshBasicMaterial({name:'Sweet Home • amber',vertexColors:true,side:T.DoubleSide,toneMapped:false}),
  glass:new T.MeshStandardMaterial({name:'Sweet Home • glass',vertexColors:true,roughness:.18,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide})
 };
 return mats;
}
const pow=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
// Bevelled fabric and hand-thrown ceramics: superellipsoid latitude loops.
export class Piece extends Kit{
 constructor(){super();this.bands=[];}
 rod(a,b,r,color=wood,rt=r,n=7,caps=true){this.bar(a,b,r,rt,color,n,caps);}
 path(points,r,color=wood,n=6){
  for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,color,r,n,i===1||i===points.length-1);
 }
 ring(x,y,z,rx,rz,r,color=gold,n=14){
  this.path(Array.from({length:n+1},(_,i)=>[x+rx*s(i*turn/n),y,z+rz*c(i*turn/n)]),r,color,5);
 }
 soft([x,y,z],w,h,d,color,exp=.52,yaw=0,n=12,lat=6,roll=0){
  const begin=this.xyz.length/3,cy=c(yaw),sy=s(yaw),cr=c(roll),sr=s(roll);
  let lower;
  for(let i=0;i<=lat;i++){
   const a=pi*(i/lat-.5),u=pow(c(a),exp),v=h*.5*pow(s(a),exp);
   const upper=Array.from({length:n},(_,j)=>{
    const b=turn*j/n,lx=.5*w*u*pow(s(b),exp),lz=.5*d*u*pow(c(b),exp);
    const tx=cr*lx-sr*v;
    return [x+tx*cy+lz*sy,y+sr*lx+cr*v,z+lz*cy-tx*sy];
   });
   if(i)for(let j=0;j<n;j++){
    const k=(j+1)%n;
    if(i===1)this.tri(lower[j],upper[k],upper[j],color,.69);
    else if(i===lat)this.tri(lower[j],lower[k],upper[k],color,1.05);
    else this.quad(lower[j],lower[k],upper[k],upper[j],color,.72+.34*(i-1)/lat,.72+.34*i/lat);
   }
   lower=upper;
  }
  this.bands.push([begin,this.xyz.length/3]);
 }
 oval(x,y,z,w,h,d,color,n=10,lat=6,roll=0){this.soft([x,y,z],w,h,d,color,1,0,n,lat,roll);}
 // Fanned, ridged blade with its own bend. Used for palm, hibiscus and herbs.
 blade([x,y,z],a,length,width,lift,color,bend=.22){
  const p=(t,u)=>[x+s(a)*length*t+c(a)*u,y+t*lift+bend*s(pi*t)-Math.abs(u)*.42,z+c(a)*length*t-s(a)*u];
  for(let j=0;j<4;j++){
   const t=j/4,b=t+.25,v=width*s(pi*t),w=width*s(pi*b);
   this.quad(p(t,v),p(t,0),p(b,0),p(b,w),color,.67+.08*j,.74+.08*j);
   this.quad(p(t,0),p(t,-v),p(b,-w),p(b,0),color,.76+.07*j,.85+.07*j);
  }
 }
 legs(w,d,h,r=.045,color=wood,x=0,z=0,splay=.03){
  for(const a of pm)for(const b of pm)this.rod([x+a*(w*.5+splay),0,z+b*(d*.5+splay)],[x+a*w*.5,h,z+b*d*.5],r*.78,color,r);
 }
 mesh(name,material='solid'){
  if(!this.xyz.length)return;
  const g=this.geometry();g.deleteAttribute('stir');g.name='Sweet Home • '+name;
  if(this.bands.length){
   // Smooth just sculpted pieces; adjacent timber and hardware keep crisp seams.
   const normal=g.attributes.normal,v=new T.Vector3();
   for(const [from,to] of this.bands){
    const averaged=new Map(),refs=[];
    for(let i=from;i<to;i++){
     const x=Math.round(this.xyz[i*3]*1e5),y=Math.round(this.xyz[i*3+1]*1e5),z=Math.round(this.xyz[i*3+2]*1e5),key=x+':'+y+':'+z;
     if(!averaged.has(key))averaged.set(key,new T.Vector3());
     refs.push(averaged.get(key).add(v.fromBufferAttribute(normal,i)));
    }
    for(const n of averaged.values())n.normalize();
    for(let i=from;i<to;i++){const n=refs[i-from];normal.setXYZ(i,n.x,n.y,n.z);}
   }
  }
  g.computeBoundingBox();
  const mesh=new T.Mesh(g,shared()[material]);mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=material==='solid';
  return mesh;
 }
}
export function batch(name,draw){
 const group=new T.Group();group.name=name;
 const main=new Piece(),glow=new Piece(),glass=new Piece();
 draw(main,glow,glass);
 for(const [kit,tag,material] of [[main,name,'solid'],[glow,'glow','glow'],[glass,'glass','glass']]){
  const mesh=kit.mesh(tag,material);if(mesh)group.add(mesh);
 }
 return group;
}
export function vase(k,x,y,z,height,color=clay,band=linen,handles=true){
 const p=(u,v)=>[x+u*height,y+v*height,z],r=.32*height;
 k.loft([x,y,z],[[0,.46*r],[.07*height,.58*r],[.39*height,r],[.64*height,.92*r],[.8*height,.43*r],[.92*height,.4*r],[height,.53*r]],12,color);
 for(const [h,w] of [[.33,.96],[.58,.96],[.95,.49]])k.post(p(0,h),.035*height,w*r,band,12);
 k.post(p(0,1.002),.008*height,.4*r,coal,12);
 if(handles)for(const a of pm)k.path([p(.12*a,.91),p(.26*a,.88),p(.35*a,.73),p(.27*a,.56)],.035*height,band);
}
export function flowers(k,x,y,z,scale=1,accent=red){
 for(let i=0;i<5;i++){
  const a=i*turn/5,top=[x+.205*s(a)*scale,y+(.32+.09*(i%3))*scale,z+.205*c(a)*scale];
  k.rod([x,y,z],top,.011*scale,leaf,.008*scale,4);
  k.blade([x,y+.07*scale,z],a+.48,.31*scale,.06*scale,.19*scale,green,.04*scale);
  for(let j=0;j<5;j++)k.blade(top,a+turn*j/5,.112*scale,.04*scale,.05*scale,i%2?accent:0xe9825b,.03*scale);
  k.oval(...at(top,0,.04*scale,0),.049*scale,.068*scale,.049*scale,yellow,6,4);
 }
}
export function banana(k,x,y,z,scale=1,a=0,color=yellow){
 const p=(u,v)=>[x+u*c(a)*scale,y+v*scale,z-u*s(a)*scale],spine=[];
 for(let i=-3;i<=3;i++)spine.push(p(i*.092,.015*i*i+.018*i));
 for(let i=0;i<6;i++)k.rod(spine[i],spine[i+1],scale*(.045+.029*s(pi*i/6)),color,scale*(.045+.029*s(pi*(i+1)/6)),7);
 k.rod(spine[6],p(.33,.255),.042*scale,leaf,.026*scale,6);
 k.rod(spine[0],p(-.296,.108),.035*scale,dark,.019*scale,6);
}
export function litLantern(k,glow,x,y,z,scale=1,color=bronze){
 const p=h=>[x,y+h*scale,z];
 k.post(p(0),.075*scale,.2*scale,color,8,.17*scale);
 glow.loft(p(.04),[[0,.134*scale],[.18*scale,.16*scale],[.36*scale,.136*scale]],8,0xffcb70);
 for(let i=0;i<4;i++){const a=i*pi/2+.63;k.post([x+.15*s(a)*scale,y+.06*scale,z+.15*c(a)*scale],.36*scale,.018*scale,color,4);}
 k.post(p(.39),.11*scale,.22*scale,color,8,.084*scale);
 k.post(p(.5),.05*scale,.045*scale,gold,8);
}

