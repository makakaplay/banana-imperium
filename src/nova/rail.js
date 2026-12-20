import * as T from 'three'
import {G,lines,tints,stations,stops,gates,near,clamp} from './atlas.js'
import {railPoint,railMarks,platform,offset,train,count,departures} from './transit.js'
import {plant,tree,white,steel,mint,blue,ink,gold,coral,leaf} from './kit.js'

function station(kit,l,i){
 const s=stations[l][i],end=i===0||i===7,c=tints[l],b=kit.batch(),p=platform(l,s.id)
 const finish=[0x86b9c9,leaf,0xe29d6c,0x766ed1,0x64acb7,0xcc79aa,0xe5724b,0x59d1e4,0xe7be88,0xe58058,steel,blue,gold,0x53b888,0x4899bf][s.id]
 const below=s.level<0
 b.box(0,-.52,0,6,1,39,0xb7c9c6)
 for(const side of [-1,1]){
  b.glow(2.84*side,.018,0,.18,.04,38,c)
  b.box(2.5*side,.026,0,.17,.052,38,gold)
  for(const z of [-17,17]){
   b.box(1.7*side,.58,z,.1,1.15,.82,steel);b.glow(1.7*side,1.19,z,.16,.12,.87)
  }
  b.box(0,.52,side*10,1,.28,4,finish);b.box(0,.31,side*10,.58,.54,3,steel)
  plant(b,0,0,14*side)
 }
 if(below){
  b.box(0,-1.7,0,17,.4,44,ink)
  for(const side of [-1,1]){
   b.box(7.5*side,2.1,0,.5,7.8,43,steel)
   for(let j=-18;j<=18;j+=4)b.box(7.18*side,2,j,.22,4,2.7,finish)
  }
  b.box(0,6.1,0,16,.22,43,ink)
  for(const d of [-1,1]){b.glow(2.4*d,5.84,0,.4,.14,39,0xffedb5);b.glow(6.91*d,1.3,0,.18,.22,41,c)}
 }
 const pillars=(w,h,step,lean=0)=>{
  for(let z=-16;z<=16;z+=step)for(const d of [-1,1])b.box(d*w,h/2,z,.2,h+.39,.26,finish,0,d*lean)
 }
 const roof=(h,w)=>{b.box(0,h,0,w,.24,35,white);b.glow(0,h-.19,0,w*.51,.09,32,0xc0fff5)}
 switch(s.style){
 case 'terminal':
  for(let n=-16;n<=16;n+=4)b.box(0,6+Math.cos(n*.2),n,12,.54,3.8,n%8?white:blue,0,0,Math.sin(n*.2)*.2)
  pillars(1.35,6,8,.28);break
 case 'garden':pillars(1.8,4,8);for(let z=-16;z<=16;z+=8){tree(b,1.9,0,z,4);b.ball(0,5,z,8,2,8,0x93d9bc,0,0,0,'clear')}break
 case 'hearth':for(let j=-16;j<=16;j+=2)for(const d of [-1,1])b.box(3*d,4.9,j,6.4,.31,.43,0xc58961,0,-.27*d);break
 case 'atom':
  for(let i=0;i<5;i++)b.put('ring',0,4.6,0,6,2.1,3,mint,.7*i,.25,0,'lamp')
  b.ball(0,4.6,0,1.5,1.5,1.5,finish);break
 case 'atrium':
  for(let z=-18;z<=18;z+=6){
   b.put('ring',0,0,z,14,10.8,4,gold)
   for(const d of [-1,1])b.box(d*6.86,2,z,.4,7,1,mint)
  }
  b.round(0,2.5,16,2.9,5,2.9,blue);b.glow(0,2.3,17.4,.23,4,.2,l?tints[0]:tints[1]);break
 case 'gallery':for(let z=-14;z<=14;z+=7){b.box(0,4.8,z,13,.4,3.9,white);b.glow(0,4.5,z,9,.12,.3,finish)}break
 case 'goal':pillars(2,5,8,.18);for(let z=-16;z<=16;z+=8)b.box(0,5,z,11,.27,7.5,finish,0,z*.013);break
 case 'sail':for(let d of [-1,1]){b.box(0,3,12*d,.18,6,.25,white);b.put('cone',0,5,10*d,9,3,12,white,0,0,.2*d)}break
 case 'palm':for(let j of [-15,15])tree(b,0,0,j,5,true);for(let j=-13;j<=13;j+=.8)b.box(0,.014,j,4,.04,.68,0xb48657);break
 case 'carnival':for(let n=-15;n<=15;n+=5)b.put('ring',0,1,n,5,8,6,n%2?gold:coral,0,0,0,'lamp');break
 case 'vault':for(let n=-15;n<=15;n+=3)b.box(0,5.1,n,13,.6,1.6,n%2?steel:ink,0,.08);break
 case 'wave':for(let j=-18;j<18;j++)b.glow(0,4.6+.66*Math.cos(j*.45),j,11,.16,.49,0x70e2ff);break
 case 'lantern':for(let j=-16;j<=16;j+=4){b.round(0,4.6,j,.06,2,.06,gold);b.ball(0,3.6,j,.75,1,.75,0xffcb76,0,0,0,'lamp')}break
 case 'terrace':for(let j=-15;j<=15;j+=5){plant(b,1.6,0,j);plant(b,-1.6,0,j);b.box(0,4.5,j,6,.3,4,leaf)}pillars(2,4.5,8);break
 case 'crane':roof(5,7);for(let j=-14;j<=14;j+=7)b.box(2.22,2.6,j,.33,5.8,.33,gold,0,j%2?.15:-.15);break
 }
 for(const z of [-8,8]){
  b.glow(0,3.55,z,4,.1,.44,c)
  kit.sign(b.parent,s.name,0,3.02,z,4.3,c,z<0?0:Math.PI)
 }
 const group=b.finish();group.position.set(p.x,p.y,p.z);group.rotation.y=p.yaw
 return group
}

function carriage(kit,l,index){
 const b=kit.batch(),c=tints[l],doors=[]
 b.box(0,-.32,0,3.28,.6,7.34,ink)
 b.box(0,.015,0,3.14,.06,7.24,0xc2ccbd)
 b.box(0,2.97,0,3.36,.24,7.46,white)
 b.glow(0,2.82,0,.72,.08,6.9,0xc3f9ff)
 for(const d of [-1,1]){
  b.box(0,1.42,d*3.6,3.15,2.9,.12,0x7accde,0,0,0,'clear')
  b.box(0,.42,d*3.57,3.22,.84,.21,white)
  for(const side of [-1,1]){
   b.box(d*1.6,1.57,side*2.2,.07,2.16,2.77,0x73c4d2,0,0,0,'clear')
   b.box(d*1.61,.49,side*2.2,.16,.94,2.87,white)
   b.box(d*1.62,1.45,3.52*side,.16,2.9,.21,white)
   b.box(d*1.61,1.45,.84*side,.16,2.8,.14,steel)
   for(const z of [1.32,2.16,3]){
    b.box(d*1.12,.47,side*z,.79,.27,.68,l?blue:0xa54a4d)
    b.box(d*1.43,.93,side*z,.19,1,.67,l?0x50a7d6:coral,0,.09*d)
   }
   const door=kit.single('box',l?0x398fd0:0xea5d52,b.parent);door.scale.set(.12,2.56,.81)
   doors.push([door,d,side])
  }
  b.glow(1.7*d,2.67,0,.11,.18,7.31,c)
  b.box(1.63*d,2.45,0,.13,.28,7.35,white)
  b.round(.52*d,1.38,1.12,.047,2.74,.047,gold)
 }
 if(index===0||index===3){
  const d=index===0?-1:1
  b.ball(0,.66,d*3.52,3.31,1.95,2.18,white);b.glow(0,.96,4.47*d,1.61,.19,.26,c)
 }
 const mesh=b.finish()
 return {mesh,align(p,f){mesh.position.set(p.x,p.y,p.z);mesh.rotation.set(-p.pitch,p.yaw,0,'YXZ');for(const [door,d,side] of doors)door.position.set(1.65*d,1.29,side*(.4+f*.79))}}
}
export function metro(kit,root,low=false){
 const guideway=kit.batch(),elevated=kit.batch(),tunnel=kit.batch(),hall=new T.Group(),entrances=new Map(),vehicles=new Map()
 root.add(hall)
 for(const s of gates){
  const {x,z,id}=s,c=id===4?mint:id<8?tints[0]:tints[1]
  const b=elevated
  for(const d of [-1,1]){
   b.box(x+d*2.35,G+1.9,z,.32,3.8,3.96,white)
   b.glow(x+d*2.35,G+2,z+2,.35,3.4,.13,c)
  }
  b.box(x,G+3.89,z,5.87,.39,4.88,ink);b.glow(x,G+4.18,z,5.87,.18,4.9,c)
  b.box(x+3.75,G+1.7,z,2.3,3.43,2.35,blue)
  for(let i=0;i<7;i++)b.box(x,G+.07+i*.14,z+1.7-i*.43,3.75,.16,.46,steel)
  b.box(x+.96,G+.54,z+.42,1.5,.18,3.41,ink,0,0,.33)
  b.box(x-3.17,G+1,z+2.1,.84,2,.56,ink);b.glow(x-3.17,G+1.4,z+2.4,.69,.66,.08,c)
 }
 for(const l of [0,1])for(let i=0;i<8;i++){
  const s=stations[l][i],hub=station(kit,l,i);hall.add(hub)
  entrances.set(l+':'+s.id,{hub,s,l})
  if(i===7)continue
  for(const side of [-1,1]){
   const marks=railMarks(l,side)
   const start=i===0?(side===1?-19:19):marks[i]
   const end=i===6?marks[7]+(side===1?19:-19):marks[i+1]
   const steps=Math.ceil((end-start)/3)
   for(let j=0;j<steps;j++){
   const point=n=>railPoint(l,side,start+(end-start)*n/steps)
   const p=point(j),q=point(j+1)
   const underground=Math.min(p.y,q.y)<G+.46
   const b=guideway
   const shift=(p,x,y)=>({...offset(p,x,0),y:p.y+y})
   b.beam(shift(p,0,-.83),shift(q,0,-.83),3.7,steel,'solid',.61)
   for(const k of [-1,1])b.beam(shift(p,k*1.18,-.46),shift(q,k*1.18,-.46),.18,tints[l],'lamp',.11)
   if(j%2===0)b.box(p.x,p.y-.5,p.z,3.54,.12,.32,ink,p.yaw)
   if(underground){
    const b=tunnel
    if(Math.hypot(p.x-s.x,p.z-s.z)<21||Math.hypot(q.x-stations[l][i+1].x,q.z-stations[l][i+1].z)<21)continue
    if(j%3===0)b.put('ring',p.x,p.y+1.33,p.z,5.5,5.3,4,steel,p.yaw)
    for(const k of [-1,1])b.beam(shift(p,2.68*k,1.2),shift(q,2.68*k,1.2),.12,ink,'solid',5.3)
    b.beam(shift(p,0,3.78),shift(q,0,3.78),5.5,ink,'solid',.19)
   }else if(j%5===0&&p.y>G+1&&roadClear(p)){
    b.box(p.x,(p.y+G-1)/2,p.z,1.23,p.y-G-1,1.39,white,p.yaw)
   }
  }
 }
 }
 const rails=guideway.finish()
 rails.name='NOVARIUS guideway'
 root.add(rails)
 function roadClear(p){return Math.abs(Math.abs(p.x)%80-40)>10&&Math.abs(Math.abs(p.z+1110)%80-40)>10}
 const top=elevated.finish(),bottom=tunnel.finish();root.add(top,bottom)
 let last=-1,signs=[]
 function frame(p,t,m,under){
  top.visible=!under||p.y>-3;bottom.visible=under||m?.kind==='train'||m?.kind==='platform'
  const stamp=[Math.floor(t/2),Math.floor(p.x/25),Math.floor(p.z/25),m?.id].join('|')
  if(stamp!==last){
   signs.forEach(o=>kit.free(o));signs=[];last=stamp
   for(const s of gates)if(near(p,s,80))signs.push(kit.sign(root,'M   '+s.name,s.x,G+4.98,s.z+2.42,7,s.id<8?tints[0]:tints[1]))
   for(const {s,hub,l} of entrances.values())if(near(p,s,60)){
    const d=departures(l,s.id,t)[0]
    signs.push(kit.sign(hub,'→ '+stops[d.end].name+'   '+(d.seconds>0?Math.ceil(d.seconds)+' с':'посадка'),0,2.3,-4,4.9,tints[l]))
   }
  }
  for(const {s,hub,l} of entrances.values())hub.visible=near(p,s,low?150:230)&&(s.y>=G?!under:under&&Math.abs(p.y-s.y)<7)
  for(const l of [0,1])for(let k=0;k<count;k++){
   const v=train(l,k,t),key=l*count+k,inside=m?.kind==='train'&&m.k===k&&m.l===l
   const show=inside||near(p,v,low?118:200)&&((v.y<G-.4)===under)
   let cars=vehicles.get(key)
   if(show&&!cars){
    cars=v.cars.map((_,i)=>carriage(kit,l,i));vehicles.set(key,cars)
    for(const c of cars)root.add(c.mesh)
   }
   cars?.forEach((c,i)=>{c.mesh.visible=show;if(show)c.align(v.cars[i],v.door)})
  }
 }
 return frame
}
