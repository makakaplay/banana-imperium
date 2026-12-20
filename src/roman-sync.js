// The host owns the Roman journal. Guest input is a named interaction, not a
// wallet, location, fare, timestamp, garment or payout. Continuous travel is
// projected from tickets and the existing shared clock, never streamed here.
import {BALANCE,GRADES} from './economy-config.js';
import {validRomanData} from './save.js';
import {validRomanCommand} from './team.js';
import {createSweetSync} from './sweet-sync.js';
import {nearestRomanCity} from './roman-places.js';
import {VENUES,ROOM_Y,romanRoomAt,emptyRomanVenues,cleanRomanVenues,validRomanVenues,applyRomanVenue} from './roman-venues.js';
import {normalizeRomanTransit,validRomanTransit,applyRomanTransit} from './roman-transit.js';
import {newRomanQuests,cleanRomanQuests,validRomanQuests,applyRomanQuest,romanStatus} from './roman-quests.js';
import {emptyRomanClothes,cleanRomanClothes,applyRomanGarment} from './roman-wardrobe.js';

const roles=['host','guest'],grades=Object.keys(GRADES);
const copy=obj=>JSON.parse(JSON.stringify(obj));
const deny=message=>({ok:false,message});
const stamp=n=>Number.isFinite(n)&&n>=0&&n<=BALANCE.maxTime;
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=BALANCE.maxBalance;
const validPose=p=>!!p&&Number.isFinite(p.x)&&Math.abs(p.x)<=950&&Number.isFinite(p.z)&&p.z>=-1750&&p.z<=600&&
 (p.y===undefined||Number.isFinite(p.y)&&p.y>=-80&&p.y<=540);
const storageWarning='Не удалось сохранить Рим. Проверь место в браузере и активную вкладку мира.';
const transaction=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
function validBag(bag,cap){
 return !!bag&&Object.keys(bag).length===grades.length&&grades.every(k=>money(bag[k]))&&
  grades.reduce((n,k)=>n+bag[k],0)<=cap;
}
function pose(p){
 if(!validPose(p)||!Number.isFinite(p.y))return null;
 const yaw=Number.isFinite(p.yaw)?p.yaw:0;
 return {x:p.x,y:p.y,z:p.z,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw))};
}
function validClothes(input){
 const clean=cleanRomanClothes(input);
 return roles.every(k=>{
  const c=input[k];
  return Object.keys(c).length===3&&clean[k].hat===c.hat&&clean[k].wear===c.wear&&
   Object.keys(clean[k].owned).length===Object.keys(c.owned).length;
 });
}
function valid(state){
 return validRomanData(state)&&validRomanVenues(state.venues)&&validRomanTransit(state.transit)&&
  validRomanQuests(state.quests)&&validClothes(state.clothes)&&
  roles.every(role=>!(state.venues.rooms[role]&&state.transit.tickets[role]?.boarded));
}
export function validateWorldRome(data){
 return data.roman===undefined||valid(data.roman);
}
export function emptyRoman(time=0){
 return {version:1,time:stamp(time)?time:0,cities:{},last:{},venues:emptyRomanVenues(),quests:newRomanQuests(),
  transit:normalizeRomanTransit(null),clothes:emptyRomanClothes(),ops:[]};
}
function clean(raw){
 const value=copy(raw);
 return {...value,venues:cleanRomanVenues(value.venues),quests:cleanRomanQuests(value.quests),
  clothes:cleanRomanClothes(value.clothes),transit:normalizeRomanTransit(value.transit)};
}
function cityAt(p){
 return validPose(p)&&!p.swimming&&!p.diving&&!p.aboard?nearestRomanCity(p.x,p.z):null;
}
function reduce(draft,op,args,ctx){
 const {role,position}=ctx,ticket=draft.transit.tickets[role],inside=draft.venues.rooms[role];
 if(ticket?.boarded&&op!=='transit.leave')return deny('Дождись остановки и выйди из экипажа.');
 if(op.startsWith('transit.')){
  if(inside&&op!=='transit.leave')return deny('Сначала выйди на улицу.');
  return applyRomanTransit(draft,op,args,ctx);
 }
 // The browser may have authorised entry before the lazy room code was
 // available. Clear only that failed move. Orders, tickets and leases survive.
 if(op==='venue.abort'){
  if(!inside||inside!==args[0]||romanRoomAt(position.x,position.z)===inside)
   return deny('Уже внутри? Воспользуйся дверью для выхода.');
  delete draft.venues.rooms[role];delete draft.venues.activity[role];
  return {ok:true,message:'Вход отменён. Заказы и оплата сохранены.'};
 }
 if(op.startsWith('venue.')){
  if(op==='venue.enter'&&inside)return deny('Дождись входа в зал.');
  // The Colosseum/galleries have outdoor fruit stalls. Their catalog
  // checks its own XY; the correct vertical plane is the street, not a room.
  const floor=!inside&&op==='venue.goods'?ctx.height?.(position.x,position.z):ROOM_Y;
  if(op!=='venue.exit'&&op!=='venue.enter'&&!(Math.abs(position.y-floor)<3))
   return deny('Подойди к месту действия.');
  return applyRomanVenue(draft.venues,op,args,ctx);
 }
 if(op.startsWith('quest:')){
  const cell=romanRoomAt(position.x,position.z);
  if(cell!==(inside??null)||cell&&!(Math.abs(position.y-ROOM_Y)<3))return deny('Дождись перехода в нужный зал.');
  return applyRomanQuest(draft.quests,op,args,ctx);
 }
 if(op.startsWith('wardrobe.'))return applyRomanGarment(draft,op,args,ctx);
 if(op==='city.visit'&&args.length===1){
  const city=cityAt(position);
  if(!city||city.id!==args[0])return deny('Сначала доберись до города.');
  if(draft.cities[city.id])return {ok:true,known:true,message:city.name+' уже есть в путеводителе.'};
  draft.cities[city.id]=true;
  return {ok:true,message:'Открыт город: '+city.name+'.'};
 }
 return deny('Неизвестное действие.');
}

export function createRomanSync({coop,guest=false,raw,team,now,context,dirty,result}){
 const host=!guest;
 let state=host&&valid(raw?.roman)?clean(raw.roman):
  emptyRoman(host?(raw?.economy?.time??0)+(raw?.flags?.dayOffset??0):0);
 let connected=false,guestReady=false,revision=0,resumed=false,error='',scan=0,committing=false;
 const sync=coop?createSweetSync({
  host,validate:valid,
  // Do not leak the host's idempotency window or send pose-only updates.
  getState:()=>({...state,ops:[]}),
  onState(value){
   const next=clean(value);
   if(!valid(next))return false;
   state=next;revision++;return true;
  }
 }):null;
 const ready=()=>host||!!(connected&&team?.ready&&sync?.ready);
 const changed=()=>{revision++;sync?.markDirty();};
 const persist=()=>{try{return dirty?.()!==false;}catch{return false;}};
 function receive(packet){
  if(!sync)return;
  if(packet?.rmV!==1){
   if(connected)sync.receive(null);
   connected=false;guestReady=false;return;
  }
  connected=true;
  // A fresh tab initially broadcasts the jungle spawn before receiving its
  // saved campaign pose. Keep its old anchor until the first dictionary ACK.
  if(host)guestReady=typeof packet.rmAck==='string'&&packet.rmAck!=='';
  sync.receive(host?{sweetAck:packet.rmAck,sweetNeed:packet.rmNeed}:{sweet:packet.rm});
  if(guest&&stamp(packet.clock?.seconds))state.time=packet.clock.seconds;
 }
 function extra(){
  if(!sync)return {};
  const frame=host&&!connected?{}:sync.publishExtra();
  return host?{rmV:1,...(frame.sweet?{rm:frame.sweet}:{})}:
   {rmV:1,rmAck:frame.sweetAck,...(frame.sweetNeed?{rmNeed:frame.sweetNeed}:{})};
 }
 function time(dt=0){
  const t=now?.()??(host?state.time+dt:state.time);
  if(stamp(t))state.time=t;
 }
 function remember(target,role,position){
  const p=pose(position);
  if(!p||role==='guest'&&!guestReady)return;
  // During an asynchronous doorway transition the previous position can be
  // sent for a few frames. It must not replace the target room checkpoint.
  if(romanRoomAt(p.x,p.z)!==(target.venues.rooms[role]??null))return;
  target.last[role]=p;
 }
 function snapshot(){
  if(!committing){
   time();
   if(host&&context){
    const ctx=context('host');
    remember(state,'host',ctx?.position);
    if(connected)remember(state,'guest',ctx?.peer);
   }
  }
  return copy(state);
 }
 function resume(){
  if(!host||resumed)return;
  resumed=true;time();
  // Called after the owning tab claims its lease. The save writer pins the
  // raw pre-2.8 bytes *before* writing the first migrated document.
  if(raw&&!raw.roman&&!persist())error=storageWarning;
 }
 function step(dt=0){
  if(!ready())return;
  time(dt);
  // One low-frequency discovery scan for both players. Once all towns are
  // seen, ordinary travel only updates the existing session pose and clock.
  if(!host||!context||committing||Object.keys(state.cities).length===4||(scan-=dt)>0)return;
  scan=.5;
  const ctx=context('host');
  if(ctx?.mode==='survey')return;
  for(const role of roles){
   if(role==='guest'&&!guestReady)continue;
   if(state.transit.tickets[role]?.boarded)continue;
   const city=cityAt(role==='host'?ctx?.position:ctx?.peer);
   if(city&&!state.cities[city.id])apply('city.visit',[city.id],role,transaction());
  }
 }
 function apply(op,args=[],role='host',id){
  if(!host||committing||!roles.includes(role)||!validRomanCommand(op,args)||role==='guest'&&(!coop||!connected))
   return deny('Проверь действие и подключение к миру.');
  if(id===undefined&&role==='host')id=transaction();
  if(typeof id!=='string'||!/^[a-f0-9]{24}$/.test(id))return deny('Неверный номер действия.');
  if(state.ops.includes(id))return {ok:true,repeated:true,message:'Действие уже выполнено.'};
  time();
  const source=context(role),{wallet,position}=source,bag=wallet?.containers?.bag;
  const bagCapacity=BALANCE.capacities.bag[wallet?.bagLevel??0];
  if(!validPose(position)||!money(wallet?.money)||!validBag(bag,bagCapacity))
   return deny('Положение или сумка ещё не получены.');
  const draft=copy(state),before={money:wallet.money,bag:{...bag}},status=romanStatus(draft.quests);
  const ctx={...source,role,now:draft.time,opId:id,cooperative:!!coop,seed:source.living?.seed??1,
   roman:draft,rank:status.level,discount:status.discount,clock:source.clock??(.31+draft.time/780)%1,
   bagCapacity,wallet:{money:wallet.money,containers:{bag:{...bag}}}};
  const answer=reduce(draft,op,args,ctx);
  if(!answer?.ok)return answer??deny('Не получилось выполнить действие.');
  if(op==='city.visit'&&answer.known)return answer;
  // A transition and its charge are a single save even if the tab closes
  // before the next render. Never write the incoming peer's whole packet.
  remember(draft,role,answer.move??position);
  if(connected)remember(draft,role==='host'?'guest':'host',source.peer);
  const city=cityAt(position);
  if(city&&!state.transit.tickets[role]?.boarded)draft.cities[city.id]=true;
  if(op==='venue.enter')draft.cities[VENUES[args[0]].city]=true;
  draft.ops.push(id);if(draft.ops.length>64)draft.ops.shift();
  if(!valid(draft)||!money(ctx.wallet.money)||!validBag(ctx.wallet.containers.bag,bagCapacity))
   return deny('Не удалось проверить результат. Проверь место в сумке.');
  const old=state;
  state=draft;wallet.money=ctx.wallet.money;Object.assign(bag,ctx.wallet.containers.bag);
  committing=true;
  const ok=persist();
  committing=false;
  if(!ok){
   state=old;wallet.money=before.money;Object.assign(bag,before.bag);
   return deny(error=storageWarning);
  }
  error='';changed();result?.(op,role,args,answer);
  return answer;
 }
 function run(op,args=[]){
  if(!validRomanCommand(op,args))return deny('Не удалось распознать действие.');
  if(host)return apply(op,args);
  if(!ready())return deny('Ждём Рим от ведущего. Нужна версия 2.8 у обоих.');
  return team.request('roman',op,args);
 }
 return {get state(){return state;},get ready(){return ready();},get revision(){return revision;},
  get error(){return error||sync?.error||'';},run,apply,receive,extra,step,snapshot,resume};
}
