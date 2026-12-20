// The Tycoon ledger is owned by the solo player / room host. Guests send only
// bounded command arguments, via the ordered Team mailbox. Prices, available
// legacy fruit, vehicle rights and personal accounts all come from host state.
import {BALANCE} from './economy-config.js';
import {validTycoonData} from './save.js';
import {validTycoonCommand} from './team.js';
import {createSweetSync} from './sweet-sync.js';
import {emptyTycoon,cleanTycoon,applyTycoon,stepTycoon} from './tycoon-core.js';

const deny=message=>({ok:false,message});
const saveError='Не удалось сохранить компанию. Проверь место в браузере и активную вкладку мира.';
const copy=value=>JSON.parse(JSON.stringify(value));
const transaction=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=BALANCE.maxBalance;
const validPose=p=>p&&Number.isFinite(p.x)&&Math.abs(p.x)<=940&&Number.isFinite(p.z)&&p.z>=-1750&&p.z<=550&&
 (p.y===undefined||Number.isFinite(p.y)&&p.y>=-9&&p.y<=240);
const safeScope=(role,args)=>args[0]==='shared'||args[0]===role;

export function createTycoonSync({coop,guest=false,raw,team,context,dirty,purseChanged,result,wall=Date.now}){
 const host=!guest;
 let state=host&&raw?.tycoon?cleanTycoon(raw.tycoon):emptyTycoon();
 let revision=0,connected=false,resumed=false,fraction=0,sinceSave=0,error='';
 const clock=()=>{
  const ms=Math.floor(wall());
  return Number.isSafeInteger(ms)&&ms>0&&ms<=8.64e15?ms:0;
 };
 // One frozen revision at a time; publish only to a compatible peer. The
 // transport takes a byte diff against its last ACKed dictionary, not against
 // a provisional guest save, and requests missing chunks by revision/index.
 const sync=coop?createSweetSync({host,getState:()=>state,validate:validTycoonData,
  onState(value){
   state=cleanTycoon(value);revision++;return true;
  }
 }):null;
 const ready=()=>host||!!(connected&&team?.ready&&sync?.ready);
 const active=()=>Object.values(state.orgs).some(org=>org.created);
 const changed=()=>{revision++;sync?.markDirty();};
 function receive(p){
  if(!sync)return;
  if(!p||p.tyV!==1){
   if(connected)sync.receive(null);
   connected=false;return;
  }
  connected=true;
  sync.receive(host?{sweetAck:p.tyAck,sweetNeed:p.tyNeed}:{sweet:p.ty});
 }
 function extra(){
  if(!sync)return {};
  const frame=host&&!connected?{}:sync.publishExtra();
  return host?{tyV:1,...(frame.sweet?{ty:frame.sweet}:{})}:
   {tyV:1,tyAck:frame.sweetAck,...(frame.sweetNeed?{tyNeed:frame.sweetNeed}:{})};
 }

 function persist(requireConfirmation=false){
  try{const saved=dirty?.();return requireConfirmation?saved===true:saved!==false;}catch{return false;}
 }
 function snapshot(){
  // Checkpoint and business balances are serialized into the same localStorage
  // value. A clock moved backwards cannot move the checkpoint backwards too.
  if(host){state.savedAt=Math.max(state.savedAt,clock());sinceSave=0;}
  return copy(state);
 }
 function apply(op,args=[],role='host',id){
  if(!host||!validTycoonCommand(op,args)||!['host','guest'].includes(role)||!safeScope(role,args)||
     role==='guest'&&(!coop||!connected))return deny('Действие недоступно. Проверь компанию и связь с миром.');
  if(id===undefined&&role==='host')id=transaction();
  if(typeof id!=='string'||!/^[a-f0-9]{24}$/.test(id))return deny('Не удалось проверить номер операции.');
  if(state.ops.includes(id))return {ok:true,repeated:true,message:'Операция уже выполнена.'};

  const source=context(role),{wallet,personal,position}=source;
  if(!validPose(position)||!money(wallet?.money)||!money(personal?.host)||!money(personal?.guest))
   return deny('Положение или кошельки ещё не получены.');
  // Prepare the only writable fields from other ledgers separately. An invalid
  // draft, save quota error or writer-lease loss must never commit a half debit.
  const bag=wallet.containers?.bag;
  const legacy={money:wallet.money,purse:{...personal},bag:{...bag}};
  const draft=copy(state);
  const ctx={...source,role,now:draft.time,opId:id,cooperative:!!coop,
   wallet:{...wallet,containers:{...wallet.containers,bag:{...bag}}},personal:{...personal}};
  const answer=applyTycoon(draft,op,args,ctx);
  if(!answer?.ok)return answer??deny('Не получилось выполнить операцию.');
  draft.ops.push(id);if(draft.ops.length>64)draft.ops.shift();
  if(!validTycoonData(draft)||!money(ctx.wallet.money)||!money(ctx.personal.host)||!money(ctx.personal.guest)||
     !Object.values(ctx.wallet.containers.bag).every(money))return deny('Не удалось проверить итог операции.');
  const prev=state;
  state=draft;
  wallet.money=ctx.wallet.money;
  if(bag)Object.assign(bag,ctx.wallet.containers.bag);
  const touched=personal.host!==ctx.personal.host||personal.guest!==ctx.personal.guest;
  Object.assign(personal,ctx.personal);
  if(!persist()){
   state=prev;wallet.money=legacy.money;Object.assign(personal,legacy.purse);
   if(bag)Object.assign(bag,legacy.bag);
   return deny(error=saveError);
  }
  error='';changed();
  if(touched)purseChanged?.();
  result?.(op,role,args,answer);
  return answer;
 }
 function run(op,args=[]){
  if(!validTycoonCommand(op,args)||!safeScope(guest?'guest':'host',args))return deny('Проверь компанию и параметры операции.');
  if(host)return apply(op,args);
  if(!ready())return deny('Ждём сведения о компании. Проверь, что у обоих версия 2.6.');
  return team.request('tycoon',op,args);
 }
 function advance(seconds,offline=false){
  const next=copy(state);
  stepTycoon(next,seconds,{...context('host'),role:'host',offline,cooperative:!!coop,now:next.time});
  if(!validTycoonData(next)){error='Не удалось проверить состояние компании.';return null;}
  return next;
 }
 function resume(){
  // The host calls this once, after claiming the save lease, before the first
  // frame. Credit at most 2h, but consume the entire elapsed interval. Never
  // grant credit if we cannot persist its high-water mark with the new stock.
  if(!host||resumed)return 0;
  resumed=true;
  const stamp=clock(),previous=state.savedAt;
  if(raw&&!raw.tycoon&&dirty&&!persist())error=saveError;
  if(!previous||stamp<=previous||!dirty)return 0;
  const seconds=Math.min(7200,Math.floor((stamp-previous)/1000));
  if(!seconds||!active())return 0;
  const old=state,next=advance(seconds,true);
  if(!next)return 0;
  next.savedAt=stamp;state=next;
  if(!persist(true)){state=old;error=saveError;return 0;}
  changed();return seconds;
 }
 function step(dt){
  if(!host||!Number.isFinite(dt)||dt<=0)return false;
  fraction+=Math.min(7200,dt);
  const seconds=Math.floor(fraction);
  if(!seconds)return false;
  fraction-=seconds;
  if(!active())return false;
  const next=advance(seconds);
  if(!next)return false;
  state=next;changed();
  // Game autosave can be paused while a player manages a shop in a panel.
  sinceSave+=seconds;
  if(sinceSave>=16){sinceSave=0;if(!persist())error=saveError;}
  return true;
 }
 return {get state(){return state;},get ready(){return ready();},get revision(){return revision;},
  get error(){return error||sync?.error||'';},receive,extra,run,apply,snapshot,step,resume};
}
