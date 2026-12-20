import * as T from 'three'
import {kit as prepare,furniture,mint,ink,gold,coral,blue,white} from './kit.js'
import {outdoors} from './city.js'
import {metro} from './rail.js'
import {interior} from './rooms.js'
import {activity} from './people.js'
import {G,C,distance,near,sites,gates,hash,pt,district} from './atlas.js'
import {roomHeight,circuit} from './state.js'
import {soundtrack} from './voices.js'

export function createView({world,settings,scene,sea,avatar,partner,controller,camera}){
 const low=settings.quality==='low',kit=prepare(low),root=new T.Group()
 root.name='NOVARIUS'
 const city=outdoors(kit,root,low),rail=metro(kit,root,low),rooms=interior(kit,root),crowd=activity(kit,root,low)
 const audio=soundtrack(settings)
 scene.add(root);world.setNovaGeometry(city.walls)
 const interiorLight=new T.HemisphereLight(0xfff9eb,0x829caa,0);root.add(interiorLight)
 const outfits={},ghost=new T.Group();root.add(ghost)
 const race=kit.batch()
 for(const d of [-1,1])race.glow(d*5,2.7,0,.37,5.4,.37,gold)
 race.glow(0,5.4,0,10,.4,.4,mint)
 const goal=race.finish();root.add(goal)
 const sled=kit.batch()
 sled.box(0,-.06,0,1.97,.29,1.38,blue);sled.box(0,.39,-.56,1.94,.76,.19,coral)
 for(const s of [-1,1])sled.box(s*.88,.24,0,.12,.43,1.32,white)
 const cart=sled.finish();root.add(cart)
 const birds=[],show=[]
 for(let i=0;i<18;i++){
  const m=kit.batch()
  for(const d of [-1,1])m.box(.32*d,.04,0,.69,.085,.31,white,0,d*.28)
  const bird=m.finish();root.add(bird);birds.push(bird)
  const spark=kit.single('gem',[gold,mint,coral][i%3],root,'lamp');spark.scale.setScalar(.43);show.push(spark)
 }
 function wear(key,target,list){
  if(!target||outfits[key]?.ids===list.join(','))return
  kit.free(outfits[key]?.node)
  const b=kit.batch()
  for(const i of list){
   if(i===0)b.box(0,1.44,.22,.59,.16,.17,blue)
   if(i===1)for(const d of [-1,1])b.ball(d*.17,.09,.08,.28,.19,.36,gold)
   if(i===2)b.ball(0,1.7,-.02,.68,.32,.61,white)
   if(i===3)for(const d of [-1,1])b.put('ring',.36*d,1.32,.08,.11,.14,.19,gold)
   if(i===4)b.round(0,.84,0,.59,.42,.49,0x356e91)
   if(i===5)b.round(0,1.08,0,.52,.11,.48,coral)
   if(i===6)b.round(.41,.71,.04,.16,.1,.16,mint)
  }
  const node=b.finish();target.group.add(node);outfits[key]={node,ids:list.join(',')}
 }
 let previewId='',object=null
 function frame({p,t,role,me,peer,s,wet,clock,daylight,ride,radio,preview,paused}){
  const m=me.mode,under=m?.kind==='train'?p.y<2.66:!!m&&p.y<.45
  kit.night.value=1-daylight;kit.wet.value=wet
  sea.group.visible=!under
  interiorLight.intensity=under?1.95:m?.kind==='room'?.44:.12
  city.frame(p,t,under,m?.kind==='room'?m.key:null,m,s.unloaded)
  rail(p,t,m,under);rooms(p,m,s,t,me)
  crowd.frame({x:p.x,y:p.y,z:p.z,yaw:controller.yaw},t,me,peer,s,role,wet,clock,under)
  wear(role,avatar,me.wear)
  const other=role==='guest'?'host':'guest'
  wear(other,partner?.avatar,s[other].wear)
  if(me.race){
   const q=circuit[me.race.i],prev=circuit[me.race.i-1]
   goal.position.set(q.x,G,q.z);goal.rotation.y=Math.atan2(q.x-prev.x,q.z-prev.z)
  }
  goal.visible=!!me.race
  const pid=preview&&m?.kind==='room'?preview.join('/'):''
  if(pid!==previewId){
   previewId=pid;kit.free(object);object=null
   if(pid){
    const v=sites[m.key],b=kit.batch()
    furniture(b,preview[0],0,0,0,preview[3]*Math.PI/2)
    b.glow(0,.04,0,1.1,.04,1.1,mint)
    object=b.finish();object.position.set(v.x+preview[1],roomHeight(v,m.floor),v.z+preview[2]);ghost.add(object)
   }
  }
  if(pid){
   const v=sites[m.key],y=roomHeight(v,m.floor)
   camera.position.set(v.x,y+3.98,v.z+7.82);camera.lookAt(v.x,y+.1,v.z-1)
   camera.fov=88;camera.updateProjectionMatrix()
  }else if(camera.fov===88){camera.fov=63;camera.updateProjectionMatrix()}
  cart.visible=m?.kind==='ride'&&m.key!=='park'&&!!ride
  if(cart.visible){
   cart.position.set(ride.x,ride.y+.17,ride.z);cart.rotation.y=ride.yaw
  }
  const event=near(p,sites.forum,86)&&(clock>.73||Math.floor(t/60)%4===0)
  for(const [i,b] of birds.entries()){
   b.visible=!under&&!m&&near(p,sites.terminal,170)
   if(b.visible){
    b.position.set(206+Math.sin(.21*t+i)*50,17+Math.sin(i+t*.57)*7,C+418+25*Math.cos(.18*t+i))
    b.rotation.y=t*.21+i;b.rotation.z=.31*Math.sin(t*4+i)
   }
   const spark=show[i];spark.visible=event&&!under
   if(spark.visible){
    const u=(t*.57)%1,a=Math.PI*2*i/show.length
    spark.position.set(sites.forum.x+u*12*Math.sin(a),20+u*11*Math.cos(a)-u*u*5,sites.forum.z+u*6*Math.sin(a*7))
   }
  }
  audio.frame({p,t,m,wet,clock,ride,radio,paused,event})
 }
 return {frame,npc:()=>crowd.nearest,dispose(){
  audio.dispose();for(const o of Object.values(outfits))kit.free(o.node)
  world.setNovaGeometry([]);kit.free(root);kit.dispose();sea.group.visible=true
 }}
}
