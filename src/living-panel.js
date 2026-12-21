import {t,tr} from './i18n.js';
import './living-panel.css';
import {eventObjective} from './living-events.js';
import {WILDLIFE} from './living-fauna-data.js';
import {NATURE,REGION_LABELS,THERMAL,localTime} from './living-guide.js';

const GROUP={all:'Все виды',land:'Обитатели суши',bird:'Птицы',sea:'Морские виды',flower:'Растения',nature:'Явления'};
// Compact original engravings, DOM-built from constant paths; no external art.
const glyphs={
 land:'M27 29Q39 15 49 23L57 29l6-3 7 3-2 10-10 4-6-4-4 12h-5V41H32l-7 11h-7l5-12-5-8-7-2 2-3 9 2zM58 31l2 1',
 bird:'M11 45Q28 44 31 33Q38 22 51 24L61 16l7 1-3 6 8 4-12 3Q54 45 39 48l-8 9h-5l4-9zM36 40q13-16 20-8',
 sea:'M16 37Q34 16 59 34l13-10v27L59 42Q35 59 16 42L7 39zM25 35l2 .1M34 28l4-10 7 7M43 49l-6 7-5-9',
 flower:'M39 54V35m0 12q-19-1-18-8 13-1 18 7m0 5q16-10 21-4-8 7-21 7M39 35c-25-3-15-21-5-16-3-15 13-15 11 0 12-6 19 10-6 16zM39 22v6',
 nature:'M5 56h73M11 56 34 31l13 15 7-9 22 19M50 29a9 9 0 1 1 18 0M59 12v4M74 24l5-3M44 21l5 4',
 event:'M12 53V30h58v23M9 29l9-13h46l9 13M21 19l4 10m10-10 1 10m12-10-1 10m12-10-4 10M24 55V40h14v15m8-16h14v9H46z',
 unknown:'M32 29a8 8 0 0 1 16 0c0 6-8 8-8 12m0 8v1'
};
function art(parent,group,locked=false){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 82 66');svg.setAttribute('aria-hidden','true');
 svg.classList.add('lw-art','lw-art-'+group);if(locked)svg.classList.add('lw-art-locked');
 const circle=document.createElementNS(ns,'circle');
 circle.setAttribute('cx','41');circle.setAttribute('cy','33');circle.setAttribute('r','30');circle.setAttribute('class','lw-medallion');svg.append(circle);
 const p=document.createElementNS(ns,'path');p.setAttribute('d',glyphs[locked?'unknown':group]??glyphs.nature);
 p.setAttribute('class','lw-engraving');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.append(p);parent.prepend(svg);
 return svg;
}
function groupOf(item){
 const g=item.group??item.kind;
 if(['air','bird','birdsong'].includes(g))return 'bird';
 if(['sea','marine','water','fish','ocean'].includes(g))return 'sea';
 if(['flower','plant'].includes(g))return 'flower';
 if(g==='nature')return 'nature';
 return 'land';
}
function habitatText(r){return typeof r?.habitat==='string'?r.habitat:Array.isArray(r?.habitat)?r.habitat.join(', '):'См. место наблюдения';}
function seasonLabel(climate){return climate?.seasonLabel??({bloom:'Цветение',dry:'Сухой сезон',rain:'Сезон дождей',harvest:'Сезон урожая'})[climate?.season]??'Сезон цветения';}
function countdown(seconds){
 const t=Math.max(0,Math.ceil(seconds));
 if(!t)return 'скоро';
 return t>130?tr('{0} мин.',Math.ceil(t/60)):tr('{0} с',t);
}
function common(b,k,api,tab,change){
 b.dataset.panel='living';
 const head=k.e('header','lw-banner',undefined,b),left=k.e('div','lw-banner-copy',undefined,head);
 k.e('p','lw-edition','BANANA IMPERIUM · 2.7',left);
 k.e('h3','','Живой мир',left);
 const w=api.climate;
 k.e('p','lw-climate',localTime(api.time)+' · '+(w?.label??'Ясно')+' · '+seasonLabel(w),left);
 art(head,tab==='nature'?'flower':'nature');
 const nav=k.e('nav','lw-nav',undefined,b);nav.setAttribute('aria-label','Разделы живого мира');
 for(const [id,title] of [['events','Календарь'],['nature','Журнал натуралиста']]){
  const button=k.button(title,()=>change(id),nav,tab===id?'gold-button':'');
  button.dataset.livingTab=id;button.setAttribute('aria-pressed',String(tab===id));
 }
}
const activeSheets=new WeakMap();
export function renderLivingPanel(b,k,api,data={}){
 const token={};activeSheets.set(b,token);
 let tab=data.tab==='nature'?'nature':'events',filter=data.group??'all',lastSig='';
 function button(p,name,run,c=''){return k.button(name,run,p,c);}
 function text(p,v,cl=''){return k.e('p',cl,v,p);}
 function title(p,v){return k.e('h3','lw-section',v,p);}
 function line(label,now,desc,p=b){
  const card=k.e('article','lw-info',undefined,p);
  k.e('small','lw-eyebrow',label,card);k.e('strong','',now,card);
  if(desc)text(card,desc);
  return card;
 }
 function calendar(){
  const cur=api.events??[],now=api.time,climate=api.climate;
  const notice=k.e('div','lw-metrics',undefined,b);
  line('Сейчас',REGION_LABELS[api.region]??'В море',climate?.phaseLabel,notice);
  line('Погода',climate?.label??'Ясно',climate?.rain>=.52?'Дождь поливает открытые грядки.':climate?.storm>.4?'Суда немного замедляются.':'Местная погода меняется независимо от других берегов.',notice);
  const localFestival=cur.find(x=>x.festival&&x.region===api.region);
  line('Рынок',localFestival?'Праздничный спрос':climate?.heat>.25?'Спрос на холодные напитки':'Обычный спрос',undefined,notice);
  title(b,'Идёт сейчас');
  if(!cur.length)text(b,'Сейчас тихо. Ближайшие праздники и их время указаны ниже.','lw-note');
  const grid=k.e('div','lw-grid',undefined,b);
  for(const item of cur){
   const o=eventObjective(api.state,item,api.role);
   const p=k.e('article','lw-card',undefined,grid);p.dataset.eventId=item.id;
   art(p,item.festival?'event':'nature');
   k.e('small','lw-eyebrow',(item.festival?'Праздник':'Находка')+' · '+(REGION_LABELS[item.region]??item.region),p);
   k.e('h4','',item.name,p);text(p,item.description??'');
   text(p,t(o?.done?'Пройдено':o?.label??'Подойди к площадке, чтобы начать.')+' · '+tr('до конца {0}',countdown(item.end-now)),'lw-note');
   const a=k.e('div','lw-actions',undefined,p);
   button(a,o?.joined&&!o.done?'Отметить следующий шаг':'К месту события',()=>api.target({
    x:o?.x??item.x,z:o?.z??item.z,id:'living-'+item.id,name:item.name
   }),item.festival?'gold-button':'');
   if(item.reward)text(p,tr('Награда: {0}',tr('{0} ден.',item.reward)),'lw-note');
  }
  title(b,'Праздники по календарю');
  const schedule=k.e('div','lw-timeline',undefined,b);
  for(const item of api.upcoming??[]){
   const row=k.e('article','lw-slot',undefined,schedule);
   const stamp=k.e('div','lw-when',undefined,row);
   k.e('b','',localTime(item.start),stamp);
   k.e('small','',tr('через {0}',countdown(item.start-now)),stamp);
   k.e('strong','',item.name,row);k.e('span','',REGION_LABELS[item.region]??item.region,row);
  }
  title(b,'Доброе имя');
  const rep=k.e('div','lw-metrics',undefined,b);
  for(const [id,name] of Object.entries(REGION_LABELS))line(name,String(api.state.reputation?.[id]??0),'Местная репутация',rep);
 }
 function naturalist(){
  const seen=api.state.discoveries??{};
  const all=[...Object.entries(WILDLIFE).map(([id,item])=>[id,{...item,group:groupOf(item)}]),
   ...Object.entries(NATURE).map(([id,item])=>['nature_'+id,{...item,group:'nature'}])];
  const count=Object.keys(seen).filter(k=>!k.startsWith('nature_')).length;
  const intro=k.e('div','lw-metrics',undefined,b);
  line('Наблюдения',Object.keys(seen).length+' / '+all.length,'Подойди и нажми E или сделай снимок, когда животное в кадре.',intro);
  line('Общая цель',count>=10?'Два трофея открыты':Math.min(count,count>=5?10:5)+' / '+(count>=5?10:5)+' видов',
   'Медаль за 5 видов, астролябия за 10. Ищи их в «Наш дом → Декор».',intro);
  const controls=k.e('div','lw-actions',undefined,b);
  button(controls,'Фоторежим',()=>api.photo());
  const near=api.nearAnimal;
  if(near){
   for(const [op,title] of [['wild.observe','Наблюдать'],['wild.feed','Угостить своим бананом'],['wild.pet','Погладить'],['wild.pick','Собрать цветок']]){
    if(near.actions?.includes(op))button(controls,title,()=>{api.run(op,[near.id]);render(false);});
   }
   text(b,'Рядом: '+(WILDLIFE[near.species]?.name??near.label),'lw-note');
  }
  for(const id of api.phenomena??[])if(!seen['nature_'+id])button(controls,'Записать: '+NATURE[id].name,()=>{api.run('nature.observe',[id]);render(false);});
  button(controls,'Найти тёплый источник',()=>api.target(THERMAL));
  const groups=k.e('nav','lw-filters',undefined,b);
  groups.setAttribute('aria-label','Категории наблюдений');
  for(const [g,label] of Object.entries(GROUP)){
   const a=button(groups,label,()=>{filter=g;render(false);},g===filter?'gold-button':'');
   a.setAttribute('aria-pressed',String(g===filter));
  }
  const grid=k.e('div','lw-grid',undefined,b);
  for(const [id,item] of all){
   if(filter!=='all'&&filter!==item.group)continue;
   const hit=seen[id],card=k.e('article','lw-card'+(hit?'':' lw-hidden-entry'),undefined,grid);
   card.dataset.species=id;art(card,item.group,!hit);
   k.e('small','lw-eyebrow',item.rarity?String(item.rarity):GROUP[item.group],card);
   k.e('h4','',hit?item.name:'Не открыто',card);
   text(card,hit?(item.description??item.info??'Наблюдение записано.'):'Подсказка: '+habitatText(item));
   if(hit){
    text(card,habitatText(item)+' · '+localTime(hit.time??0)+(hit.by==='guest'?' · напарник':''),'lw-note');
    if(item.icon){const badge=k.e('span','lw-species-icon',item.icon,card);badge.setAttribute('aria-hidden','true');}
   }
  }
 }
 function render(reset){
  const sheet=b.parentElement,top=sheet.scrollTop;
  const active=b.contains(document.activeElement)?[...b.querySelectorAll('button')].indexOf(document.activeElement):-1;
  b.replaceChildren();
  common(b,k,api,tab,id=>{tab=id;render(true);});
  if(!api.ready){text(b,'Получаю заметки мира от ведущего…','lw-note');return;}
  if(tab==='nature')naturalist();else calendar();
  sheet.scrollTop=reset?0:top;
  if(!reset&&active>=0)b.querySelectorAll('button')[active]?.focus({preventScroll:true});
  lastSig=signature();
 }
 const signature=()=>[api.ready,api.revision,Math.floor(api.time/8),api.nearAnimal?.id].join('|');
 render(true);
 const timer=setInterval(()=>{
  if(activeSheets.get(b)!==token||!b.isConnected||b.dataset.panel!=='living'||b.closest('[hidden]')){clearInterval(timer);return;}
  if(signature()!==lastSig)render(false);
 },900);
}
