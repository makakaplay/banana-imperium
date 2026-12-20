import * as T from 'three'
import {animal,wildlifeMaterial} from './npc-fauna.js'
import {resident} from './npc-models.js'
import {poseNames,residentMaterials,rig} from './npc-pose.js'
import {eventsAt,eventObjective,RESIDENTS,residentAt,beatOpen,vendorOffer} from './living-events.js'
import {townProp} from './living-town-models.js'

const {sin,cos,hypot,PI}=Math
const music={bananaFest:'banana',romanFair:'roman',oceanFest:'ocean',lanternFest:'lantern',harvestFest:'harvest',bard:'bard',dance:'bard',mimic:'bard'}
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const light=new Set(['halo','lampLight','signal','loop'])
const ape=new Set(['gatherer','farmer','skipper','kapo'])
const count=16
export function createLivingTown({scene,world,api,quality='medium'}){
 const root=new T.Group()
 root.name='Поселения • праздники'
 scene.add(root)
 const dyes=residentMaterials(),wild=wildlifeMaterial()
 const cloth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const glints=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 const shapes=new Map(),tmp=new T.Object3D(),color=new T.Color(),hits=[]
 let range,density,clock=0,nextMusic=0,currentMusic,observer,active,low,eye
 function setQuality(q,d){
  low=q==='low'
  density=Number.isFinite(d)?Math.min(1,Math.max(0,d)):low?.42:q==='medium'?.65:1
  range=({low:33,medium:46,high:55,ultra:68})[q]??46
 }
 setQuality(quality)
 function put(id,x,y,z,yaw=0,scale=1,tint=0xffffff,kind='prop',pitch=0,roll=0){
  // Do not put an awning beam across the follow camera on entering a
  // stall. Retain the actor, marker and interaction while under its eaves.
  if(eye&&kind==='prop'&&(id==='shelter'||id.endsWith('Fest')||id==='romanFair'||id==='halo')){
   const small=id==='shelter'
   if(Math.abs(x-eye.x)<(small?1.52:1.97)&&Math.abs(z-eye.z)<(small?1.24:1.49)&&
      eye.y-y<(small?3.2:3.96)&&eye.y>=y)return null
  }
  const key=kind+'.'+id
  let mesh=shapes.get(key)
  if(!mesh){
   const geo=kind==='person'?rig(resident(id,false),count):kind==='bird'?animal(id,false,count):townProp(id)
   const material=kind==='person'?dyes.street:kind==='bird'?wild:light.has(id)?glints:cloth
   mesh=new T.InstancedMesh(geo,material,count)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.name='Площадь • '+key
   mesh.count=0;mesh.receiveShadow=material!==glints;mesh.frustumCulled=false
   root.add(mesh);shapes.set(key,mesh)
  }
  if(mesh.count>=count)return null
  tmp.position.set(x,y,z);tmp.rotation.set(pitch,yaw,roll,'YXZ')
  tmp.scale.setScalar(scale);tmp.updateMatrix()
  mesh.setMatrixAt(mesh.count,tmp.matrix);mesh.setColorAt(mesh.count++,color.setHex(tint))
  mesh.userData.last=clock
  return mesh
 }
 function actor(id,x,y,z,angle,t,walk=0,work=0,celebrate=0,tint=0xffffff){
  const w=t*(ape.has(id)?8.4:6.42),dance=celebrate*.053*Math.abs(sin(t*4.4))
  const mesh=put(id,x,y+.015+walk*.02*Math.abs(sin(w))+dance,z,angle,1,tint,'person',0,.069*celebrate*sin(t*4.4))
  if(!mesh)return
  const i=mesh.count-1,a=mesh.geometry.attributes
  a.npcPose.setXYZW(i,sin(w)*walk,cos(w)*walk,work*(.127+.068*sin(t*3)),celebrate)
  a.npcLife.setXYZW(i,t,0,0,work)
  a.npcFace.setXYZW(i,.21*sin(t*1.77),.047*cos(t*2.7),Math.max(0,1-Math.abs(t%3.1-.12)/.12),ape.has(id)?-1.6:2.45)
 }
 function note(kind,x,z){
  const d=hypot(observer.x-x,observer.z-z)
  if(d<26&&(!currentMusic||d<currentMusic.distance))currentMusic={festival:kind,distance:d,pan:Math.max(-1,Math.min(1,(x-observer.x)/14))}
 }
 function townsfolk(state,t){
  for(const p of RESIDENTS){
   const [wx,wz]=p.work
   if(hypot(wx-observer.x,wz-observer.z)>range+17)continue
   const at=residentAt(p,t,state.seed),{x,z,activity}=at
   const d=distance(at,observer),ground=world.height(wx,wz)
   if(p.sells){
    const offer=vendorOffer(state,p,api.role)
    const stock=at.open&&!offer.sold
    put('shelter',wx+.42,ground,wz)
    put(stock?'market':'empty',offer.x,world.height(offer.x,offer.z),offer.z,PI/2,.84)
    if(stock)hits.push({id:p.id,x:offer.x,z:offer.z,label:'Купить отборный банан • '+offer.price+' ден.',op:'npc.buy'})
   }else if(activity==='shelter')put('shelter',wx,ground,wz,p.work[1]<0?0:PI)
   if(at.hidden||d>range)continue
   const near=d<3.2,work=activity==='work'&&!near?1:0
   const yaw=near?Math.atan2(observer.x-x,observer.z-z):at.yaw
   const y=world.height(x,z)
   const bard=p.role==='bard'&&activity!=='shelter'&&!at.walk
   actor(p.model,x,y,z,yaw,t+p.id.length,at.walk,bard?.7:work,near?.58:bard?.33:0)
   if(bard)note('bard',x,z)
   if(d<21){
    const prop=bard?'instrument':work&&p.role==='fisher'?'pole':work&&['dock','sailor'].includes(p.role)?'parcel':null
    if(prop)put(prop,x+.325*sin(yaw),y+(ape.has(p.model)?.62:1.04)+.02*sin(t*2),z+.325*cos(yaw),yaw)
   }
   hits.push({id:p.id,x,z,y,label:p.name+' • '+p.job+' • поговорить',op:'npc.talk'})
  }
 }
 function eventProps(ev,p,i,t,past,done){
  const {x,z,prop}=p,y=world.height(x,z)
  let id=prop==='festival'?ev.kind:prop
  if(past){
   if(['banana','berry'].includes(prop))id='basket'
   if(prop==='chest')id='open'
   if(['key','barrel','feather','melon','letter','blue','coin','silk','map','parcel'].includes(prop))return
  }
  if(prop==='kite'){
   const k=done?4.7:1.75
   put('kite',x+.37*sin(t),y+k+.183*sin(t*2.1),z+.35*cos(t),.27*sin(t*1.6),1,0xffffff,'prop',.26,.152*sin(t))
   return
  }
  put(id,x,y+.018,z)
  if(prop==='lamp'&&past)put('lampLight',x,y+.018,z,0,1,0xffdb74)
  if(prop==='festival'&&ev.kind==='lanternFest')put('halo',x,y+.017,z,0,1,0xffca63)
  if(prop==='parrot'||prop==='butterfly'){
   const flier=put(prop,x+.37*sin(2*t),y+1.23+.216*cos(t*3),z+.4*cos(t),t,prop==='parrot'?1.5:2,0xffffff,'bird')
   flier?.geometry.attributes.npcPose.setXYZW(flier.count-1,.56*sin(17*t),.226*cos(17*t),0,0)
  }
  if(prop==='dolphin'){
   const f=(t+ev.start*.13+i*.61)%3.8/1.88,wz=123
   if(f<1&&world.height(x,wz)<-.4)put('fin',x+(f-.5)*7,1.43*sin(f*PI)-.3,wz,PI/2,1.55,0xffffff,'prop',-.86*cos(f*PI))
  }
  if(i===0&&music[ev.kind]){
   note(music[ev.kind],x,z)
   const role=ev.region==='rome'?'citizen':ev.region==='sea'?'skipper':'gatherer'
   const n=density>.69?3:density>.27?2:1
   for(let j=0;j<n;j++){
    const px=x+[.63,-.66,0][j],pz=z+[.19,.13,-.57][j],py=world.height(px,pz)
    if(world.solid?.(px,pz,.19))continue
    const face=Math.atan2(observer.x-px,observer.z-pz)
    actor(j===1&&role==='citizen'?'matron':role,px,py,pz,face,t+j*.73,0,j?0:.7,j?.91:.39)
    if(!j)put('instrument',px+.342*sin(face),py+(role==='citizen'?1.03:.666),pz+.342*cos(face),face)
   }
  }
 }
 function encounter(ev,state,t){
  const target=eventObjective(state,ev,api.role)
  for(const [i,p] of ev.stations.entries()){
   const d=distance(observer,p)
   if(d>range)continue
   eventProps(ev,p,i,t,target.done||i<target.station,target.done)
   if(i!==target.station||target.done)continue
   const y=world.height(p.x,p.z)
   const green=p.beat&&beatOpen(t,ev,i),tint=green?0x79ffa6:p.beat?0xff8557:0xffdf74
   const h=p.prop==='festival'?3.96:['flag','lamp','gate','kite','mast'].includes(p.prop)?2.72:1.83
   const yaw=Math.atan2(observer.x-p.x,observer.z-p.z)
   put('signal',p.x,y+h+.083*sin(3*t),p.z,yaw,1,tint)
   if(d<19)put('loop',p.x,y+.12,p.z,0,1+.05*sin(3*t),tint)
   const op=i===0?'event.join':i===ev.stations.length-1?'event.claim':'event.action'
   const label=target.label+(p.beat?(green?' • сейчас!':' • на зелёный'):target.remaining?' • '+target.remaining+' с':'')
   hits.push({id:ev.id,x:p.x,z:p.z,y,label,op,station:i,dance:['dance','mimic','bard'].includes(ev.kind)})
  }
 }
 function frame(dt,view){
  clock+=dt;observer=view.position;eye=view.camera?.position
  currentMusic=null;hits.length=0
  for(const mesh of shapes.values())mesh.count=0
  if(api.ready!==false&&!view.diving){
   const state=api.state,t=view.time
   active=api.events??eventsAt(t,state.seed)
   townsfolk(state,t)
   for(const e of active)encounter(e,state,t)
  }
  if(currentMusic&&dt>0&&clock>=nextMusic){
   api.cue?.('festival',currentMusic);nextMusic=clock+4
  }
  for(const [k,m] of shapes){
   m.visible=m.count>0
   if(!m.visible){
    if(clock-m.userData.last>7){release(m);shapes.delete(k)}
    continue
   }
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
   for(const attr of poseNames)if(m.geometry.attributes[attr])m.geometry.attributes[attr].needsUpdate=true
  }
 }
 function nearest(pos){
  let best=null,dist=2.95
  for(const hit of hits){
   if(hit.y!=null&&pos.y!=null&&Math.abs(hit.y-pos.y)>3.45)continue
   const d=distance(hit,pos)
   if(d<dist){dist=d;best=hit}
  }
  return best
 }
 function interact(hit){
  if(!hit)return false
  const result=api.run(hit.op,hit.op==='event.action'?[hit.id,hit.station]:[hit.id])
  if(result?.ok||result?.queued){
   if(hit.dance)api.emote?.('dance')
   else if(hit.op==='npc.talk'||hit.op==='event.join')api.emote?.('wave')
  }
  return result
 }
 function release(m){
  m.removeFromParent();m.geometry.dispose();m.dispose()
 }
 function dispose(){
  for(const m of shapes.values())release(m)
  shapes.clear();dyes.dispose();wild.dispose();cloth.dispose();glints.dispose()
  root.removeFromParent();hits.length=0
 }
 return {frame,nearest,interact,setQuality,dispose}
}
