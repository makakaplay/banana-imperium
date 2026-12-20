// Together Forever / household ledger. One reducer runs on the host. A request
// references a gift; it never duplicates or takes it until acceptance. The
// economy, Sweet Home, tours and expeditions are read-only sources of evidence.
import {PLOTS} from './sweet-build.js';
import {VENUES,romanRoomAt,romanInPool} from './roman-venues.js';

const actors=['host','guest'],actor=x=>actors.includes(x);
const other=r=>r==='host'?'guest':'host';
const has=(r,k)=>typeof k==='string'&&Object.hasOwn(r,k);
const nat=(n,min=0,max=1e9)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const clock=n=>Number.isFinite(n)&&n>=0&&n<=1e10;
const text=(v,n)=>typeof v==='string'&&v.length<=n&&!/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(v);
const pos=p=>Number.isFinite(p?.x)&&Math.abs(p.x)<970&&Number.isFinite(p?.z)&&p.z<580&&p.z>=-1750;
const d=(a,b)=>Math.hypot(a?.x-b?.x,a?.z-b?.z);
const yes=message=>({ok:true,message}),no=message=>({ok:false,message});
const plot=id=>PLOTS.find(p=>p.id===id);
const freeze=rows=>Object.freeze(Object.fromEntries(rows.map(([id,item])=>[id,Object.freeze({id,...item})])));
export const BOND_OPS=Object.freeze(['bond.ask','bond.reply','bond.cancel','bond.party','bond.finish',
 'gift.buy','gift.send','gift.discard','gift.wear','date.ask','date.step','date.route','date.end',
 'wedding.plan','wedding.start','wedding.step','wedding.end','wedding.move']);
export const BOND_STATUS=Object.freeze({partners:'Напарники',couple:'Пара',engaged:'Помолвлены',married:'Женаты'});
export const BOND_SHOPS=Object.freeze([
 {id:'lira',kind:'flowers',name:'Цветы Лиры',x:705,z:-1040},
 {id:'garden',kind:'flowers',name:'Цветы · Поляна макак',x:-423,z:29.2},
 {id:'pearl',kind:'jewels',name:'Украшения · Лунная жемчужина',x:-412,z:31.25},
 {id:'flora',kind:'flowers',name:'Цветы · Сад Флоры',x:267,z:-8},
 {id:'aurea',kind:'jewels',name:'Украшения · Ауреа',x:253,z:-12}
].map(Object.freeze));
export const nearestBondShop=(p,kind)=>BOND_SHOPS.filter(x=>!kind||x.kind===kind).sort((a,b)=>d(p,a)-d(p,b))[0];
export const WEDDING_PLACES=freeze([
 ['lyra',{name:'Свадебная бухта · Лира',x:700,z:-1040}],
 ['beach',{name:'Пляж Изумрудной лагуны',x:-91,z:103}],
 ['hearts',{name:'Остров двух сердец',x:14,z:178}],
 ['villa',{name:'Сад виллы Августа',x:380,z:-65}],
 ['palace',{name:'Двор императорского дворца',x:384,z:17}],
 ['waterfall',{name:'Терраса над водопадом',x:-467,z:-94}],
 ['home',{name:'У нашего дома'}]
]);
export const WEDDING_STYLES=freeze([
 ['simple','Рассвет',0,0xeee2c3,0x659380],['tropical','Тропики',8,0xeccd80,0x2d8363],
 ['roman','Римская классика',16,0xffe6bc,0x923e46],['floral','Цветущий сад',12,0xffd0ca,0xb96886],
 ['beach','Морской бриз',10,0xeff4dd,0x308b9b],['lantern','Тысяча огней',21,0xffcd6b,0x4c446b],['nova','Сады Лиры',4,0xffd5ec,0x337488]
].map(([id,name,price,trim,accent])=>[id,{name,price,trim,accent}]));
export const WEDDING_TIMES=Object.freeze({any:'Когда захотим',morning:'Утро · 05–12',day:'День · 12–17',sunset:'Закат · 17–21',night:'Ночь · 21–05'});
const windowAt=h=>h<5||h>=21?'night':h<12?'morning':h<17?'day':'sunset';
export const PARTY_KINDS=Object.freeze({birthday:'День рождения',first:'День знакомства',anniversary:'Годовщина свадьбы',house:'Новоселье',harvest:'Праздник урожая',party:'Домашняя вечеринка',dinner:'Ужин при свечах',picnic:'Праздничный пикник'});
export const WRAPS=Object.freeze({paper:'Крафт',linen:'Лён',silk:'Шёлк'});
export const RIBBONS=Object.freeze({gold:'Золото',jade:'Нефрит',berry:'Вишня'});
export const BLOOMS=freeze([
 ['rose','Роза','🌹',3,0xd95158],['tulip','Тюльпан','🌷',2,0xf583a5],
 ['daisy','Ромашка','🌼',1,0xffedb5],['orchid','Орхидея','🪷',4,0xc17ad1],
 ['hibiscus','Гибискус','🌺',2,0xff7c54],['sun','Подсолнух','🌻',2,0xf9bd29]
].map(([id,name,icon,price,color])=>[id,{name,icon,price,color}]));
export const GIFT_CATALOG=freeze([
 ['ring','Кольцо «Роса»','💍',12,'jewels'],['gold','Кольцо «Венец»','💍',42,'jewels'],
 ['bracelet','Парные браслеты','🎗️',22,'jewels'],['pendant','Кулон с жемчужиной','📿',16,'jewels'],
 ['necklace','Ожерелье из янтаря','🪸',29,'jewels'],['crown','Свадебная диадема','👑',56,'jewels'],
 ['bear','Плюшевая капибара','🧸',9,'flowers'],['cocoa','Шоколад из Рима','🍫',6,'flowers'],
 ['cake','Ягодный десерт','🍰',4,'flowers'],['bouquet','Букет','💐',0,'flowers'],
 ['conch','Подвеска из ракушки','🐚',0,'find']
].map(([id,name,icon,price,shop])=>[id,{name,icon,price,shop}]));
export const GIFT_LIMIT=12;
export const isRing=i=>i?.kind==='ring'||i?.kind==='gold';
export const GROW_TIME=40;
const beds=['planter','rRose','greenhouse','flowers'];
export function flowerBed(home,id){
 const p=plot(id),o=home?.build?.owned?.[id]?.objects?.find(a=>beds.includes(a.kind));
 return p&&o?{x:p.x+o.x,z:p.z+o.z,name:p.name,id:p.id}:null;
}
export function weddingPlace(place,id=''){
 if(!has(WEDDING_PLACES,place))return null;
 if(place!=='home')return WEDDING_PLACES[place];
 const p=plot(id);
 return p?{x:p.x,z:p.z+p.size/2-2,name:p.name,id:'home'}:null;
}
export function bouquetPrice(s,role,list,wrap='paper',ribbon='gold'){
 if(!Array.isArray(list)||!list.length||list.length>5||!list.every(i=>has(BLOOMS,i))||!has(WRAPS,wrap)||!has(RIBBONS,ribbon))return null;
 let cost=({paper:0,linen:1,silk:3})[wrap]+(ribbon==='gold'?0:1);
 const stock={...s.stems[role]};
 for(const k of list){
  if(stock[k]>0)stock[k]--;else cost+=BLOOMS[k].price;
 }
 return {cost,stock};
}
const step=(name,x,z,test='',cue='',radius=4.2)=>Object.freeze({name,x,z,test,cue,radius});
const venue=(id,name,test='')=>step(name,VENUES[id].x,VENUES[id].z,'room:'+id+':'+test,'',5);
const nearHome=(name,test)=>step(name,null,null,test);
export const DATES=freeze([
 ['walk','Первая прогулка','🌿',[step('Встретьтесь у цветочной лавки',-422,29.2),step('Прогуляйтесь до ювелира',-412,31.25,'','hug',3.3)]],
 ['dinner','Ужин у Ливии','🍽️',[venue('romeRestaurant','Войдите в Триклиний Ливии'),venue('romeRestaurant','По одному блюду каждому за общим столом','meal')]],
 ['rome','Вечерний Рим','🏛️',[step('Встретьтесь на площади у Форума',285,14),step('Обнимитесь на закате или ночью',295,9,'evening','hug')]],
 ['picnic','Пикник у водопада','🧺',[step('Встретьтесь на террасе над водопадом',-467,-94),step('Дойдите до смотровой и устройте пикник через «Наш дом»',-456,-95,'picnic','photo')]],
 ['beach','Босиком по песку','🐚',[step('Вместе выйдите на западный берег лагуны',-109,105),step('Потанцуйте у восточной бухты',-91,103,'','slow')]],
 ['sail','Морская прогулка','⛵',[step('Пройдите на причал джунглей',-176,1,'','',6),step('На одном корабле пройдите восточнее порта',-123,0,'boat','',23)]],
 ['show','Вечер в театре','🎭',[venue('romeTheatre','Войдите в театр Марцелла'),venue('romeTheatre','Купите два билета и сядьте на представление','show')]],
 ['dance','Огни города','🎵',[step('Прогуляйтесь к Форуму',287,6),step('Закружитесь в медленном танце',295,9,'','slow',3.1)]],
 ['fish','Рыбалка на закате','🎣',[step('Встретьтесь на причале джунглей',-176,1,'','',6),step('Поймайте рыбу на причале в 17–21 ч.',-176,1,'catch','',8)]],
 ['stars','Под звёздами','🌠',[step('Пройдите под цветущими ветвями острова Двух сердец',14,178),step('Запечатлейте звёзды в 21–05 ч.',23,178,'night','photo',3.3)]],
 ['springs','Тёплые источники','♨️',[venue('pompeiBaths','Войдите в термы Помпей'),venue('pompeiBaths','Вместе окунитесь в один бассейн','pool')]],
 ['pompei','Прогулка по Помпеям','🌋',[step('Встретьтесь на площади',532,105),venue('pompeiRestaurant','Зайдите в ресторан «Глициния» и выберите по блюду','meal')]],
 ['breakfast','Домашний завтрак','🥞',[nearHome('Подойдите вместе к своему дому с плитой','stove'),nearHome('Приготовьте одно блюдо вдвоём на этой кухне','cook')]],
 ['pet','Прогулка с питомцем','🐾',[nearHome('Возьмите питомца гулять у своего дома','pet'),step('Покажите ему деревню макак',-420,32,'walk','photo',8)]],
 ['island','Два маяка','🏮',[step('Встретьтесь у янтарного цветка',14,168),step('Вместе зажгите оба сигнальных огня',24,177,'lights','photo',7)]]
].map(([id,name,icon,steps])=>[id,{name,icon,steps:Object.freeze(steps)}]));
const cues=Object.freeze({proposal:7,rings:5,hug:3,slow:12,gift:4,photo:8});
const kinds=['partners','couple','proposal','answer','gift','date','wedding','party','route'];
const phases=['plan','vows','rings','hug','slow','photo','done'];
const plain=(o,k)=>has(o,k)?k:null;
const giftAt=(s,r,id)=>s.gifts[r]?.find(g=>g.id===id);
const positive=n=>nat(n,1);
const bare=()=>({host:[],guest:[]});
export function emptyBond(){
 return {status:'partners',seq:0,request:null,gifts:bare(),worn:{host:0,guest:0},stems:{host:{},guest:{}},sprouts:{host:null,guest:null},
  shellBy:'',date:null,wedding:null,certificate:null,party:null,cue:null,datesDone:0,giftsGiven:0,celebrations:0,weddings:0};
}
// Bounded canonical forms protect sync snapshots and prevent replay through
// corrupt IDs. Display strings are plain text and never inserted as HTML.
function readItem(g){
 if(!positive(g?.id)||!has(GIFT_CATALOG,g?.kind)||!text(g.note,64)||!text(g.inscription,20)||
   !has(WRAPS,g.wrap)||!has(RIBBONS,g.ribbon)||!Array.isArray(g.flowers)||g.flowers.length>5||
   !g.flowers.every(f=>has(BLOOMS,f))||!nat(g.price,0,100)||!(g.from===''||actor(g.from)))return null;
 if((g.kind==='bouquet')!==!!g.flowers.length)return null;
 return {id:g.id,kind:g.kind,price:g.price,flowers:[...g.flowers],wrap:g.wrap,ribbon:g.ribbon,inscription:g.inscription,note:g.note,from:g.from};
}
export function cleanBond(raw){
 const s=emptyBond();
 if(!raw||typeof raw!=='object')return s;
 s.status=plain(BOND_STATUS,raw.status)||'partners';
 for(const key of ['seq','datesDone','giftsGiven','celebrations','weddings'])if(nat(raw[key]))s[key]=raw[key];
 const ids=new Set();
 for(const role of actors){
  const bag=raw.gifts?.[role];
  if(Array.isArray(bag))for(const g of bag.slice(0,GIFT_LIMIT)){
   const item=readItem(g);if(!item||ids.has(item.id))continue;
   ids.add(item.id);s.seq=Math.max(s.seq,item.id);s.gifts[role].push(item);
  }
  if(giftAt(s,role,raw.worn?.[role]))s.worn[role]=raw.worn[role];
  for(const k of Object.keys(BLOOMS))if(nat(raw.stems?.[role]?.[k],0,99))s.stems[role][k]=raw.stems[role][k];
  const spr=raw.sprouts?.[role];
  if(plot(spr?.plot)&&has(BLOOMS,spr.kind)&&clock(spr.at))s.sprouts[role]={plot:spr.plot,kind:spr.kind,at:spr.at};
 }
 if(actor(raw.shellBy))s.shellBy=raw.shellBy;
 const a=raw.cue;
 if(positive(a?.id)&&actor(a.by)&&has(cues,a.kind)&&pos(a)&&Number.isFinite(a.yaw)&&Math.abs(a.yaw)<=Math.PI&&clock(a.at)&&a.secs===cues[a.kind])
  s.cue={id:a.id,by:a.by,kind:a.kind,x:a.x,z:a.z,yaw:a.yaw,at:a.at,secs:a.secs};
 const v=raw.certificate;
 if(positive(v?.id)&&positive(v.day)&&has(WEDDING_PLACES,v.place)&&has(WEDDING_STYLES,v.style)&&clock(v.at)&&
  typeof v.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.date))
  s.certificate={id:v.id,day:v.day,date:v.date,place:v.place,style:v.style,at:v.at};
 const w=raw.wedding;
 if(positive(w?.id)&&actor(w.by)&&phases.includes(w.stage)&&has(WEDDING_STYLES,w.style)&&has(WEDDING_TIMES,w.when)&&
  (w.place==='home'?plot(w.plot):w.plot==='')&&clock(w.at)&&nat(w.votes,0,3)&&nat(w.turn,0,3)&&
  nat(w.layout,0,2)&&nat(w.decor,0,1023)&&nat(w.version)){
  const spot=weddingPlace(w.place,w.plot);
  if(spot)s.wedding={id:w.id,by:w.by,stage:w.stage,place:w.place,style:w.style,when:w.when,plot:w.plot,x:spot.x,z:spot.z,
   at:w.at,votes:w.votes,turn:w.turn,layout:w.layout,decor:w.decor,version:w.version};
 }
 const p=raw.party;
 if(positive(p?.id)&&actor(p.by)&&has(PARTY_KINDS,p.kind)&&has(WEDDING_STYLES,p.style)&&pos(p)&&clock(p.at)&&
  ['cake','music','photo'].includes(p.stage)&&['cake','pie','fruit'].includes(p.dish)&&['slow','hug','photo'].includes(p.action))
  s.party={id:p.id,by:p.by,kind:p.kind,style:p.style,x:p.x,z:p.z,at:p.at,stage:p.stage,dish:p.dish,action:p.action};
 const b=raw.date;
 if(positive(b?.id)&&actor(b.by)&&has(DATES,b.kind)&&nat(b.stage,0,DATES[b.kind].steps.length-1)&&clock(b.at)&&nat(b.base)&&
  (b.plot===''||plot(b.plot)))s.date={id:b.id,by:b.by,kind:b.kind,stage:b.stage,at:b.at,base:b.base,plot:b.plot};
 const q=raw.request;
 if(positive(q?.id)&&actor(q.by)&&kinds.includes(q.kind)&&clock(q.at)&&typeof q.later==='boolean'&&
  (q.item===0||giftAt(s,q.by,q.item))&&text(q.key,30)&&text(q.note,64)&&has(WRAPS,q.wrap)&&has(RIBBONS,q.ribbon)&&
  (q.style===''||has(WEDDING_STYLES,q.style))&&text(q.dish,10)&&text(q.action,10))
  s.request={id:q.id,by:q.by,kind:q.kind,at:q.at,later:q.later,item:q.item,key:q.key,note:q.note,wrap:q.wrap,
   ribbon:q.ribbon,style:q.style,dish:q.dish,action:q.action};
 for(const a of [s.cue,s.date,s.certificate,s.request,s.party,s.wedding])if(a)s.seq=Math.max(s.seq,a.id);
 return s;
}
export function cancelBond(s){
 const pending=s.request?.kind==='answer'&&s.request.later;
 const live=s.wedding&&!['plan','done'].includes(s.wedding.stage);
 const changed=!!(s.request&&!pending||s.cue||s.party||live);
 if(!pending)s.request=null;
 if(live){s.wedding.stage='plan';s.wedding.votes=0;s.wedding.version++;}
 s.party=null;s.cue=null;
 // Paused tours may be resumed after reconnect; confirmation is needed to change
 // a route. No charges, ceremonies or pending transfers are applied by recovery.
 return changed;
}
const paired=({pose:a,peer:b})=>pos(a)&&pos(b)&&d(a,b)<=4.2&&Math.abs((a.y??0)-(b.y??0))<1.6&&romanRoomAt(a.x,a.z)===romanRoomAt(b.x,b.z);
const onFoot=p=>p&&!p.swimming&&!p.diving&&!p.ride&&!p.aboard&&!p.airborne;
const near=ctx=>paired(ctx)&&onFoot(ctx.pose)&&onFoot(ctx.peer)&&Math.abs((ctx.pose.y??0)-(ctx.peer.y??0))<=.65&&
 Math.hypot(ctx.pose.x-ctx.peer.x,ctx.pose.z-ctx.peer.z,(ctx.pose.y??0)-(ctx.peer.y??0))<=3.5;
const nearSpot=(ctx,spot,r)=>d(ctx.pose,spot)<=r&&d(ctx.peer,spot)<=r;
function calendarDate(){
 const t=new Date();
 return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');
}
const phaseHour=ctx=>((ctx.clock??(.31+ctx.now/780)%1)*24)%24;
const partyLive=s=>s.party||s.wedding&&!['plan','done'].includes(s.wedding.stage);
const spendable=(wallet,cost)=>nat(wallet?.money,0,Number.MAX_SAFE_INTEGER)&&wallet.money>=cost;
const poor=no('Пополни личный кошелёк: Наш дом → Хранилище.');
const invalid=no('Действие устарело или недоступно.');
const closer=no('Подойдите друг к другу пешком.');
const full=no('Шкатулка заполнена. Освободи одно место.');
const next=s=>++s.seq;
function cue(s,kind,by,ctx){
 if(!kind)return;
 const first=by===ctx.role?ctx.pose:ctx.peer,second=by===ctx.role?ctx.peer:ctx.pose;
 const heading=Number.isFinite(first.yaw)?Math.atan2(Math.sin(first.yaw),Math.cos(first.yaw)):0;
 const yaw=d(first,second)>.15&&kind!=='photo'?Math.atan2(second.x-first.x,second.z-first.z):heading;
 s.cue={id:next(s),by,kind,x:(first.x+second.x)/2,z:(first.z+second.z)/2,yaw,at:ctx.now,secs:cues[kind]};
}
function invite(s,kind,ctx,extra={}){
 s.request={id:next(s),by:ctx.role,kind,at:ctx.now,later:false,item:0,key:'',note:'',wrap:'paper',ribbon:'gold',style:'',dish:'',action:'',...extra};
 return yes('Отправлено. Напарник сам решит, принимать ли приглашение.');
}
function remove(s,role,id){
 const i=s.gifts[role].findIndex(x=>x.id===id);
 if(i<0)return null;
 if(s.worn[role]===id)s.worn[role]=0;
 return s.gifts[role].splice(i,1)[0];
}
function acceptItem(s,q,role){
 const g=remove(s,q.by,q.item);
 if(q.kind==='gift'){g.wrap=q.wrap;g.ribbon=q.ribbon;g.note=q.note;}
 g.from=q.by;s.gifts[role].push(g);
}
function buy(s,args,ctx){
 const [kind,p1,p2,p3]=args,{role,wallet,pose,home}=ctx;
 if(!onFoot(pose))return no('Подойди к прилавку пешком.');
 if(kind==='plant'||kind==='cut'){
  const spr=s.sprouts[role],pl=kind==='plant'?p1:spr?.plot;
  const bed=flowerBed(home,pl);
  if(!bed||d(pose,bed)>4.4)return no('Подойди к своей клумбе, теплице, кусту роз или гибискусу.');
  if(kind==='plant'){
   if(args.length!==3||!has(BLOOMS,p2)||spr)return invalid;
   if(!spendable(wallet,1))return poor;
   wallet.money--;s.sprouts[role]={plot:pl,kind:p2,at:ctx.now};
   return yes('Посажено. Цветы можно срезать через 40 игровых секунд.');
  }
  if(args.length!==1||!spr)return invalid;
  if(ctx.now<spr.at+GROW_TIME)return no('Бутон пока не раскрылся.');
  if((s.stems[role][spr.kind]??0)>96)return no('Сначала составь букет из срезанных цветов.');
  s.stems[role][spr.kind]=(s.stems[role][spr.kind]??0)+3;
  s.sprouts[role]=null;
  return yes('Срезано три цветка. Составь букет у флориста.');
 }
 if(kind==='uproot'){
  if(args.length!==1||!s.sprouts[role])return invalid;
  s.sprouts[role]=null;return yes('Посадка убрана.');
 }
 if(!has(GIFT_CATALOG,kind))return invalid;
 if(s.gifts[role].length>=GIFT_LIMIT)return full;
 const item=GIFT_CATALOG[kind],shop=nearestBondShop(pose,item.shop);
 let cost=item.price,flowers=[],wrap='paper',ribbon='gold',inscription='',stock;
 if(kind==='conch'){
  if(args.length!==1||s.shellBy||!ctx.adventure?.found?.conch)return no('Найди раковину заката на острове Двух сердец. Одну подвеску на мир можно сделать из её перламутра.');
 }else{
  if(!shop||d(pose,shop)>3.65)return no('Подойди к магазину: '+shop?.name+'.');
  if(kind==='bouquet'){
   if(args.length!==4||!text(p1,55))return invalid;
   flowers=p1.split(',');wrap=p2;ribbon=p3;
   const quote=bouquetPrice(s,role,flowers,wrap,ribbon);if(!quote)return invalid;
   cost=quote.cost;stock=quote.stock;
  }else{
   if(args.length>2||args.length===2&&!text(p1,20))return invalid;
   inscription=p1?.trim()??'';
  }
 }
 if(!spendable(wallet,cost))return poor;
 wallet.money-=cost;
 if(stock)s.stems[role]=stock;
 if(kind==='conch')s.shellBy=role;
 s.gifts[role].push({id:next(s),kind,price:cost,flowers,wrap,ribbon,inscription,note:'',from:''});
 return yes(item.name+' в личной шкатулке.'+(cost?' −'+cost+' ден.':''));
}
function taskCount(ctx,kind){
 const stats=ctx.home?.life?.stats;
 if(kind==='fish')return Object.values(ctx.adventure?.fish??{}).reduce((n,i)=>n+(i.count||0),0);
 if(kind==='picnic')return stats?.picnics??0;
 if(kind==='breakfast')return stats?.together??0;
 return 0;
}
function petPlot(ctx){
 return Object.values(ctx.home?.life?.pets??{}).find(p=>actor(p.walker))?.plot??'';
}
function dateError(date,step,ctx){
 const {pose,peer,roman}=ctx,{test}=step;
 if(test==='boat'){
  if(!pose?.aboard||!peer?.aboard||d(pose,peer)>20||!nearSpot(ctx,step,step.radius))return 'Поднимитесь на борт одного корабля и пройдите через отметку на воде.';
  return '';
 }
 if(!paired(ctx))return 'Дождись напарника рядом.';
 if(test.startsWith('room:')){
  const [,id,activity]=test.split(':'),v=roman?.venues;
  if(romanRoomAt(pose.x,pose.z)!==id||!actors.every(r=>v?.rooms?.[r]===id))return 'Войдите вдвоём: '+VENUES[id].name+'.';
  if(activity==='pool'&&(!romanInPool(pose.x,pose.z)||!romanInPool(peer.x,peer.z)))return step.name;
  if(activity==='meal'||activity==='show'){
   const a=v.activity?.host,b=v.activity?.guest;
   if(![a,b].every(t=>t?.id===id&&t.action===(activity==='meal'?'meal':'ticket')&&t.at>=date.at)||
    activity==='meal'&&a.station!==b.station)return step.name;
  }
  return '';
 }
 if(!near(ctx))return 'Встаньте рядом на суше.';
 if(step.x!==null&&!nearSpot(ctx,step,step.radius))return 'Оба игрока должны быть у отметки.';
 if(test==='stove'||test==='cook'){
  const p=test==='cook'?plot(date.plot):PLOTS.find(p=>d(pose,p)<p.size/2+3&&ctx.home?.build?.owned?.[p.id]);
  if(!p||!nearSpot(ctx,p,p.size/2+5)||!ctx.home?.build?.owned?.[p.id]?.objects?.some(o=>o.kind==='stove'))return 'Зайдите в дом с плитой.';
 }
 if(test==='pet'&&(!petPlot(ctx)||!nearSpot(ctx,plot(petPlot(ctx)),18)))return step.name;
 if(test==='walk'&&(!petPlot(ctx)||petPlot(ctx)!==date.plot))return 'Возьмите на прогулку питомца, с которым начали.';
 if(test==='lights'&&!ctx.adventure?.puzzles?.dusk)return step.name;
 const window=windowAt(phaseHour(ctx));
 if(test==='night'&&window!=='night'||test==='evening'&&!['sunset','night'].includes(window)||test==='catch'&&window!=='sunset')return step.name;
 if(['catch','cook','picnic'].includes(test)&&taskCount(ctx,date.kind)<=date.base)return step.name;
 return '';
}
function eventHere(w,ctx){
 if(!near(ctx)||!nearSpot(ctx,w,4.35))return no('Подойдите вдвоём к свадебной арке.');
 if(w.place==='home'&&!ctx.home?.build?.owned?.[w.plot])return no('Участок больше не доступен.');
 if(w.stage==='plan'&&w.when!=='any'&&windowAt(phaseHour(ctx))!==w.when)return no('Начало: '+WEDDING_TIMES[w.when]+'.');
 return null;
}
function answer(s,args,ctx){
 const [id,reply]=args,q=s.request,{role,now}=ctx;
 if(args.length!==2||!q||q.id!==id||role===q.by||!['yes','no','later'].includes(reply))return invalid;
 if(reply==='no'){s.request=null;return yes('Предложение отклонено. Ничего не изменилось.');}
 if(reply==='later'){
  if(q.kind!=='answer')return invalid;
  q.later=true;return yes('Ответ можно дать позже в разделе «Отношения».');
 }
 if(!near(ctx))return closer;
 let message;
 switch(q.kind){
  case 'couple':case 'partners':{
   if(q.kind===s.status||q.kind==='couple'&&s.status!=='partners')return invalid;
   s.status=q.kind;s.wedding=null;message='Вместе решили: '+BOND_STATUS[s.status].toLowerCase()+'.';break;
  }
  case 'proposal':{
   if(s.status!=='couple'||!isRing(giftAt(s,q.by,q.item)))return invalid;
   if(s.gifts[role].length===GIFT_LIMIT)return full;
   cue(s,'proposal',q.by,ctx);
   s.request={...q,id:next(s),kind:'answer',at:now};
   return yes('Кольцо в коробочке. Можно ответить сейчас или позже.');
  }
  case 'answer':{
   if(s.status!=='couple'||!isRing(giftAt(s,q.by,q.item)))return invalid;
   if(s.gifts[role].length===GIFT_LIMIT)return full;
   acceptItem(s,q,role);s.worn[role]=q.item;s.status='engaged';message='Помолвлены! Кольцо теперь у тебя.';break;
  }
  case 'gift':{
   if(!giftAt(s,q.by,q.item))return invalid;
   if(s.gifts[role].length===GIFT_LIMIT)return full;
   acceptItem(s,q,role);s.giftsGiven++;cue(s,'gift',q.by,ctx);message='Подарок в твоей шкатулке.';break;
  }
  case 'date':case 'route':{
   if(!has(DATES,q.key)||(q.kind==='route')!==!!s.date)return invalid;
   s.date={id:next(s),by:q.by,kind:q.key,stage:0,at:now,base:taskCount(ctx,q.key),plot:''};
   message='Свидание: '+DATES[q.key].name+'. Следующая остановка отмечена в разделе «Свидания».';break;
  }
  case 'party':{
   if(!has(PARTY_KINDS,q.key)||!has(WEDDING_STYLES,q.style)||!['cake','pie','fruit'].includes(q.dish)||!['slow','hug','photo'].includes(q.action)||
      romanRoomAt(ctx.pose.x,ctx.pose.z)||partyLive(s))return invalid;
   s.party={id:next(s),by:q.by,kind:q.key,style:q.style,x:(ctx.pose.x+ctx.peer.x)/2,z:(ctx.pose.z+ctx.peer.z)/2,at:now,stage:'cake',dish:q.dish,action:q.action};
   message='Стол накрыт. Подойдите к нему вдвоём.';break;
  }
  case 'wedding':{
   const w=s.wedding;
   if(!w||w.stage!=='plan'||String(w.id)!==q.key||!['engaged','married'].includes(s.status))return invalid;
   const error=eventHere(w,ctx);if(error)return error;
   w.stage='vows';w.votes=0;w.at=now;message='Ведущий ждёт у арки. Каждый подтверждает свой обет отдельно.';break;
  }
  default:return invalid;
 }
 s.request=null;
 return yes(message);
}
export function applyBond(s,op,args,ctx={}){
 const {role,pose,now}=ctx;
 if(!s||!BOND_OPS.includes(op)||!actor(role)||!clock(now)||!Array.isArray(args)||args.length>8||s.seq>=1e9-4)return invalid;
 const [a,b,c,x='',y]=args,w=s.wedding,req=s.request;
 if(op==='bond.cancel'){
  if(!req||args.length!==1||req.id!==a||req.by!==role)return invalid;
  s.request=null;return yes('Приглашение отменено.');
 }
 if(op==='bond.reply')return answer(s,args,ctx);
 if(op==='gift.buy')return pos(pose)?buy(s,args,ctx):invalid;
 if(op==='gift.wear'||op==='gift.discard'){
  if(op==='gift.wear'&&a===0&&args.length===1){s.worn[role]=0;return yes('Украшение снято.');}
  const item=giftAt(s,role,a);if(!item||req?.item===a)return invalid;
  if(op==='gift.discard'){
   if(args.length!==2||b!==true)return no('Подтверди, что предмет можно убрать без возврата.');
   remove(s,role,a);return yes('Предмет убран из шкатулки.');
  }
  if(args.length!==1)return invalid;
  s.worn[role]=a;return yes(GIFT_CATALOG[item.kind].name+' теперь видно на персонаже.');
 }
 if(op==='wedding.end'){
  if(!w||args.length!==1||a!==w.id)return invalid;
  if(req?.kind==='wedding')s.request=null;
  if(!['plan','done'].includes(w.stage)){
   w.stage='plan';w.votes=0;w.version++;s.cue=null;return yes('Церемония остановлена. Оформление сохранено.');
  }
  s.wedding=null;return yes('Площадка освобождена.');
 }
 if(op==='date.end'){
  if(!s.date||args.length!==1||a!==s.date.id)return invalid;
  if(req?.kind==='route')s.request=null;
  s.date=null;return yes('Свидание завершено. Можно выбрать новый маршрут.');
 }
 if(op==='bond.finish'&&args.length===2&&b==='stop'&&s.party?.id===a){
  s.party=null;return yes('Стол собран. Праздник завершён.');
 }
 if(op==='wedding.plan'){
  const spot=weddingPlace(a,x),style=has(WEDDING_STYLES,b)?WEDDING_STYLES[b]:null;
  if(![3,4].includes(args.length)||!['engaged','married'].includes(s.status)||!spot||!style||!has(WEDDING_TIMES,c)||
    (a==='home'?!ctx.home?.build?.owned?.[x]:x!=='')||w||req||s.party)return invalid;
  if(!spendable(ctx.wallet,style.price))return poor;
  ctx.wallet.money-=style.price;
  s.wedding={id:next(s),by:role,stage:'plan',place:a,style:b,when:c,plot:x,x:spot.x,z:spot.z,
   at:now,votes:0,turn:0,layout:0,decor:1023,version:0};
  return yes('Арка готова. Отметьте место на карте и подойдите вдвоём.'+(style.price?' −'+style.price+' ден.':''));
 }
 if(op==='wedding.move'){
  if(!w||w.stage!=='plan'||req||w.id!==a||b!==w.version||d(pose,w)>10||!pos(pose)||!onFoot(pose)||args.length!==4)return invalid;
  if(c==='turn'&&nat(x,0,3))w.turn=x;
  else if(c==='layout'&&nat(x,0,2))w.layout=x;
  else if(c==='decor'&&nat(x,0,1023))w.decor=x;
  else if(c==='when'&&has(WEDDING_TIMES,x))w.when=x;
  else return invalid;
  w.version++;return yes('Площадка изменена.');
 }
 if(!ctx.peer)return no('Для этого нужен напарник в комнате.');
 const waiting=s.cue&&now<s.cue.at+s.cue.secs-.06;
 if(op==='wedding.step'){
  if(!w||args.length!==2||w.id!==a||w.stage!==b||['plan','done'].includes(w.stage)||
    !['engaged','married'].includes(s.status))return invalid;
  const error=eventHere(w,ctx);if(error)return error;
  if(waiting)return no('Дождитесь окончания движения.');
  if(w.stage==='vows'){
   const bit=role==='host'?1:2;
   if(w.votes&bit)return no('Обет принят. Подождите второго игрока.');
   w.votes|=bit;
   if(w.votes!==3)return yes('Обет принят. Теперь слово у напарника.');
  }
  const action=phases[phases.indexOf(w.stage)+1];w.stage=action;w.at=now;
  if(action==='done'){
   s.status='married';s.weddings++;
   s.certificate??={id:next(s),day:1+Math.floor(.31+now/780),date:calendarDate(),place:w.place,style:w.style,at:now};
   return yes('Свидетельство сохранено. Поздравляем!');
  }
  cue(s,action,w.by,ctx);
  return yes(({rings:'Обмен кольцами',hug:'Объятие',slow:'Первый танец',photo:'Поза для свадебной фотографии'})[action]);
 }
 if(op==='bond.finish'){
  const p=s.party;
  if(!p||args.length!==2||p.id!==a||p.stage!==b||waiting)return invalid;
  if(!near(ctx)||!nearSpot(ctx,p,4.7))return no('Подойдите к праздничному столу.');
  if(b==='cake'){p.stage='music';cue(s,p.action,p.by,ctx);return yes('Праздничное угощение для двоих!');}
  if(b==='music'){p.stage='photo';cue(s,'photo',p.by,ctx);return yes('Позируйте для фотографии.');}
  s.party=null;s.celebrations++;return yes('Праздник останется в вашей истории.');
 }
 if(op==='date.step'){
  const date=s.date;
  if(!date||args.length!==2||date.id!==a||date.stage!==b||partyLive(s)||req)return invalid;
  const kind=DATES[date.kind],goal=kind.steps[b];
  const why=dateError(date,goal,ctx);if(why)return no(why);
  if(goal.cue&&waiting)return no('Дождитесь окончания движения.');
  if(goal.test==='stove')date.plot=PLOTS.find(p=>d(pose,p)<p.size/2+3&&ctx.home?.build?.owned?.[p.id])?.id??'';
  if(goal.test==='pet')date.plot=petPlot(ctx);
  if(goal.cue)cue(s,goal.cue,date.by,ctx);
  date.stage++;date.at=now;date.base=taskCount(ctx,date.kind);
  if(date.stage<kind.steps.length)return yes(kind.steps[date.stage].name);
  s.date=null;s.datesDone++;return yes('Свидание завершено: '+kind.name+'.');
 }
 if(!near(ctx))return closer;
 if(req||partyLive(s))return no('Сначала ответьте на приглашение или завершите праздник.');
 if(waiting)return no('Дождитесь окончания движения.');
 if(op==='gift.send'){
  const g=giftAt(s,role,a);
  if(!g||args.length!==5||!has(WRAPS,b)||!has(RIBBONS,c)||!text(x,64)||typeof y!=='boolean')return invalid;
  if(g.price>=20&&!y)return no('Подтверди передачу ценного подарка.');
  if(s.gifts[other(role)].length>=GIFT_LIMIT)return no('У напарника заполнена шкатулка.');
  return invite(s,'gift',ctx,{item:a,wrap:b,ribbon:c,note:x.trim()});
 }
 if(op==='bond.ask'){
  if(a==='proposal'){
   if(s.status!=='couple'||args.length!==2||!isRing(giftAt(s,role,b)))return no('Сначала станьте парой и выберите кольцо.');
   if(s.gifts[other(role)].length>=GIFT_LIMIT)return no('У напарника заполнена шкатулка.');
   return invite(s,a,ctx,{item:b});
  }
  if(args.length===1&&(a==='couple'&&s.status==='partners'||a==='partners'&&s.status!=='partners'&&!w))return invite(s,a,ctx);
  return invalid;
 }
 if(op==='date.ask'||op==='date.route'){
  if(args.length!==1||!has(DATES,a)||(op==='date.route')!==!!s.date||s.date?.kind===a)return invalid;
  return invite(s,s.date?'route':'date',ctx,{key:a});
 }
 if(op==='bond.party'){
  if(args.length!==4||!has(PARTY_KINDS,a)||!has(WEDDING_STYLES,b)||!['cake','pie','fruit'].includes(c)||
    !['slow','hug','photo'].includes(x)||romanRoomAt(pose.x,pose.z)||w)return invalid;
  return invite(s,'party',ctx,{key:a,style:b,dish:c,action:x});
 }
 if(op==='wedding.start'){
  if(!w||w.id!==a||args.length!==1||w.stage!=='plan'||!['engaged','married'].includes(s.status))return invalid;
  const error=eventHere(w,ctx);if(error)return error;
  return invite(s,'wedding',ctx,{key:String(w.id)});
 }
 return invalid;
}
