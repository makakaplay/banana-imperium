// Island Adventures is a second, independent ledger. It borrows the bounded
// Sweet Home transport (compressed dictionary deltas, per-revision checksum,
// missing-piece requests, ACK and rejoin recovery), never its save location.
import {createSweetSync} from './sweet-sync.js';
import {validAdventureData} from './save.js';
import {validAdventureCommand} from './team.js';
import {emptyActivities,cleanActivities,applyActivities} from './adventure-activities.js';
import {LAND_CATALOG,emptyGarage,cleanGarage,applyGarage} from './adventure-garage.js';
import {VESSELS} from './economy-config.js';

const deny=message=>({ok:false,message});
const coord=(x,max)=>Number.isFinite(x)&&Math.abs(x)<=max;
const member=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k);
function ledger(raw,live=false){
 const value=raw?cleanActivities(raw,{live}):emptyActivities();
 value.garage=raw?cleanGarage(raw.garage):emptyGarage();
 return value;
}
// Only the recorded peer pose is trusted for interaction range. Numeric args
// are never used as the player pose. In particular you cannot race a rented
// vessel by naming an unselected watercraft in a command.
function safePose(p,ship){
 if(!p||!coord(p.x,940)||!coord(p.z,1750)||p.z>550||!Number.isFinite(p.y)||p.y< -9||p.y>240)return null;
 const aboard=p.aboard===true;
 if(aboard&&ship&&Math.hypot(p.x-ship.x,p.z-ship.z)>27)return null;
 const diving=!aboard&&p.diving===true&&p.y<-.9;
 return {x:p.x,y:p.y,z:p.z,aboard,diving,yaw:Number.isFinite(p.yaw)?Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)):0,
   ride:!aboard&&!diving&&member(LAND_CATALOG,p.ride)?p.ride:null,
   vessel:aboard&&member(VESSELS,ship?.vessel)?ship.vessel:null};
}
export function createAdventureSync({coop,guest=false,raw,team,wallet,local,peer=()=>null,height,boat=()=>null,
 dirty,result,timer=()=>performance.now()/1000}){
 const host=!guest;
 let state=ledger(host&&raw?.adventure),revision=0,connected=false,hadLedger=false;
 let offset=null,lastClock=-1,lastEcho=-1,bestDelay=Infinity,lastNow=0;
 const sync=coop?createSweetSync({host,getState:()=>state,validate:validAdventureData,
   onState:raw=>{
    const incoming=ledger(raw,true);
    if(JSON.stringify(incoming)!==JSON.stringify(state)){state=incoming;revision++;}
    return true;
   }
 }):null;
 const ready=()=>host||!!(connected&&team?.ready&&sync?.ready);
 // Mining, fishing and races use a monotonic session clock, not the economy
 // clock (which pauses with menus). Echo only a timestamp, not a local ID.
 function now(){
  const localTime=timer();
  if(host||offset===null)return localTime;
  return lastNow=Math.max(lastNow,localTime+offset);
 }
 function extra(){
  if(!sync)return {};
  // Do not waste the old 2.4 client's packet budget on unacknowledgeable
  // chunks. A 2.5 joining guest always advertises advV, even before ready.
  const frame=host&&!connected?{}:sync.publishExtra(),stamp=Math.round(timer()*1000);
  if(!host)return {advV:1,advPing:stamp,advAck:frame.sweetAck,...(frame.sweetNeed?{advNeed:frame.sweetNeed}:{})};
  return {advV:1,advClock:stamp,advEcho:lastEcho,...(frame.sweet?{adv:frame.sweet}:{})};
 }
 function receive(p){
  if(!sync)return;
  // A new guest can occupy the same seat between consecutive relay polls.
  // Empty ACK after a non-empty ACK signals a client with no dictionary.
  const replaced=host&&hadLedger&&p?.advAck==='';
  if(!p||p.advV!==1||replaced){
   if(connected){
    sync.receive(null);
    // Session-local positions, casts, countdowns and half-pressed levers
    // must not be inherited by a replacement guest. No durable data lost.
    const empty=emptyActivities().live;
    if(JSON.stringify(state.live)!==JSON.stringify(empty)){state.live=empty;revision++;}
   }
   connected=hadLedger=false;offset=null;lastEcho=lastClock=-1;bestDelay=Infinity;lastNow=0;
   if(!p||p.advV!==1)return;
  }
  connected=true;
  const stamp=timer(),validStamp=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e13;
  if(host){
   if(typeof p.advAck==='string'&&p.advAck.length>0)hadLedger=true;
   if(validStamp(p.advPing))lastEcho=p.advPing;
   sync.receive({sweetAck:p.advAck,sweetNeed:p.advNeed});
   return;
  }
  if(validStamp(p.advClock)&&p.advClock>lastClock){
   lastClock=p.advClock;
   const delay=validStamp(p.advEcho)?stamp-p.advEcho/1000:Infinity;
   if(offset===null)offset=p.advClock/1000-stamp;
   if(delay>=0&&delay<4&&delay<=bestDelay+.06){
    const sample=p.advClock/1000-stamp+delay/2;
    offset=bestDelay===Infinity?sample:offset*.8+sample*.2;bestDelay=Math.min(bestDelay,delay);
   }
  }
  sync.receive({sweet:p.adv});
 }
 function apply(op,args=[],author='host',location=local()){
  if(!host||!validAdventureCommand(op,args)||!['host','guest'].includes(author)||
    (author==='guest'&&(!coop||!connected||location?.advV!==1)))return deny('Действие недоступно. Проверь связь с миром.');
  const ship=boat(),position=safePose(location,ship),other=safePose(author==='guest'?local():peer(),ship);
  if(!position)return deny('Не удалось определить положение игрока.');
  const ctx={author,now:now(),position,peer:other,cooperative:!!coop,wallet:wallet(),height,boat:ship};
  // Sync only on actual changes. A missed cast / expired lever can alter
  // live state even when a command has no monetary reward. Importantly, a
  // repeated discovery returning an error cannot mint a second reward.
  // Keep the live protocol responsive without serialising the player's
  // whole house into localStorage each time a race gate is crossed.
  const durable=()=>JSON.stringify({...state,live:undefined});
  const before=durable(),session=JSON.stringify(state.live),balance=ctx.wallet.money;
  const garage=op.startsWith('garage.');
  const cash=ctx.wallet;
  // Ship sales also mutate the title map and current craft in-place. Preserve
  // the existing wallet/bag views and only rewind the transaction's fields.
  const owned=garage&&cash.ships?.slice();
  const titles=garage&&cash.shipPapers&&JSON.parse(JSON.stringify(cash.shipPapers));
  const stats=cash.stats?.spent,hull=garage&&ship&&{...ship};
  const was={vessel:cash.vessel,loan:cash.loan,rank:cash.rank};
  const response=garage?applyGarage(state.garage,op,args,ctx):applyActivities(state,op,args,ctx);
  const changed=durable()!==before;
  if(changed||balance!==cash.money||response?.ok&&['garage.recall','garage.share'].includes(op)){
   let saved=false;
   try{saved=dirty?.()!==false;}catch{}
   if(!saved){
    state={...JSON.parse(before),live:JSON.parse(session)};
    cash.money=balance;
    if(garage){
     if(stats!==undefined)cash.stats.spent=stats;
     if(owned)cash.ships.splice(0,cash.ships.length,...owned);
     if(titles){
      for(const id of Object.keys(cash.shipPapers))if(!Object.hasOwn(titles,id))delete cash.shipPapers[id];
      Object.assign(cash.shipPapers,titles);
     }
     for(const [k,v] of Object.entries(was))if(v!==undefined)cash[k]=v;
     if(hull){
      for(const k of Object.keys(ship))if(!Object.hasOwn(hull,k))delete ship[k];
      Object.assign(ship,hull);
     }
    }
    return deny('Не удалось сохранить экспедицию. Изменение отменено.');
   }
  }
  if(changed||JSON.stringify(state.live)!==session){revision++;sync?.markDirty();}
  if(response?.ok)result?.(op,author,args,response);
  return response??deny('Не получилось выполнить действие.');
 }
 function run(op,args=[]){
  if(!validAdventureCommand(op,args))return deny('Неизвестная команда экспедиции.');
  if(host)return apply(op,args);
  if(!ready())return deny('Ждём журнал экспедиции. Проверь, что у обоих версия 2.5.');
  return team.request('adventure',op,args);
 }
 return {get state(){return state;},get ready(){return ready();},get revision(){return revision;},
  get error(){return sync?.error??'';},now,receive,extra,run,apply,snapshot:()=>ledger(state)};
}
