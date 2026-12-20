// One household per saved world, not per nickname or invitation URL. The
// guest submits verbs through Team's one-use turn; the host resolves positions,
// catalog prices, consent and the correct personal purse. The existing Duo
// channel carries choreography, not bone transforms or persistent rewards.
import {BALANCE} from './economy-config.js';
import {isCampaign,validTogetherData} from './save.js';
import {validTogetherCommand} from './team.js';
import {createSweetSync} from './sweet-sync.js';
import {emptyBond,cleanBond,applyBond,cancelBond} from './together-bond.js';
import {emptyHome,cleanHome,applyHome,cancelHome,tickHome} from './together-home.js';

const randomId=(bytes=12)=>Array.from(crypto.getRandomValues(new Uint8Array(bytes)),n=>n.toString(16).padStart(2,'0')).join('');
const copy=value=>JSON.parse(JSON.stringify(value));
const transaction=id=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id);
const actor=v=>v==='host'||v==='guest';
const deny=message=>({ok:false,message});
const balance=n=>Number.isSafeInteger(n)&&n>=0&&n<=BALANCE.maxBalance;
const bounded=(n,size)=>Number.isFinite(n)&&Math.abs(n)<=size;
const validPose=p=>!!p&&bounded(p.x,950)&&bounded(p.z,1750)&&p.z<=600&&
 (p.y===undefined||Number.isFinite(p.y)&&p.y>=-80&&p.y<=540);
const storageWarning='Не удалось сохранить «Вместе». Проверь свободное место и активную вкладку мира.';
const chatLimit=10;
const pairedVerb=/^(bond|date|wedding|gift)\./;
export function emptyTogether(world){
 return {version:1,world:isCampaign(world)?world:randomId(16),participants:{host:randomId(),guest:randomId()},
  bond:emptyBond(),home:emptyHome(),ops:[]};
}
// Both reducers produce canonical JSON records. Reject unknown or duplicate
// inventory fields, rather than silently accepting a lossy clean-up on import.
function equivalent(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equivalent(a[k],b[k]));
}
function valid(value){
 try{
  return validTogetherData(value)&&equivalent(value.bond,cleanBond(value.bond))&&equivalent(value.home,cleanHome(value.home));
 }catch{return false;}
}
export function validateWorldTogether(data){
 return data?.together===undefined||valid(data.together);
}
function packed({version,world,participants,bond,home,ops}){
 return {version,world,participants,bond,home,ops};
}
function validWire(s){
 const stamp=m=>!!m&&actor(m.role)&&transaction(m.id);
 return Object.keys(s).length===8&&valid(packed(s))&&s.ops.length===0&&
  Array.isArray(s.chat)&&s.chat.length<=chatLimit&&s.chat.every(m=>stamp(m)&&Object.keys(m).length===3&&
   validTogetherCommand('chat.send',[m.text]))&&
  (s.marker===null||stamp(s.marker)&&Object.keys(s.marker).length===5&&validTogetherCommand('chat.mark',[s.marker.x,s.marker.z,s.marker.label]));
}
function stopActions(state){
 const bond=cancelBond(state.bond),home=cancelHome(state.home);
 return !!(bond||home);
}

// Bond and Home use one physical pair. A delayed invitation for one
// channel must not silently displace a consented scene on the other.
// Refusal, cancel, "later" and terminating a date are always available.
function conflict(op,args,ctx){
 const {game}=ctx.family,{wedding,party,cue,request}=ctx.bond;
 const rhythm=game?.kind==='rhythm'&&game.phase!=='done';
 if(op==='game.invite'&&args[0]==='rhythm'||op==='game.join'&&rhythm){
  return ctx.duoBusy||request||party||wedding&&!['plan','done'].includes(wedding.stage)||
   cue&&ctx.now<cue.at+cue.secs;
 }
 const invitation=['bond.ask','bond.party','gift.send','wedding.start','date.ask','date.route'].includes(op);
 const action=['wedding.step','date.step'].includes(op)||op==='bond.finish'&&args[1]!=='stop';
 const consent=op==='bond.reply'&&args[1]==='yes'&&request?.kind!=='answer';
 return (rhythm||ctx.duoBusy)&&(invitation||action||consent);
}

export function createTogetherSync({coop,guest=false,raw,team,now,context,dirty,result}){
 const host=!guest;
 let state={...(host&&valid(raw?.together)?copy(raw.together):emptyTogether(coop?.campaign)),chat:[],marker:null};
 // A resumed world has no active participant consent. Keep acquired items,
 // milestones and plans, but do not replay a ceremony, vote or work-in-progress.
 if(host&&raw?.together)stopActions(state);
 let revision=0,connected=false,resumed=false,committing=false,checkIn=0,error='';
 let session=randomId(6);
 let remoteSession=null;
 const sync=coop?createSweetSync({
  host,validate:validWire,
  getState:()=>({...state,ops:[]}),
  onState(value){
   if(isCampaign(coop?.campaign)&&value.world!==coop.campaign)return false;
   state=value;revision++;return true;
  }
 }):null;
 const ready=()=>host||!!(connected&&team?.ready&&sync?.ready);
 const changed=()=>{revision++;sync?.markDirty();};
 const persist=()=>{try{return dirty?.()!==false;}catch{return false;}};
 function snapshot(){
  // Denormalized chat and pings live for this connection only. A JSON export
  // also excludes in-flight UI/game requests, camera pixels and room secrets.
  const value=copy(packed(state));
  stopActions(value);
  return value;
 }
 function resume(){
  if(!host||resumed)return;
  resumed=true;
  // Called only after taking the save-writer lease. pinLegacy verifies the
  // original 2.8.x bytes before replacing either a solo or a host's world.
  if(raw&&!raw.together&&!persist())error=storageWarning;
 }
 function reset(){
  sync.receive(null);
  connected=false;remoteSession=null;
  team?.dropTogether?.();
  const stopped=stopActions(state);
  if(stopped||state.chat.length||state.marker){
   state.chat=[];state.marker=null;changed();
  }
 }
 function receive(packet){
  if(!sync)return;
  const remote=packet?.tfSession;
  if(packet?.tfV!==1||typeof remote!=='string'||!/^[0-9a-f]{12}$/.test(remote)){
   if(connected){
    reset();
    // A sub-12-second outage can be visible on just one side of the
    // polling relay. Retire this transient address so the other side
    // cancels the previous request and cannot re-send stale chat.
    session=randomId(6);
   }
   return;
  }
  // The relay can replace an old tab between two consecutive polls, without
  // ever emitting a null pose. Never show the next occupant old chat/requests.
  if(connected&&remoteSession!==remote)reset();
  connected=true;remoteSession=remote;
  // A polling relay may return its last host pose to a new guest before the
  // host has observed that replacement. Only assemble fragments addressed to
  // this tab. The random tag is not an authentication credential.
  sync.receive(host?{sweetAck:packet.tfAck,sweetNeed:packet.tfNeed}:{sweet:packet.tfTo===session?packet.tf:null});
 }
 function extra(){
  if(!sync)return {};
  const frame=host&&!connected?{}:sync.publishExtra();
  return host?{tfV:1,tfSession:session,...(frame.sweet?{tfTo:remoteSession,tf:frame.sweet}:{})}:
   {tfV:1,tfSession:session,tfAck:frame.sweetAck,...(frame.sweetNeed?{tfNeed:frame.sweetNeed}:{})};
 }
 function contextFor(source,draft,role,id){
  const time=now?.()??0;
  return {...source,role,now:time,clock:source.clock??source.day??(.31+time/780)%1,
   opId:id,cooperative:!!coop,world:draft.world,participant:draft.participants[role],
   home:source.home??source.sweet,bond:draft.bond,family:draft.home,
   pose:source.pose??source.position,peer:connected&&validPose(source.peer)?source.peer:null,
   wallet:{money:source.wallet?.money}};
 }
 function commit(draft,wallet,sum){
  if(!valid(packed(draft)))return deny('Не удалось проверить результат. Проверь журнал «Вместе».');
  const previous=state,before=wallet?.money;
  committing=true;
  state=draft;
  if(wallet&&before!==sum)wallet.money=sum;
  const written=persist();
  if(!written){
   state=previous;
   if(wallet&&before!==sum)wallet.money=before;
  }
  committing=false;
  if(!written)return deny(error=storageWarning);
  error='';changed();
  return null;
 }
 function step(dt=0){
  if(!host||committing||!context||(checkIn-=dt)>0)return;
  checkIn=1;
  const source=context('host');
  if(!source||source.mode==='survey')return;
  const draft={...state,home:copy(state.home)};
  if(tickHome(draft.home,contextFor(source,draft,'host',null)))commit(draft);
 }
 function apply(op,args=[],role='host',id){
  if(!host||committing||!actor(role)||!validTogetherCommand(op,args)||role==='guest'&&(!connected||op==='home.gesture'))
   return deny('Проверь действие и подключение к миру.');
  if(id===undefined&&role==='host')id=randomId();
  if(!transaction(id))return deny('Неверный номер действия.');
  if(state.ops.includes(id)||state.chat.some(m=>m.id===id)||state.marker?.id===id)
   return {ok:true,repeated:true,message:'Действие уже выполнено.'};
  if(op.startsWith('chat.')){
   if(!connected)return deny('Сначала дождись напарника.');
   if(op==='chat.send')state.chat=[...state.chat,{role,text:args[0].trim(),id}].slice(-chatLimit);
   else state.marker={role,x:args[0],z:args[1],label:args[2].trim(),id};
   changed();
   return {ok:true,message:op==='chat.mark'?'Метка отправлена.':''};
  }
  const source=context(role);
  if(!source||source.mode==='survey'||!validPose(source.pose??source.position)||!balance(source.wallet?.money))
   return deny('Положение или личный кошелёк ещё не получены.');
  const draft={...state,...copy(packed(state))};
  const ctx=contextFor(source,draft,role,id);
  if(conflict(op,args,ctx))return deny('Завершите текущее парное действие или отмените приглашение.');
  const answer=pairedVerb.test(op)?applyBond(draft.bond,op,args,ctx):applyHome(draft.home,op,args,ctx);
  if(!answer?.ok)return answer??deny('Не получилось выполнить действие.');
  if(!balance(ctx.wallet.money)||ctx.wallet.money>source.wallet.money)return deny('Не удалось проверить стоимость действия.');
  const walletChanged=source.wallet.money!==ctx.wallet.money;
  draft.ops.push(id);if(draft.ops.length>64)draft.ops.shift();
  const failure=commit(draft,source.wallet,ctx.wallet.money);
  if(failure)return failure;
  result?.(op,role,args,{...answer,walletChanged});
  return answer;
 }
 function run(op,args=[]){
  if(!validTogetherCommand(op,args))return deny('Не удалось распознать действие.');
  if(host)return apply(op,args);
  if(!ready())return deny('Ждём «Вместе» от ведущего. Нужна версия 2.9 у обоих.');
  return team.request('together',op,args);
 }
 return {get state(){return state;},get ready(){return ready();},get revision(){return revision;},
  get error(){return error||sync?.error||'';},run,apply,receive,extra,step,snapshot,resume};
}
