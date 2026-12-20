import {createEconomy} from './economy.js';
import {BALANCE,GRADES,JOBS,MERCHANTS,VESSELS} from './economy-config.js';
const is=(set,k)=>typeof k==='string'&&Object.hasOwn(set,k);
const stores=['bag','basket','crate','warehouse','farm','cargo','rome'];
const key=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,80}$/.test(s);
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const err=message=>({ok:false,message});
const pass=message=>({ok:true,message});
export const validAdventureCommand=(name,args)=>key(name)&&!['constructor','prototype'].includes(name)&&
 Array.isArray(args)&&args.length<=8&&args.every(v=>v===null||typeof v==='boolean'||
    typeof v==='string'&&v.length<=80||typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e10);
// No caller-supplied wallet, pose, stocks or worker objects cross this gate.
// The core reducer checks the exact arity, price/quantity and ownership.
const reserved=new Set(['__proto__','constructor','prototype']);
const livingOps=new Set(['wild.observe','wild.feed','wild.pet','wild.pick','nature.observe',
 'npc.talk','npc.buy','event.join','event.action','event.claim']);
const objectId=id=>key(id)&&!reserved.has(id);
// A guest names an interaction and its world target, never the reward, pose,
// time, weather or balance. The host resolves these from its own game state.
export function validLivingCommand(op,args){
 if(!livingOps.has(op)||!Array.isArray(args)||!objectId(args[0]))return false;
 if(op==='nature.observe'&&!['dawn','stars','rainbow','mist','thermal'].includes(args[0]))return false;
 return op==='event.action'?args.length===2&&int(args[1],1,99):args.length===1;
}
// Only action names and bounded values travel in the request. Each domain
// resolves catalog prices, rewards, positions and deadlines on the host.
const romanId=v=>objectId(v)&&v.length<=80;
const romanSlots=Object.freeze({
 'city.visit':1,'wardrobe.buy':1,'wardrobe.equip':1,
 'transit.ticket':2,'transit.express':2,'transit.board':0,'transit.leave':0,
 'venue.enter':1,'venue.exit':1,'venue.abort':1,'venue.meal':3,'venue.rent':3,'venue.goods':3,
 'venue.ticket':3,'venue.seat':3,'venue.bathe':3,
});
export function validRomanCommand(op,args){
 if(!objectId(op)||!Array.isArray(args))return false;
 if(op==='quest:step')return args.length===2&&romanId(args[0])&&int(args[1],0,99);
 return Object.hasOwn(romanSlots,op)&&args.length===romanSlots[op]&&args.every(romanId);
}
// Do not accept a replacement partner, nonce, camera bitmap, wallet, price,
// peer position or user-defined object graph. The named reducer enforces its
// own exact arity, receipts, consent, proximity and available inventory.
// s: bounded string; i: non-negative counter, item or list index; b: boolean.
// Coordinates are allowed only as navigation markers, never as pose evidence.
const pairShapes=Object.freeze({
 'bond.ask':['s','si'],'bond.reply':['is'],'bond.cancel':['i'],'bond.party':['ssss'],'bond.finish':['is'],
 'gift.buy':['s','ss','sss','ssss'],'gift.send':['isssb'],'gift.discard':['ib'],'gift.wear':['i'],
 'date.ask':['s'],'date.step':['ii'],'date.route':['s'],'date.end':['i'],
 'wedding.plan':['sss','ssss'],'wedding.start':['i'],'wedding.step':['is'],'wedding.end':['i'],'wedding.move':['iisi','iiss'],
 'home.photo':[''],'home.gesture':['s'],'memory.add':['s'],'memory.remove':['i'],
 'game.invite':['s','sss'],'game.join':['s'],'game.play':['sii'],'game.cancel':['s'],
 'calendar.add':['sss'],'calendar.remove':['i'],'goal.add':['s'],'goal.set':['ib'],'goal.remove':['i'],'goal.track':['sb']
});
const utf8=new TextEncoder();
const pairText=s=>typeof s==='string'&&s.length<=160&&!reserved.has(s)&&
 !/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(s);
export function validTogetherCommand(op,args){
 if(!Array.isArray(args)||args.length>5)return false;
 if(op==='chat.send')return args.length===1&&pairText(args[0])&&!!args[0].trim();
 if(op==='chat.mark')return args.length===3&&Number.isFinite(args[0])&&Math.abs(args[0])<=950&&
   Number.isFinite(args[1])&&args[1]>=-1750&&args[1]<=600&&pairText(args[2])&&!!args[2].trim()&&args[2].length<=56;
 if(!is(pairShapes,op))return false;
 let shape='';
 for(const value of args)shape+=pairText(value)?'s':int(value,0,1e9)?'i':typeof value==='boolean'?'b':'?';
 return pairShapes[op].includes(shape)&&utf8.encode(JSON.stringify(args)).length<=800;
}
import {validCommand as validCityCommand} from './nova/state.js';
const requiresTurn=op=>op==='nova'||op==='tycoon'||op==='living'||op==='roman'||op==='together';
export const validTycoonCommand=(op,args)=>key(op)&&!reserved.has(op)&&Array.isArray(args)&&
 args.length>=1&&args.length<=10&&['shared','host','guest'].includes(args[0])&&
 args.every(v=>typeof v==='boolean'||typeof v==='string'&&v.length<=80&&!reserved.has(v)&&
   !/[\x00-\x1f]/.test(v)||typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=BALANCE.maxBalance);
const operations=Object.freeze({
 together:a=>a.length===2&&a[0]!=='home.gesture'&&validTogetherCommand(a[0],a[1]),
 nova:a=>a.length===2&&validCityCommand(a[0],a[1]),
 roman:a=>a.length===2&&validRomanCommand(a[0],a[1]),
 living:a=>a.length===2&&validLivingCommand(a[0],a[1]),
 tycoon:a=>a.length===2&&validTycoonCommand(a[0],a[1]),
 adventure:a=>a.length===2&&validAdventureCommand(a[0],a[1]),
 home:a=>a.length===2&&key(a[0])&&Array.isArray(a[1])&&a[1].length<=8&&a[1].every(v=>typeof v==='string'&&v.length<=80||typeof v==='number'&&Number.isFinite(v)||v===null),
 buy:a=>a.length===1&&(is(VESSELS,a[0])||['land','bag','warehouse'].includes(a[0])),
 selectShip:a=>a.length===1&&is(VESSELS,a[0]),plant:a=>!a.length,
 collect:a=>a.length===1&&['bag','farm'].includes(a[0]),
 moveAll:a=>a.length===2&&a.every(k=>stores.includes(k))&&a[0]!==a[1],
 discard:a=>a.length===3&&a[0]==='bag'&&is(GRADES,a[1])&&int(a[2],1,120),
 sell:a=>a.length===4&&is(MERCHANTS,a[0])&&is(GRADES,a[1])&&(a[2]==null||int(a[2],1,750))&&['bag','rome'].includes(a[3]),
 hire:a=>a.length===1&&is(JOBS,a[0]),assignWorker:a=>a.length===2&&key(a[0])&&is(JOBS,a[1]),
 assignRoute:a=>a.length===2&&is(MERCHANTS,a[0])&&is(VESSELS,a[1]),stopRoute:a=>!a.length,
 harvest:a=>a.length===1&&key(a[0]),treasure:a=>a.length===1&&key(a[0]),
 helm:a=>!a.length,disembark:a=>!a.length,releaseHelm:a=>!a.length,
 legacy:a=>a.length===1&&a[0]&&typeof a[0]==='object'&&int(a[0].money,0,BALANCE.maxBalance)&&
   Object.keys(GRADES).every(k=>int(a[0].stock?.[k],0,3000)),
 recover:a=>!a.length
});
export const TEAM_ACTIONS=Object.freeze(Object.keys(operations));
export function validTeamCommand(v){
 return !!v&&typeof v==='object'&&typeof v.id==='string'&&/^[a-f0-9]{24}$/.test(v.id)&&
  is(operations,v.op)&&Array.isArray(v.args)&&operations[v.op](v.args);
}
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
export function legacyGoods(data){
 if(!data)return null;
 const stock=Object.fromEntries(Object.keys(GRADES).map(k=>[k,0]));
 for(const s of stores)for(const k of Object.keys(stock)){
  const n=data.containers?.[s]?.[k];if(int(n,0,1000))stock[k]+=n;
 }
 const money=int(data.money,0,BALANCE.maxBalance)?data.money:0;
 return money||Object.values(stock).some(Boolean)?{money,stock}:null;
}
export function stashLegacy(ec,flags,legacy){
 if(flags.coopMerged)return pass('Прежний гостевой прогресс уже перенесён.');
 flags.coopMerged=true;
 flags.coopReserve={money:legacy.money,stock:{...legacy.stock}};
 drainReserve(ec,flags);
 return pass('Денарии и вещи из прошлого рейса добавлены к общему хозяйству.');
}
export function drainReserve(ec,flags){
 const r=flags.coopReserve;if(!r)return err('В запасе больше ничего нет.');
 const credit=Math.min(r.money,Math.max(0,BALANCE.maxBalance-ec.state.money));
 r.money-=credit;ec.state.money+=credit;
 let amount=0;
 for(const store of stores)for(const k of ['gold','choice','ordinary']){
  const n=Math.max(0,Math.min(ec.space(store),r.stock[k]));
  if(n){r.stock[k]-=n;ec.state.containers[store][k]+=n;amount+=n;}
 }
 if(!r.money&&!Object.values(r.stock).some(Boolean))delete flags.coopReserve;
 return amount||credit?pass('Из запаса: '+amount+' плодов, '+credit+' ден.'):err('Пока нет места для остатка старых запасов.');
}
export function getTeamState(ec){
 const a=ec.snapshot();
 delete a.guestBag;delete a.guestBagLevel;
 const rough=JSON.stringify(a);
 if(rough.length>3500){a.partial={};a.harvests={};}
 return a;
}
export function createTeamBridge({host,local,execute,notify,now=()=>performance.now(),makeId=id}){
 const guestEconomy=host?local.forGuest():null;
 let mirror=null,pending=null,reply=null,lastSend=0;
 const completed=new Map(),queue=[];
 // A host-issued one-use turn prevents an old financial packet from executing
 // after it ages out of the replay cache or a new room resumes the campaign.
 // It is not a credential. Only the head of the queue receives the next turn.
 let turn=host?id():null,strict=false,available=host;
 // Version 2 extends the existing one-use turn to inventory, building and
 // transport too. Older 2.9 guests keep their original command shape. After
 // negotiation, losing one optional field cannot downgrade an active seat.
 function disconnect(){
  pending=null;queue.length=0;reply=null;strict=false;available=host;
  turn=host?id():null;
 }
 const next=()=>{
  const packet=queue.shift();
  if(packet&&(strict||requiresTurn(packet.op)))packet.turn=turn;
  pending=packet?{packet,since:now()}:null;
 };
 function request(op,...args){
  if(host)return execute(op,args,null);
  if(!available||!mirror)return err('Ждём данные общего хозяйства.');
  const packet={id:makeId(),op,args};
  if(!validTeamCommand(packet))return err('Не удалось распознать действие.');
  const matches=x=>x.op===op&&JSON.stringify(x.args)===JSON.stringify(args);
  if(pending&&matches(pending.packet)||queue.some(matches))return {queued:true};
  if(queue.length>=4)return err('Подожди, пока завершатся предыдущие действия.');
  if((strict||requiresTurn(op))&&!turn)return err('Ждём подтверждение ведущего.');
  queue.push(packet);if(!pending)next();
  return {queued:true};
 }
 function receive(p){
  if(!p){disconnect();return null;}
  if(p.teamWire===2)strict=true;
  if(host){
   const cmd=p?.teamCommand;
   if(!validTeamCommand(cmd))return null;
   if(completed.has(cmd.id)){reply=completed.get(cmd.id);return null;}
   if(now()-lastSend<90)return null;
   lastSend=now();
   let result;
   const guarded=strict||requiresTurn(cmd.op)||cmd.turn!==undefined;
   if(guarded&&cmd.turn!==turn)result=err('Операция устарела. Проверь журнал и повтори.');
   else{
    if(guarded)turn=id();
    try{result=execute(cmd.op,cmd.args,p,cmd.id);}catch{result=err('Действие не выполнено.');}
   }
   reply={id:cmd.id,result:{ok:result?.ok===true,message:String(result?.message??'').slice(0,135)}};
   completed.set(cmd.id,reply);if(completed.size>100)completed.delete(completed.keys().next().value);
   return result;
  }
  if(p?.sharedEconomy&&Number.isFinite(p.sharedEconomy.time)){
   try{mirror=createEconomy(p.sharedEconomy);available=true;}catch{}
  }
  if(typeof p?.tyTurn==='string'&&/^[a-f0-9]{24}$/.test(p.tyTurn))turn=p.tyTurn;
  const ack=p?.teamReply;
  if(pending&&ack?.id===pending.packet.id&&typeof ack.result?.ok==='boolean'&&typeof ack.result?.message==='string'){
   const op=pending.packet.op;next();return {...ack.result,op};
  }
  return null;
 }
 // A reloaded invite must never finish a pending transfer or consent vote
 // from the previous guest. Preserve unrelated inventory and farm requests.
 function dropTogether(){
  if(host){turn=id();return;}
  for(let i=queue.length-1;i>=0;i--)if(queue[i].op==='together')queue.splice(i,1);
  if(pending?.packet.op==='together')next();
 }
 function tick(){
  if(!host&&pending&&now()-pending.since>11000){pending=null;queue.length=0;notify('Связь прервалась. Проверь состояние хозяйства перед повтором.');}
 }
 const api={get state(){return (mirror??local).state;},tick:()=>{},snapshot:()=>local.snapshot()};
 for(const method of ['count','capacity','space','quote','price','routeCost','farmProgress'])
  api[method]=(...args)=>(mirror??local)[method](...args);
 for(const method of TEAM_ACTIONS){
  api[method]=(...args)=>request(method,...(method==='harvest'&&typeof args[0]==='object'?[args[0]?.id]:args));
 }
 return {request,receive,tick,dropTogether,disconnect,api,get ready(){return available;},
  get packet(){return host?{teamWire:2,sharedEconomy:getTeamState(guestEconomy),teamReply:reply,tyTurn:turn}:
   pending?{teamWire:2,teamCommand:pending.packet}:{teamWire:2};}};
}
