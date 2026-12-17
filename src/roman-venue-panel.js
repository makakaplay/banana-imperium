import {VENUES,MEALS,PROVISIONS,ROOM_RATES,currentRental,showAt,venueMenu,romanStations,romanDoors} from './roman-venues.js';
import {ROMAN_CITIES} from './roman-places.js';
import './roman-venue-panel.css';

const icon={smoothie:'🥤',pancakes:'🥞',salad:'🥗',drink:'🥥',ice:'🍨',pie:'🥧',skewer:'🍡',
 platter:'🫒',honey:'🍯',fish:'🐟',focaccia:'🫓'};
const numeral=['I','II','III','IV','V'];
export function renderRomanVenue(b,k,api,data={}){
 const {venue:id,station:key,action}=data;
 const v=VENUES[id],s=api.state.venues;
 const hit=(romanStations(id).concat(romanDoors())).find(h=>h.data.station===key&&h.data.action===action);
 const e=(tag,cls,label,parent=b)=>k.e(tag,cls,label,parent);
 if(!v||!hit){e('p','rv-tip','Подойди к столику, стойке или месту отдыха.');return;}
 const body=e('section','rv-page');body.dataset.venue=id;
 const head=e('header','rv-head',undefined,body);
 e('small','',ROMAN_CITIES[v.city]?.name+'  •  '+hit.label,head);
 e('h3','',v.name,head);
 const hint=text=>e('p','rv-tip',text,body);
 const grid=()=>e('div','rv-cards',undefined,body);
 function buy(target,label,choice){
  const btn=k.button(label,()=>{
   const r=api.run('venue.'+action,id,key,choice);
   if(r?.ok||r?.queued||!r)api.close?.();
  },target,'gold-button');
  btn.dataset.venueChoice=choice;
 }
 function rows(list,title){
  const wrap=grid();
  list.forEach(({id:choice,name,description,price},i)=>{
   const card=e('article','rv-card',undefined,wrap);
   e('span','rv-stamp',icon[choice]??numeral[i],card).setAttribute('aria-hidden','true');
   e('h4','',name,card);
   e('p','',description,card);
   buy(card,title+' · '+price+' ден.',choice);
  });
 }
 if(action==='meal'){
  hint('Столик на двоих. Каждый выбирает своё блюдо. После заказа официант принесёт его к столу.');
  rows(venueMenu(id).map(key=>MEALS[key]),'Заказать');
 }else if(action==='rent'){
  const tier=currentRental(s,id,api.time);
  if(tier){
   hint('Уже оплачено: '+ROOM_RATES[tier].name+'. Осталось '+Math.ceil((s.rentals[id].until-api.time)*24/780)+' игр. ч.');
   hint('Пройди под аркой к кровати. Для сна вдвоём каждый нажимает у одной кровати.');
  }else{
   hint('Одна цена за двоих и одни игровые сутки. Продления и автоматических списаний нет.');
   rows(Object.values(ROOM_RATES),'Снять');
  }
 }else if(action==='goods'){
  hint('Плоды попадут в сумку. Сначала проверь, хватит ли места.');
  rows(Object.values(PROVISIONS),'Купить');
 }else if(action==='ticket'){
  const show=showAt(api.time),pass=s.tickets[api.role],paid=pass?.id===id&&pass.slot===show.slot;
  const card=e('article','rv-card',undefined,grid());
  e('h4','',show.name,card);e('p','',show.description,card);
  e('p','','До конца '+Math.ceil(show.until-api.time)+' с · далее «'+show.next+'»',card);
  buy(card,paid?'Занять место':'Купить билет · '+show.price+' ден.',show.id);
  hint('Один билет действует на весь показ. Для танцев подойди к сцене.');
 }else if(action==='seat'){
  const dance=key==='dance';
  hint(dance?'Покажи свои движения у сцены.':'Здесь есть место для двоих. Чтобы встать, начни движение.');
  buy(body,dance?'Танцевать':'Присесть',dance?'dance':'sit');
 }else if(action==='bathe'){
  hint(key==='steam'?'Присядь на мраморную скамью возле горячего источника.':
   key==='warm'?'Тёплый бассейн с золотой мозаикой.':'Холодная купель с голубой мозаикой.');
  buy(body,'Отдохнуть в термах',key);
 }
}
