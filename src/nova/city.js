import * as T from 'three'
import {C,G,clamp,bed,ground,pt,boardwalks,blocks,roads,venues,doors,sites,outside,gates,stops,islands,hash,near,districts,roadDistance,buses} from './atlas.js'
import {attraction} from './transit.js'
import {tree,plant,white,steel,ink,gold,mint,blue,leaf,coral} from './kit.js'

function terrain(parent,low){
 for(const [x,z,rx,rz] of islands){
  const n=rx>200?(low?180:315):72
  const mesh=new T.PlaneGeometry(rx*2+100,rz*2+108,n,n).rotateX(-Math.PI/2)
  const pos=mesh.attributes.position,colors=[],tone=new T.Color()
  for(let i=0;i<pos.count;i++){
   const a=x+pos.getX(i),b=z+pos.getZ(i),h=bed(a,b)
   pos.setY(i,h)
   const far=Math.abs(a)>400||Math.abs(b-C)>400
   const c=h>8?0x758175:h>G+.03?0x649861:h<2.35?0xeed49f:far?0x86b579:0x9caea5
   tone.set(c).multiplyScalar(.96+.06*Math.sin(.11*b+.08*a))
   colors.push(tone.r,tone.g,tone.b)
  }
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));mesh.computeVertexNormals()
  const ground=new T.Mesh(mesh,new T.MeshStandardMaterial({vertexColors:true,roughness:.92}))
  ground.name='terrain-novarius';ground.position.set(x,0,z);ground.receiveShadow=true;ground.userData.own=true;parent.add(ground)
 }
}
function streets(b){
 for(const [x,z,u,v] of boardwalks){
  const vertical=u===x,length=vertical?v-z:u-x
  const strip=(offset,y,w,h,c,mat='solid',start=0,len=length)=>{
   const a=start+len/2
   b.put('box',x+(vertical?offset:a),G+y,C+z+(vertical?a:offset),vertical?w:len,h,vertical?len:w,c,0,0,0,mat)
  }
  const main=Math.abs(vertical?x:z)===40
  strip(0,-.52,18.6,1.08,0xb6c4bd)
  strip(0,.036,main?13:11,.04,main?0x3e555f:0x506671,'road')
  for(const s of [-1,1]){
   strip(s*6.72,.065,1.13,.025,0x378d88)
   strip(s*5.31,.069,.11,.022,white)
   if(length>800||Math.abs(x)>400)strip(s*8.9,.13,.23,.22,steel)
  }
  for(let i=3;i<length-3;i+=8)strip(0,.068,.13,.022,0xf6e4ad,'solid',i,3.8)
  for(let i=0;i<length;i+=40){
   const X=x+(vertical?7.95:i),Z=C+z+(vertical?i:7.95)
   if(i%80===40)continue
   b.put('thin',X,G+2.7,Z,.15,5.4,.15,steel)
   b.glow(X,G+5.33,Z,.23,.14,1.7,0xffedb5)
  }
 }
 for(const x of roads)for(const z of roads){
  b.box(x,G+.066,C+z,13,.05,13,0x475c63)
  for(let i=-4;i<=4;i++)b.box(x+i,G+.105,C+z+7,.49,.02,2.2,white)
  b.box(x+7.5,G+1.6,C+z-7.5,.18,3.2,.18,steel);b.box(x+7.5,G+3.1,C+z-7.5,.5,1.1,.4,ink)
  b.glow(x+7.5,G+3.25,C+z-7.27,.31,.3,.06,(x+z)%160?mint:coral)
 }
 for(const s of [-1,1]){
  const x=s*240
  b.box(x,G-.57,C+469,12,1.17,44,0xd7d3bd)
  for(let i=-1;i<=1;i+=2){
   b.box(x+5.6*i,G+.22,C+480,.3,.42,21,blue)
   for(let j=0;j<4;j++)b.round(x+4.9*i,G-1,C+490-7*j,.5,3.2,.5,steel)
   b.box(s*160+12*i,G-.47,C,4,1,926,0xdbcab1)
  }
  for(const z of roads)for(const side of [-1,1]){
   b.box(160*s+side*9.5,G-1.6,C+z,1,3.4,17,steel)
   b.glow(160*s,G-.6,C+z+side*9.3,25,.15,.13)
  }
  for(let j=0;j<4;j++){
   const z=C+(s<0?-120:120)
   b.box(555*s+j*27*s,G-2.6,z,3.1,5,16,steel)
   for(const side of [-1,1]){
    b.box(560*s,G+6,z+8*side,1,12,1,white)
    b.beam({x:560*s,y:G+12,z:z+8*side},{x:(540+j*16)*s,y:G,z:z+8*side},.16,white)
   }
  }
 }
 for(const p of buses.flat()){
  b.box(p.x+8,G+1.43,p.z,1.8,2.8,.12,blue);b.glow(p.x+8,G+2.9,p.z,2,.17,1.2,mint)
 }
}
const palette=[0x336781,0x427e89,0x5184a0,0x497678,0x767a89,0x437384,0x355468,0x79a7a5]
function tower(b,p,detail){
 const {x,z,n,shape,d,h,w}=p,tint=districts[d].tint
 const cl=palette[(n+d)%palette.length],cap=n%3?white:0xbfcfcb
 const body=(t,y,width,height,depth,dx=0,dz=0,a=0)=>b.put(t,x+dx,G+y,z+dz,width,height,depth,cl,a,0,0,'glass')
 if(!detail){
  b.box(x,G+2.1,z,w+1,4.2,w+1,cap)
  if(shape===0){
   body('round',h*.5,w,h,w);b.round(x,G+h,z,w+1,.96,w+1,cap)
   b.round(x,G+h+2,z,w*.63,4,w*.63,cl)
  }else if(shape===1){
   for(const s of [-1,1]){
    const H=h*(s>0?1:.73)
    body('box',H/2,w*.48,H,w*.82,s*w*.235,s*.9)
    b.box(x+s*w*.235,G+H,z+s*.9,w*.5,.92,w*.85,cap)
   }
  }else if(shape===2){
   for(let j=0;j<4;j++){
    const a=1-j*.1
    body('box',h*(j+.5)/4,w*a,h/4,w*a,0,0,.085*j)
    b.box(x,G+h*(j+1)/4,z,w*a+1,.68,w*a+1,cap,.085*j)
   }
  }else{
   body('box',h*.5,w,h,w*.91)
   b.box(x,G+h,z,w+1,1,w*.94,cap)
   for(const s of [-1,1])b.box(x+s*w*.49,G+h*.5,z,.92,h+1,w*.96,cap)
   if(shape===4)b.box(x,G+h+2,z,.33*w,4,w*.66,steel)
  }
  if(h>53)b.glow(x,G+h+.64,z+w*.33,w*.62,.31,.4,tint)
  return
 }
 const front=z+w*.5
 b.box(x,G+1.83,front+.51,5,3.6,.18,ink)
 b.box(x,G+3.88,front+.99,7,.25,2.7,white)
 b.glow(x,G+3.63,front+1.82,5,.11,.16,tint)
 for(const s of [-1,1]){
  b.box(x+5*s,G+.27,front+1.2,2.6,.55,1.5,white)
  b.ball(x+5*s,G+.91,front+1.2,2.45,1.42,1.31,leaf)
 }
 for(let i=7;i<h;i+=shape===4?4:12){
  const a=shape===2?1-.1*Math.floor(i/h*4):1
  if(shape===0)b.round(x,G+i,z,w+.86,.31,w+.86,cap)
  else if(shape!==1)b.box(x,G+i,z,w*a+.71,.31,w*a+.71,cap,shape===2?.085*Math.floor(i/h*4):0)
 }
 if(h>80)b.put('thin',x,G+h+4,z,.28,9,.28,steel)
}
function crane(b,x,z,h){
 for(let i=-1;i<=1;i+=2){
  b.box(x+i*1.1,G+h/2,z,.49,h,.7,gold)
  b.beam({x:x+i*1.1,y:G+h,z},{x:x+10*i,y:G+h-4,z},.21,ink)
 }
 for(let i=0;i<h-4;i+=2)b.box(x,G+i,z,2.7,.26,.7,gold)
 b.box(x-3,G+h-4,z,27,.87,1.2,gold)
 b.box(x+8,G+h-5,z,4,2,2,blue)
 b.box(x-11,G+h*.6,z,.11,h*.61,.12,ink)
}
function landmark(b,v){
 const {x,z,key:k,i,type}=v,c=districts[districts.length>i?i:i%12].tint
 const y=G
 if(!outside(v)){
  const h=({loft:91,condo:54,vista:64,hotel:43,suite:43,sky:196})[k]??(type==='firm'?16:type==='sport'?10:8+i%6)
  b.box(x,y+.13,z,20,.26,19,white)
  if(k==='sky'){
   for(let n=0;n<6;n++){
    const w=17-n*1.45
    b.put('round',x,y+16+n*32,z,w,32,w,0x28698b,0,0,0,'glass')
    b.round(x,y+32+n*32,z,w+1.4,.94,w+1.4,white)
    b.round(x,y+31+n*32,z,w+.6,.41,w+.6,mint,0,0,0,'lamp')
   }
   for(let n=0;n<12;n++){
    const a=n*Math.PI/6
    b.beam({x:x+9.4*Math.cos(a),y,z:z+9.4*Math.sin(a)},{x:x+3*Math.cos(a+.6),y:y+201,z:z+3*Math.sin(a+.6)},.43,white)
   }
   for(const u of [149,183]){b.round(x,y+u,z,22,4,22,white);b.round(x,y+u+.15,z,22.3,2.8,22.3,blue)}
   b.put('cone',x,y+201,z,4,23,4,gold)
  }else if(type==='garden'||type==='fish'){
   b.ball(x,y,z,20,20,20,0x65ccb9,0,0,0,'clear')
   for(let u=0;u<8;u++)b.put('ring',x,y,z,20,20,4,white,u*Math.PI/8)
   b.round(x,y+.4,z,19,1,19,blue)
   if(k==='falls'){
    b.box(x,y+10,z-4,9,20,4,steel);b.box(x,y+11,z-1.8,7.8,18,.4,0x73ddfc)
    for(let i=-2;i<=2;i++)b.glow(x+i*1.4,y+11,z-1.5,.12,17,.14,0xb7ecf2)
   }
  }else{
   const kind=i%3?'box':'round'
   b.put(kind,x,y+h/2,z,17.4,h,17.4,i%2?0x428692:0x385c72,0,0,0,'glass')
   for(let j=4;j<=h;j+=5)b.put(kind,x,y+j,z,18.6,.55,18.6,i%2?white:0xc2dadc)
   b.put(kind,x,y+h,z,19.5,1.1,19.5,white)
   for(const s of [-1,1])b.box(x+s*7,y+h*.51,z+6,.9,h,3,white)
   if(k==='football')for(const s of [-1,1])b.put('ring',x,y+9,z,22,19,13,coral,0,s*.3,Math.PI/2)
   if(k==='power')for(let j=-1;j<2;j++)b.box(x+5*j,y+h+1.6,z,4.7,.3,12,blue,0,0,.21)
  }
  if(k==='power'||k==='garage'){
   for(const s of [-1,1])for(let i=-1;i<=1;i++){
    b.box(x+i*5,y+h+1,z+4*s,4.74,.23,5.2,0x204c76,0,0,-.24)
    for(let n=0;n<4;n++)b.glow(x+i*5,y+h+.42*n+.48,z+4*s+1.7*n-2.55,4.65,.054,.04,mint)
   }
   for(const s of [-1,1]){
    b.box(x+6*s,y+1,z+11,1.1,2.2,1.1,blue)
    b.glow(x+6*s,y+1.6,z+11.58,.8,.42,.13,mint)
   }
  }
  b.box(x,y+1.9,z+8.84,5.2,3.8,.4,ink)
  for(const s of [-1,1])b.glow(x+2.64*s,y+1.95,z+9.1,.15,3.9,.14,c)
  b.box(x,y+4.16,z+9.12,9.5,.38,4,white)
  b.glow(x,y+3.98,z+11.17,9.5,.18,.11,c)
  for(const s of [-1,1])plant(b,x+s*4,y,z+10)
 }else if(type==='secret'){
  for(let j=0;j<7;j++){
   const a=j*Math.PI/6
   b.put('gem',x+5*Math.cos(a),y+5*Math.sin(a),z,4,4,7,0x637b77,a)
  }
  b.put('gem',x,y+1.1,z,1.32,2,1.32,gold,0,0,0,'lamp')
 }else if(type==='wheel'){
  for(const s of [-1,1])b.box(x+3*s,y+6,z,.56,14,.62,white,0,s*.43)
  b.put('ring',x,y+12,z,20.8,20.8,7,coral)
  for(let i=0;i<8;i++)b.box(x,y+12,z,20,.14,.18,white,0,i*Math.PI/8)
 }else if(type==='rail'||type==='slide'){
  for(let i=0;i<80;i++){
   const p=attraction(v,i*.3)
   b.beam(p,attraction(v,(i+1)*.3),type==='rail'?1.5:2,type==='rail'?coral:0x4bbbe8,'solid',.34)
   if(i%5===0)b.round(p.x,(p.y+y)/2,p.z,.46,p.y-y,.46,steel)
  }
  if(type==='slide')b.round(x,y+.13,z+6,10,.21,7,0x50c4de)
 }else if(type==='spin'){
  b.round(x,y+.16,z,14,.32,14,white);b.put('cone',x,y+4.6,z,15,2.3,15,coral);b.round(x,y+2,z,.8,4,.8,gold)
 }else if(type==='wedding'){
  b.put('ring',x,y+2,z,7,7,6,white);b.box(x,y+.08,z+5,3,.12,10,0xf0ac9b)
  for(let n=0;n<12;n++)b.ball(x+3.35*Math.cos(n*.27),y+2+3.35*Math.sin(n*.27),z,.75,.73,.75,n%2?coral:white)
 }else if(type==='works'){
  for(let n=0;n<7;n++)b.box(x-18+n*6,y+5,z,1,10,1,steel)
  b.box(x,y+10,z,42,.61,20,white);crane(b,x-10,z-17,25);crane(b,x+20,z+12,21)
  for(let n=0;n<14;n++)b.box(x-24+n*4,y+.85,z+13,3.8,1.7,.19,n%2?gold:ink)
  for(let n=0;n<5;n++)b.round(x-12+n*2.7,y+1,z+7,2,5,2,steel,0,0,1.57)
  // Excavator and the unpaved strip north of the terminal.
  b.box(x+15,y+1.55,z+6,4.7,1.9,3.8,gold)
  b.box(x+16,y+3.2,z+6,2.15,1.72,3.1,blue)
  for(const d of [-1,1])b.box(x+15,y+.62,z+6+1.65*d,5.1,1.24,.76,ink)
  b.box(x+11.8,y+3,z+6,5.4,.61,.53,gold,0,-.8)
  b.box(x+9,y+3,z+6,4.7,.48,.56,gold,0,1.21)
  b.box(x+8,y+.77,z+6,1.7,1.24,2.21,ink)
  for(let i=0;i<13;i++)b.box(x-74+i*6,y+.37,z-41,.35,.74,.35,gold)
 }else{
  b.round(x,y+.05,z,22,.12,22,white)
  if(k==='jets'){b.round(x,y+.23,z,16,.39,16,blue);b.round(x,y+.46,z,15,.1,15,0x57cde4)}
  else{b.round(x,y+.57,z,6,1,6,steel);for(let n=0;n<4;n++)b.put('ring',x,y+4.8,z,7,7,4,mint,n*.8,.3,0,'lamp')}
 }
}
export function outdoors(kit,root,low){
 const land=new T.Group();root.add(land);terrain(land,low)
 const buildings={},base=kit.batch(),walls=[],chunks=new Map()
 const wall=(p,halfX,halfZ,height)=>walls.push({x:p.x,z:p.z,halfX,halfZ,height,y:G,r:Math.hypot(halfX,halfZ)})
 streets(base)
 for(const v of venues){
  const local=kit.batch();landmark(local,v);land.add(buildings[v.key]=local.finish())
  if(!outside(v))wall(v,8.85,9,v.key==='sky'?213:80)
  else if(['wheel','rail','slide','spin','works'].includes(v.type))wall(v,8,7,20)
  else if(v.key==='jets'||v.key==='forum')wall(v,v.key==='jets'?7.42:3,v.key==='jets'?7.42:3,6)
 }
 for(const p of blocks){
  tower(base,p,false);wall(p,p.w/2+.5,p.w/2+.5,p.h)
  const x=Math.floor(p.x/120),z=Math.floor(p.z/120),key=x+'|'+z
  if(!chunks.has(key))chunks.set(key,{x:120*x+60,z:z*120+60,lots:[]})
  chunks.get(key).lots.push(p)
 }
 for(let i=0;i<360;i++){
  const x=hash(i+80)*934-467,z=C+hash(i+650)*902-451
  if(ground(x,z)!==G||roadDistance(x,z)<11||venues.some(v=>near(v,{x,z},16))||blocks.some(v=>near(v,{x,z},16))||gates.some(v=>near(v,{x,z},9)))continue
  tree(base,x,G,z,3+hash(i)*5,i%3===0)
 }
 for(let i=0;i<65;i++){
  const s=i%2?1:-1,x=s*(409+hash(55+i)*40),z=C-220+hash(i+4)*434
  if(bed(x,z)===G&&roadDistance(x,z)>6)tree(base,x,G,z,5+hash(i)*5)
 }
 for(let j=0;j<2;j++)crane(base,188+j*12,C+454,17+j*4)
 const lifts=[0,1].map(j=>{
  const cable=kit.single('thin',ink,land),b=kit.batch()
  b.box(0,0,0,5.6,2.4,2.38,j?blue:coral)
  for(const z of [-1.22,1.22])for(let i=-5;i<=5;i++)b.box(i*.52,0,z,.06,2.3,.065,white)
  b.box(0,1.4,0,5.73,.34,2.45,gold)
  const unit=b.finish();land.add(unit)
  return (time,stamp)=>{
   const age=time-stamp-j*2,working=age>=0&&age<11
   const u=working?age/11:(time/24+j*.5)%1
   const reach=working?clamp((u-.22)*1.8):.5-.5*Math.cos(u*6.28)
   const x=188+j*12+6.6-19.2*reach,top=G+13+j*4,z=C+454
   const y=working?G+1.26+Math.min(1,u*4,(1-u)*4)*(8+j*3):top-4.9-Math.cos(6.28*u)*1.5
   cable.position.set(x,(y+1.4+top)*.5,z);cable.scale.set(.092,top-y-1.4,.092)
   unit.position.set(x,y,z)
  }
 })
 for(let i=0;i<18;i++)base.box(179+7*(i%3),G+1+2*Math.floor(i/9),C+435+3*(Math.floor(i/3)%3),6.5,2,2.8,[blue,coral,gold][i%3])
 for(const s of [-1,1])for(let i=0;i<7;i++)tree(base,240+s*6,G,C+429+i*6,5,true)
 land.add(base.finish())
 const animated=kit.batch()
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  animated.round(5*Math.sin(a),.5,5*Math.cos(a),.27,1,.27,mint,0,0,0,'lamp')
 }
 const spray=animated.finish();spray.position.set(sites.jets.x,G+.5,sites.jets.z);land.add(spray)
 const signs=new Map(),moving=[]
 for(let i=0;i<10;i++){
  const group=kit.batch();group.box(0,.3,0,2,.6,1.63,i%2?coral:gold);group.box(0,1.85,0,2,.16,1.68,white)
  for(const n of [-1,1])group.box(n*.89,1,0,.09,1.6,.12,ink)
  const m=group.finish();land.add(m);moving.push(m)
 }
 let scan=0
 function frame(p,time,under,room,mode,unloaded){
  for(const v of venues)buildings[v.key].visible=v.key!==room&&near(p,v,v.key==='sky'?1300:low?235:380)
  land.visible=!under
  if(under)return
  for(const lift of lifts)lift(time,unloaded)
  spray.scale.y=3+2*Math.sin(time*2.5)+Math.cos(time*4)
  for(const [i,m] of moving.entries()){
   const q=attraction(sites.park,time-(mode?.key==='park'?mode.start:0)+2.4*i);m.position.set(q.x,q.y-.24,q.z)
  }
  if(scan++%8)return
  for(const c of chunks.values()){
   if(!c.node&&near(p,c,low?165:240)){
    const b=kit.batch();for(const lot of c.lots)tower(b,lot,true)
    land.add(c.node=b.finish())
   }else if(c.node&&!near(p,c,low?215:310)){kit.free(c.node);c.node=null}
  }
  for(const v of doors){
   if(!signs.has(v.key)&&near(p,v,92)){
    const sign=kit.sign(land,v.name,v.x+(outside(v)?6.4:0),G+(outside(v)?3.85:5.25),v.z+1,outside(v)?5.9:9.3,districts[v.i%12].tint)
    signs.set(v.key,sign)
   }else if(signs.has(v.key)&&!near(p,v,132)){kit.free(signs.get(v.key));signs.delete(v.key)}
  }
 }
 return {land,walls,frame}
}
