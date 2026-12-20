import {BALANCE,VESSELS} from './economy-config.js';
import {sellShip} from './economy.js';
import {allowed,restoreTitle,resale,titleFor} from './transport-title.js';
export {resale};

// All speeds are metres/second. Prices rise with actual on-road top speed:
// 150 = one ordinary 30-fruit lot. No airframes or fake cargo capacity.
export const LAND_CATALOG={
 bike:{name:'Банановый велосипед',cost:150,speed:10},
 moto:{name:'Мотоцикл «Шершень»',cost:900,speed:15},
 buggy:{name:'Пикап «Манго»',cost:1800,speed:18},
 dune:{name:'Багги «Сирокко»',cost:2600,speed:20},
 quad:{name:'Квадроцикл «Тукан»',cost:1400,speed:16},
 chariot:{name:'Колесница «Аврора»',cost:500,speed:14},
 jeep:{name:'Внедорожник «Сельва»',cost:2200,speed:19}
};
// Slot numbers are network/save identifiers. The first 18 are now showroom
// displays, not free rides. Never reorder or insert before the paid bays.
const displays=[
 ['bike',-418.35,33.52,.62], ['moto',-415,29.03,2.1], ['buggy',-412,34.5,.96],
 ['moto',-175.15,2.13,-1.42], ['buggy',168.6,-2.61,1.52],
 ['bike',241,-5.27,-1.1], ['moto',247.15,-5.41,1.24], ['buggy',251.3,-5.58,1.47],
 ['bike',.66,58.4,.74], ['moto',-42.55,-91.12,-.64], ['bike',72.45,-118.5,.94],
 ['dune',-407,33,1.61], ['quad',-409,29,1.86], ['jeep',-407.5,38,1.3],
 ['chariot',254.65,-5.02,1.53],['quad',259.2,-4.94,1.44],
 ['dune',-407,30,1.52],['chariot',258.02,-1.23,1.42]
];
export const SHOPS=[
 {id:1,x:-169,z:0,r:23,name:'Верфь джунглей',port:true},
 {id:2,x:150,z:0,r:22,name:'Верфь Рима',port:true},
 {id:3,x:-413,z:33,r:13,name:'Гараж джунглей'},
 {id:4,x:251,z:-5,r:15,name:'Гараж Рима'},
 {id:5,x:.66,z:58.4,r:5,name:'Малый остров',only:'bike'},
 {id:6,x:-42.55,z:-91.12,r:5,name:'Остров храма',only:'moto'},
 {id:7,x:72.45,z:-118.5,r:5,name:'Риф обломков',only:'bike'}
];
export const shopAt=p=>p&&SHOPS.find(h=>Math.hypot(p.x-h.x,p.z-h.z)<=h.r)?.id||0;
export const supports=(hub,id)=>{
 const h=SHOPS[hub-1];
 return !!h&&(Object.hasOwn(LAND_CATALOG,id)?(!h.only||h.only===id):!!h.port);
};
export function hubLocation(id,hub){
 const index=Object.keys(LAND_CATALOG).indexOf(id);
 if(hub===2)return [151+index*3.36,2.38,Math.PI/2];
 if(hub===3)return id==='chariot'?[-403.6,32.1,1.58]:displays[[0,1,2,11,12,16,13][index]].slice(1);
 if(hub===4)return id==='dune'?[254.2,-1.32,1.54]:id==='jeep'?[262.8,-4.82,1.44]:displays[[5,6,7,17,15,14,17][index]].slice(1);
 if(hub>=5&&hub<=7)return displays[hub+3].slice(1);
 return [[-178.02,-1.50],[-181.42,-1.50],[-184.81,-2.00]][index]?.concat(-Math.PI/2)??[-178-index*3.4,-2.5,-Math.PI/2];
}
export const PARKING=[...displays,...Object.keys(LAND_CATALOG).map(id=>[id,...hubLocation(id,1),true])];
export const rideSlot=id=>PARKING.findIndex(a=>a[0]===id&&a[4]);
export function vehicleSpot(s,id,local=null,peer=null){
 const entry=s?.fleet?.[id];
 if(!entry?.hub)return null;
 const rider=[local,peer].find(p=>p?.ride===id);
 const [x,z]=rider?[rider.x,rider.z]:s.parked?.[rideSlot(id)]??hubLocation(id,entry.hub);
 return {x,z,id:'ride-'+id,name:LAND_CATALOG[id].name};
}
export function canDrive(s,id,actor){
 return !!s?.fleet?.[id]?.hub&&allowed(s.fleet[id],actor);
}
export function canPilot(wallet,id,actor){
 if(id===BALANCE.loan&&(!wallet?.ships?.includes(id)||wallet?.route?.vessel===id))return true;
 return !!wallet?.ships?.includes(id)&&(!wallet.shipPapers?.[id]||allowed(wallet.shipPapers[id],actor));
}
export const PAINTS=[
 ['Заводской',null],['Лагуна',0x10acaf],['Огненный',0xdd5030],['Мёд',0xf3b12d],['Орхидея',0xc462ae],['Лазурь',0x365cd4]
];
export const TUNE={speed:45,turn:25};
// These factors are consumed by the marine integrator as well as the catalogue.
// Damped motion reaches 90% of a step after ln(10)/k. On land steering
// follows an input heading, at sea it follows a constant turn rate.
export const marineRate=length=>1.55/(1+length*.036);
export const marineTurn=(length,tuned=false)=>(1.55-.033*length)*(tuned?1.18:1);
export function metrics(id,e={}){
 const land=Object.hasOwn(LAND_CATALOG,id),item=land?LAND_CATALOG[id]:VESSELS[id];
 const speed=item.speed*(e.speed?1.1:1);
 return {speed,capacity:item.capacity??0,seats:2,seconds90:Math.log(10)/(land?4.8:marineRate(item.length)),
  turn:land?Math.log(10)/18:marineTurn(item.length,e.turn)*1.04*180/Math.PI};
}
const ids=[...Object.keys(LAND_CATALOG),...Object.keys(VESSELS)];
const validName=s=>typeof s==='string'&&/^[\p{L}\p{N} .·’'\-]{1,20}$/u.test(s)&&s.trim()===s;
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
export function emptyGarage(){return {fleet:{},parked:{}};}
export function cleanGarage(raw){
 const s=emptyGarage();
 for(const id of ids){
  const v=raw?.fleet?.[id];if(!v||typeof v!=='object'||Array.isArray(v))continue;
  const e={};
  if(v.paint&&integer(v.paint,PAINTS.length-1))e.paint=v.paint;
  if(validName(v.name)&&Object.hasOwn(VESSELS,id))e.name=v.name;
  if(v.trim===true)e.trim=true;
  if(v.speed===true)e.speed=true;
  if(v.turn===true&&Object.hasOwn(VESSELS,id))e.turn=true;
  if(Object.hasOwn(LAND_CATALOG,id)){
   if(!Number.isInteger(v.hub)||!supports(v.hub,id))continue;
   e.hub=v.hub;e.call=integer(v.call,999999)?v.call:0;
   Object.assign(e,restoreTitle(v,id,LAND_CATALOG[id].cost));
  }
  if(Object.keys(e).length)s.fleet[id]=e;
 }
 if(typeof raw?.active==='string'&&Object.hasOwn(LAND_CATALOG,raw.active)&&s.fleet[raw.active])s.active=raw.active;
 for(let slot=displays.length;slot<PARKING.length;slot++){
  const p=raw?.parked?.[slot];
  if(!s.fleet[PARKING[slot][0]])continue;
  if(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&Math.abs(p[0])<939&&Math.abs(p[1])<549&&Math.abs(p[2])<7)s.parked[slot]=p.slice();
 }
 return s;
}
const fail=message=>({ok:false,message}),ok=message=>({ok:true,message});
const funds=(wallet,price)=>integer(wallet.money,BALANCE.maxBalance)&&wallet.money>=price;
function spend(wallet,price){
 wallet.money-=price;
 if(integer(wallet.stats?.spent,Number.MAX_SAFE_INTEGER-price))wallet.stats.spent+=price;
}
export function applyGarage(s,op,args,ctx){
 const [id,value]=args??[],{wallet,position:p,peer,boat,author='host'}=ctx;
 if(op==='garage.park'){
  const [slot,x,z,yaw]=args;
  if(!p||!integer(slot,PARKING.length-1)||![x,z,yaw].every(Number.isFinite)||Math.abs(x)>=939||Math.abs(z)>=549||Math.abs(yaw)>=7||Math.hypot(p.x-x,p.z-z)>6||!(ctx.height?.(x,z)>.06))return fail('Не удалось определить стоянку.');
  const [key,,,,owned]=PARKING[slot];
  if(!owned||!canDrive(s,key,author))return fail('Нет доступа к этому транспорту.');
  if(peer?.ride===key||p.ride&&p.ride!==key)return fail('Транспорт занят.');
  s.parked[slot]=[x,z,yaw];return ok('');
 }
 if(!p||!wallet||!ids.includes(id))return fail('Неизвестный транспорт.');
 const hub=shopAt(p),land=Object.hasOwn(LAND_CATALOG,id),item=s.fleet[id],role=author==='guest'?'guest':'host';
 const owned=land?!!item:wallet.ships?.includes(id);
 const title=land?item:wallet.shipPapers?.[id];
 const atPort=SHOPS[hub-1]?.name;
 const free=!(boat?.helm||boat?.aboard||peer?.aboard||p.aboard);
 const busy=land?p.ride===id||peer?.ride===id:wallet.vessel===id&&!free;
 if(op==='garage.activate'&&land&&owned){s.active=id;return ok('На карте отмечен транспорт: '+LAND_CATALOG[id].name);}
 if(!supports(hub,id)||p.aboard||p.diving)return fail(land?'Подойди к подходящей стоянке.':'Открой мастерскую с причала.');
 if(op==='garage.acquire'){
  if(!land||item)return fail('Эта модель уже есть в гараже.');
  const price=LAND_CATALOG[id].cost;
  if(!funds(wallet,price))return fail('На покупку не хватает денариев.');
  spend(wallet,price);s.fleet[id]={hub,call:0,...titleFor(role,price)};s.active=id;
  return ok(LAND_CATALOG[id].name+' · '+atPort+' · −'+price+' ден.');
 }
 if(!owned&&!(op==='garage.recall'&&id===BALANCE.loan))return fail('Сначала купи эту модель.');
 if(op==='garage.sell'){
  if(!title||!resale(title)||title.owner!=='crew'&&title.owner!==role)return fail('Продать транспорт может только владелец.');
  if(busy)return fail('Сначала оба игрока должны выйти из транспорта.');
  if(!land){
   const active=wallet.vessel===id;
   const result=sellShip(wallet,id,role,!free);
   if(!result.ok)return result;
   delete s.fleet[id];if(active&&boat){boat.vessel=wallet.vessel;boat.speed=0;}
   return result;
  }
  const price=resale(title);
  if(!integer(wallet.money,BALANCE.maxBalance-price))return fail('Казна переполнена.');
  delete s.parked[rideSlot(id)];delete s.fleet[id];if(s.active===id)delete s.active;
  wallet.money+=price;return ok(LAND_CATALOG[id].name+' · продано за '+price+' ден.');
 }
 if(op==='garage.share'){
  if(typeof value!=='boolean'||title?.owner!==role)return fail('Только владелец может менять доступ.');
  if(busy)return fail('Сначала оба игрока должны выйти из транспорта.');
  title.shared=value;return ok(value?'Напарник может вести транспорт.':'За руль может сесть только владелец.');
 }
 if(title&&!allowed(title,role))return fail('Управление только для владельца. Ты можешь ехать пассажиром.');
 if(op==='garage.call'&&land){
  if(busy)return fail('Оба игрока должны сначала выйти из транспорта.');
  delete s.parked[rideSlot(id)];item.hub=hub;item.call=(item.call+1)%1000000;s.active=id;
  return ok('Транспорт на стоянке · '+atPort+'.');
 }
 if(op==='garage.recall'&&!land){
  if(wallet.vessel!==id||!boat||!free)return fail('Только свободное активное судно можно вернуть в порт.');
  const x=hub===1?-156:136.5;
  boat.x=x;boat.z=0;boat.speed=0;boat.yaw=hub===1?Math.PI/2:-Math.PI/2;
  boat.departure=hub===1?'jungle':'rome';
  return ok('Судно снова у причала.');
 }
 const entry=item??{};
 if(op==='garage.paint'&&integer(value,PAINTS.length-1)){
  if(value)entry.paint=value;else delete entry.paint;
 }else if(op==='garage.trim'&&typeof value==='boolean'){
  if(value)entry.trim=true;else delete entry.trim;
 }else if(op==='garage.rename'&&!land&&typeof value==='string'&&(value===''||validName(value))){
  if(value)entry.name=value;else delete entry.name;
 }else if(op==='garage.tune'&&typeof value==='string'&&Object.hasOwn(TUNE,value)&&(!land||value==='speed')){
  if(entry[value])return fail('Это улучшение уже установлено.');
  if(!funds(wallet,TUNE[value]))return fail('На улучшение не хватает денариев.');
  spend(wallet,TUNE[value]);entry[value]=true;
 }else return fail('Проверь параметры или название (до 20 букв и цифр).');
 if(Object.keys(entry).length)s.fleet[id]=entry;else delete s.fleet[id];
 return ok('Мастерская · изменения сохранены.');
}
