import {MathUtils} from 'three';
import {DUO_DANCES,dancePose} from './duo-dances.js';
export {DUO_DANCES,DUO_TEMPOS} from './duo-dances.js';

export const DUO_GROUPS={
 social:['wave','highfive','pat','photo'],
 affection:['hug','backhug','kiss','cheek','forehead','stroke','hands','piggyback','carry'],
 rest:['sit','lean','hammock','picnic','sunset','sleep'],
 dance:DUO_DANCES
};
export const DUO_LABELS={
 wave:'Помахать',highfive:'Дать пять',pat:'Хлопнуть по плечу',photo:'Поза для фото',
 hug:'Обняться',backhug:'Обнять со спины',kiss:'Поцеловаться',cheek:'Поцеловать в щёку',forehead:'Поцеловать в лоб',
 stroke:'Погладить по голове',hands:'Взяться за руки',piggyback:'Прокатить на спине',carry:'Взять на руки',
 sit:'Посидеть вместе',lean:'Голова на плече',hammock:'Лечь в гамак',picnic:'Пикник',sunset:'Встретить закат',sleep:'Уснуть в обнимку',
 slow:'Медленный танец',waltz:'Вальс',tango:'Танго',samba:'Самба',chacha:'Ча-ча-ча',rumba:'Румба',jive:'Джайв',salsa:'Сальса',dance:'Свободный танец'
};
const duration={wave:2800,highfive:2600,pat:3000,photo:8000,hug:3000,backhug:4200,kiss:2500,cheek:2800,forehead:3000,stroke:3500,
 hands:180000,piggyback:65000,carry:65000,sit:20000,lean:16000,hammock:24000,picnic:16000,sunset:26000,sleep:3800,
 proposal:7000,rings:5000,gift:4000,...Object.fromEntries(DUO_DANCES.map(d=>[d,12000]))};
const categories=Object.fromEntries(Object.entries(DUO_GROUPS).flatMap(([k,g])=>g.map(v=>[v,k])));
const furniture=kind=>kind==='sit'||kind==='lean'||kind==='hammock';
const mobile=kind=>kind==='hands'||kind==='piggyback'||kind==='carry';
const menuKind=k=>typeof k==='string'&&Object.hasOwn(DUO_LABELS,k);
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
const idOK=v=>typeof v==='string'&&/^[a-f0-9]{24}$/.test(v);
const strId=v=>typeof v==='string'&&v.length>0&&v.length<=96;
const close=(a,b,d)=>a&&b&&[a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite)&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=d;
const makeId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
const round=n=>Math.round(n*1000)/1000;
const clamp=MathUtils.clamp;
const angle=d=>Math.atan2(Math.sin(d),Math.cos(d));
export function dawnAfter(t){const days=(.31+t/780);return (Math.floor(days-.268)+1+.268-.31)*780;}

// NTP-style echo on the existing state stream. Each browser has a different
// performance.now() origin; only the lowest-latency observations are blended.
function actionClock(){
 let last=null,remoteAt=0,rx=0,delta=0,best=Infinity,warm=false;
 function receive(msg,t){
  if(msg===last)return;
  last=msg;rx=t;
  const c=msg?.c;
  if(!Array.isArray(c)||c.length!==3||!c.every(n=>Number.isSafeInteger(n)&&n>=-1))return;
  const [stamp,echo,received]=c;
  if(stamp<0)return;
  remoteAt=stamp;
  if(echo<0||received<0||received>stamp||echo>t+2){
   if(!warm)delta=stamp-t;
   return;
  }
  const trip=Math.max(0,t-echo-(stamp-received));
  if(trip>5000)return;
  const sample=((received-echo)+(stamp-t))*.5;
  if(!warm||trip<best*.72)delta=sample;
  else if(trip<best+125)delta+=clamp(sample-delta,-40,40)*.2;
  best=Math.min(trip,best+2);warm=true;
 }
 return {receive,packet:t=>[Math.round(t),last?remoteAt:-1,last?Math.round(rx):-1],
  get delta(){return delta;},get lead(){return clamp(Math.round(best===Infinity?350:best*.7+160),220,750);},
  stale:t=>!!last&&t-rx>4200};
}

export function createDuo({role,local,peer,bed=()=>null,available=()=>true,notify=()=>{},wake=()=>{},fixture=()=>null,
 now=()=>performance.now(),id=makeId,zone=()=>'',floor=null,readAuto,onEvent=()=>{},onComplete=()=>{},audio=()=>null}){
 const host=role==='host',otherRole=host?'guest':'host';
 let outgoing=null,inbound=null,accepted=null,scene=null,cancelled=null,clock=actionClock(),connected=false;
 const seen=new Set(),autos=new Set();
 const readZone=()=>String(zone()??'').slice(0,48);
 const isAuto=group=>['social','dance','rest'].includes(group)&&(readAuto?readAuto(group)===true:autos.has(group));
 function setAuto(group,bool){if(bool)autos.add(group);else autos.delete(group);}
 function remember(v){seen.add(v);if(seen.size>96)seen.delete(seen.values().next().value);}
 const prop=(kind,target)=>kind==='sleep'?bed():furniture(kind)?fixture(kind==='lean'?'sit':kind,target):null;
 function possible(kind, localPose=local(), other=peer(), target=null){
  if(!menuKind(kind)||!available()||!record(other?.duo)||other.ride||other.aboard||other.airborne||other.swimming||
     (other.duo.zone??'')!==readZone()||!close(localPose,other,kind==='sleep'||furniture(kind)?6:3.5))return false;
  if(kind==='sleep'||furniture(kind)){
   const b=prop(kind,target);return !!b&&strId(b.id)&&(!target||target===b.id)&&(kind!=='sleep'||b.id===other.duo.bed);
  }
  if(Math.abs(localPose.y-other.y)>.65)return false;
  if(floor&&categories[kind]==='dance'){
   const x=(localPose.x+other.x)/2,z=(localPose.z+other.z)/2,y=(localPose.y+other.y)/2;
   const h=floor(x,z,y,1);
   if(!Number.isFinite(h))return false;
   for(const [dx,dz] of [[.72,0],[-.72,0],[0,.72],[0,-.72]]){
    const sample=floor(x+dx,z+dz,h,.25);if(!Number.isFinite(sample)||Math.abs(h-sample)>.20)return false;
   }
  }
  return true;
 }
 function stillPossible(req){return possible(req.kind,local(),peer(),req.target);}
 function request(kind,target=null){
  if(scene||inbound||outgoing||accepted||!possible(kind,local(),peer(),target))return false;
  const b=prop(kind,target);
  outgoing={id:id(),kind,target:b?.id??null,until:now()+(kind==='sleep'?38000:20000)};
  if(kind==='sleep')notify('Готово. Напарнику тоже нужно нажать на эту кровать.');
  return true;
 }
 function anchoring(kind,initiator,target){
  const first=initiator===role?local():peer(),second=initiator===role?peer():local();
  const dx=second.x-first.x,dz=second.z-first.z;
  const yaw=Math.hypot(dx,dz)>.15?Math.atan2(dx,dz):first.yaw??0;
  const b=prop(kind,target);
  if(b)return {x:b.x,y:b.y,z:b.z,yaw:b.yaw??0};
  const x=(first.x+second.x)*.5,z=(first.z+second.z)*.5,y=(first.y+second.y)*.5;
  const terrain=floor?.(x,z,y,.21);
  const a=kind==='sunset'||kind==='photo'||kind==='picnic'?(first.yaw??yaw):yaw;
  return {x,y:Number.isFinite(terrain)?terrain:y,z,yaw:a};
 }
 function emit(type,s){
  const event={type,id:s.id,kind:s.kind,role,initiator:s.by,scripted:s.scripted,anchor:{...s.anchor}};
  onEvent(event);if(type==='finish')onComplete(s.kind,event);
 }
 function begin(req,by,start,anchor,scripted=false,ms=duration[req.kind]){
  if(scene||!Number.isFinite(start)||![anchor.x,anchor.y,anchor.z,anchor.yaw].every(Number.isFinite))return false;
  if(outgoing)remember(outgoing.id);
  if(!scripted)remember(req.id);
  const [x,y,z,yaw]=[anchor.x,anchor.y,anchor.z,anchor.yaw].map(round);
  scene={kind:req.kind,id:req.id,by,start,at:start,anchor:{x,y,z,yaw},target:req.target??null,
      ms,scripted,ack:scripted||!host,zone:readZone(),started:false,phaseAt:now()};
  outgoing=inbound=accepted=cancelled=null;
  if(req.kind==='sleep')notify('Вместе до рассвета…');
  return true;
 }
 function launch(req,by,t){
  return begin(req,by,Math.round(t+clock.lead),anchoring(req.kind,by,req.target));
 }
 function tellCancel(who){
  if(!who)return;
  remember(who);cancelled={id:who,until:now()+4600};
 }
 function stop(completed=false,send=true){
  const act=scene??accepted??inbound??outgoing;
  if(!act)return false;
  if(!completed&&send)tellCancel(act.id);
  else if(!act.scripted)remember(act.id);
  scene=accepted=inbound=outgoing=null;
  if(act.anchor){
   audio()?.duoScore?.(null);
   if(completed&&act.kind==='sleep'&&host)wake();
   emit(completed?'finish':'cancel',act);
  }
  return true;
 }
 function cancel(){return stop();}
 function respond(accept,match=inbound?.id){
  if(!inbound||match!==inbound.id||typeof accept!=='boolean')return false;
  if(!accept)return cancel();
  if(inbound.until<now()||peer()?.duo?.request?.id!==match||!stillPossible(inbound)){cancel();return false;}
  if(host)return launch(inbound,'guest',now());
  accepted=inbound;inbound=null;return true;
 }
 // Only for authoritative, already consented story or minigame cues. Private
 // scripted ids can never be injected as an ordinary invitation on the wire.
 function play(kind,eventId,by='host',elapsedMs=0,anchor=null,durationMs=duration[kind]){
  if(typeof kind!=='string'||!Object.hasOwn(duration,kind)||kind==='sleep'||furniture(kind)||
     !strId(eventId)||seen.has('cue:'+eventId)||!['guest','host'].includes(by)||
     !Number.isFinite(elapsedMs)||!Number.isFinite(durationMs)||durationMs<400||durationMs>180000||
     elapsedMs< -5000||elapsedMs>=durationMs||!possible('hug'))return false;
  const a=anchor??anchoring(kind,by,null);
  if(!close(a,local(),3.5)||!close(a,peer(),3.5))return false;
  if(scene||inbound||outgoing||accepted)cancel();
  remember('cue:'+eventId);
  return begin({id:eventId,kind},by,now()-elapsedMs,a,true,durationMs);
 }
 function receiveRun(run,t){
  const req=accepted??outgoing;
  if(!record(run)||!req||req.id!==run.id||req.kind!==run.kind||req.target!==run.target||
     (accepted?'host':'guest')!==run.by||!Number.isSafeInteger(run.at)||!Array.isArray(run.a)||run.a.length!==4||
     !run.a.every(Number.isFinite)||!stillPossible(req))return false;
  const [x,y,z,yaw]=run.a,a={x,y,z,yaw};
  const start=run.at-clock.delta;
  if(start>t+1200||start+duration[req.kind]<=t||!close(a,anchoring(req.kind,run.by,req.target),1.25)||Math.abs(yaw)>100)return false;
  if(!begin(req,run.by,start,a))return false;
  scene.at=run.at;return true;
 }
 function validScene(s,t){
  const other=peer(),me=local();
  if(!available()||other?.duo?.cancel===s.id||!other?.duo||other.ride||other.aboard||other.airborne||other.swimming||
    readZone()!==s.zone||(other.duo.zone??'')!==s.zone||clock.stale(t))return false;
  if(s.target){
   const b=prop(s.kind,s.target);
   if(b?.id!==s.target||!close(b,s.anchor,.12)||s.kind==='sleep'&&other.duo.bed!==s.target)return false;
  }
  if(!close(me,other,s.target?6.25:4.15)||(!mobile(s.kind)&&(!close(me,s.anchor,s.target?5:3.1)||!close(other,s.anchor,s.target?5:3.1))))return false;
  if(!s.scripted){
   if(host){
    if(other.duo.ack===s.id)s.ack=true;
    if(!s.ack&&t-s.start>Math.min(2300,s.ms*.75))return false;
   }else if(other.duo.run?.id===s.id){
    // Keep beat corrections inaudible, rather than snapping to each packet.
    const dt=Math.max(0,t-s.phaseAt);
    s.start+=clamp(s.at-clock.delta-s.start,-dt*.04,dt*.04);s.phaseAt=t;
   }
  }
  return true;
 }
 function update(){
  const t=now(),msg=peer()?.duo;
  if(cancelled&&cancelled.until<t)cancelled=null;
  if(!record(msg)){
   if(connected){stop(false,false);clock=actionClock();connected=false;}
   return;
  }
  connected=true;clock.receive(msg,t);
  const req=msg.request;
  if(scene){
   const s=scene;
   if(!validScene(s,t)){cancel();return;}
   if(record(req)&&idOK(req.id))remember(req.id);
   if(!s.started&&t>=s.start){s.started=true;emit('start',s);}
   if(t>=s.start+s.ms){stop(s.ack);return;}
   audio()?.duoScore?.({id:s.id,kind:s.kind,elapsed:(t-s.start)/1000,remaining:(s.ms-t+s.start)/1000});
   return;
  }
  const queued=outgoing??inbound??accepted;
  if(queued&&(msg.cancel===queued.id||t>=queued.until||!stillPossible(queued)||clock.stale(t))){
   if(outgoing)notify(msg.cancel===queued.id?'Приглашение отклонено.':'Приглашение отменено.');
   stop(false,msg.cancel!==queued.id);return;
  }
  if(!host&&receiveRun(msg.run,t))return;
  if(inbound&&req?.id!==inbound.id){stop(false,false);return;}
  if(accepted)return;
  if(host&&outgoing&&outgoing.kind!=='sleep'&&msg.reply?.id===outgoing.id&&msg.reply.ok===true){
   launch(outgoing,'host',t);return;
  }
  if(!record(req)||!idOK(req.id)||req.id===msg.cancel||!menuKind(req.kind)||seen.has(req.id))return;
  if(req.kind==='sleep'){
   if(host&&outgoing?.kind==='sleep'&&req.target===outgoing.target&&stillPossible(req))launch(req,'guest',t);
   else if(outgoing?.kind!=='sleep'&&outgoing&&host)tellCancel(req.id);
   return;
  }
  if(!stillPossible(req)||((furniture(req.kind))?!strId(req.target):req.target!==null)){
   tellCancel(req.id);return;
  }
  // With crossed proposals the host's invitation wins, but will still require
  // an explicit answer. At no point does a third message unfreeze a choice.
  if(outgoing){
   if(host||outgoing.kind==='sleep'){tellCancel(req.id);return;}
   tellCancel(outgoing.id);outgoing=null;
  }
  if(inbound){tellCancel(req.id);return;}
  remember(req.id);inbound={id:req.id,kind:req.kind,target:req.target,until:t+20000,label:DUO_LABELS[req.kind]};
  if(isAuto(categories[req.kind]))respond(true);
 }
 function snapshot(){
  const t=now(),zone=readZone(),b=bed()?.id;
  const packet={c:clock.packet(t)};
  if(strId(b))packet.bed=b;
  if(zone)packet.zone=zone;
  if(cancelled&&cancelled.until>=t)packet.cancel=cancelled.id;
  if(outgoing)packet.request={id:outgoing.id,kind:outgoing.kind,target:outgoing.target};
  if(accepted)packet.reply={id:accepted.id,ok:true};
  if(scene&&!scene.scripted){
   const {id,kind,by,at,target,anchor:a}=scene;
   if(host)packet.run={id,kind,by,at,target,a:[a.x,a.y,a.z,a.yaw]};
   else packet.ack=id;
  }
  return packet;
 }
 function follow(){
  if(!scene||scene.by===role||!mobile(scene.kind)||!peer())return null;
  const p=peer(),a=p.yaw??scene.anchor.yaw;
  const side=scene.kind==='hands'?.94:0,d=scene.kind==='carry'?.52:scene.kind==='piggyback'?-.52:0;
  return {x:p.x+side*Math.cos(a)+d*Math.sin(a),z:p.z-side*Math.sin(a)+d*Math.cos(a),yaw:a};
 }
 function postPose(avatar,which){
  if(!avatar||!scene)return;
  const {kind,start,anchor,by,ms}=scene;
  const t=(now()-start)/1000,remain=ms/1000-t;
  const mix=MathUtils.smoothstep(t,0,.50)*MathUtils.smoothstep(remain,0,.48);
  if(mix<=0)return;
  const first=(which==='local')===(by===role),sign=first?1:-1;
  let a=anchor.yaw,base=anchor,side=0,fwd=0,h=0,yaw=a,roll=0,pitch=0,restTurn=0,choreo=null;
  if(kind==='sleep'){
   side=-sign*.36;fwd=.76;h=.215;pitch=-Math.PI*.5;restTurn=sign*.33;
  }else if(kind==='sit'||kind==='lean'||kind==='hammock'||kind==='picnic'||kind==='sunset'){
   side=-sign*(kind==='lean'?.345:kind==='hammock'?.351:.46);
   h=kind==='hammock'?.206:kind==='sit'||kind==='lean'?-.528:-.533;
   if(kind==='hammock'){pitch=-Math.PI*.5;a+=Math.PI*.5;yaw=a;fwd=.77;restTurn=sign*.16;}
  }else if(categories[kind]==='dance'){
   choreo=dancePose(kind,t,first);
   const d=choreo;
   base={x:anchor.x+Math.cos(a)*d.right+Math.sin(a)*d.forward,z:anchor.z-Math.sin(a)*d.right+Math.cos(a)*d.forward,y:anchor.y};
   a+=d.turn;fwd=-d.radius*sign;h=d.lift;yaw=a+(first?0:Math.PI)+d.spin;
  }else if(mobile(kind)){
   base=by===role?local():peer();if(!base)return;
   a=yaw=base.yaw??a;
   if(!first){
    if(kind==='hands'){side=.94;h=clamp(avatar.group.position.y-base.y,-.25,.25);}
    if(kind==='piggyback'){fwd=-.50;h=.48;pitch=.12;}
    if(kind==='carry'){fwd=.50;h=.47;side=.54;yaw=a+Math.PI*.5;pitch=-.91;}
   }
  }else if(kind==='pat'||kind==='stroke'){
   side=-sign*.413;fwd=-sign*.016;yaw=a+(first?.53:-.19);
  }else if(kind==='backhug'||kind==='photo'){
   side=kind==='photo'?-sign*.39:-sign*.17;
   fwd=kind==='photo'?0:-sign*.205;
   yaw=a+sign*(kind==='photo'?.12:.035);
  }else{
   const reach={wave:.73,highfive:.454,hug:.196,kiss:.387,cheek:.377,forehead:.388,
      proposal:.74,gift:.54,rings:.47}[kind]??.50;
   fwd=-sign*reach;yaw=a+(first?0:Math.PI);
   side=-sign*({hug:.16,cheek:.117,forehead:.025}[kind]??0);
   if(kind==='proposal'&&first)h=-.348*MathUtils.smoothstep(t,.33,1.14)*MathUtils.smoothstep(remain,.13,.8);
   if(kind==='forehead'&&!first)h=-.12;
  }
  const g=avatar.group,x=base.x+Math.cos(a)*side+Math.sin(a)*fwd,z=base.z-Math.sin(a)*side+Math.cos(a)*fwd;
  const y=base.y+h;
  g.position.lerp({x,y,z},mix);g.rotation.order='YXZ';
  g.rotation.y+=angle(yaw-g.rotation.y)*mix;g.rotation.x+=angle(pitch-g.rotation.x)*mix;g.rotation.z+=angle(roll-g.rotation.z)*mix;
  if(restTurn)g.rotateY(restTurn*mix);
  avatar.poseDuo?.(kind,mix,t,first,choreo,remain);
 }
 function sleepView(){
  if(scene?.kind!=='sleep')return null;
  const {anchor,start}=scene,t=(now()-start)/1000;
  return {...anchor,w:MathUtils.smoothstep(t,0,.4)*MathUtils.smoothstep(3.8-t,0,.36)};
 }
 function dispose(){stop(false,false);seen.clear();}
 return {request,respond,update,snapshot,postPose,possible,sleepView,cancel,play,follow,isAuto,setAuto,dispose,
  canInterrupt:()=>!!scene&&now()-scene.start>480,
  get leads(){return scene?.by===role;},get mobile(){return mobile(scene?.kind);},get travels(){return mobile(scene?.kind);},
  get busy(){return !!scene;},get pending(){return outgoing?.kind??accepted?.kind??null;},get incoming(){return inbound?{...inbound}:null;},
  get elapsed(){return scene?now()-scene.start:0;},get anchor(){return scene?{...scene.anchor}:null;},
  get action(){return scene?.kind??null;}};
}
