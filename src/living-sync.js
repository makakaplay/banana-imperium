// The visual clock (including sleep skips) and the calendar use a single time
// axis. The pose packet already contains that clock. Only a stable seed and
// meaningful interactions are sent in the fourth, independently ACKed stream.
import {BALANCE,GRADES} from './economy-config.js';
import {validLivingData} from './save.js';
import {validLivingCommand} from './team.js';
import {createSweetSync} from './sweet-sync.js';
import {NATURE,phenomena} from './living-guide.js';
import {applyWildlife,cleanDiscoveries,cleanWildlife} from './living-fauna-data.js';
import {applyLivingEvent,cleanEvents} from './living-events.js';

const deny=message=>({ok:false,message});
const copy=v=>JSON.parse(JSON.stringify(v));
const personal=role=>role==='host'||role==='guest';
const stamp=t=>Number.isFinite(t)&&t>=0&&t<=BALANCE.maxTime;
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=BALANCE.maxBalance;
const validPose=p=>p&&Number.isFinite(p.x)&&Math.abs(p.x)<=950&&Number.isFinite(p.z)&&p.z>=-1750&&p.z<=600&&
 (p.y===undefined||Number.isFinite(p.y)&&p.y>=-80&&p.y<=540);
const transaction=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1;
const storageWarning='Не удалось сохранить события. Проверь свободное место и активную вкладку мира.';
const grades=Object.keys(GRADES);
function validBag(bag,cap){
 return !!bag&&Object.keys(bag).length===grades.length&&grades.every(k=>money(bag[k]))&&
  grades.reduce((n,k)=>n+bag[k],0)<=cap;
}

export function emptyLiving(seed=randomSeed(),time=0){
 return {version:1,seed:seed>>>0,time:stamp(time)?time:0,discoveries:{},wildlife:{},
  events:{},reputation:{},rewards:{},ops:[]};
}
function cleanLiving(value){
 const data=copy(value);
 const discoveries=cleanDiscoveries(data.discoveries);
 for(const key of Object.keys(NATURE)){
  const id='nature_'+key,d=data.discoveries[id];
  if(d?.id===id)discoveries[id]={id,by:d.by,time:d.time};
 }
 return {version:1,seed:data.seed,time:data.time,discoveries,wildlife:cleanWildlife(data.wildlife),
  events:cleanEvents(data.events),reputation:data.reputation,rewards:data.rewards,ops:data.ops};
}
function observeNature(state,[kind],ctx){
 const id='nature_'+kind;
 if(!phenomena(ctx.clock,ctx.weather,ctx.nearThermal===true).includes(kind))
  return deny('Сейчас это явление не видно. Загляни в календарь.');
 if(state.discoveries[id])return deny('Это явление уже есть в журнале.');
 state.discoveries[id]={id,time:state.time,by:ctx.role};
 return {ok:true,message:'В журнале: '+NATURE[kind].name+'.'};
}

export function createLivingSync({coop,guest=false,raw,team,now,context,dirty,result}){
 const host=!guest;
 const initialTime=(raw?.economy?.time??0)+(raw?.flags?.dayOffset??0);
 let state=host&&validLivingData(raw?.living)?cleanLiving(raw.living):
  emptyLiving(host?randomSeed():0,host?initialTime:0);
 let revision=0,connected=false,resumed=false,error='';
 const sync=coop?createSweetSync({
  host,validate:validLivingData,
  // Keep the replay window inside the host save. The guest has no reason to
  // receive transaction IDs, and moving time alone never dirties the stream.
  getState:()=>({...state,ops:[]}),
  onState(value){
   const next=cleanLiving(value);
   if(!validLivingData(next))return false;
   state=next;revision++;return true;
  }
 }):null;
 const ready=()=>host||!!(connected&&team?.ready&&sync?.ready);
 function receive(peer){
  if(!sync)return;
  if(peer?.lvV!==1){
   if(connected)sync.receive(null);
   connected=false;return;
  }
  connected=true;
  sync.receive(host?{sweetAck:peer.lvAck,sweetNeed:peer.lvNeed}:{sweet:peer.lv});
  if(guest&&stamp(peer.clock?.seconds))state.time=peer.clock.seconds;
 }
 function extra(){
  if(!sync)return {};
  const frame=host&&!connected?{}:sync.publishExtra();
  return host?{lvV:1,...(frame.sweet?{lv:frame.sweet}:{})}:
   {lvV:1,lvAck:frame.sweetAck,...(frame.sweetNeed?{lvNeed:frame.sweetNeed}:{})};
 }
 function step(dt=0){
  if(!ready())return;
  const t=now?.()??(host?state.time+dt:state.time);
  if(stamp(t))state.time=t;
 }
 function snapshot(){
  step();
  return copy(state);
 }
 function save(){
  try{return dirty?.()!==false;}catch{return false;}
 }
 function resume(){
  if(!host||resumed)return;
  resumed=true;step();
  // Called after the game claims its writer lease. createSave pins the old
  // raw string before the first upgraded write, even on an offline resume.
  if(raw&&!raw.living&&!save())error=storageWarning;
 }
 function apply(op,args=[],role='host',id){
  if(!host||!validLivingCommand(op,args)||!personal(role)||role==='guest'&&(!coop||!connected))
   return deny('Проверь действие и подключение к миру.');
  if(id===undefined&&role==='host')id=transaction();
  if(typeof id!=='string'||!/^[a-f0-9]{24}$/.test(id))return deny('Неверный номер действия.');
  if(state.ops.includes(id))return {ok:true,repeated:true,message:'Действие уже выполнено.'};
  step();
  const source=context(role),{wallet,position}=source,bag=wallet?.containers?.bag;
  const bagCapacity=BALANCE.capacities.bag[wallet?.bagLevel??0];
  if(!validPose(position)||!money(wallet?.money)||!validBag(bag,bagCapacity))
   return deny('Положение или сумка ещё не получены.');
  const draft=copy(state),before={money:wallet.money,bag:{...bag}};
  const ctx={...source,role,now:draft.time,seed:draft.seed,cooperative:!!coop,opId:id,
   clock:source.clock??(.31+draft.time/780)%1,bagCapacity,
   wallet:{money:wallet.money,containers:{bag:{...bag}}}};
  let answer;
  if(op==='nature.observe')answer=observeNature(draft,args,ctx);
  else if(op.startsWith('wild.'))answer=applyWildlife(draft,op,args,{...ctx,climate:ctx.weather,weather:ctx.weather?.legacy??ctx.weather});
  else answer=applyLivingEvent(draft,op,args,ctx);
  if(!answer?.ok)return answer??deny('Не получилось выполнить действие.');
  // Greetings and repeat sightings are pure reads. No world writes, revision
  // traffic or duplicate activity notifications just for talking to someone.
  if(op==='npc.talk'||op==='wild.observe'&&state.discoveries[answer.species])return answer;
  if(op.startsWith('wild.')){
   const count=Object.keys(draft.discoveries).filter(k=>!k.startsWith('nature_')).length;
   for(const n of [5,10])if(count>=n)draft.rewards['nature_'+n]=1;
  }
  // The host commits the journal marker and inventory change together. Failed
  // quota checks and stolen writer leases leave neither a charge nor a reward.
  draft.ops.push(id);if(draft.ops.length>48)draft.ops.shift();
  if(!validLivingData(draft)||!money(ctx.wallet.money)||!validBag(ctx.wallet.containers.bag,bagCapacity))
   return deny('Не удалось проверить результат. Проверь место в сумке.');
  const old=state;
  state=draft;wallet.money=ctx.wallet.money;Object.assign(bag,ctx.wallet.containers.bag);
  if(!save()){
   state=old;wallet.money=before.money;Object.assign(bag,before.bag);
   return deny(error=storageWarning);
  }
  error='';revision++;sync?.markDirty();
  result?.(op,role,args,answer);
  return answer;
 }
 function run(op,args=[]){
  if(!validLivingCommand(op,args))return deny('Не удалось распознать действие.');
  if(host)return apply(op,args);
  if(!ready())return deny('Ждём события от ведущего. Нужна версия 2.7 у обоих.');
  return team.request('living',op,args);
 }
 return {get state(){return state;},get ready(){return ready();},get revision(){return revision;},
  get error(){return error||sync?.error||'';},receive,extra,run,apply,snapshot,step,resume};
}
