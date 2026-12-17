// Host-owned public spaces. Each door has a distinct, stable room cell in the
// existing world. Never trust a client-supplied position, price, seat or clock.
import {RECIPES} from './sweet-life.js';
import {BALANCE} from './economy-config.js';
const places=[
 ['palace','Императорский дворец','palace','rome',389,17],
 ['romeCafe','Банановое кафе «Муса»','cafe','rome',255,40,['smoothie','pancakes','pie']],
 ['romeInn','Гостиница «Семь холмов»','inn','rome',240,-40],
 ['romeRestaurant','Триклиний Ливии','restaurant','rome',227,45,['platter','focaccia','salad']],
 ['romeTheatre','Театр Марцелла','theatre','rome',345,21],
 ['romeBaths','Термы Авроры','baths','rome',258,46],
 ['romeSweets','Кондитерская «Соты»','cafe','rome',275,-39,['honey','ice','pie']],
 ['romeShop','Эмпорий фруктов','shop','rome',245,-46],
 ['romeRoof','Сад на крыше «Луна»','restaurant','rome',322,-7,['skewer','platter','drink']],
 ['ostiaCafe','Пляжная терраса «Прибой»','cafe','ostia',226,118,['fish','drink','ice']],
 ['ostiaInn','Гостевой двор «Маяк»','inn','ostia',241,118],
 ['ostiaShop','Фруктовые ряды у верфи','shop','ostia',227,105],
 ['pompeiInn','Пансион «Везувий»','inn','pompei',523,99],
 ['pompeiRestaurant','Ресторан «Глициния»','restaurant','pompei',540,99,['salad','focaccia','honey']],
 ['pompeiBaths','Источники Помпей','baths','pompei',546,111],
 ['pompeiTheatre','Амфитеатр «Орфей»','theatre','pompei',516,111],
 ['capuaBakery','Пекарня «Колос»','cafe','capua',532,-110,['focaccia','pancakes','pie']],
 ['capuaShop','Сельская лавка Капуи','shop','capua',547,-110]
];
export const VENUES=Object.freeze(Object.fromEntries(places.map(([id,name,kind,city,x,z,menu],i)=>[
 id,Object.freeze({id,name,kind,city,x,z,roomX:740+90*(i%2),roomZ:-390+80*Math.floor(i/2),
  ...(menu?{menu:Object.freeze(menu)}:{})})
])));
export const ROOM_Y=6;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const has=(r,k)=>record(r)&&typeof k==='string'&&Object.hasOwn(r,k);
const nat=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9;
const timeOk=x=>Number.isFinite(x)&&x>=0&&x<=BALANCE.maxTime+1000;
const actors=['host','guest'];
const distance=(p,q)=>Math.hypot(p?.x-q?.x,p?.z-q?.z);
const tell=(ok,message,details)=>({ok,message,...details});
const denied=message=>tell(false,message);
const menu=(rows)=>Object.freeze(Object.fromEntries(rows.map(([id,price,description,name,amount])=>
 [id,Object.freeze({id,name:name||RECIPES[id]?.name,price,description,...(amount?{amount}:{})})])));
export const MEALS=menu([
 ['smoothie',5,'Взбитые бананы со льдом и мятой.'],
 ['pancakes',9,'Золотистые блинчики из кокосовой муки.'],
 ['salad',10,'Манго, клубника и ломтики арбуза.'],
 ['drink',4,'Свежий кокос с мякотью.'],
 ['ice',8,'Кокосовый пломбир с ананасом.'],
 ['pie',11,'Тёплый корж с манго и карамелью.'],
 ['skewer',12,'Фрукты на огне с каплей мёда.'],
 ['platter',22,'Сыр, оливки и виноград из Капуи.','Пир патриция'],
 ['focaccia',8,'Лепёшка с оливковым маслом и травами.','Фокачча'],
 ['honey',12,'Тонкие коржи с мёдом и орехами.','Медовый венок'],
 ['fish',17,'Рыба с гриля, лимон и зелень.','Улов Остии']
]);
export const ROOM_RATES=menu([
 ['simple',9,'Двуспальная кровать и настольная лампа.','Малая комната'],
 ['classic',17,'Стол для завтраков, кресло и ковёр.','Стандарт'],
 ['family',26,'Диван, игрушки и уголок для чтения.','Семейный'],
 ['suite',44,'Балдахин, мрамор, ширмы и фонтаны.','Люкс'],
 ['panorama',69,'Открытая лоджия, колонны и вид на окрестности.','Панорамный люкс']
]);
// Above maximum NPC resale prices, including reputation, festival and demand.
export const PROVISIONS=menu([
 ['ordinary',13,'Два обычных банана в сумку.','Дорожный запас',2],
 ['choice',16,'Один отборный банан в сумку.','Отборный банан',1],
 ['gold',55,'Один редкий плод в сумку.','Золотой банан',1]
]);
const shows=menu([
 ['comedy',7,'Комедия ошибок: рыночная корзина меняет хозяина.','Корзина претора'],
 ['dance',8,'Парный танец в цветах двух морей.','Паруса'],
 ['music',10,'Ритмы южных островов в исполнении придворной труппы.','Лира Орфея'],
 ['ape',9,'Макаки учат горожан своим движениям.','Пять шагов по ветке'],
 ['gala',12,'Торжественный хоровод под золотыми фонарями.','Вечер триумфа']
]);
const programme=Object.values(shows);
export function showAt(seconds){
 const t=(timeOk(seconds)?seconds:0)+780*.31,slot=Math.floor(t/156),index=slot%programme.length;
 return {...programme[index],slot,until:(slot+1)*156-.31*780,next:programme[(index+1)%programme.length].name};
}
export function romanRoomAt(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 const column=Math.round((x-740)/90),row=Math.round((z+390)/80);
 if(column<0||column>1||row<0||row>=places.length/2)return null;
 const id=places[row*2+column]?.[0],v=VENUES[id];
 return v&&Math.abs(v.roomX-x)<10.75&&Math.abs(v.roomZ-z)<8.75?id:null;
}
export function romanInPool(x,z){
 const v=VENUES[romanRoomAt(x,z)];
 return v?.kind==='baths'&&Math.abs(Math.abs(x-v.roomX)-4)<2.78&&Math.abs(z-v.roomZ+2)<2.92;
}
export const romanPoolLevel=(x,z)=>romanInPool(x,z)?ROOM_Y-.35:null;
const arcade=Object.freeze({id:'re-colosseum-fruit',type:'romanVenue',x:348,z:-27,label:'Фруктовая лавка Колизея',radius:2.7,
 data:Object.freeze({venue:'romeShop',action:'goods',station:'arena'})});
const stalls=Object.freeze({
 arena:arcade,
 gallery:{id:'re-gallery-fruit',type:'romanVenue',x:416,z:-18,label:'Фрукты · Галерея ремёсел',radius:2.65,
  data:{venue:'romeShop',action:'goods',station:'gallery'}}
});
export function romanDoors(){
 return Object.values(VENUES).map(v=>({id:'re-door-'+v.id,type:'romanVenue',x:v.x,z:v.z,
  radius:2.85,label:'Войти · '+v.name,data:{venue:v.id,action:'enter',station:'street'}})).concat(Object.values(stalls));
}
const door=['door','exit',0,7.45,'Выйти на улицу',2.45];
const dining=[
 ['west','meal',-3.6,.6,'Столик I · меню на двоих',2.85],
 ['east','meal',3.6,.6,'Столик II · меню на двоих',2.85]
];
const points={
 cafe:dining,restaurant:dining,
 shop:[['counter','goods',0,-2.8,'Купить фрукты',2.6]],
 inn:[['desk','rent',-3.9,3.8,'Стойка гостиницы · снять номер',2.45],
      ['sofa','seat',4.4,-3.45,'Присесть в номере',2.2]],
 baths:[['cold','bathe',-4,-2,'Холодный бассейн · освежиться',3.1],
       ['warm','bathe',4,-2,'Тёплый бассейн · отдохнуть',3.1],
       ['steam','bathe',0,-6.5,'Горячий источник · парная',2.15],
       ['terrace','seat',4.6,4,'Скамья в термах',2.3]],
 theatre:[['stalls','ticket',-3.55,1.4,'Партер · билет на представление',2.7],
         ['loge','ticket',3.55,1.4,'Ложа · билет на представление',2.7],
         ['dance','seat',0,-1.7,'Потанцевать у сцены',2.25]],
 palace:[['reception','seat',-5.8,3.7,'Зал приёмов · присесть',2.15],
        ['feast','meal',-6.1,-3.8,'Императорский банкет',2.85]]
};
const allStations=Object.fromEntries(Object.values(VENUES).map(v=>[v.id,
 [door,...points[v.kind]].map(([station,action,dx,dz,label,radius])=>Object.freeze({
  id:'re-'+v.id+'-'+station,type:'romanVenue',label,radius,x:v.roomX+dx,z:v.roomZ+dz,
  data:Object.freeze({venue:v.id,action,station})
 }))
]));
export function romanStations(id){return has(allStations,id)?allStations[id]:[];}
export function venueMenu(id){return id==='palace'?['platter','honey','skewer']:VENUES[id]?.menu??[];}
export const emptyRomanVenues=()=>({rooms:{},visits:{},served:{},activity:{},rentals:{},tickets:{}});
const seatKind=key=>key==='dance'?'dance':'sit';
const validChoice=(v,action,key,choice)=>{
 switch(action){
  case 'meal':return venueMenu(v.id).includes(choice);
  case 'ticket':return has(shows,choice);
  case 'goods':return has(PROVISIONS,choice);
  case 'rent':return has(ROOM_RATES,choice);
  case 'bathe':return key===choice;
  case 'seat':return choice===seatKind(key);
  default:return false;
 }
};
export function cleanRomanVenues(raw){
 const value=emptyRomanVenues();
 if(!record(raw))return value;
 for(const v of Object.values(VENUES)){
  const id=v.id;
  for(const field of ['visits','served']){
   const count=raw[field]?.[id];
   if(nat(count)&&count>0)value[field][id]=count;
  }
  const r=raw.rentals?.[id];
  if(v.kind==='inn'&&has(ROOM_RATES,r?.tier)&&timeOk(r.until))value.rentals[id]={tier:r.tier,until:r.until};
 }
 for(const role of actors){
  const id=raw.rooms?.[role];
  if(has(VENUES,id))value.rooms[role]=id;
  const t=raw.tickets?.[role];
  if(has(VENUES,t?.id)&&VENUES[t.id].kind==='theatre'&&nat(t.slot))
   value.tickets[role]={id:t.id,slot:t.slot};
  const a=raw.activity?.[role];
  if(has(stalls,a?.station)&&a.action==='goods'&&a.id==='romeShop'&&!id&&has(PROVISIONS,a.choice)&&
    timeOk(a.at)&&timeOk(a.until)&&a.until===a.at+.75&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&distance(a,stalls[a.station])<=stalls[a.station].radius+.65){
   value.activity[role]={id:a.id,action:a.action,station:a.station,choice:a.choice,at:a.at,until:a.until,x:a.x,z:a.z};
   continue;
  }
  const hit=romanStations(id).find(p=>p.data.station===a?.station);
  if(!hit||!id||id!==a.id||hit.data.action!==a.action||
    !validChoice(VENUES[id],a.action,a.station,a.choice)||!timeOk(a.at)||!timeOk(a.until)||
    a.until<=a.at||a.until-a.at>157||!Number.isFinite(a.x)||!Number.isFinite(a.z)||
    distance(a,hit)>hit.radius+.65||romanRoomAt(a.x,a.z)!==id)continue;
  value.activity[role]={id,action:a.action,station:a.station,choice:a.choice,at:a.at,until:a.until,x:a.x,z:a.z};
 }
 return value;
}
function same(a,b){
 if(a===b)return true;
 return record(a)&&record(b)&&Object.keys(a).length===Object.keys(b).length&&
   Object.keys(b).every(k=>has(a,k)&&same(a[k],b[k]));
}
export function validRomanVenues(raw){return same(raw,cleanRomanVenues(raw));}
export const currentRental=(s,id,t)=>s?.rentals?.[id]?.until>t?s.rentals[id].tier:null;
export function romanBedAt(s,pos,now){
 const id=romanRoomAt(pos?.x,pos?.z),v=VENUES[id];
 if(v?.kind!=='inn'||!currentRental(s,id,now))return null;
 const bed={id:'inn-'+id,x:v.roomX,y:ROOM_Y+.735,z:v.roomZ-4.25,yaw:0};
 return distance(pos,bed)<2.75?bed:null;
}
export function applyRomanVenue(s,op,args,ctx={}){
 const {role,position:p,wallet,now}=ctx;
 if(!actors.includes(role)||!Array.isArray(args)||!has(VENUES,args[0])||!timeOk(now)||
   !Number.isFinite(p?.x)||!Number.isFinite(p?.z)||typeof op!=='string'||!op.startsWith('venue.'))
   return denied('Проверь место действия.');
 const [id,key,choice]=args,v=VENUES[id],action=op.slice(6),here=romanRoomAt(p.x,p.z);
 const tick=field=>s[field][id]=Math.min(1e9,(s[field][id]??0)+1);
 if(action==='enter'){
  if(args.length!==1||here||distance(p,v)>3.4||p.aboard||p.ride||p.swimming||p.airborne)
   return denied('Подойди к входу пешком.');
  s.rooms[role]=id;delete s.activity[role];tick('visits');
  return tell(true,v.name+' · выход у бронзовой двери.',{move:{x:v.roomX,y:ROOM_Y,z:v.roomZ+5.25,yaw:Math.PI}});
 }
 const outdoor=id==='romeShop'&&action==='goods'&&has(stalls,key)&&!here&&!s.rooms[role];
 if(!outdoor&&here!==id)return denied('Сначала войди в это заведение.');
 const hit=outdoor?stalls[key]:romanStations(id).find(a=>a.data.station===(action==='exit'?'door':key));
 if(!hit||action!==hit.data.action||distance(p,hit)>hit.radius+.65)return denied('Подойди ближе.');
 // Always let a player leave at the physically correct exit, including an
 // expired rental or a session restored before the partner's room snapshot.
 if(action==='exit'){
  if(args.length!==1)return denied('Используй дверь.');
  delete s.rooms[role];delete s.activity[role];
  return tell(true,'Выход · '+v.name,{move:{x:v.x,z:v.z,y:ctx.height?.(v.x,v.z)??2.35,yaw:0}});
 }
 if((!outdoor&&s.rooms[role]!==id)||args.length!==3||!validChoice(v,action,key,choice))
  return denied('Выбери доступную услугу.');
 const prior=s.activity[role];
 if(prior?.id===id&&prior.until>now&&prior.action===action&&prior.station===key&&
    (['rent','goods','meal','ticket'].includes(action)||distance(prior,p)<.56))
  return denied('Уже оформлено. Заказ повторно не оплачен.');
 let cost=0,detail='',duration=14,recordService=true,onCommit=null;
 switch(action){
  case 'meal':{
   const item=MEALS[choice];cost=item.price;duration=14;
   detail=item.name+' · официант уже идёт. Чтобы встать, начни движение.';break;
  }
  case 'rent':{
   if(currentRental(s,id,now))return denied('Этот номер уже оплачен для вас обоих.');
   const item=ROOM_RATES[choice];cost=item.price;duration=1;
   onCommit=()=>s.rentals[id]={tier:choice,until:now+780};
   detail=item.name+' на сутки для двоих · кровать за аркой. Без продления.';break;
  }
  case 'goods':{
   const item=PROVISIONS[choice],bag=wallet?.containers?.bag;
   const capacity=ctx.bagCapacity??BALANCE.capacities.bag[wallet?.bagLevel];
   if(!nat(capacity)||!['ordinary','choice','gold'].every(g=>nat(bag?.[g]))||
      bag.ordinary+bag.choice+bag.gold+item.amount>capacity)return denied('Освободи место в сумке.');
   cost=item.price;duration=.75;onCommit=()=>bag[choice]+=item.amount;
   detail=item.name+' · в сумке +'+item.amount+'.';break;
  }
  case 'ticket':{
   const show=showAt(now),ticket=s.tickets[role];
   if(choice!==show.id)return denied('Началось новое представление. Проверь афишу.');
   if(show.until-now<3)return denied('Представление заканчивается. Подожди следующего.');
   const held=ticket?.id===id&&ticket.slot===show.slot;
   recordService=!held;cost=held?0:show.price;
   onCommit=()=>s.tickets[role]={id,slot:show.slot};
   detail=show.name+' · билет действует до конца представления.';
   duration=Math.min(40,show.until-now);break;
  }
  case 'seat':{
   if(v.kind==='inn'&&!currentRental(s,id,now))return denied('Сначала сними номер на стойке.');
   duration=key==='dance'?12:25;recordService=false;
   detail=key==='dance'?'Танцуй в такт оркестру.':'Отдых · начни движение, чтобы встать.';break;
  }
  case 'bathe':
   detail=key==='steam'?'Горячий камень · отдых в парной.':key==='cold'?'Бодрое утро!':'Тёплая вода источника.';
   duration=12;break;
  default:return denied('Услуга недоступна.');
 }
 if(!nat(wallet?.money)||wallet.money<cost)return denied('Не хватает денариев. Нужно '+cost+'.');
 wallet.money-=cost;onCommit?.();
 if(recordService)tick('served');
 s.activity[role]={id,action,station:key,choice,at:now,until:now+duration,x:p.x,z:p.z};
 return tell(true,detail+(cost?' −'+cost+' ден.':''),{cost});
}
export function romanVenuePose(s,role,p,now){
 const a=s?.activity?.[role];
 if(!a||s.rooms?.[role]!==a.id||now<a.at||now>=a.until||!p||distance(a,p)>.56||p.airborne)return null;
 const slot=romanStations(a.id).find(hit=>hit.data.station===a.station);
 if(!slot||['rent','goods'].includes(a.action))return null;
 const t=now-a.at,side=role==='host'?-1:1;
 const pose={kind:'sit',x:slot.x+.54*side,y:ROOM_Y+.055,z:slot.z,yaw:0,t,first:side<0};
 if(a.action==='meal'){
  pose.x=slot.x+side*1.22;pose.yaw=-side*Math.PI/2;
  if(t>3.1&&t<11.4)pose.kind='eat';
 }else if(a.action==='ticket'){
  pose.yaw=Math.PI;
 }else if(a.action==='bathe'){
  pose.y=ROOM_Y+(a.station==='steam'?.05:.08);
  pose.z=slot.z+(a.station==='steam'?0:.56);
 }else if(a.station==='dance'){
  pose.kind='dance';pose.x=slot.x+side*.88;pose.y=ROOM_Y+.01;pose.yaw=-side*Math.PI/2;
 }else if(a.station==='terrace')pose.yaw=Math.PI;
 return pose;
}
export function applyVenuePose(avatar,pose){
 if(!pose||!avatar?.group)return false;
 const {group}=avatar;
 group.position.set(pose.x,pose.y,pose.z);group.rotation.set(0,pose.yaw,0);
 avatar.poseDuo?.(pose.kind,1,pose.t,pose.first);
 return true;
}
