import * as T from 'three'
import {sites,district,hash} from './atlas.js'
import {isHome,roomHeight,roomDefault,paint,pulse} from './state.js'
import {plant,furniture,white,steel,mint,blue,ink,gold,coral,leaf} from './kit.js'

export function interior(kit,root){
 let key='',node,anim=[],doorL,doorR
 function build(v,f,r,mode){
  const b=kit.batch(),a=district(v).tint,home=isHome(v)
  const accent=home?paint[r.paint[0]]:a,water=v.key==='deep'||v.type==='fish'
  b.box(0,-.16,0,18,.3,18,home?paint[r.paint[1]]:v.i%2?0xaac2bc:0xcfa780)
  b.box(0,4.49,0,18,.22,18,home?paint[r.paint[2]]:white)
  for(const s of [-1,1]){
   b.box(8.81*s,2.2,0,.26,4.4,18,accent,0,0,0,r.shade?'solid':'clear')
   b.box(8.66*s,.41,0,.44,.82,18,accent)
   b.box(5.25*s,2.2,8.85,7.5,4.4,.28,accent)
   b.box(s*8.15,2.2,-8.8,1.64,4.4,.21,accent)
   b.glow(s*5,4.32,0,.26,.06,14,r.light?0xffefb4:blue)
   for(let z=-8;z<=8;z+=4)b.box(8.76*s,2.21,z,.29,4.42,.21,steel)
   for(const z of [-7,7])plant(b,7.4*s,0,z)
  }
  b.box(0,2.18,-8.82,15,4.4,.2,water?0x329abb:blue,0,0,0,r.shade?'solid':'clear')
  b.box(0,.29,-8.65,17,.59,.3,accent)
  for(let n=-6;n<=6;n+=3)b.box(n,2.2,-8.72,.09,4.41,.2,steel)
  doorL=kit.single('box',blue,b.parent);doorR=kit.single('box',blue,b.parent)
  for(const d of [doorL,doorR])d.scale.set(1.5,4.4,.24)
  const screen=(x,y,z,w)=>{
   b.box(x,y,z,w,w*.56,.22,ink)
   if(r.tv||!home){
    b.glow(x,y,z+.13,w*.91,w*.48,.04,0x378592)
    if(v.type==='cinema'||home){
     // Moving scenery and a rising sun are drawn inside the screen bezel.
     const sun=kit.single('oval',gold,b.parent,'lamp')
     sun.scale.set(.115*w,.115*w,.03)
     anim.push(t=>sun.position.set(x+w*(.68*((t%22)/22)-.34),y+w*Math.sin(t/22*Math.PI)*.093,z+.17))
     for(let i=0;i<18;i++){
      const h=w*(.045+hash(i+6)*.19)
      b.box(x+w*(i-8.5)*.05,y-w*.24+h/2,z+.19,.054*w,h,.04,i%2?blue:ink)
      b.glow(x+w*(i-8.5)*.05,y-w*.245+.78*h,z+.24,.018*w,.017*w,.013,0xffd99d)
     }
    }else for(let i=0;i<7;i++){
     const line=kit.single('box',i%2?gold:mint,b.parent,'lamp')
     line.position.set(x+(i-3)*w*.11,y,z+.17);line.scale.set(.075*w,1,.03)
     anim.push(t=>line.scale.y=(.23+.16*Math.sin(2*t+i))*w)
    }
   }
  }
  if(home){
   furniture(b,5,-5.7,0,-6.58)
   b.box(-5.7,.86,-7.72,3.54,1.7,.45,blue)
   for(let i=-1;i<=1;i++)b.box(5.2+i*1.72,.52,-7.36,1.65,1.03,1.28,white)
   b.box(5.2,1.08,-7.36,5.2,.12,1.5,steel)
   b.round(5.96,1.25,-7.36,.74,.34,.74,ink)
   b.box(-7.3,1.78,4.5,2.3,3.55,2.51,mint,0,0,0,'clear')
   b.round(-7.3,3.6,4.5,.75,.19,.75,steel)
   b.box(7.7,1.7,4.8,1.32,3.4,3.4,accent)
   screen(0,2.3,-8.36,4.41)
   for(const [id,x,z,turn] of r.items)furniture(b,id,x,0,z,turn*Math.PI/2)
   if(r.pet){
    const pet=kit.batch();pet.ball(0,.38,0,.64,.65,.82,coral);pet.ball(0,.69,.32,.6,.54,.56,gold)
    for(const s of [-1,1]){pet.put('cone',s*.17,.97,.29,.2,.3,.2,gold);pet.ball(s*.12,.72,.56,.11,.11,.1,ink)}
    const cat=pet.finish();b.parent.add(cat)
    anim.push(t=>{cat.position.set(4*Math.sin(.63*t),.05+.08*Math.abs(Math.sin(t*5)),6.1);cat.rotation.y=Math.cos(t*.63)>0?1.57:-1.57})
   }
  }else if(['food','tower','firm','hall'].includes(v.type)){
   for(let x=-5;x<=5;x+=5)for(let z=-4;z<=4;z+=8){
    furniture(b,1,x,0,z);for(const d of [-1,1])furniture(b,2,x+.48*d,0,z+1.32,Math.PI)
    b.round(x,.88,z,.48,.06,.48,white);b.ball(x,.98,z,.31,.22,.33,coral)
    b.put('thin',x,3.67,z,.04,1.39,.04,steel);b.ball(x,2.97,z,.75,.59,.75,gold,0,0,0,'lamp')
   }
   if(mode.dish!==undefined){
    const food=[0x8be4c6,gold,coral][mode.dish]
    b.round(0,1.02,-4,.42,.3,.42,food)
    for(const d of [-1,1])b.round(.47*d,1,-4,.21,.33,.2,0xa0e6ea)
   }
   furniture(b,6,3,0,-2);kit.sign(b.parent,v.name,0,3.15,-7,7,a)
  }else if(v.type==='pool'){
   b.box(0,.04,-1,13,.1,12,0x319cbb)
   for(let i=-4;i<=4;i+=2)b.box(i,.11,-1,.1,.06,12,white)
  }else if(v.type==='garden'||v.type==='fish'){
   for(let i=-6;i<=6;i+=2){
    b.put('ring',0,0,i,9,8,2,white)
    for(const s of [-1,1]){
     b.round(6*s,.18,i,3,.33,2,0x49b6a8)
     plant(b,6*s,.36,i)
    }
   }
   if(v.key==='falls')b.box(0,2,-7,8,4,.27,0x69e1ef,0,0,0,'clear')
  }else if(v.type==='sport'){
   b.box(0,.04,0,13,.1,14,leaf)
   for(const x of [-6,0,6])b.box(x,.12,0,.12,.08,14,white)
   for(const z of [-7,0,7])b.box(0,.12,z,12,.08,.09,white)
   if(v.key==='basket'){b.box(0,3,-7,3,1.6,.18,white);b.put('ring',0,2.55,-6.23,1.5,1.5,2,coral,0,0,1.57)}
   if(v.key==='tennis')b.box(0,.57,0,12,1.14,.12,steel,0,0,0,'clear')
   if(v.key==='bowl')for(let i=-3;i<=3;i++){
    const pin=kit.single('cone',white,b.parent);pin.scale.set(.44,1,.44)
    anim.push((t,me)=>{
     const hit=me.shot?.key==='bowl'&&me.shot.score>Math.abs(i)*18&&t-me.shot.at>1&&t-me.shot.at<3
     pin.position.set(i*.66,hit?.3:.63,-6+Math.abs(i)*.45);pin.rotation.z=hit?1.5:0
    })
   }
   if(v.key==='gym')for(let i=-2;i<=2;i++){
    b.round(2*i,.79,-4,.15,1.6,.15,steel)
    for(const d of [-1,1])b.round(2*i+d*.62,1.58,-4,.48,.21,.48,ink,0,1.57)
   }
   if(v.key==='arcade')for(let i=-2;i<=2;i++){
    b.box(i*2.35,1.24,-5.51,1.9,2.48,1.43,ink);b.glow(i*2.35,1.66,-4.76,1.54,.99,.04,i%2?coral:mint)
   }
   if(v.key==='football')for(const s of [-1,1]){b.box(2.4*s,1.4,-6,.12,2.8,.12,white);b.box(0,2.8,-6,5,.16,.12,white)}
   const ball=kit.single('oval',v.key==='basket'?coral:gold,b.parent)
   ball.scale.setScalar(v.key==='tennis'?.23:.52)
   anim.push((t,me)=>{
    const shot=me.shot?.key===v.key?me.shot:null
    const u=shot?Math.min(1,(t-shot.at)/1.2):1
    const miss=shot?(100-shot.score)*.049:0
    const active=me.challenge?.key===v.key
    const arc=v.key==='bowl'?0:v.key==='basket'?2.9:v.key==='gym'?1.5:1.75
    if(active)ball.position.set(7*(pulse(t,me.challenge.start,v.i)-.5),.44,2.5)
    else if(u<1)ball.position.set(miss*u,.42+4*arc*u*(1-u)+(v.key==='basket'?1.99*u:0),3-9*u)
    else ball.position.set(0,.42,2.5)
   })
  }else if(['show','cinema'].includes(v.type)){
   screen(0,2.3,-7,7.3)
   for(const z of [0,2,4])for(let i=-3;i<=3;i++)furniture(b,2,1.65*i,0,z,Math.PI)
  }else{
   for(let i=0;i<6;i++){
    const x=(i%3-1)*5,z=i<3?-4:3
    b.round(x,.53,z,2.4,1.06,2.4,white)
    b.put(v.type==='museum'?'gem':v.type==='shop'?'ring':'box',x,1.93,z,1.19,1.65,1.25,paint[(v.i+i)%6],i)
    b.glow(x,1.08,z,1.73,.11,1.73,a)
   }
   kit.sign(b.parent,v.name,0,3,-6,6,a)
  }
  if(water){
   b.box(0,0,-25,64,30,1,0x0e627d)
   for(let i=0;i<17;i++){
    const fish=kit.single('oval',i%3?gold:coral,b.parent)
    fish.scale.set(1.2,.63,.4)
    anim.push(t=>fish.position.set(13*Math.sin(t*.32+i*3),2+Math.sin(i+t*.42)*1.6,-10-i%6))
   }
  }
  const lamp=new T.PointLight(r.light?0xfff0cc:0x84b9ee,r.light?85:12,17);lamp.position.set(0,3.9,0);b.parent.add(lamp)
  node=b.finish();node.position.set(v.x,roomHeight(v,f),v.z);root.add(node)
 }
 return (p,m,s,t,me)=>{
  const v=m?.kind==='room'?sites[m.key]:null,r=s.rooms[v?.key]??roomDefault()
  const next=v?[v.key,m.floor,r.rev,m.dish].join('/'):''
  if(next!==key){kit.free(node);anim=[];node=null;key=next;if(v)build(v,m.floor,r,m)}
  if(!node)return
  const dx=p.z-v.z>6?2.16:.75
  doorL.position.set(-dx,2.19,8.84);doorR.position.set(dx,2.19,8.84)
  for(const fn of anim)fn(t,me)
 }
}
