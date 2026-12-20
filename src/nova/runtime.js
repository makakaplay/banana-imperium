import * as T from 'three'
import {citySync} from './sync.js'
import {G,C,ground,pt,port,marina,near,distance,district,sites,doors,stops,gates,buses,lines,cars,clamp} from './atlas.js'
import {train,busAt,trip,attraction,platform,offset,departures} from './transit.js'
import {roomHeight,circuit,pulse} from './state.js'
const still={right:0,forward:0}
const poses={balcony:'wave',sleep:'sleep',hug:'sleep',cook:'sit',shower:'wave',watch:'sit',dance:'dance',sit:'sit'}
function riding(m,time,role,walk,peer){
 const side=role==='guest'?1:-1
 switch(m.kind){
 case 'train':{
  const v=train(m.l,m.k,time),seat=m.sit
  const car=v.cars[m.car],along=seat?side*.44+1.79:walk.z
  const p=offset(car,seat?1.06:walk.x,along*Math.cos(car.pitch))
  p.y+=along*Math.sin(car.pitch)
  return {...p,yaw:p.yaw+(seat?-Math.PI/2:v.dir===1?0:Math.PI),y:p.y+.07,v}
 }
 case 'platform':{
  const a=platform(m.l,m.id)
  return offset(a,walk.x,walk.z)
 }
 case 'room':{
  const v=sites[m.key]
  if(m.action==='swim'){
   const phase=(time-(m.since??time))*.84
   return {x:v.x+side*1.1,z:v.z+4.75*Math.cos(phase)-1,y:roomHeight(v)-.63,yaw:Math.sin(phase)>0?Math.PI:0}
  }
  const at={balcony:[side*.67,-10.07],sit:[side*.48,-2.67],sleep:[-5.7+side*.52,-6.45],hug:[-5.7+side*.3,-6.45],cook:[5+side*.5,-6],watch:[side*.6,-3],shower:[-7.3,4.5]}
  const [x,z]=at[m.action]??[walk.x,walk.z]
  return {x:v.x+x,z:v.z+z,y:roomHeight(v,m.floor)+(m.action==='sleep'||m.action==='hug'?.79:.02),yaw:Math.PI}
 }
 case 'bus':return offset(busAt(m.l,time),side*.51,.6)
 case 'taxi':return offset(trip(m.path,time-m.start,false,18,0),side*.48,0)
 case 'ride':return offset(attraction(sites[m.key],Math.min(time-m.start,24)),side*.44,0)
 case 'passenger':return peer&&peer.z< -500&&!peer.aboard&&Number.isFinite(peer.x+peer.z+peer.yaw)?{...peer,y:G}:null
 }
}
export function createNovarius(o){
 const {scene,world,camera,controller:c,avatar,partner,guest,coop,team,ui,sea,settings,raw,time,open,close,notify}=o
 const role=guest?'guest':'host',other=guest?'host':'guest',p=c.position
 const sync=citySync({coop,guest,team,raw,context:r=>({...o.context(r),now:time()}),persist:o.save,changed:o.changed})
 const who=()=>sync.state[role],current=()=>who().mode
 let view=null,pending=false,dead=false,lastRev=-1,lastMode=null,walk={x:0,z:0},speed=0,ride=null,refresh=0,nextCheck=0,mutedAction=false
 let waiting=null
 function waitForTrain(direction,car=1){
  const m=current()
  if(m?.kind!=='platform')return
  waiting={direction,car}
  close()
  notify('Автопосадка · '+stops[direction].name+' · E отменить')
 }
 let lastSent,rerender=false,overlay,failedUntil=0
 const active=()=>p.z< -500&&ground(p.x,p.z)>.1&&!o.aboard()
 const city=()=>!!current()||active()
 function run(op,...args){
  const res=sync.run(op,args)
  if(res?.ok&&lastRev!==who().rev)reset(current())
  if(res?.message)notify(res.message)
  if(res?.queued){o.send();notify('Запрос ведущему отправлен')}
  if(res?.ok||res?.queued){
   if(['platform','train','out','auto','bus','taxi','join','seat','visit','meal','level','use','play','accept','race'].includes(op))close()
   else if(res.ok&&o.tab())open(o.tab())
  }
  return res
 }
 function receive(packet){
  sync.receive(packet)
  if(guest&&lastSent!==sync.revision){lastSent=sync.revision;rerender=true}
 }
 function extra(){
  const packet=sync.extra()
  if(current())packet.nvWalk=[Math.round(walk.x*100),Math.round(walk.z*100),mutedAction?1:0]
  return packet
 }
 function load(){
  if(view||pending||dead||performance.now()<failedUntil)return
  pending=true
  import('./view.js').then(({createView})=>{
   if(!dead)view=createView(o)
  }).catch(err=>{console.error(err);failedUntil=performance.now()+4000;notify('Не удалось загрузить город. Повторяем…')}).finally(()=>pending=false)
 }
 function reset(m){
  const old=lastMode
  waiting=null;lastMode=m;lastRev=who().rev;speed=0;mutedAction=false
  walk={x:role==='host'?-.52:.52,z:m?.kind==='room'?5.7:0}
  if(!m){
   if(!old||o.aboard())return
   c.mode='foot'
   const q=old.kind==='platform'?gates[old.id]:old.kind==='room'||old.kind==='ride'?doors[sites[old.key].i]:p
   c.setPosition(q.x,q.z,ground(q.x,q.z));c.snapCamera(c.yaw,.23,5.1);ride=null
   return
  }
  c.mode='passenger'
  if(m.kind==='auto'){c.snapCamera(c.yaw,.24,6.6);return}
  const dest=riding(m,time(),role,walk,coop?.peer)
  if(dest){
   p.set(dest.x,dest.y,dest.z);c.yaw=dest.yaw
   const side=m.kind==='platform'?(m.id===lines[m.l][0]||m.id===lines[m.l][7]?-1:departures(m.l,m.id,time())[0].dir):0
   c.yaw+=side*1.12;c.snapCamera(c.yaw,.2,3.8)
  }
 }
 function drive(m,input,dt){
  const info=cars[m.car],turn=m.car<3?2.45:m.car===6?1.5:1.88
  speed+=(input.forward*info.speed-speed)*(1-Math.exp(-dt*(input.forward?2.95:5)))
  c.yaw-=input.right*dt*turn*(speed<-.4?-1:1)
  c.yaw=Math.atan2(Math.sin(c.yaw),Math.cos(c.yaw))
  const steps=Math.ceil(Math.abs(speed*dt)/.28)
  for(let i=0;i<steps;i++){
   const x=p.x+Math.sin(c.yaw)*speed*dt/steps,z=p.z+Math.cos(c.yaw)*speed*dt/steps
   const h=ground(x,z)
   if(Math.abs(h-p.y)>.21||h<G-.2||world.solid(x,z,m.car>2?1.9:.82,h)){speed=0;break}
   p.set(x,h,z)
  }
 }
 function walkInside(m,input,dt){
  const seated=m.kind==='train'&&m.sit
  const forward=input.forward,right=input.right
  if(!forward&&!right||seated)return
  if(m.kind==='room'&&m.action&&!mutedAction){
   walk={x:clamp(p.x-sites[m.key].x,-6,6),z:clamp(p.z-sites[m.key].z,-5,5)};mutedAction=true
  }
  const ref=m.kind==='room'?0:ride?.yaw??0
  const a=m.kind==='train'?(ride?.v?.dir===-1?Math.PI:0):c.cameraYaw-ref
  const u=Math.sin(a)*forward-Math.cos(a)*right,v=Math.cos(a)*forward+Math.sin(a)*right
  const [w,d]=m.kind==='room'?[8.1,8.05]:m.kind==='platform'?[2.27,17]:[.46,3.1]
  const x=clamp(walk.x+dt*2.85*u,-w,w),z=clamp(walk.z+dt*2.85*v,-d,d)
  const items=sync.state.rooms[m.key]?.items
  if(!items||items.every(([k,tx,tz,r])=>{
   const dx=Math.abs(tx-x),dz=Math.abs(tz-z),w=[1.49,1.08,.67,.55,.44,1.39,.51,1.02][k],d=[.66,.86,.64,.55,.44,1.15,.51,.49][k]
   return (r%2?dz:dx)>w||(r%2?dx:dz)>d
  })){walk={x,z};c.yaw=Math.atan2(u,v)+ref}
 }
 function step(dt,paused){
  if(rerender){rerender=false;if(o.tab())open(o.tab())}
  const m=current(),t=time()
  if(p.z< -210||m)load()
  else if(view&&p.z> -155){view.dispose();view=null}
  if(sync.ready&&lastRev!==who().rev)reset(m)
  if(!o.aboard()&&m&&sync.ready){
   const input=paused||o.free()?still:c.input
   if(m.kind==='auto')drive(m,input,paused?0:dt)
   else{
    walkInside(m,input,dt)
    const md=mutedAction?{...m,action:null}:m
    ride=riding(md,t,role,walk,coop?.peer)
    if(ride){
     p.set(ride.x,ride.y,ride.z)
     if(!['room','platform'].includes(m.kind))c.yaw=ride.yaw
    }
   }
  }
  if(waiting&&!paused&&m?.kind==='platform'&&sync.ready){
   const next=departuresHere(m).find(d=>d.end===waiting.direction&&d.ready)
   if(next){
    const car=waiting.car
    waiting=null
    run('train',next.k,car)
   }
  }
  if(t>nextCheck&&sync.ready&&!o.aboard()){
   nextCheck=t+.44
   if(!m&&!who().visited.includes('port')&&(near(p,port,24)||near(p,marina,24)))run('arrival')
   if(m?.kind==='auto'&&who().race&&near(p,circuit[who().race.i],13))run('gate')
   if(m?.kind==='ride'&&t-m.start>=24||m?.kind==='taxi'&&ride?.done)run('out')
   if(m?.kind==='passenger'&&(!coop?.peer||sync.state[other].mode?.kind!=='auto'))run('out')
  }
 }
 function currentPoint(){
  const m=current()
  if(m?.kind==='room')return sites[m.key]
  if(m?.kind==='platform')return gates[m.id]
  if(m||!city())return null
  let d=7.3,best=null
  for(const item of [...doors,...gates,...buses.flat()]){
   const k=distance(item,p);if(k<d){best=item;d=k}
  }
  return best??(near(p,port,24)?port:near(p,marina,24)?marina:null)
 }
 const departuresHere=m=>departures(m.l,m.id,time())
 function prompt(){
  const m=current(),h=currentPoint(),a=who(),inv=sync.state.invite
  if(!m&&!city())return null
  if(inv&&inv.from!==role&&inv.until>time()&&m?.key===inv.key)return 'Напарник приглашает · ответить'
  if(m?.kind==='platform'){
   const d=departuresHere(m)[0]
   if(waiting)return 'Автопосадка · '+stops[waiting.direction].name+' · отменить'
   return d.ready?'Войти · до «'+stops[d.end].name+'»':'Табло и выход · N'
  }
  if(m?.kind==='train')return ride?.v?.open?'Выйти · '+stops[ride.v.id].name:m.sit?'Встать в вагоне':'Сесть у окна'
  if(m?.kind==='room'&&a.challenge?.key===m.key)return 'Удар · E'
  if(m?.kind==='room')return sites[m.key].name+' · действия и выход'
  if(m?.kind==='ride'||m?.kind==='taxi')return 'В пути · NovaLink'
  if(m)return m.kind==='bus'&&!ride?.open?'До остановки '+Math.ceil(ride?.wait*-1||0)+' с':'Выйти из транспорта'
  if(h?.station)return 'Метро · '+h.name
  if(h?.site||h?.bus!=null)return h.name
  if(view?.npc())return 'Поговорить · '+view.npc().name
  if(h)return o.boatNear()?'Взойти на борт':'Морской вокзал · NovaLink'
  return null
 }
 function interact(){
  const m=current(),h=currentPoint()
  if(!city())return false
  if(m?.kind==='train')run(ride?.v?.open?'out':'seat')
  else if(m?.kind==='platform'){
   if(waiting){waiting=null;notify('Автопосадка отменена');return true}
   const d=departuresHere(m)[0]
   if(d.ready)run('train',d.k,1);else open({tab:'metro'})
  }else if(m?.kind==='room'&&who().challenge?.key===m.key)run('play')
  else if(m&&['auto','passenger','bus'].includes(m.kind))run('out')
  else if(h?.station)run('platform',h.id,h.id>7?1:0)
  else if(h?.bus!=null&&busAt(h.bus,time()).open&&near(p,busAt(h.bus,time()),10))run('bus',h.bus)
  else if(!m&&h?.shipZ&&o.boatNear())o.board()
  else if(m||h||view?.npc())open({tab:'place'})
  else return false
  return true
 }
 function status(){
  const m=current(),a=who(),v=ride?.v
  if(m?.kind==='platform'){const d=departuresHere(m)[0];return 'М'+(m.l+1)+' · '+stops[d.end].name+' · '+(d.seconds>0?Math.ceil(d.seconds)+' с':'посадка')}
  if(m?.kind==='train'&&v)return 'М'+(m.l+1)+' · '+(v.wait?'Стоянка '+Math.ceil(v.wait)+' с':'→ '+stops[v.next].name+' · '+Math.ceil(v.eta)+' с')
  if(m?.kind==='bus')return 'Электробус '+(m.l+1)+' · '+(ride?.open?'Остановка':'Следующая № '+((ride?.i+1)%buses[m.l].length+1))
  if(m?.kind==='auto')return cars[m.car].name+' · '+Math.round(Math.abs(speed)*3.6)+' км/ч'+(a.race?' · '+a.race.i+'/5 · '+(time()-a.race.start).toFixed(1)+' с':'')
  if(m?.kind==='ride')return sites[m.key].name+' · '+Math.max(0,Math.ceil(24-time()+m.start))+' с'
  if(m?.kind==='room'&&a.challenge?.key===m.key){
   const x=Math.round(20*pulse(time(),a.challenge.start,sites[m.key].i))
   return '·'.repeat(x)+'◆'+'·'.repeat(20-x)+'   ↔   центр'
  }
  return ''
 }
 function place(){
  const m=current()
  if(m?.kind==='platform')return 'М · '+stops[m.id].name
  if(m?.kind==='train')return 'Маглев · вагон '+(m.car+1)
  return m?.key?sites[m.key].name:city()?district(p).name:null
 }
 function post(dt,paused,clock,wet,daylight){
  const m=current(),t=time(),state=sync.state
  if(!view)return
  if(m&&!o.free()){
   const inside=m.kind==='room',trainRide=m.kind==='train'
   const current=ride?.v
   if(trainRide||inside||m.kind==='platform'){
    const a=trainRide?ride?.yaw??c.yaw:c.cameraYaw
    const radius=trainRide?.49:inside?2.64:3.34
    const x=p.x-Math.sin(a)*radius,z=p.z-Math.cos(a)*radius
    const room=inside?sites[m.key]:null
    camera.position.set(room?clamp(x,room.x-8.3,room.x+8.3):x,p.y+(trainRide?1.58:clamp(1.37+3*Math.sin(c.cameraPitch),.92,3.37)),room?clamp(z,room.z-(m.action==='balcony'&&!mutedAction?11.2:8.28),room.z+8.28):z)
    camera.lookAt(p.x+Math.sin(a)*(trainRide?1.9:.2),p.y+1.15,p.z+Math.cos(a)*(trainRide?1.9:.2))
    if(trainRide&&m.sit&&current){
     const q=current.cars[m.car],seat=offset(q,-.43,3.05),focus=offset(q,.45,.4)
     camera.position.set(seat.x,q.y+1.96,seat.z);camera.lookAt(focus.x,q.y+1.16,focus.z)
    }
   }
   if(inside&&m.action==='balcony'&&!mutedAction){
    camera.position.set(p.x+1.42,p.y+2.35,p.z+1.13)
    camera.lookAt(p.x-1.6,p.y+.91,p.z-3.1)
   }
   if(m.kind==='ride'){
    camera.position.set(p.x+5,p.y+3,p.z+7);camera.lookAt(p.x,p.y+1,p.z)
   }
   if(m.kind==='bus'||m.kind==='taxi'){
    const a=ride?.yaw??0;camera.position.set(p.x-Math.sin(a)*8,p.y+4,p.z-Math.cos(a)*8)
    camera.lookAt(p.x,p.y+1.3,p.z)
   }
   if(m.kind==='auto'||m.kind==='passenger'){
    const d=m.kind==='passenger'?.5:cars[m.car].seats>1?-.5:0
    avatar.group.position.set(p.x+d*Math.cos(c.yaw),p.y+.27,p.z-d*Math.sin(c.yaw))
   }
   if(m.kind==='room'&&m.action==='balcony'&&!mutedAction)avatar.group.rotation.y=Math.PI
   if(m.sit||m.kind!=='train'&&!['platform','room'].includes(m.kind))avatar.poseDuo?.('sit',1,t,true)
   if(inside&&m.action==='swim'&&!mutedAction){
    avatar.group.rotation.x=Math.PI*.43;avatar.group.position.y+=.75+.09*Math.sin(t*5)
   }else if(inside&&m.action&&!mutedAction){
    avatar.poseDuo?.(poses[m.action]??'sit',1,t,true)
    if(['sleep','hug'].includes(m.action))avatar.group.rotation.x=-Math.PI/2
   }
  }
  const peer=coop?.peer,u=state[other].mode
  if(peer&&partner?.avatar&&u&&['auto','passenger'].includes(u.kind)){
   const same=m&&['auto','passenger'].includes(m.kind)&&u.kind!==m.kind
   const ref=same?p:peer,a=same?c.yaw:peer.yaw
   const d=u.kind==='passenger'?.5:cars[u.car].seats>1?-.5:0
   partner.avatar.group.position.set(ref.x+d*Math.cos(a),ref.y+.27,ref.z-d*Math.sin(a))
   partner.avatar.group.rotation.y=a
   partner.avatar.poseDuo?.('sit',1,t,false)
  }
  if(peer&&partner?.avatar&&u&&m?.kind==='train'&&u.kind==='train'&&u.l===m.l&&m.k===u.k){
   const local=peer.nvWalk??[],q=riding(u,t,other,{x:clamp(local[0]/100||0,-.46,.46),z:clamp(local[1]/100||0,-3,3)})
   partner.avatar.group.position.set(q.x,q.y,q.z);partner.avatar.group.rotation.y=q.yaw
   if(u.sit)partner.avatar.poseDuo?.('sit',1,t,false)
  }
  view.frame({p,t,dt,paused,role,peer,me:who(),s:state,wet,clock,daylight,ride,radio:api.radio,preview:api.preview})
 }
 function bearing(target){
  if(!target||!o.aboard())return null
  const outbound=target.shipZ!=null,inbound=target.id==='jungle'||target.id==='rome'
  if(outbound&&p.z> -258){
   const x=o.boat.departure==='rome'?137:-154
   return {name:'Северный фарватер',x,z:-275}
  }
  if(inbound&&p.z< -273)return {name:'Южный фарватер',x:target.shipX,z:-259}
  return null
 }
 const api={sync,role,run,waitForTrain,step,bearing,post,prompt,interact,place,status,currentPoint,receive,extra,radio:0,preview:null,
  checkpoint(){
    // A successful exit and its save may happen before the next animation frame.
    if(!current()&&lastMode){
     const q=lastMode.kind==='platform'?gates[lastMode.id]:['room','ride'].includes(lastMode.kind)?doors[sites[lastMode.key].i]:null
     if(q)return [q.x,ground(q.x,q.z),q.z]
    }
    return p.toArray()
  },
  get state(){return sync.state},get person(){return who()},get time(){return time()},get active(){return city()},
  get peer(){return coop?.peer},get npc(){return view?.npc()},get info(){return ride},get ready(){return sync.ready},
  get pose(){return p},get settings(){return settings},get boat(){return o.boat},
  get goal(){return who().race?{...circuit[who().race.i],name:'Створ '+who().race.i}:null},
  get fishing(){return o.fishCount()},mark:o.mark,open,close,
  dispose(){dead=true;view?.dispose();view=null}}
 return api
}
