import * as T from 'three'
import {ROMAN_TASKS,ROMAN_CHAPTERS,activeTrial,romanObjective,romanProgramme} from './roman-quests.js'
import {RACES,racePoint,hippodromeRival} from './adventure-activities.js'
import {followRoman,focusedQuest} from './roman-quest-tracking.js'
import {createLandVehicle,animateLandVehicle} from './land-transport.js'
import {resident} from './npc-models.js'
import {townProp} from './living-town-models.js'
import {Portrait} from './npc-sculpt.js'
import {disposeRenderResources} from './render-resources.js'

const {PI,sin,cos,hypot}=Math
const TAU=2*PI,bronze=0xad6236,wood=0x9d542d,linen=0xffeed4,red=0xbe4032,gold=0xf5c464,green=0x73ffc2
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const gateStarts=RACES.filter(r=>r.rival).map(r=>({...racePoint(r,0),route:r.id,op:'hippo.start',kind:'race',label:'Старт • '+r.name}))
const eventLookup=new Map(ROMAN_TASKS.map(q=>[q.id,q]))
function ring(s,x,y,z,r,c){
 s.line(Array.from({length:29},(_,i)=>[x+r*sin(i*TAU/28),y+r*cos(i*TAU/28),z]),.032,c,5)
}
function customProp(id){
 const s=new Portrait(false)
 const rod=(a,b,r,c)=>s.line([a,b],r,c,6)
 if(id==='coconut'){
  s.oval(0,0,0,.158,.188,.169,0x96623a,8)
  for(const a of [0,2.1,4.2])s.oval(.063*sin(a),.149,.058*cos(a),.022,.028,.021,0x3c2a21,5)
  for(let i=0;i<5;i++){
   const a=TAU*i/5
   s.line(Array.from({length:6},(_,j)=>{
    const t=(j/5-.5)*2.12
    return [.157*cos(t)*cos(a),.185*sin(t),.168*cos(t)*sin(a)]
   }),.007,0xd3985a,4)
  }
 }else if(id==='hurdle'){
  for(const d of [-1,1]){
   const x=1.27*d
   rod([x,.07,-.41],[x,.07,.41],.053,wood)
   rod([x,0,0],[x,.73,0],.053,bronze)
   s.oval(x,.79,0,.068,.091,.068,gold,6)
  }
  for(let i=-5;i<5;i++)rod([.254*i,.548,0],[.254*(i+1),.548,0],.041,i%2?red:linen)
 }else if(id==='board'){
  for(const d of [-1,1]){
   const x=.66*d
   rod([x,0,-.55],[x,1.88,0],.06,wood)
   rod([x,0,.343],[x,1.88,0],.061,wood)
   rod([x,.21,-.51],[x,.21,.286],.045,gold)
  }
  const colors=[linen,red,linen,red,gold]
  for(let i=0;i<5;i++){
   const r=.96-i*.193
   s.oval(0,1.74,.07*i,r,r,.089,colors[i],14)
  }
  ring(s,0,1.74,0,1.01,bronze)
 }else if(id==='wreath'){
  for(const d of [-1,1]){
   const branch=Array.from({length:8},(_,i)=>{
    const a=2.48*i/7
    return [.32*sin(a)*d,-.33*cos(a),0]
   })
   s.line(branch,.019,linen,5)
   for(let i=1;i<branch.length;i++){
    const [x,y,z]=branch[i]
    s.oval(x,y,z,.052,.086,.024,linen,5)
   }
  }
  s.oval(0,.01,0,.058,.116,.045,linen,5)
 }else return townProp(id)
 return s.finishGeometry()
}
// Cache nearby objects by shape. Empty shapes are evicted rather than keeping
// geometry for every capital, provincial and arena activity for a whole trip.
export function buildRomanActivities({scene,world,api,quality='medium'}){
 const root=new T.Group();root.name='Империя • поручения и игры';scene.add(root)
 const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const shapes=new Map(),tmp=new T.Object3D(),color=new T.Color(),small=quality==='low'
 const radius=small?29:45
 let tick=0,lastMusic=-8,lastCheers=-8,chariot=null,arc=null,prevCoconuts=null
 let jumpTry=-1,nextTrack=null,savedRoom=api.venue
 const bright=['wreath','loop','signal','lampLight']
 function put(id,x,y,z,yaw=0,size=1,dye=0xffffff,roll=0,pitch=0){
  let mesh=shapes.get(id)
  if(!mesh){
   const person=id.startsWith('actor.')
   const geometry=person?resident(id.slice(6),false):customProp(id)
   mesh=new T.InstancedMesh(geometry,bright.includes(id)?lit:matte,person?6:20)
   mesh.name='Игры • '+id;mesh.frustumCulled=false;mesh.count=0
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=mesh.material===matte
   root.add(mesh);shapes.set(id,mesh)
  }
  if(mesh.count>=mesh.instanceMatrix.count)return
  tmp.position.set(x,y,z);tmp.rotation.set(pitch,yaw,roll,'YXZ');tmp.scale.setScalar(size)
  tmp.updateMatrix();mesh.setMatrixAt(mesh.count,tmp.matrix);mesh.setColorAt(mesh.count++,color.setHex(dye));mesh.userData.used=tick
 }
 function remove(mesh){
  mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose()
 }
 function nearby(pos,range,visit){
  if(!api.ready||!api.state.quests||pos.x<100)return
  const s=api.state.quests,now=api.time,trial=activeTrial(s,now)
  for(const q of ROMAN_TASKS){
   if(q.chapter&&s.chapter!==q.chapter-1||!q.trial&&s.completed[q.id]||q.trial&&trial&&trial!==q)continue
   const task=s.tasks[q.id],leg=task&&(now<task.started||q.limit&&now>task.started+q.limit)?0:task?.step??0
   const point=q.steps[leg]
   if(!point||Math.abs(pos.x-point.x)>range||Math.abs(pos.z-point.z)>range)continue
   const d=dist(point,pos)
   if(d<=range)visit(q,romanObjective(s,q.id,now),d)
  }
 }
 function nearest(pos){
  if(!pos||!api.ready)return null
  const actor=api.position
  if(!actor||actor.aboard||actor.swimming||actor.diving||api.ride?.boarded)return null
  if(actor.ride){
   if(actor.ride!=='chariot'||api.adventure?.state?.live?.race?.[api.role])return null
   return gateStarts.find(pt=>dist(pos,pt)<4.4)??null
  }
  let hit=null,best=2.84
  nearby(pos,best,(q,t,d)=>{
   if(d>best||d===best&&q.id!==focusedQuest(api)||t.jump&&d>2.25)return
   if(Number.isFinite(pos.y)&&Math.abs(pos.y-world.height(t.x,t.z))>3.1)return
   const wait=t.alternate&&api.peer&&api.state.quests.tasks[q.id]?.actor===(api.role==='guest'?2:1)
   best=d
   hit={...t,op:'quest:step',args:[q.id,t.step],kind:'quest',label:wait?'Ход напарника • '+t.label:t.label}
  })
  return hit
 }
 function completed(t){
  const q=eventLookup.get(t.id),finished=t.step===q.steps.length-1
  if(finished){
   api.cue?.('cache')
   if(q.chapter&&ROMAN_CHAPTERS[q.chapter])followRoman(api,ROMAN_CHAPTERS[q.chapter].id)
   if(q.trial){lastCheers=tick;api.cue?.('festival',{festival:'roman',distance:2,pan:0})}
  }else{
   api.cue?.(q.trial?'race':'click')
   followRoman(api,t.id)
  }
 }
 function interact(hit){
  if(!hit)return false
  if(hit.kind==='race'){
   const response=api.adventure?.run?.('race',[hit.route])
   if(response?.message)api.notify(response.message)
   return response
  }
  if(hit.kind!=='quest'||!hit.args)return false
  const ans=api.run(hit.op,hit.args)
  if(ans?.queued)nextTrack={t:hit,at:tick}
  else if(ans?.ok)completed(hit)
  return ans
 }
 function pending(){
  if(!nextTrack)return
  const {t,at}=nextTrack,s=api.state.quests
  if(tick-at>8){nextTrack=null;return}
  if((s.tasks[t.id]?.step??0)!==t.step){
   nextTrack=null
   if(s.tasks[t.id]||s.completed[t.id])completed(t)
  }
 }
 function podium(t,pos,x,z){
  const angle=Math.atan2(pos.x-x,pos.z-z)
  put('actor.court',x,world.height(x,z)+.07,z,angle,.97,0xffffff,.042*sin(t*3))
  put('letter',x+sin(angle)*.49,world.height(x,z)+.06,z+cos(angle)*.49,angle,.65)
 }
 function renderPoint(pos,q,t,d){
  const {x,z,prop}=t,now=api.time
  const chosen=focusedQuest(api)===q.id
  const story=q.chapter||chosen||t.step||q.trial
  if(!story&&d>(small?10:15))return
  const glow=t.beat?t.green?green:0xff7a4d:story?0xffd164:0x84e8cf
  const y=world.height(x,z)+.11,angle=Math.atan2(pos.x-x,pos.z-z),pulse=now*3+x+z
  const h=['lamp','flag','gate'].includes(prop)?2.73:prop==='emperor'?2.35:1.88
  const scale=chosen||q.chapter?1:q.trial?.85:.68
  put(q.chapter?'wreath':'signal',x,y+h+.073*sin(pulse),z,angle,scale,glow)
  if(d<15)put('loop',x,y+.025,z,0,(story?1.12:.84)+.054*sin(pulse),glow)
  if(prop==='emperor'||d>(small?19:28)||d<.73&&prop!=='hurdle')return
  if(prop==='seller')podium(now,pos,x,z)
  else if(prop==='coconut')put('coconut',x,y+.42+.047*sin(pulse),z,now,1.25)
  else if(prop==='hurdle'){
   const [dx,dz]=q.steps[t.step-1]?[x-q.steps[t.step-1].x,z-q.steps[t.step-1].z]:[0,1]
   put(prop,x,y-.054,z,Math.atan2(dx,dz))
  }else put(prop,x,y,z,angle,prop==='banquet'?.66:story?.93:.75)
 }
 function arena(t,pos,trial){
  if(hypot(pos.x-335,pos.z+57)>radius)return
  const s=api.state.quests,program=romanProgramme(t),y=world.height(335,-57)+.1
  // The headliner rotates four times per in-game day. Between races, the
  // host and two street performers also play for people just passing through.
  const show=!arc&&prevCoconuts!==3&&(!trial||trial.id!=='coconuts'&&tick-lastCheers<2.6)
  if(show){
   const song=program.id==='rhythm',x=335,z=-64
   const face=Math.atan2(pos.x-x,pos.z-z)
   put('actor.legate',x,y,z,face,1.015,0xffefca,.04*sin(t*2.7))
   for(const side of [-1,1]){
    const a=t*3.1+side*.8,k=side*3.2
    put(side===1?'actor.kapo':'actor.gatherer',x+k+.38*sin(a),y+.24*Math.abs(sin(a*1.27)),z+.37*cos(a),.46*sin(a),1.08,0xffffff,.21*sin(a))
    if(song)put('instrument',x+k,y+.77,z+.4,0,.8)
    else put('coconut',x+k+.5*cos(a),y+1.46+Math.abs(.84*cos(a)),z+.2,2*a)
   }
   if(tick-lastMusic>6&&dist(pos,{x,z})<14){
    api.cue?.('festival',{festival:song?'bard':'roman',distance:12,pan:0});lastMusic=tick
   }
  }
  const progress=s.tasks.coconuts?.step??0
  if(prevCoconuts>0&&prevCoconuts!==progress&&(progress>prevCoconuts||prevCoconuts===3&&s.completed.coconuts)){
   const stage=eventLookup.get('coconuts').steps[prevCoconuts]
   arc={start:tick,x:stage.x,z:stage.z}
  }
  prevCoconuts=progress
  const end=arc?Math.max(0,Math.min(1,(tick-arc.start)/.69)):0
  if(arc||trial?.id==='coconuts'){
   const target=trial?.id==='coconuts'?romanObjective(s,trial.id,t):null
   const hit=arc&&end===1
   put('board',335,y,-64,0,1,hit?green:target?.green?0xd4ffda:0xffffff,0,hit?-.21:0)
   if(arc){
    put('coconut',arc.x+(335-arc.x)*end,y+1.02+.72*end+2.35*sin(PI*end),arc.z+(-63.69-arc.z)*end,tick*12,1,0xffffff,end*TAU)
    if(tick-arc.start>.92)arc=null
   }
  }
 }
 function competitor(dt,pos){
  const adventure=api.adventure
  let run=adventure?.state?.live?.race?.[api.role]
  if(!gateStarts.some(r=>r.route===run?.id))run=adventure?.state?.live?.race?.[api.role==='guest'?'host':'guest']
  const r=RACES.find(r=>r.rival&&r.id===run?.id)
  const elapsed=r?adventure.now-run.start:0
  const n=r&&elapsed<r.rival+3?hippodromeRival(r,elapsed):null
  if(!n||dist(pos,n)>(small?62:93)){
   if(chariot){chariot.removeFromParent();disposeRenderResources(chariot);chariot=null}
   return
  }
  if(!chariot){
   chariot=createLandVehicle('chariot',{paint:1,trim:true})
   const rider=new T.Mesh(resident('livia',false),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
   rider.name='Возница • Флавия';rider.scale.setScalar(.85);rider.position.set(0,.27,-.23)
   chariot.add(rider);chariot.name='Соперница • Флавия';root.add(chariot)
  }
  chariot.position.set(n.x,world.height(n.x,n.z)+.079,n.z)
  chariot.rotation.y=n.yaw
  animateLandVehicle(chariot,dt,n.speed)
 }
 function update(dt,view){
  tick+=dt
  const pos=view.position,t=api.time,actor=api.position
  for(const m of shapes.values())m.count=0
  if(api.ready&&api.state.quests){
   pending()
   if(api.venue!==savedRoom){
    savedRoom=api.venue
    const focus=focusedQuest(api),target=focus&&romanObjective(api.state,focus,t)
    if(target&&(!savedRoom||target.room===savedRoom))followRoman(api,focus)
   }
   const trial=activeTrial(api.state,t)
   nearby(pos,radius,(q,target,d)=>{
    renderPoint(pos,q,target,d)
    // Crossing a hurdle is a movement test, not a second key pressed in
    // mid-air. Only the host accepts height from the last trusted pose.
    if(target.jump&&dt>0&&tick>=jumpTry&&dist(actor,target)<1.62&&!actor.ride&&
      actor.y-world.height(target.x,target.z)>.31){
     jumpTry=tick+.56
     interact({...target,kind:'quest',op:'quest:step',args:[q.id,target.step]})
    }
   })
   arena(t,pos,trial)
   for(const pt of gateStarts)if(dist(pos,pt)<radius&&!api.adventure?.state.live.race?.[api.role]){
    const y=world.height(pt.x,pt.z)
    put('loop',pt.x,y+.107,pt.z,0,1.85,0xfce6ae)
    put('signal',pt.x,y+2.4+.12*sin(t*2),pt.z,Math.atan2(pos.x-pt.x,pos.z-pt.z),1.2,0xffd554)
   }
   competitor(dt,pos)
  }
  for(const [id,m] of shapes){
   m.visible=m.count>0
   if(!m.visible){if(tick-m.userData.used>6){remove(m);shapes.delete(id)}continue}
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
  }
 }
 function dispose(){
  for(const m of shapes.values())remove(m)
  shapes.clear();lit.dispose();matte.dispose()
  if(chariot)disposeRenderResources(chariot)
  root.removeFromParent()
 }
 return {nearest,interact,update,dispose}
}
