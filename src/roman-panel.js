import {localeTag,tr} from './i18n.js';
import './roman-panel.css';
import {ROMAN_CITIES,ROMAN_CITY_LIST,ROMAN_DISTRICTS,ROMAN_PATHS} from './roman-places.js';
import {VENUES} from './roman-venues.js';
import {ROMAN_STOPS} from './roman-transit.js';
import {ROMAN_GARMENTS} from './roman-wardrobe.js';
import {ROMAN_CHAPTERS,romanObjective} from './roman-quests.js';

const labels={overview:'Города',map:'Карта',travel:'Транспорт',quests:'Поручения',clothes:'Наряды'};
const icons={rome:'M4 13 40 1l36 12zM13 19h11v28H13zM34 19h11v28H34zM55 19h11v28H55zM8 50h64v5H8zM3 57h74v5H3z',
 ostia:'M40 1 11 34h29zM45 20v16h19zM7 39h65L60 55H21zM2 57h25v3H2zM46 59h30v3H46z',
 pompei:'M8 57V30l22-11 20 9 23-19v48zM33 53V39h13v14zM8 27l22-13 22 9L75 4v5L53 30l-23-9-22 12z',
 capua:'M38 61V15h4v46zM37 33C18 33 12 22 13 12 25 14 35 17 37 33M43 32C50 12 63 10 69 11 67 22 58 31 43 32M37 54C18 54 11 43 10 34 27 35 35 41 37 54M43 54C49 40 61 39 68 39 65 50 54 56 43 54'};
const svgNS='http://www.w3.org/2000/svg';
function svg(parent,name,attrs,text){
 const n=document.createElementNS(svgNS,name);
 for(const [k,v] of Object.entries(attrs??{}))n.setAttribute(k,String(v));
 if(text!==undefined)n.textContent=text;
 parent.append(n);return n;
}
function emblem(parent,id){
 const a=svg(parent,'svg',{viewBox:'0 0 80 66',class:'re-art','aria-hidden':'true'});
 svg(a,'circle',{cx:39,cy:34,r:30,fill:'currentColor',opacity:'.12'});
 svg(a,'path',{d:icons[id]??icons.rome,fill:'currentColor','fill-rule':'evenodd'});return a;
}
const coin=n=>tr('{0} ден.',(Math.round(n??0)).toLocaleString(localeTag()));
const elapsed=n=>Math.max(0,Math.ceil(n??0))+' с';
const owners=new WeakMap();
const categories={cafe:'Кафе',restaurant:'Рестораны',inn:'Гостиницы',baths:'Термы',theatre:'Театры',palace:'Дворец',shop:'Магазины',arena:'Арены',market:'Рынки',race:'Соревнования',park:'Сады',route:'Маршруты',city:'Города'};
const cityRows=()=>ROMAN_CITY_LIST.map(p=>({...p,id:'city-'+p.id,city:p.id,kind:'city'}));
const venues=()=>Object.values(VENUES).filter(v=>v&&Number.isFinite(v.x+v.z));
const closestCity=p=>ROMAN_CITY_LIST.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]?.id;
function mapped(api){
 const episode=ROMAN_CHAPTERS[api.state.quests?.chapter??0],goal=episode&&romanObjective(api.state.quests,episode.id,api.time);
 const door=goal?.room?VENUES[goal.room]:null;
 const story=goal?[{...goal,...(door?{x:door.x,z:door.z}:{}),id:'quest-'+episode.id,name:goal.label,city:door?.city??closestCity(goal),kind:'quest'}]:[];
 return [...cityRows(),...story,...venues().map(v=>({...v,id:'venue-'+v.id})),...ROMAN_DISTRICTS.filter(p=>p.id!=='roman-palace').map(p=>({...p,kind:p.type})),
  ...Object.values(ROMAN_STOPS).map(v=>({...v,id:'stop-'+v.id,kind:'route',city:v.city??v.id,name:'Остановка · '+v.name})),
  ...api.availableLots.map(p=>({...p,kind:'home',id:'estate-'+p.id,city:closestCity(p)}))];
}
export function renderRomanPanel(b,k,api,data={}){
 const token={};owners.set(b,token);
 let tab=Object.hasOwn(labels,data.tab)?data.tab:'overview',tabData=data,stop=data.stop??api.stop??'rome',city=data.city??'all',find='',category='all',questMod=null,pending=false,last='';
 const append=(p,tag,cl,t)=>k.e(tag,cl,t,p);
 const button=(p,label,fn,style='')=>k.button(label,fn,p,style);
 const note=(p,t)=>append(p,'p','re-note',t);
 const section=s=>append(b,'h3','re-section',s);
 function go(next,options={}){tab=next;tabData=options;if(options.stop)stop=options.stop;if(options.city)city=options.city;render(true);}
 function header(){
  const p=append(b,'header','re-banner',undefined);
  const c=append(p,'div','re-banner-copy',undefined);append(c,'p','re-kicker','BANANA IMPERIUM · 2.8',undefined);
  append(c,'h3','',api.status?.name??'Путешественник');
  append(c,'p','re-balance',coin(api.money)+' · '+(ROMAN_CITIES[api.city]?.name??'За пределами империи'));
  emblem(p,api.city);
  const nav=append(b,'nav','re-nav',undefined); nav.setAttribute('aria-label','Разделы Римской империи');
  for(const [key,name] of Object.entries(labels)){
   const a=button(nav,name,()=>go(key),key===tab?'gold-button':'');
   a.dataset.reTab=key;a.setAttribute('aria-pressed',String(key===tab));
  }
 }
 function overview(){
  section('Четыре города');
  const g=append(b,'div','re-grid',undefined);
  for(const c of ROMAN_CITY_LIST){
   const el=append(g,'article','re-card re-city re-'+c.id,undefined);
   emblem(el,c.id);append(el,'small','re-kicker',api.state.cities?.[c.id]?'Посещено':'Путешествие');
   append(el,'h4','',c.name);note(el,c.description);
   const actions=append(el,'div','re-actions',undefined);
   button(actions,'На карте',()=>go('map',{city:c.id}));
   button(actions,'Поставить метку',()=>api.mark({...c,id:'roman-'+c.id}));
  }
  section('Недвижимость');
  const lots=append(b,'div','re-grid',undefined);
  for(const p of api.availableLots){
   const row=append(lots,'article','re-card',undefined);row.dataset.estate=p.id;
   append(row,'h4','',p.name);note(row,p.description);
   const has=!!api.house?.owned?.[p.id], actions=append(row,'div','re-actions',undefined);
   button(actions,has?'Открыть редактор':coin((p.estate?.price??p.price))+' · Осмотреть',()=>api.openHome(p.id),has?'gold-button':'');
   button(actions,'На местности',()=>api.mark({...p,id:'home-'+p.id}));
  }
  section('Компания и город');
  const panel=append(b,'div','re-card',undefined);
  note(panel,'Городские мастерские и торговые точки работают в общем балансе Banana Tycoon.');
  button(panel,'Открыть «Мою империю»',api.openEmpire);
 }
 function chart(){
  section('Атлас империи');
  const controls=append(b,'div','re-tools',undefined);
  const cities=append(controls,'select','',undefined);cities.setAttribute('aria-label','Город на карте');
  const all=append(cities,'option','','Вся империя');all.value='all';
  for(const p of ROMAN_CITY_LIST){const o=append(cities,'option','',p.name);o.value=p.id;}
  cities.value=city;
  const type=append(controls,'select','',undefined);type.setAttribute('aria-label','Категория места');
  const any=append(type,'option','','Все места');any.value='all';
  for(const [id,title] of Object.entries({...categories,home:'Недвижимость',venue:'Здания',quest:'Поручение'})){
   const o=append(type,'option','',title);o.value=id;
  }
  type.value=category;
  const search=append(controls,'input','',undefined);
  search.type='search';search.placeholder='Название места';search.setAttribute('aria-label','Поиск места');search.value=find;
  const frame=append(b,'div','re-map-frame',undefined),list=append(b,'div','re-list',undefined),allPoints=mapped(api);
  function paint(){
   const c=ROMAN_CITIES[city];
   const box=city==='rome'?[190,-84,248,213]:c?[c.x-62,c.z-50,124,100]:[143,-161,490,336];
   frame.replaceChildren();list.replaceChildren();
   const v=svg(frame,'svg',{class:'re-map',viewBox:box.join(' '),role:'img','aria-label':c?c.name:'Общая карта Римской империи'});
   svg(v,'rect',{x:box[0],y:box[1],width:box[2],height:box[3],fill:'#eee2bd'});
   for(let x=Math.ceil(box[0]/20)*20;x<box[0]+box[2];x+=20)svg(v,'path',{d:`M${x} ${box[1]}v${box[3]}`,stroke:'#b49964',opacity:.25,'stroke-width':.45});
   for(let z=Math.ceil(box[1]/20)*20;z<box[1]+box[3];z+=20)svg(v,'path',{d:`M${box[0]} ${z}h${box[2]}`,stroke:'#b49964',opacity:.25,'stroke-width':.45});
   svg(v,'path',{d:'M143 -161H190L194 -108l-14 56 18 42-14 24 20 24 2 38-25 29 7 28 24 41h-69z',fill:'#a2c2bd',opacity:.8});
   for(const trail of Object.values(ROMAN_PATHS))svg(v,'polyline',{points:trail.map(t=>t.join(',')).join(' '),stroke:'#a36b4c',fill:'none','stroke-width':c?1:2.5,'stroke-linecap':'round','stroke-linejoin':'round'});
   const filtered=allPoints.filter(p=>(!c||p.city===city)&&(category==='all'||category===p.kind)&&p.name.toLowerCase().includes(find.trim().toLowerCase()));
   for(const p of filtered.slice(0,36)){
    const focus=p.kind==='city'||p.kind==='venue',r=c?2.45:5;
    const g=svg(v,'g',{class:'re-pin',role:'button',tabindex:'0','aria-label':'Маршрут: '+p.name});
    svg(g,'circle',{cx:p.x,cy:p.z,r:r+3,fill:'transparent'});
    svg(g,'circle',{cx:p.x,cy:p.z,r:focus?r+.7:r,fill:p.kind==='quest'?'#ad5b15':focus?'#785439':'#235c57',stroke:'#fff1d2','stroke-width':c?.7:1.55});
    svg(g,'title',{},p.name);
    g.onclick=()=>api.mark(p);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();api.mark(p);}};
    if(c||p.kind==='city'||p.kind==='quest')svg(g,'text',{x:p.x+r+1,y:p.z+r+.4,fill:'#513c2f','font-size':c?3.5:7,'paint-order':'stroke',stroke:'#f5eac9','stroke-width':c?.6:1},p.name);
   }
   for(const [role,p,color] of [['Вы',api.position,'#205078'],['Напарник',api.peer,'#a63e6e']]){
    if(!Number.isFinite(p?.x+p?.z))continue;
    const room=venues().find(w=>Math.abs(p.x-w.roomX)<11&&Math.abs(p.z-w.roomZ)<9);
    const {x,z}=room??p, size=c?3.2:7;
    svg(v,'circle',{cx:x,cy:z,r:size,fill:color,stroke:'#fff','stroke-width':c?.9:1.8});
    svg(v,'text',{x:x+size+2,y:z,fill:color,'font-size':c?4:8,'paint-order':'stroke',stroke:'#f5eac9','stroke-width':c?.8:1.5},role);
   }
   for(const p of filtered.slice(0,65))button(list,p.name,()=>api.mark(p));
   if(!filtered.length)note(list,'Похожих мест нет. Смени город или фильтр.');
  }
  cities.onchange=()=>{city=cities.value;paint();};type.onchange=()=>{category=type.value;paint();};
  search.oninput=()=>{find=search.value;paint();};paint();
 }
 function travel(){
  section('Билеты и рейсы');
  const ride=api.ride;
  if(ride){
   const box=append(b,'article','re-card',undefined);
   append(box,'h4','',ROMAN_STOPS[ride.from]?.name+' → '+ROMAN_STOPS[ride.to]?.name);
   note(box,({waiting:'Ожидание',ready:'Посадка открыта',moving:'В пути',arrived:'Прибытие',missed:'Рейс отправился'})[ride.stage]+' · '+elapsed(ride.remaining));
   const a=append(box,'div','re-actions',undefined);
   if(!ride.boarded){
    button(a,ride.stage==='missed'?'Следующий рейс':'Занять место',()=>api.run('transit.board',[]),'gold-button');
    button(a,'Сдать билет',()=>api.run('transit.leave',[]));
   }else if(ride.stage==='arrived')button(a,'Выйти',()=>api.run('transit.leave',[]),'gold-button');
   if(ride.boarded&&ride.stage!=='arrived')button(a,'Продолжить поездку',api.close,'gold-button');
  }
  const opts=append(b,'div','re-tools',undefined),sel=append(opts,'select','',undefined);
  sel.setAttribute('aria-label','Остановка отправления');
  for(const a of Object.values(ROMAN_STOPS)){
   const n=append(sel,'option','',a.name);n.value=a.id;n.selected=a.id===stop;
  }
  sel.onchange=()=>{stop=sel.value;render(false);};
  if(ROMAN_STOPS[stop])button(opts,'К остановке',()=>api.mark({...ROMAN_STOPS[stop],id:'stop-'+stop}));
  note(b,'Купи билет у остановки. Если вы вдвоём, второй игрок может купить билет на тот же рейс, пока открыта посадка.');
  const grid=append(b,'div','re-grid',undefined);
  for(const row of api.routeOptions(stop)??[]){
   const p=append(grid,'article','re-card',undefined);append(p,'h4','',row.name??ROMAN_STOPS[row.to]?.name);
   note(p,'Отправление через '+elapsed(row.wait)+' · в пути '+elapsed(row.duration));
   const a=append(p,'div','re-actions',undefined);
   button(a,coin(row.fare)+' · Билет',()=>api.run('transit.ticket',[row.from,row.to]),'gold-button');
   if(row.express)button(a,coin(row.fastFare)+' · Скорый',()=>api.run('transit.express',[row.from,row.to]));
  }
 }
 function clothes(){
  section('Римский гардероб');
  note(b,'Наряды оплачиваются денариями у лавок ремесленников. Наградные комплекты открываются за статус; синяя и розовая макаки носят их одинаково.');
  button(b,'К ремесленной галерее',()=>api.mark({id:'roman-craft',name:'Галерея ремёсел',x:416,z:-14}));
  const own=api.state.clothes?.[api.role]??{},grid=append(b,'div','re-grid',undefined);
  for(const g of Object.values(ROMAN_GARMENTS)){
   const el=append(grid,'article','re-card',undefined);
   append(el,'small','re-kicker',g.slot==='hat'?'Головной убор':'Одежда');
   append(el,'h4','',g.label);
   note(el,'Статус '+g.rank+(g.price?' · '+coin(g.price):' · Награда'));
   const owned=own.owned?.[g.id],active=own[g.slot]===g.id;
   button(el,active?'Снять':owned?'Надеть':g.price?'Купить':'Получить',
    ()=>api.run(owned?'wardrobe.equip':'wardrobe.buy',[active?'base-'+g.slot:g.id]),active?'gold-button':'');
  }
 }
 function quests(){
  if(questMod){questMod(b,k,api,tabData);return;}
  note(b,'Открываю императорский журнал…');
  if(!pending){
   pending=true;
   import('./roman-quest-panel.js').then(m=>{questMod=m.renderRomanQuests;pending=false;if(owners.get(b)===token&&tab==='quests')render(false);})
    .catch(()=>{pending=false;api.notify('Императорский журнал не загрузился.');});
  }
 }
 function signature(){return [api.ready,api.revision,Math.floor(api.time/(tab==='travel'?1:8))].join(':');}
 function render(reset){
  const scroll=b.scrollTop,focus=b.contains(document.activeElement)?[...b.querySelectorAll('button')].indexOf(document.activeElement):-1;
  b.dataset.panel='roman';b.replaceChildren();header();
  if(!api.ready){note(b,'Ждём сведения об империи от ведущего.');return;}
  ({overview,map:chart,travel,clothes,quests})[tab]();
  b.scrollTop=reset?0:scroll;
  if(!reset&&focus>=0)b.querySelectorAll('button')[focus]?.focus({preventScroll:true});
  last=signature();
 }
 render(true);
 const timer=setInterval(()=>{
  if(owners.get(b)!==token||!b.isConnected||b.dataset.panel!=='roman'||b.closest('[hidden]')){clearInterval(timer);return;}
  if(b.contains(document.activeElement)&&document.activeElement?.matches('input,select'))return;
  if(signature()!==last)render(false);
 },650);
}
