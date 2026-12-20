import {BALANCE, VESSELS, GRADES} from './economy-config.js';
import {SITES,GOODS,RECIPES,capacity,shelfCapacity,total} from './tycoon-catalog.js';
import {validCity} from './nova/state.js';
const schema=2;
export const MAX_HOME_BYTES=192*1024;
export const MAX_TOGETHER_BYTES=96*1024;
export const MAX_WORLD_BYTES=512*1024;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const blockedKeys=new Set(['__proto__','prototype','constructor']);
// Shared by the JSON file importer and the bounded home snapshot decoder.
// Only parsed JSON is accepted here: no accessors, custom classes or functions.
export function validSaveTree(root){
 let remaining=48000;
 function visit(value,depth){
  if(depth>16||--remaining<0)return false;
  if(value===null||typeof value==='boolean')return true;
  if(typeof value==='number')return Number.isFinite(value);
  if(typeof value==='string')return value.length<=4096;
  if(typeof value!=='object')return false;
  return Object.keys(value).every(k=>k.length<=128&&!blockedKeys.has(k)&&visit(value[k],depth+1));
 }
 return visit(root,0);
}
// Keep the menu/save reader independent of the lazy island graphics and reducer.
// Strict structural checks run before touching an old slot or acknowledging an
// incoming world. Individual game registries sanitize record contents on load.
export function validAdventureData(raw){
 if(!record(raw)||raw.v!==1||
    !['visited','found','done','fish','puzzles','best','camps','live'].every(k=>record(raw[k])&&Object.keys(raw[k]).length<=256)||
    raw.garage!==undefined&&(!record(raw.garage)||!record(raw.garage.fleet))||
    !validSaveTree(raw))return false;
 const text=JSON.stringify(raw);
 return text.length<=48*1024&&utf8.encode(text).length<=48*1024;
}
// Keep this structural gate cheap and independent of the lazy business runtime.
// Financial commands and production recipes are additionally checked by the
// host reducer; a negative stock or malformed replay checkpoint is never saved.
export function validTycoonData(raw){
 if(!record(raw)||raw.v!==1||!nat(raw.time)||!nat(raw.savedAt,8.64e15)||
   !Array.isArray(raw.ops)||raw.ops.length>64||
   !raw.ops.every(x=>typeof x==='string'&&/^[a-f0-9]{24}$/.test(x))||
   new Set(raw.ops).size!==raw.ops.length||!record(raw.orgs)||Object.keys(raw.orgs).length!==3||
   !validSaveTree(raw))return false;
 const positive=(n,cap)=>nat(n,cap)&&n>0;
 const good=v=>typeof v==='string'&&Object.hasOwn(GOODS,v);
 const stock=o=>record(o)&&Object.entries(o).every(([k,n])=>good(k)&&positive(n));
 const vehicles=new Set(),carriers=new Set();
 for(const k of ['shared','host','guest']){
  const org=raw.orgs[k];
  if(!record(org)||!nat(org.cash)||!nat(org.time,raw.time)||!record(org.sites)||Object.keys(org.sites).length>32||
    !record(org.loads)||!Array.isArray(org.ledger)||org.ledger.length>200||
    !Array.isArray(org.staff)||org.staff.length>64||!Array.isArray(org.routes)||org.routes.length>32||
    !Object.values(org.sites).every(s=>record(s)&&positive(s.level,3)&&stock(s.stock)&&
     (s.shelf===undefined||stock(s.shelf))&&(!s.job||record(s.job)&&positive(s.job.qty)&&
     positive(s.job.duration,60)&&positive(s.job.remaining,s.job.duration))))return false;
  const site=id=>typeof id==='string'&&Object.hasOwn(org.sites,id);
  const employees=new Set(),drivers=new Set();
  for(const w of org.staff){
   if(!record(w)||!positive(w.id)||employees.has(w.id)||!site(w.site)||!positive(w.skill,3)||!positive(w.wage))return false;
   employees.add(w.id);
  }
  for(const r of org.routes){
   if(!record(r)||!site(r.from)||!site(r.to)||r.from===r.to||!positive(r.amount)||!good(r.good)||
     typeof r.vehicle!=='string'||vehicles.has(r.vehicle)||!employees.has(r.driver)||drivers.has(r.driver)||
     !['waiting','transit','return'].includes(r.phase)||r.cargo!==(r.phase==='transit'?r.amount:0))return false;
   drivers.add(r.driver);vehicles.add(r.vehicle);
  }
  for(const [id,s] of Object.entries(org.sites)){
   if(!Object.hasOwn(SITES,id))return false;
   if(s.job&&(SITES[id].type!=='factory'||!good(s.job.good)||!Object.hasOwn(RECIPES,s.job.good)||RECIPES[s.job.good].qty!==s.job.qty))return false;
   const pending=org.routes.reduce((n,r)=>n+(r.to===id?r.cargo:0),0),display=total(s.shelf);
   if(display>(SITES[id].type==='shop'?shelfCapacity(s):0)||
      total(s.stock)+display+(s.job?.qty||0)+pending>capacity(org,id))return false;
  }
  for(const [role,l] of Object.entries(org.loads)){
   if(!['host','guest'].includes(role)||carriers.has(role)||!record(l)||!positive(l.amount)||!site(l.from)||
     !good(l.good)||typeof l.vehicle!=='string'||vehicles.has(l.vehicle))return false;
   carriers.add(role);
   if(l.vehicle!=='hand')vehicles.add(l.vehicle);
  }
 }
 const json=JSON.stringify(raw);
 return json.length<=96*1024&&utf8.encode(json).length<=96*1024;
}
// Keep the menu reader independent of creature models and event scripts. The
// living reducer filters registry keys on load after checking this envelope.
export function validLivingData(raw){
 const bucket=(v,n)=>record(v)&&Object.keys(v).length<=n;
 const when=t=>Number.isFinite(t)&&t>=0&&t<=BALANCE.maxTime;
 const actor=role=>role==='host'||role==='guest';
 if(!record(raw)||Object.keys(raw).length!==9||raw.version!==1||!nat(raw.seed,0xffffffff)||!when(raw.time)||
    !bucket(raw.discoveries,128)||!bucket(raw.wildlife,192)||!bucket(raw.events,16)||
    !bucket(raw.reputation,32)||!bucket(raw.rewards,128)||
    !Array.isArray(raw.ops)||raw.ops.length>48||new Set(raw.ops).size!==raw.ops.length||
    !raw.ops.every(x=>typeof x==='string'&&/^[a-f0-9]{24}$/.test(x))||
    !validSaveTree(raw))return false;
 if(!Object.entries(raw.events).every(([id,e])=>record(e)&&when(e.started)&&nat(e.by,3)&&e.by!==0&&
       (/^ev_[A-Za-z]+_\d{1,8}$/.test(id)?nat(e.step,64)&&e.step!==0:/^sale_[A-Za-z]+_\d{1,8}$/.test(id)&&e.step===undefined))||
    !Object.values(raw.reputation).every(n=>nat(n,999))||!Object.values(raw.rewards).every(n=>nat(n))||
    !Object.values(raw.discoveries).every(d=>record(d)&&typeof d.id==='string'&&d.id.length>0&&d.id.length<=81&&
       actor(d.by)&&when(d.time))||
    !Object.values(raw.wildlife).every(a=>record(a)&&(a.by==null||actor(a.by))&&
       ['fed','pet','picked'].every(k=>a[k]===undefined||nat(a[k]))&&
       ['lastFed','lastPet','lastPicked'].every(k=>a[k]===undefined||when(a[k]))))return false;
 const json=JSON.stringify(raw);
 return json.length<=32*1024&&utf8.encode(json).length<=32*1024;
}
// Menu-side structural gate only. validateWorldRome additionally consults
// venue, transit and quest registries before an imported file can replace a
// world. The menu need not load the game or its 3D assets to read old slots.
const romanCityIds=['rome','ostia','pompei','capua'];
export function validRomanData(raw){
 const actor=k=>k==='host'||k==='guest';
 const stamp=t=>Number.isFinite(t)&&t>=0&&t<=BALANCE.maxTime;
 const ref=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,80}$/.test(v)&&!blockedKeys.has(v);
 const flags=(v,n,allow=ref)=>record(v)&&Object.keys(v).length<=n&&Object.entries(v).every(([k,b])=>allow(k)&&b===true);
 const dict=(v,n)=>record(v)&&Object.keys(v).length<=n;
 const pose=p=>record(p)&&[p.x,p.y,p.z,p.yaw].every(Number.isFinite)&&Math.abs(p.x)<=950&&
   p.z>=-1750&&p.z<=600&&p.y>=-80&&p.y<=540&&Math.abs(p.yaw)<=Math.PI*2;
 if(!record(raw)||Object.keys(raw).length!==9||raw.version!==1||!stamp(raw.time)||
    !flags(raw.cities,4,k=>romanCityIds.includes(k))||!dict(raw.last,2)||
    !Object.entries(raw.last).every(([k,p])=>actor(k)&&pose(p))||
    !dict(raw.venues,24)||!dict(raw.venues.rooms,2)||!Object.entries(raw.venues.rooms).every(([k,v])=>actor(k)&&ref(v))||
    !dict(raw.transit,6)||!dict(raw.transit.tickets,2)||!Object.keys(raw.transit.tickets).every(actor)||
    !flags(raw.transit.routes,64)||!dict(raw.quests,64)||!dict(raw.clothes,2)||
    !['host','guest'].every(k=>{
     const c=raw.clothes[k];return record(c)&&flags(c.owned,128)&&[c.wear,c.hat].every(s=>s===null||ref(s));
    })||!Array.isArray(raw.ops)||raw.ops.length>64||new Set(raw.ops).size!==raw.ops.length||
    !raw.ops.every(x=>typeof x==='string'&&/^[a-f0-9]{24}$/.test(x))||!validSaveTree(raw))return false;
 const json=JSON.stringify(raw);
 return json.length<=48*1024&&utf8.encode(json).length<=48*1024;
}
// The menu can check a paired save without importing dance, UI or 3D assets.
// Requests, room codes, text chat, map pings and binary photos are not fields
// in this ledger. Replay IDs and the two campaign roles survive a nickname edit.
const togetherId=v=>typeof v==='string'&&/^[a-f0-9]{24}$/.test(v);
export function validTogetherData(raw){
 if(!record(raw)||Object.keys(raw).length!==6||raw.version!==1||!isCampaign(raw.world)||
    !record(raw.participants)||Object.keys(raw.participants).length!==2||
    !togetherId(raw.participants.host)||!togetherId(raw.participants.guest)||
    raw.participants.host===raw.participants.guest||!record(raw.bond)||!record(raw.home)||
    !Array.isArray(raw.ops)||raw.ops.length>64||new Set(raw.ops).size!==raw.ops.length||
    !raw.ops.every(togetherId)||!validSaveTree(raw))return false;
 const json=JSON.stringify(raw);
 return json.length<=MAX_TOGETHER_BYTES&&utf8.encode(json).length<=MAX_TOGETHER_BYTES;
}
function pinLegacy(storage,k,raw,previous,data){
 if(data?.together&&previous&&!previous.together&&storage.getItem(k+'/pre-together')==null){
  storage.setItem(k+'/pre-together',raw);
  if(storage.getItem(k+'/pre-together')!==raw)throw Error('Не удалось создать резервную копию мира 2.8.');
 }
 if(data?.roman&&previous&&!previous.roman&&storage.getItem(k+'/pre-roman')==null){
  storage.setItem(k+'/pre-roman',raw);
  if(storage.getItem(k+'/pre-roman')!==raw)throw Error('Не удалось создать резервную копию мира 2.7.0.');
 }
 if(data?.living&&previous&&!previous.living&&storage.getItem(k+'/pre-living')==null){
  storage.setItem(k+'/pre-living',raw);
  if(storage.getItem(k+'/pre-living')!==raw)throw Error('Не удалось создать резервную копию мира 2.6.0.');
 }
 if(data?.tycoon&&previous&&!previous.tycoon&&storage.getItem(k+'/pre-tycoon')==null){
  storage.setItem(k+'/pre-tycoon',raw);
  if(storage.getItem(k+'/pre-tycoon')!==raw)throw Error('Не удалось создать резервную копию мира 2.5.1.');
 }
 if(data?.comfort===1&&previous&&previous.comfort!==1&&storage.getItem(k+'/pre-comfort')==null){
  storage.setItem(k+'/pre-comfort',raw);
  if(storage.getItem(k+'/pre-comfort')!==raw)throw Error('Не удалось создать резервную копию мира 2.5.0.');
 }
 // A rolling backup is not enough: a second autosave would erase the only
 // copy readable by the previous release. Abort migration if pinning fails.
 if(data?.sweet&&previous&&!previous.sweet&&storage.getItem(k+'/pre-sweet')==null)
  checkedPut(storage,k+'/pre-sweet',raw);
 if(data?.adventure&&previous&&!previous.adventure&&storage.getItem(k+'/pre-adventure')==null){
  storage.setItem(k+'/pre-adventure',raw);
  if(storage.getItem(k+'/pre-adventure')!==raw)throw Error('Не удалось сохранить прежний мир перед обновлением.');
 }
}
const slots=['normal','survey'];
const keys=mode=>`banana-imperium/${slots.includes(mode)?mode:'normal'}`;
function validateGameplay(o){
 if(o.data.nova!==undefined&&(!validSaveTree(o.data.nova)||!validCity(o.data.nova)))throw Error('Повреждены данные NOVARIUS.');
 if(o.data.comfort!==undefined&&o.data.comfort!==1)throw Error('Неизвестная версия недвижимости и транспорта.');
 if(o.data.sweet!==undefined&&(!record(o.data.sweet)||o.data.sweet.v!==1||
    !record(o.data.sweet.build)||!record(o.data.sweet.life)||!validSaveTree(o.data.sweet)))throw Error('Неверные данные дома или версия формата.');
 if(o.data.tycoon!==undefined&&!validTycoonData(o.data.tycoon))throw Error('Не удалось проверить сохранение компании.');
 if(o.data.together!==undefined&&!validTogetherData(o.data.together))throw Error('Не удалось проверить сохранение «Вместе».');
 if(o.data.roman!==undefined&&!validRomanData(o.data.roman))throw Error('Не удалось проверить сохранение Римской империи.');
 if(o.data.living!==undefined&&!validLivingData(o.data.living))throw Error('Не удалось проверить события и журнал натуралиста.');
 if(o.data.adventure!==undefined&&!validAdventureData(o.data.adventure))throw Error('Не удалось проверить журнал приключений.');
 if(!Array.isArray(o.data.player)||o.data.player.length!==3||!o.data.player.every(Number.isFinite))throw Error('Некорректная позиция');
 if(typeof o.data.boat!=='object'||o.data.boat==null||![o.data.boat.x,o.data.boat.z,o.data.boat.yaw].every(Number.isFinite))throw Error('Не удалось восстановить судно');
 const {player:[x,y,z],yaw,boat,flags,treasures}=o.data;
 if(Math.abs(x)>950||z< -1750||z>600||y< -80||y>540||Math.abs(boat.x)>950||boat.z< -1750||boat.z>600)throw Error('Позиция вне игрового мира');
 if(yaw!==undefined&&!Number.isFinite(yaw))throw Error('Некорректное направление персонажа');
 if(flags!==undefined&&(!flags||typeof flags!=='object'||Array.isArray(flags)))throw Error('Некорректный журнал заданий');
 if(treasures!==undefined&&(!Array.isArray(treasures)||treasures.length>512||treasures.some(v=>typeof v!=='string')))throw Error('Некорректные данные исследования');

}
// A campaign identifies a saved world, not a live room. Room invitations
// expire independently. Guests never receive the host save or send theirs.
export const isCampaign=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const coopKey=(role,id)=>role==='host'?'banana-imperium/coop/host':
 role==='guest'&&isCampaign(id)?'banana-imperium/coop/guest/'+id:null;
const slotKey=(kind,campaign)=>kind==='coop-host'?coopKey('host'):kind==='coop-guest'?coopKey('guest',campaign):
 slots.includes(kind)?keys(kind):null;
const utf8=new TextEncoder(),fileFormat='banana-imperium/world';
const nat=(n,cap=BALANCE.maxBalance)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
const unavailable='Локальное хранилище недоступно.';
const spaceError='Не удалось сохранить мир с резервной копией. Проверь свободное место в браузере.';
const conflict='Мир изменён в другой вкладке или заменён. Открой его заново.';
function storageError(error){
 return error?.name==='QuotaExceededError'?spaceError:error?.name==='SecurityError'?unavailable:
  (error?.message&&/[а-яё]/i.test(error.message)?error.message:spaceError);
}
function checkedPut(storage,key,value){
 storage.setItem(key,value);
 if(storage.getItem(key)!==value)throw Error('Браузер не подтвердил запись. Проверь свободное место.');
}
function pin(storage,key,value){
 if(storage.getItem(key)==null)checkedPut(storage,key,value);
}

// Integrity, not authentication. The checksum covers identity, revision and
// timestamps as well as gameplay. Only v0/v1 records may omit it. JSON property
// order is part of this format; reformatting whitespace alone is harmless.
function checksum(value){
 const text=JSON.stringify(value);
 let hash=2166136261;
 for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
 return (hash>>>0).toString(16).padStart(8,'0');
}
function encodeWorld(doc){
 const {checksum:ignored,...body}=doc;
 return JSON.stringify({...body,checksum:checksum(body)});
}
function decodeWorld(raw,kind,campaign=null,portable=false){
 if(typeof raw!=='string'||raw.length>MAX_WORLD_BYTES||utf8.encode(raw).length>MAX_WORLD_BYTES)
  throw Error('Максимальный размер файла мира: 512 КБ.');
 let env;
 try{env=JSON.parse(raw);}catch{throw Error('Это не файл мира Banana Imperium.');}
 if(!record(env)||!record(env.data)||!Number.isInteger(env.version)||env.version<0)throw Error('Неверный формат сохранения.');
 if(env.version>schema)throw Object.assign(Error('Сохранение создано в более новой версии.'),{future:true});
 if(!validSaveTree(env))throw Error('Некорректная структура сохранения.');
 if(env.version===schema){
  const {checksum:stamp,...payload}=env;
  if(!nat(env.revision,Number.MAX_SAFE_INTEGER)||!env.revision||typeof stamp!=='string'||checksum(payload)!==stamp)
   throw Error('Контрольная сумма сохранения не совпадает.');
  if(env.name!==undefined&&worldName(env.name)!==env.name)throw Error('Некорректное имя мира.');
 }
 if(portable){
  if(env.format!==fileFormat||!['normal','coop-host'].includes(env.kind)||env.version<1)
   throw Error('Не удалось распознать сохранённый мир.');
  kind=env.kind;
 }
 const cooperative=kind==='coop-host'||kind==='coop-guest';
 if((env.kind!==undefined||cooperative||env.version===schema)&&env.kind!==kind)
  throw Error('Сохранение принадлежит другому режиму игры.');
 if(cooperative?!isCampaign(env.campaign)||campaign&&env.campaign!==campaign:env.campaign!=null)
  throw Error('Не удалось определить сохранённый мир.');
 if((env.savedAt!==undefined||cooperative||portable||env.version===schema)&&!nat(env.savedAt,8.64e15))
  throw Error('Некорректная дата сохранения.');
 validateGameplay(env);
 if(cooperative&&env.data.together&&env.data.together.world!==env.campaign)
  throw Error('Это сохранение принадлежит другому совместному миру.');
 if(env.data.economy!==undefined||cooperative||portable)validateFileData(env.data);
 return env;
}

// Preserve extension fields, but never merge a deleted resource, retired
// request, spent item, settlement or undo history back into a live ledger.
const knownFields=new Set(['player','yaw','boat','flags','treasures','economy','sweet','adventure','comfort','tycoon','living','roman','together','nova']);
const envelopeKeys=new Set(['version','format','kind','campaign','savedAt','revision','name','checksum','data','autoArchive']);
const containers={
 boat:new Set(['x','z','yaw','speed','aboard','vessel','departure']),
 economy:new Set(['version','time','money','coins','inventory','bagLevel','warehouseLevel','containers','ships','vessel','loan',
  'shipPapers','workers','harvests','partial','merchants','route','farm','stats','rank','guestBag','guestBagLevel']),
 sweet:new Set(['v','build','life']),
 adventure:new Set(['v','visited','found','done','fish','puzzles','best','camps','live','garage']),
 tycoon:new Set(['v','time','savedAt','ops','orgs'])
};
const localOnly=/^(?:room(?:Id|Code|Token)?|invite|invitation|token|secret|proof|session|writer|lease|profile|album|photos?|chat|marker|password|credentials?|accessToken|refreshToken|apiKey|teamCommand|teamReply|peer|settings)$/i;
function extras(previous,known){
 return Object.fromEntries(Object.entries(previous??{}).filter(([k])=>!known.has(k)&&!localOnly.test(k)));
}
function extendData(data,old){
 if(!old)return data;
 const next={...extras(old,knownFields),...data};
 for(const [k,keys] of Object.entries(containers)){
  if(record(old[k])&&record(next[k]))next[k]={...extras(old[k],keys),...next[k]};
 }
 return next;
}
function findSlot(storage,key,kind,campaign){
 if(!storage||!key)throw Error(unavailable);
 const primary=storage.getItem(key)??null;
 let problem;
 if(primary!=null)try{
  return {primary,raw:primary,env:decodeWorld(primary,kind,campaign),warning:''};
 }catch(e){if(e.future)throw e;problem=e;}
 const backup=storage.getItem(key+'/backup');
 if(backup!=null)try{
  return {primary,raw:backup,env:decodeWorld(backup,kind,campaign),warning:'Восстановлена резервная копия мира.'};
 }catch(e){if(e.future)throw e;problem??=e;}
 return {primary,raw:null,env:null,warning:problem?.message??''};
}
function summary(env){
 return {savedAt:env?.savedAt??0,revision:env?.revision??0};
}
function asWorld(env){
 return {campaign:env.campaign??null,savedAt:env.savedAt??0,data:env.data};
}
// localStorage atomically replaces ONE key. Prepare and validate the entire
// candidate and its recovery records first. Read back the exact bytes before
// admitting success; restoring a backup never rotates a damaged primary into it.
function commit(storage,kind,data,{campaign=null,writer,expected,replace=false,savedAt=Date.now(),name,source}={}){
 const key=slotKey(kind,campaign);
 if(!storage||!key)throw Error(unavailable);
 const {primary,raw,env:old,warning}=findSlot(storage,key,kind,kind==='coop-guest'?campaign:null);
 if(expected!==undefined&&expected!==primary&&raw===primary)throw Error(conflict);
 if(!old&&warning&&!replace)throw Error('Сохранение повреждено. Восстанови мир из копии или импортируй файл.');
 const same=!!old&&(old.campaign??null)===campaign&&
  (!old.data.together||!data?.together||old.data.together.world===data.together.world);
 const base=source??(!replace&&same?old:null);
 const world=extendData(data,base?.data);
 const label=name??base?.name;
 const revision=(old?.revision??0)+1;
 const next=encodeWorld({...extras(base,envelopeKeys),version:schema,kind,...(campaign?{campaign}:{}),
  revision,savedAt,...(label?{name:worldName(label)}:{}),data:world});
 const env=decodeWorld(next,kind,campaign);
 const active=()=>storage.getItem(key)??null;
 const verifySeat=()=>{if(writer&&storage.getItem(key+'/writer')!==writer)throw Error(conflict);};
 verifySeat();
 // Repeated import must not destroy the only copy of the previous world.
 if(old&&raw===primary&&old.version===schema&&same&&env.name===old.name&&
  (replace?old.savedAt===savedAt:!!campaign)&&JSON.stringify(old.data)===JSON.stringify(env.data)){
  if(replace)pin(storage,key+'/pre-import',raw);
  return {env:old,raw};
 }
 if(primary!=null&&primary!==raw)pin(storage,key+'/damaged',primary);
 if(old){
  if(!old.data.nova&&world.nova)pin(storage,key+'/pre-novarius',raw);
  if(old.version<schema)pin(storage,key+'/pre-universe',raw);
  pinLegacy(storage,key,raw,old.data,world);
 }
 const rollback=[];
 function prepare(suffix,value){
  const k=key+suffix,before=storage.getItem(k);
  if(before===value)return;
  checkedPut(storage,k,value);
  rollback.push({k,before,value});
 }
 try{
  if(replace&&(raw??primary)!=null)prepare('/pre-import',raw??primary);
  if(old)prepare('/backup',raw);
  if(replace&&campaign&&storage.getItem(key+'/writer'))prepare('/writer','import');
  verifySeat();
  if(active()!==primary)throw Error(conflict);
  checkedPut(storage,key,next);
  return {env,raw:next};
 }catch(e){
  // If the original is still there, revert temporary recovery/writer changes.
  // Never roll another tab's successful, newer write backwards.
  try{
   if(active()===primary)for(const {k,before,value} of rollback.reverse())if(storage.getItem(k)===value){
    if(before==null)storage.removeItem?.(k);else storage.setItem(k,before);
   }
  }catch{}
  throw e;
 }
}
function createStore(storage){
 let warning='',lastSavedAt=0,revision=0;
 const observed=new Map();
 function recordRead(key,raw,env){
  observed.set(key,raw);
  ({savedAt:lastSavedAt,revision}=summary(env));
 }
 function read(kind,campaign){
  const key=slotKey(kind,campaign);
  warning='';lastSavedAt=revision=0;
  if(!key)return null;
  try{
   const slot=findSlot(storage,key,kind,campaign);
   warning=slot.warning;
   recordRead(key,slot.primary,slot.env);return slot.env;
  }catch(e){warning=storageError(e);return null;}
 }
 function write(kind,campaign,data,writer,{name}={}){
  const key=slotKey(kind,campaign);
  try{
   const result=commit(storage,kind,data,{campaign,writer,name,expected:observed.get(key)});
   recordRead(key,result.raw,result.env);warning='';return true;
  }catch(e){warning=storageError(e);return false;}
 }
 const info={get warning(){return warning;},get lastSavedAt(){return lastSavedAt;},get revision(){return revision;}};
 return {read,write,info};
}
export function createSave(storage){
 if(storage===undefined)try{storage=globalThis.localStorage;}catch{}
 const {read,write,info}=createStore(storage);
 return Object.assign(info,{
  exists(mode){try{return Boolean(storage?.getItem(keys(mode))||storage?.getItem(keys(mode)+'/backup'));}catch{return false;}},
  load(mode){return read(slots.includes(mode)?mode:'normal',null)?.data??null;},
  save(mode,data,options){return slots.includes(mode)&&write(mode,null,data,undefined,options);}
 });
}
export function createCoopSave(storage){
 const {read,write,info}=createStore(storage);
 function load(role,campaign){
  if(!coopKey(role,campaign))return {world:null,warning:''};
  const env=read('coop-'+role,campaign);
  return {world:env?asWorld(env):null,warning:info.warning};
 }
 function claim(role,campaign,writer){
  const key=coopKey(role,campaign);
  if(!storage||!key||!isCampaign(campaign)||!isCampaign(writer))return false;
  try{checkedPut(storage,key+'/writer',writer);return true;}catch{return false;}
 }
 function canWrite(role,campaign,writer){
  const key=coopKey(role,campaign);
  try{return !!key&&isCampaign(campaign)&&isCampaign(writer)&&!!storage&&storage.getItem(key+'/writer')===writer;}catch{return false;}
 }
 function save(role,campaign,data,writer,options){
  if(!coopKey(role,campaign)||!isCampaign(campaign)||writer!==undefined&&!isCampaign(writer))return false;
  return write('coop-'+role,campaign,data,writer,options);
 }
 return Object.assign(info,{load,save,claim,canWrite});
}

function validateFileData(data){
 const {boat,economy:e,flags}=data;
 if(!record(e)||e.version!==undefined&&e.version!==0&&e.version!==1||
   !nat(e.money??e.coins)||e.time!==undefined&&(!Number.isFinite(e.time)||e.time<0||e.time>BALANCE.maxTime))
  throw Error('Неверная версия экономики или сумма денег.');
 if(boat.vessel!==undefined&&!(typeof boat.vessel==='string'&&Object.hasOwn(VESSELS,boat.vessel))||
    boat.speed!==undefined&&(!Number.isFinite(boat.speed)||Math.abs(boat.speed)>100)||
    boat.aboard!==undefined&&typeof boat.aboard!=='boolean')throw Error('Не удалось проверить судно.');
 const stock=bag=>record(bag)&&Object.entries(bag).every(([grade,n])=>Object.hasOwn(GRADES,grade)&&nat(n));
 if(e.containers!==undefined&&(!record(e.containers)||!Object.values(e.containers).every(stock)))
  throw Error('Неверное содержимое склада.');
 if(e.guestBag!==undefined&&!stock(e.guestBag)||e.guestBagLevel!==undefined&&!nat(e.guestBagLevel,BALANCE.capacities.bag.length-1))
  throw Error('Неверное содержимое рюкзака напарника.');
 const reserve=flags?.coopReserve;
 if(reserve!==undefined&&(!record(reserve)||!nat(reserve.money)||!stock(reserve.stock)||
    !Object.keys(GRADES).every(k=>nat(reserve.stock[k]))))throw Error('Неверный остаток общего запаса.');
 if(data.sweet&&utf8.encode(JSON.stringify(data.sweet)).length>MAX_HOME_BYTES)throw Error('Снимок дома слишком велик.');
}
export function parseWorldFile(text,validateData){
 const env=decodeWorld(text,null,null,true);
 if(validateData){
  const before=JSON.parse(JSON.stringify(env.data));
  if(validateData(env.data)===false)throw Error('Не удалось проверить дом и участок.');
  env.data=extendData(env.data,before);
 }
 return asWorld(env);
}
// File exports deliberately exclude all connection, lease, chat and album
// data. Preserve bounded gameplay extensions rather than projecting the
// current release's list of top-level keys and silently discarding the rest.
export function exportWorldFile({data,campaign=null,savedAt=Date.now(),name,revision=1}){
 if(!record(data))throw Error('Сначала сохрани мир.');
 const world=Object.fromEntries(Object.entries(data).filter(([k])=>!localOnly.test(k)));
 const text=encodeWorld({format:fileFormat,version:schema,kind:campaign==null?'normal':'coop-host',campaign,
  savedAt,revision,...(name?{name:worldName(name)}:{}),data:world});
 parseWorldFile(text);
 return text;
}
export function importWorldFile(storage,text,validateData){
 const parsed=parseWorldFile(text,validateData);
 const clean=parseWorldFile(exportWorldFile(parsed));
 const file=JSON.parse(text);
 if(!storage)throw Error(unavailable);
 try{
  const kind=clean.campaign?'coop-host':'normal';
  if(file.version<schema)pin(storage,slotKey(kind)+'/pre-universe-file',text);
  commit(storage,kind,clean.data,{...clean,name:file.name,replace:true});
  return clean;
 }catch(e){throw Error(storageError(e));}
}

const archiveIds=Array.from({length:12},(_,i)=>'world-'+(i+1));
const recoveryIds=['backup','pre-import','pre-universe','pre-novarius','pre-archive'];
const identity=env=>env?.campaign??env?.data?.together?.world;
const defaultName=kind=>kind==='normal'?'Мой остров':'Наше путешествие';
function worldName(value){
 if(typeof value!=='string')throw Error('Дай миру имя.');
 const name=value.trim().replace(/ +/g,' ');
 if(!name||[...name].length>36||/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(name))
  throw Error('Название мира: от 1 до 36 символов без переносов строк.');
 return name;
}
// Named snapshots, not extra live tabs or alternate writer leases. Archives
// are independent, checksummed records. Restore verifies a fresh copy first;
// it never consumes the source. Album/photo data stays in its own IndexedDB.
export function createWorldLibrary(storage){
 function key(kind,id='current'){
  if(!['normal','coop-host'].includes(kind))throw Error('Неизвестный тип мира.');
  const slot=slotKey(kind);
  if(id==='current')return slot;
  if(!archiveIds.includes(id))throw Error('Неизвестный номер мира.');
  return slot+'/archive/'+id;
 }
 function load(kind,id){
  if(!storage)throw Error(unavailable);
  if(id==='current'){
   const slot=findSlot(storage,key(kind),kind,null);
   if(!slot.env)throw Error(slot.warning||'Сначала сохрани мир.');
   return slot.env;
  }
  const raw=storage.getItem(key(kind,id));
  if(raw==null)throw Error('Этот мир не найден.');
  return decodeWorld(raw,kind);
 }
 const describe=(env,kind)=>({...summary(env),name:env.name??defaultName(kind)});
 function current(kind){
  const k=key(kind);
  if(!storage)return null;
  try{
   const {env}=findSlot(storage,k,kind,null);
   return env?describe(env,kind):null;
  }catch{return null;}
 }
 function list(kind){
  key(kind);
  if(!storage)return [];
  const entries=[];
  let active;
  try{active=identity(load(kind,'current'));}catch{}
  for(const id of archiveIds){
   try{
    const raw=storage.getItem(key(kind,id));
    if(raw==null)continue;
    const world=decodeWorld(raw,kind);
    if(world.autoArchive&&active&&identity(world)===active)continue;
    entries.push({id,...describe(world,kind)});
   }catch{entries.push({id,name:'Повреждённая копия',savedAt:0,revision:0,damaged:true});}
  }
  return entries.sort((a,b)=>b.savedAt-a.savedAt);
 }
 function writeCopy(kind,id,world,name,automatic=false){
  const value=encodeWorld({...world,kind,autoArchive:automatic,name:worldName(name),version:schema,
    savedAt:world.savedAt??0,revision:world.revision||1});
  decodeWorld(value,kind);
  try{checkedPut(storage,key(kind,id),value);}
  catch(e){throw Error(storageError(e));}
 }
 function archive(kind,name){
  const world=load(kind,'current');
  const label=worldName(name??world.name??defaultName(kind)),automatic=name===undefined;
  let free;
  for(const id of archiveIds){
   const raw=storage.getItem(key(kind,id));
   if(raw==null){free??=id;continue;}
   // Retrying after a cancelled new game needn't consume another slot.
   try{
    const copy=decodeWorld(raw,kind);
    if(!!copy.autoArchive!==automatic)continue;
    if(copy.name===label&&copy.savedAt===world.savedAt&&copy.campaign===world.campaign&&
       JSON.stringify(copy.data)===JSON.stringify(world.data))return id;
    if(automatic&&identity(world)&&identity(world)===identity(copy)){
     // Switching back and forth updates that campaign's latest automatic
     // slot only. A hand-named snapshot always remains immutable.
     try{
      checkedPut(storage,key(kind)+'/pre-archive',raw);
      writeCopy(kind,id,world,label,true);
      return id;
     }catch(e){throw Object.assign(Error(storageError(e)),{writeFailed:true});}
    }
   }catch(e){if(e.writeFailed)throw e;}
  }
  if(!free)throw Error('В архиве 12 миров. Скачай нужные копии и освободи место.');
  writeCopy(kind,free,world,label,automatic);
  return free;
 }
 function activate(kind,env,name){
  try{
   commit(storage,kind,env.data,{campaign:env.campaign??null,replace:true,source:env,name,savedAt:env.savedAt??0});
   return current(kind);
  }catch(e){throw Error(storageError(e));}
 }
 function rename(kind,id,name){
  const env=load(kind,id);
  if(id==='current')return activate(kind,env,worldName(name));
  writeCopy(kind,id,env,name);
 }
 function restore(kind,id){return activate(kind,load(kind,id));}
 function recover(kind,from='backup'){
  if(!storage)throw Error(unavailable);
  if(!recoveryIds.includes(from))throw Error('Неизвестная резервная копия.');
  const raw=storage.getItem(key(kind)+'/'+from);
  if(raw==null)throw Error('Этой копии ещё нет.');
  return activate(kind,decodeWorld(raw,kind));
 }
 function recoveries(kind){
  if(!storage)return [];
  const k=key(kind),copies=[];
  for(const id of recoveryIds)try{
   const raw=storage.getItem(k+'/'+id);
   if(raw!=null)copies.push({id,...describe(decodeWorld(raw,kind),kind)});
  }catch{}
  return copies;
 }
 function remove(kind,id){
  if(!storage||id==='current')throw Error('Удалить можно только архивную копию.');
  const k=key(kind,id);
  storage.removeItem(k);
  if(storage.getItem(k)!=null)throw Error('Браузер не подтвердил удаление.');
 }
 function exportFile(kind,id='current'){
  const env=load(kind,id);
  return exportWorldFile({...asWorld(env),name:env.name,revision:env.revision||1});
 }
 return {current,list,archive,restore,rename,remove,recover,recoveries,export:exportFile};
}
