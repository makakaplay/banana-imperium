import {localeTag,t,tr} from './i18n.js';
import './tycoon-panel.css';
import {GOODS, CROPS, RECIPES, SITES, RANKS, ORDERS, LOGOS, SUPPLIES, TOURISM, servicesAt, atSite, capacity, freeStorage, upgradeCost, shelfCapacity, rentCost, LEASE_SECONDS, total} from './tycoon-catalog.js';
import {marketQuote, bulkPrice, contractOffers, batchInfo, serviceQuote} from './tycoon-core.js';
import {plotCount, plotYield, growthRate, EQUIPMENT, equipmentPrice, fertilityPrice, JOBS, jobsFor, trainingPrice, fleetOptions, loadOptions, routeQuote, routeSlots, routePosition} from './tycoon-logistics.js';
import {tabOf,toolChoices,workOrder} from './tycoon-fixtures.js';
import {glyph,coast,chart,floorplan} from './tycoon-engraving.js';

const tabs={overview:'Обзор',finance:'Финансы',farms:'Плантации',production:'Производство',shops:'Магазины',staff:'Сотрудники',storage:'Склады',logistics:'Логистика',contracts:'Контракты',growth:'Развитие'};
const labels={jungle:'Джунгли',rome:'Рим',capua:'Капуя',pompei:'Помпеи',ostia:'Остия',island:'Изумрудная лагуна'};
const defs=Object.values(SITES),goods=Object.values(GOODS);
const n=v=>Math.round(v||0).toLocaleString(localeTag());
const money=v=>tr('{0} д.',n(v));
const signed=v=>(v>0?'+':'')+money(v);
const time=t=>Math.floor(Math.max(0,t)/60)+':'+String(Math.ceil(Math.max(0,t))%60).padStart(2,'0');
const lot=items=>Object.entries(items||{}).filter(([,v])=>v).map(([id,q])=>GOODS[id].name+' × '+n(q)).join(' · ');
const net=org=>org.income-org.expenses;
const dist=(a,b)=>Math.round(Math.hypot(a.x-b.x,a.z-b.z));
const badge=v=>['','I','II','III'][v]||'';
const native=(v,p)=>Object.hasOwn(v,p);
const typeOf=id=>SITES[id].type;
const reasons=['','Собирать плоды в джунглях.','Основать компанию или внести первый взнос.','Приобрести ферму.','Открыть магазин или нанять работника.','Выпустить первую партию продукции.','Продать 30 товаров, наладить выпуск и выполнить контракт.','Открыть две точки и продать 60 товаров.','Два цеха, три сотрудника и 100 выпущенных товаров.','Торговать в Риме и джунглях, продать 150 товаров, выпустить 60 и открыть маршрут.','Торговать на двух материках, открыть два цеха, два магазина и два маршрута. Продать 500, произвести 250, выполнить 7 контрактов.'];

// Only the host reducer changes business data. This panel retains form drafts
// while an acknowledgement arrives or another player edits a different branch.
export function renderTycoonPanel(parent,k,api,data={}){
 parent.dataset.panel='tycoon';
 const body=k.e('div','ty-desk',undefined,parent);
 let tab=native(tabs,data.tab)?data.tab:'overview',siteId=native(SITES,data.site)?data.site:'';
 let scope=api.scope||'shared',draft=Object.create(null),live=[],last='',pending=null,busy=false;
 const read=()=>api.state.orgs[scope];
 const context=()=>({...api.ctx,orgs:Object.values(api.state.orgs)});
 const row=(p,c='ty-row')=>k.e('div',c,undefined,p);
 const title=(p,t)=>k.e('h3','ty-title',t,p);
 const kicker=(p,t)=>k.e('small','ty-kicker',t,p);
 const note=(p,t,cl='')=>k.e('p','ty-note '+cl,t,p);
 const actions=p=>row(p,'ty-actions');
 const grid=p=>row(p,'ty-grid');
 const card=(p,cl='')=>row(p,'ty-card '+cl);
 const btn=(p,label,fn,cl='',disabled=false)=>{
  const b=k.button(label,fn,p,cl);
  b.disabled=disabled;
  return b;
 };
 const stat=(p,label,value,cl='')=>{
  const c=row(p,'ty-stat '+cl);k.e('small','',label,c);return k.e('strong','',value,c);
 };
 const stamp=(node,readValue)=>{
  const refresh=()=>{const v=String(readValue(read()));if(node.textContent!==v)node.textContent=v;};
  live.push(refresh);refresh();return node;
 };
 const meter=(p,label,fn)=>{
  const m=k.e('progress','',undefined,p);m.setAttribute('aria-label',label);
  const refresh=()=>{m.value=Math.min(1,Math.max(0,fn(read())||0));};live.push(refresh);refresh();return m;
 };
 function change(to,id=''){
  tab=to;siteId=id;pending=null;paint(true);
 }
 const go=(p,name,to,id='',cl='secondary')=>btn(p,name,()=>change(to,id),cl);
 const mark=(p,s)=>{const b=btn(p,dist(api.position,s)+' м',()=>api.target({x:s.x,z:s.z,name:s.name,id:'business:'+s.id}),'secondary ty-pin');glyph(b,'pin');b.title=tr('Поставить метку · {0}',t(s.name));return b;};
 const pick=(p,key,label,options,initial,onChange=null)=>{
  const l=k.e('label','ty-input',undefined,p);k.e('span','',label,l);
  const input=k.e('select','',undefined,l);input.dataset.field=key;
  for(const [id,t] of options){const o=k.e('option','',t,input);o.value=String(id);}
  const desired=draft[key]??initial;
  if(options.some(([id])=>String(id)===String(desired)))input.value=String(desired);
  draft[key]=input.value;
  input.onchange=()=>{draft[key]=input.value;onChange?.(input.value);paint(false);};
  return input;
 };
 function field(p,key,label,initial,max=100000000,type='number'){
  const wrap=k.e('label','ty-input',undefined,p);k.e('span','',label,wrap);
  const a=k.e('input','',undefined,wrap);a.dataset.field=key;a.type=type;
  if(type==='number'){a.inputMode='numeric';a.min=1;a.max=max;a.step=1;}
  if(type==='text'){a.maxLength=max;a.autocomplete='off';}
  a.value=draft[key]??initial;a.oninput=()=>{draft[key]=a.value;};
  return a;
 }
 function execute(op,args){
  if(busy||api.ready===false)return;
  pending=null;
  const r=api.run(op,[scope,...args]);
  if(r?.ok||r?.queued){
   api.cue?.('click');
   if(r.queued){busy=true;setTimeout(()=>{busy=false;},330);}
   if(['fund','withdraw','split'].includes(op))delete draft.transfer;
   if(op==='brand'&&tab==='overview')draft.registered=true;
  }
  paint(false);
 }
 function act(p,text,op,args,cl='',disabled=false){
  const button=btn(p,text,()=>execute(op,typeof args==='function'?args():args),cl,disabled);
  button.dataset.op=op;
  if(typeof args!=='function')button.dataset.subject=String(args[0]??'');
  return button;
 }
 function brand(p,o){
  const box=card(p,'ty-brand');
  title(box,o.created?'Фирменный знак':'Как назовём компанию?');
  const controls=row(box,'ty-fields');
  const name=field(controls,'name','Вывеска',o.name,25,'text');
  const logo=pick(controls,'logo','Знак',LOGOS.map(x=>[x,x]),o.logo);
  const color=field(controls,'brandColor','Цвет',o.color,7,'color');
  const a=actions(box);
  act(a,o.created?'Сохранить оформление':'Создать компанию','brand',()=>[name.value.trim(),color.value,logo.value],'gold-button');
  const sample=k.e('span','ty-sample','',a);
  const sampleChange=()=>{sample.style.backgroundColor=color.value;sample.textContent=logo.value+' '+name.value;};
  name.addEventListener('input',sampleChange);color.addEventListener('input',sampleChange);sampleChange();
 }
 function funds(p,o){
  const box=card(p);
  title(box,'Перевод средств');
  const pockets=row(box,'ty-facts');
  stat(pockets,'Общий кошелёк',money(api.wallet));stat(pockets,'Личные деньги',money(api.personal));stat(pockets,'У компании',money(o.cash));
  const controls=row(box,'ty-fields');
  const src=pick(controls,'source','Кошелёк',[['wallet','Общий'],['personal','Личный']],scope==='shared'?'wallet':'personal');
  const amount=field(controls,'transfer','Сумма, д.',Math.min(200,src.value==='wallet'?api.wallet:api.personal)||100);
  amount.addEventListener('input',()=>{pending=null;confirm.hidden=true;});
  const a=actions(box);
  function stage(op){
   const sum=Number(amount.value);
   if(!Number.isSafeInteger(sum)||sum<1||op==='split'&&sum%2){api.notify(op==='split'?'Укажи чётную сумму.':'Укажи целую сумму.');return;}
   const who=src.value==='wallet'?'Общий кошелёк':'Личный кошелёк';
   const flow=op==='split'?'На два личных счёта по '+money(sum/2):op==='fund'?who+' → '+o.name:o.name+' → '+who;
   pending={op,args:op==='split'?[sum]:[src.value,sum],text:flow+' · '+money(sum)};
   confirmation();
  }
  btn(a,'Внести',()=>stage('fund'),'gold-button');
  btn(a,'Вывести',()=>stage('withdraw'),'secondary');
  if(scope==='shared'&&api.cooperative)btn(a,'Разделить поровну',()=>stage('split'),'secondary');
  const confirm=row(box,'ty-confirm');
  function confirmation(){
   confirm.replaceChildren();confirm.hidden=!pending;if(!pending)return;
   note(confirm,pending.text);
   const p=pending,ar=actions(confirm);
   act(ar,'Подтвердить',p.op,p.args,'gold-button');
   btn(ar,'Отмена',()=>{pending=null;confirmation();},'secondary');
  }
  confirmation();
 }
 function header(o){
  const banner=row(body,'ty-band');coast(banner);
  const left=row(banner,'ty-crest');
  kicker(left,'Banana Tycoon  /  '+t(scope==='shared'?'Общее дело':'Личное дело'));
  const orgTitle=title(left,o.logo+'  '+(o.name==='Банановая гильдия'?t(o.name):o.name));
  orgTitle.dataset.noI18n='';
  note(left,tr('Уровень {0} · {1} / Репутация {2}',o.level,t(RANKS[o.level]),o.rep));
  const score=row(banner,'ty-metrics');
  stamp(stat(score,'Капитал',''),v=>money(v.cash));
  stamp(stat(score,'Прибыль',''),v=>signed(net(v)));
  const top=row(body,'ty-top'),owner=row(top,'ty-switch');
  for(const [id,name] of [['shared','Общая'],[api.role,'Личная']]){
   const b=btn(owner,name,()=>{if(scope===id)return;api.setScope(id);scope=api.scope;draft=Object.create(null);change('overview');});
   b.setAttribute('aria-pressed',String(scope===id));
  }
  const link=go(top,'Перевести средства','finance');link.classList.add('ty-fund');
  const nav=k.e('nav','ty-tabs',undefined,body);nav.setAttribute('aria-label','Разделы компании');
  for(const [id,label] of Object.entries(tabs)){
   const button=btn(nav,label,()=>change(id,siteId));button.dataset.tab=id;
   button.setAttribute('aria-pressed',String(tab===id));glyph(button,id);
  }
  if(api.ready===false)note(body,'Получаем данные от ведущего. Действия станут доступны после синхронизации.','ty-warn');
 }
 function hints(p,o){
  if(!o.hints)return;
  const legacy=api.ctx?.wallet?.stats||{},own=Object.keys(o.sites);
  const route=[
   [legacy.harvested||o.created,'Собери дикую гроздь у деревни и продай её в Риме.','finance'],
   [legacy.sold||o.cash||own.length,'Для старта продай партию бананов торговцу в порту или на рынке.','finance'],
   [own.length||o.cash>=SITES.farm.price+CROPS.banana.seed,'Переведи '+money(SITES.farm.price+CROPS.banana.seed)+' в компанию. Этого хватит на участок и первый посев.','finance'],
   [own.some(id=>typeOf(id)==='farm'),'Купи Банановую долину и поставь метку на участок.','farms'],
   [o.harvested||o.staff.length,'У грядки нажимай E: подготовь землю, посади, полей и собери урожай.','farms'],
   [o.staff.length,'Найми фермера для полива или сборщика, чтобы собирать спелые плоды.','staff'],
   [own.some(id=>o.sites[id].open||o.sites[id].salesCount),'Открой лавку. Перенеси партию к витрине и обслужи первого покупателя.','shops'],
   [own.some(id=>o.sites[id].produced),'Передай 4 банана в мастерскую и запусти пресс для двух бутылок сока.','production'],
   [o.routes.length||o.completedTrips,'Найми водителя и создай первую линию между предприятиями.','logistics']
  ];
  const i=route.findIndex(r=>!r[0]);if(i<0)return;
  const b=row(p,'ty-tip'),text=row(b,'ty-copy');kicker(text,tr('Первые шаги · {0} / {1}',i+1,route.length));
  note(text,route[i][1]);const a=actions(b);
  go(a,tabs[route[i][2]],route[i][2],'','gold-button');act(a,'Скрыть','hints',[false],'secondary');
 }
 function overview(o){
  if(!o.created)brand(body,o);
  hints(body,o);
  const facts=row(body,'ty-facts');
  stat(facts,'Предприятий',Object.keys(o.sites).length);stat(facts,'Сотрудников',o.staff.length);
  stat(facts,'Рейсов в пути',o.routes.filter(r=>r.phase==='transit').length);stat(facts,'В работе',tr('{0} партий',Object.values(o.sites).filter(s=>s.job).length));
  const owned=Object.keys(o.sites);
  title(body,owned.length?'Твои предприятия':'Первый филиал');
  const group=grid(body);
  for(const id of owned.length?owned:['farm','shop','factory']){
   const s=SITES[id],site=o.sites[id],c=card(group,'ty-site');
   const a=row(c);kicker(a,labels[s.city??s.region]);mark(a,s);
   title(c,site?.name||s.name);
   if(!site){
    note(c,s.type==='shop'?tr('Покупка {0} или {1} за 5 минут',money(s.price),money(rentCost(id))):tr('Покупка {0}',money(s.price)));
   }else{
    note(c,'На складе '+total(site.stock)+' · Прибыль '+signed(net(site)));
    const issue=site.rented&&!site.lease?'Аренда истекла':!freeStorage(o,id)?'Склад заполнен':
     site.customer?'Покупатель у кассы':site.job?'Выпускаем: '+GOODS[site.job.good].name:
     site.auto?batchInfo(o,id,site.auto,true).message:s.type==='shop'&&!site.open?'Магазин закрыт':s.type==='shop'&&!total(site.shelf)?'Пустая витрина':
     site.plots?.some(p=>p?.crop&&!p.watered)?'Нужен полив':site.plots?.some(p=>p?.crop&&p.elapsed>=CROPS[p.crop].time)?'Пора собирать урожай':'';
    if(issue)note(c,issue,'ty-warn');
   }
   const x=actions(c);go(x,tabs[tabOf(s)],tabOf(s),id,'');if(site&&tabOf(s)!=='storage')go(x,'Склад','storage',id);
  }
  if(o.loads?.[api.role]?.good){
   const l=o.loads[api.role];const b=row(body,'ty-tip');note(b,'Груз с тобой: '+GOODS[l.good].name+' × '+l.amount);go(b,'Выгрузить','storage');
  }
  if(o.staff.some(w=>!w.paid))go(body,'Сотрудники в ожидании','staff');
 }
 function finance(o){
  const group=grid(body);funds(group,o);
  const c=card(group);title(c,'Операционный результат');
  const facts=row(c,'ty-facts');
  stat(facts,'Доходы',money(o.income),'ty-green');stat(facts,'Расходы',money(o.expenses),'ty-red');
  stat(facts,'Имущество',money(o.assets));stat(facts,'Прибыль',signed(net(o)));
  const g=row(c,'ty-plotted');chart(g,o.ledger);
  note(g,'Последние операции: поступления сверху, расходы снизу. Взносы и капиталовложения отдельно.');
  const d=row(body,'ty-facts');
  for(const [id,t] of Object.entries({production:'Производство',wages:'Зарплаты',transport:'Перевозки',farm:'Семена',rent:'Аренда',hire:'Найм',training:'Обучение'}))stat(d,t,money(o.stats[id]));
  title(body,'История операций');
  if(!o.ledger.length)note(body,'Здесь появятся операции компании.');
  const l=card(body);
  for(const entry of o.ledger){
   const a=row(l,'ty-entry');kicker(a,time(entry.time));k.e('span','',entry.text,a);
   k.e('strong',entry.amount>0?'ty-green':'ty-red',signed(entry.amount),a);
  }
 }

 function selector(o,type){
  let list=defs.filter(d=>!type||d.type===type);
  if(!list.some(s=>s.id===siteId))siteId=(list.find(s=>atSite(api.position,s.id))||list.find(s=>o.sites[s.id])||list[0]).id;
  const s=SITES[siteId],id=s.id,site=o.sites[id],near=atSite(api.position,id),local=toolChoices(api,id);
  const a=row(body,'ty-sites');
  for(const entry of list){
   const b=btn(a,entry.name,()=>change(tab,entry.id));
   b.dataset.site=entry.id;b.setAttribute('aria-pressed',String(id===entry.id));
   k.e('small','',labels[entry.city??entry.region]+' · '+(o.sites[entry.id]?badge(o.sites[entry.id].level):money(entry.price)),b);
  }
  const header=row(body,'ty-tip'),desc=row(header,'ty-copy');kicker(desc,labels[s.city??s.region]+' / '+(site?(site.rented?'Аренда':'Уровень '+badge(site.level)):'Свободно'));
  title(desc,site?.name||s.name);
  const h=actions(header);
  if(!site||site.rented){
   act(h,(site?'Выкупить':'Купить')+' · '+money(s.price),'buy',[id],'gold-button');
   if(rentCost(id)&&!site?.lease)act(h,'Аренда · '+money(rentCost(id)),'rent',[id]);
   if(s.type==='shop'){
    if(site?.lease)stamp(note(desc,''),v=>'Оплачено ещё '+time(v.sites[id]?.lease||0)+'. Без автопродления.');
    else note(desc,'Аренда на '+LEASE_SECONDS/60+' минут, без автоматического списания.');
   }
   if((rentCost(id)||s.price)>o.cash)go(h,'Внести средства','finance');
  }
  if(site){
   const cap=capacity(o,id);
   note(desc,'Свободно '+freeStorage(o,id)+' из '+cap+' · Прибыль '+signed(net(site)));
   if(upgradeCost(o,id)&&!site.rented)act(h,'Уровень '+badge(site.level+1)+' · '+money(upgradeCost(o,id)),'upgrade',[id],'secondary');
   if(tab!=='staff')go(h,'Нанять','staff',id);
   if(tab!=='storage')go(h,'Склад','storage',id);
   if(tab==='storage'&&tabOf(s)!=='storage')go(h,tabs[tabOf(s)],tabOf(s),id);
  }
  mark(h,s);
  if(!site){
   if(servicesAt(id).length)note(body,'Туристические услуги: '+servicesAt(id).map(v=>v.name).join(' · ')+'.');
   const localGoods=Object.values(SUPPLIES).filter(g=>g.site===id);
   if(localGoods.length)note(body,'Местный поставщик на складе: '+localGoods.map(g=>g.name).join(' · ')+'.');
   note(body,({farm:'2 грядки, '+Object.keys(CROPS).length+' культур. Подготовь землю, посади саженцы и полей. После созревания подходи к грядкам для сбора.',factory:'Перерабатывай сырьё и упаковывай продукцию. Можно работать вручную или назначить технолога.',shop:'Выбери место для витрины, выстави товары и открой магазин. Обслуживай покупателей сам или найми кассира.',warehouse:'Распределительный склад увеличивает лимит торговых линий.',port:'Погрузка и выгрузка с борта корабля, дополнительные линии и выгодный опт.'})[s.type]+' Вместимость: '+s.capacity+'.');
   return null;
  }
  if(!near)note(body,'Ручная работа доступна на месте. Нажми на расстояние, чтобы поставить метку.','ty-warn');
  return {s,id,site,near,local};
 }
 function equipment(o,id){
  const gear=card(body);title(gear,'Оборудование');
  for(const v of Object.values(EQUIPMENT).filter(item=>item.type===typeOf(id))){
   const price=equipmentPrice(o,id,v.id),a=row(gear,'ty-line'),d=row(a,'ty-copy');
   k.e('strong','',v.name+' '+badge(o.sites[id].equipment?.[v.id]),d);note(d,v.description);
   if(price)act(a,money(price),'equipment',[id,v.id],'secondary');
  }
  if(fertilityPrice(o,id))act(actions(gear),'Плодородие +15% · '+money(fertilityPrice(o,id)),'fertilize',[id]);
 }
 function farms(o){
  const c=selector(o,'farm');if(!c)return;
  const {s,id,site,near,local}=c;
  const box=card(body),a=row(box,'ty-fields');
  const crop=pick(a,id+'crop','Саженцы для посадки',Object.values(CROPS).map(v=>[v.id,v.name+' · '+money(v.seed)]),local.crop,v=>{local.crop=v;}).value;
  stat(a,'Урожай с грядки',plotYield(o,id,crop)+' шт.');
  stat(a,'Время роста',Math.ceil(CROPS[crop].time/growthRate(o,id))+' с');
  stat(a,'Рынок',money(marketQuote(o,id,crop,api.ctx.livingMarket?.(id,crop)).price));
  note(box,'Выбери культуру здесь, затем у грядки нажимай E. Для повтора нужен фермер, для автоматической уборки — сборщик.');
  const group=grid(body);
  for(let i=0;i<plotCount(o,id);i++){
   const p=site.plots?.[i],item=CROPS[p?.crop],entry=card(group);
   kicker(entry,'Грядка '+(i+1));title(entry,item?.name||CROPS[p?.next]?.name||'Свободна');
   const point={action:'plot',index:i},order=workOrder(s,site,api,point,o);
   if(item){
    meter(entry,'Созревание',v=>(v.sites[id]?.plots?.[i]?.elapsed||0)/item.time);
    stamp(note(entry,''),v=>{
     const x=v.sites[id]?.plots?.[i];return !x?.watered?'Нужна вода':x.elapsed>=item.time?'Пора собирать':'До сбора: '+Math.ceil((item.time-x.elapsed)/growthRate(v,id))+' с';
    });
   }else if(p?.next)note(entry,'Ждём фермера или средств. Чтобы сеять вручную, отмени повтор.');
   const x=actions(entry);
   if(order.op)act(x,order.label,order.op,order.args,'gold-button',!near);
   if(item||p?.next)act(x,p.auto?'Отключить повтор':'Повторять посев','autoFarm',[id,i],'secondary');
  }
  equipment(o,id);
 }
 function production(o){
  const c=selector(o,'factory');if(!c)return;
  const {id,site,near,local}=c;
  const group=grid(body),entry=card(group),auto=card(group);
  const recipe=pick(entry,id+'recipe','Рецепт на прессе',Object.values(RECIPES).map(item=>[item.id,item.name]),local.recipe||'juice',value=>{local.recipe=value;}).value;
  local.recipe=recipe;
  const r=RECIPES[recipe],info=batchInfo(o,id,recipe),q=marketQuote(o,id,recipe,api.ctx.livingMarket?.(id,recipe));
  kicker(entry,'Сырьё → выпуск');title(entry,r.name+' × '+r.qty);
  for(const [key,count] of Object.entries(r.inputs)){
   const a=row(entry,'ty-entry'),amount=site.stock[key]||0;
   k.e('span','',GOODS[key].name,a);k.e('strong',amount<count?'ty-red':'ty-green',amount+' / '+count,a);
   if(SUPPLIES[key]&&amount<count){
    const source=SUPPLIES[key].site;
    go(actions(entry),'Закупить · '+SITES[source].name,'storage',source);
   }
  }
  note(entry,'Переработка: '+money(info.cost)+' · '+info.time+' с. Рынок: '+money(q.price)+' за шт.');
  if(!info.ok)note(entry,info.message,'ty-warn');
  act(actions(entry),'Запустить партию','produce',[id,recipe],'gold-button',!near||!info.ok);
  kicker(auto,'Упаковано · '+n(site.produced));title(auto,site.job?GOODS[site.job.good].name+' × '+site.job.qty:'Линия свободна');
  if(site.job){
   meter(auto,'Готовность партии',v=>1-(v.sites[id]?.job?.remaining||0)/site.job.duration);
   stamp(note(auto,''),v=>'До упаковки '+Math.ceil(v.sites[id]?.job?.remaining||0)+' с');
  }
  note(auto,site.auto?'Автовыпуск: '+GOODS[site.auto].name:'Для непрерывной работы назначь рецепт и найми технолога.');
  if(site.auto&&!site.job)note(auto,batchInfo(o,id,site.auto,true).message);
  const controls=actions(auto);
  if(site.auto!==recipe)act(controls,'Повторять: '+r.name,'auto',[id,recipe]);
  if(site.auto)act(controls,'Остановить повтор','auto',[id,''],'secondary');
  equipment(o,id);
 }
 function hospitality(o,id,site){
  const options=servicesAt(id);
  if(!options.length)return;
  const panel=card(body,'ty-site'),hdr=row(panel),p=row(hdr,'ty-copy'),controls=row(panel,'ty-fields');
  kicker(p,'Туризм · обслужено '+n(site.served||0)+' · занято '+(site.bookings?.length||0)+' из '+site.level);
  title(p,TOURISM[site.offer]?.name||'Обычная торговля');
  const current=site.offer||'';
  const key=pick(controls,id+'service','Формат заведения',[['','Лавка без брони'],...options.map(v=>[v.id,v.name])],current).value;
  const selected=TOURISM[key];
  const tariff=selected?field(controls,id+'tariff'+key,'Тариф · 0 = рынок',current===key?site.tariff||0:0,500):null;
  if(tariff)tariff.min=0;
  if(selected){
   const q=serviceQuote(o,id,key,api.ctx.livingMarket);
   note(panel,'На одного гостя: '+lot(selected.inputs)+'. Выставь всё на витрину. Место занято '+selected.duration+' с.');
   const preview=note(panel,'');
   const refresh=()=>{
    const price=+tariff.value||q.recommend;
    const valid=Number.isInteger(price)&&price>q.fee&&price<=500;
    const warning=!valid?'Тариф должен покрывать сбор.':price>q.recommend*1.29?'Слишком дорого: гости откажутся.':'После сбора: '+money(price-q.fee);
    preview.textContent='Рынок: '+money(q.recommend)+' · сбор: '+money(q.fee)+' '+warning;
    preview.classList.toggle('ty-warn',!valid||price>q.recommend*1.29);
   };
   refresh();tariff.addEventListener('input',refresh);
   if(q.wait||q.need)note(panel,q.reason,'ty-warn');
  }else note(panel,'В обычной лавке гости выбирают по одному товару. Выбери услугу, чтобы продавать целые наборы.');
  if(site.customer)note(panel,'Сначала обслужи гостя у кассы.','ty-warn');
  if(key||current)act(actions(panel),key?'Применить тариф':'Вернуть торговлю','offer',()=>[id,key,tariff?+tariff.value:0],'secondary',!!site.customer);
 }
 function shops(o){
  const c=selector(o,'shop');if(!c)return;
  const {id,site,near,local}=c;
  const checkout=card(body,'ty-service'),head=row(checkout),d=row(head,'ty-copy');
  kicker(d,'Касса · '+n(site.salesCount)+' продаж / '+n(site.visits)+' визитов');
  title(d,site.customer?'Гость: '+(TOURISM[site.customer.service]?.name||GOODS[site.customer.good].name):site.open?'Открыто':'Закрыто');
  if(site.customer)stamp(note(d,''),v=>'К оплате '+money(site.customer.price)+' · ждёт ещё '+Math.ceil(v.sites[id]?.customer?.left||0)+' с');
  else if(site.open)note(d,total(site.shelf)?'Чем ближе цены к рынку, тем чаще покупают.':'Витрина пуста. Выставь товар или найми продавца.');
  const a=actions(head);
  if(site.customer)act(a,'Принять '+money(site.customer.price),'serve',[id],'gold-button',!near);
  act(a,site.open?'Закрыть магазин':'Открыть магазин','open',[id,!site.open],site.open?'secondary':'gold-button',site.rented&&!site.lease);
  hospitality(o,id,site);
  const group=grid(body),display=card(group),layout=card(group);
  kicker(display,'Витрина · '+total(site.shelf)+' / '+shelfCapacity(site));
  note(display,lot(site.shelf)||'Пока ничего не выставлено.');
  const keys=[...new Set([...Object.keys(site.stock),...Object.keys(site.shelf),...Object.keys(site.prices)])];
  if(keys.length){
   const good=pick(display,id+'good','Товар для витрины',keys.map(k=>[k,GOODS[k].name]),local.good,v=>{local.good=v;}).value;
   local.good=good;
   const cnt=site.stock[good]||0,on=site.shelf[good]||0,left=shelfCapacity(site)-total(site.shelf);
   const fields=row(display,'ty-fields'),q=marketQuote(o,id,good,api.ctx.livingMarket?.(id,good));
   const qty=field(fields,id+'shelf'+good,'Штук',Math.min(cnt,left)||on||1,shelfCapacity(site));
   const price=field(fields,id+'price'+good,'Цена, д.',site.prices[good]||q.price,GOODS[good].price*3);
   note(display,'На складе '+cnt+' · на полке '+on+' · рынок '+money(q.price)+'. '+q.reason);
   const controls=actions(display);
   act(controls,'На полку','shelf',()=>[id,good,+qty.value],'gold-button',!near||!cnt||!left);
   act(controls,'На склад','unshelf',()=>[id,good,+qty.value],'secondary',!near||!on);
   act(controls,'Моя цена','price',()=>[id,good,+price.value]);
   if(site.prices[good])act(controls,'По рынку','price',[id,good,0],'secondary');
  }else go(actions(display),'Доставить товары','storage',id,'gold-button');
  const name=field(layout,id+'rename','Название на вывеске',site.name||o.name,25,'text');
  act(actions(layout),'Сменить вывеску','rename',()=>[id,name.value.trim()],'secondary');
  kicker(layout,'Витрина · вид сверху');
  const plans=row(layout,'ty-plans');
  for(const [i,t] of ['У стены','У входа','В центре'].entries()){
   const b=act(plans,t,'layout',[id,i]);floorplan(b,i);
   b.setAttribute('aria-pressed',String(i===site.layout));
  }
  note(layout,'Зелёный цвет — витрина. Справа касса, слева погрузка. Выбери план, чтобы переставить витрину.');
 }
 function storage(o){
  const c=selector(o,null);if(!c)return;
  const {s,id,site,near,local}=c,load=o.loads?.[api.role];
  const cells=row(body,'ty-facts');
  stat(cells,'На складе',total(site.stock));stat(cells,'На полках',total(site.shelf));stat(cells,'Зарезервировано',capacity(o,id)-freeStorage(o,id)-total(site.stock)-total(site.shelf));
  stat(cells,'Поступило',site.received||0);stat(cells,'Отгружено',site.dispatched||0);
  const source=Object.values(SUPPLIES).filter(item=>item.site===id);
  if(source.length){
   const partner=card(body,'ty-site');kicker(partner,'Местный поставщик · оплата при получении');
   const inputs=row(partner,'ty-fields');
   const resource=pick(inputs,id+'source','Материалы',source.map(s=>[s.id,s.name+' · '+money(s.cost)]),source[0].id).value;
   const amount=field(inputs,id+'order'+resource,'Штук',Math.min(4,freeStorage(o,id))||1,Math.min(60,freeStorage(o,id)));
   const total=note(partner,'');
   const confirm=act(actions(partner),'Принять на склад','procure',()=>[id,resource,+amount.value],'gold-button');
   const refresh=()=>{
    const units=+amount.value,cost=units*SUPPLIES[resource].cost;
    const valid=Number.isInteger(units)&&units>0&&units<=60;
    total.textContent=!valid?'Укажи от 1 до 60 штук.':'Партия · '+money(cost)+(units>freeStorage(o,id)?' · Нет места на складе.':cost>o.cash?' · Недостаточно средств.':'');
    confirm.disabled=!valid||!near||units>freeStorage(o,id)||cost>o.cash;
   };
   refresh();amount.addEventListener('input',refresh);
  }
  const group=grid(body);const carg=card(group);kicker(carg,'Погрузочная площадка');title(carg,load?.good?'Груз с тобой':'Передать партию');
  if(load?.good){
   note(carg,GOODS[load.good].name+' × '+load.amount+' · '+SITES[load.from].name);
   act(actions(carg),'Выгрузить здесь','unload',[id],'gold-button',!near);
  }else note(carg,'Вручную: подойди к ящику слева от входа и нажми E. Подгони своё авто, чтобы взять больше. Корабль можно загрузить у пакгауза.');
  const bag=api.ctx?.wallet?.containers?.bag||{};
  for(const [key,text] of [['ordinary','Обычные'],['choice','Отборные'],['gold','Золотые']]){
   const qty=Math.min(bag[key]||0,freeStorage(o,id));
   if(qty)act(actions(carg),text+' из сумки × '+qty,'import',[id,key,qty],'secondary',!near);
  }
  const ids=Object.keys(site.stock).filter(key=>site.stock[key]>0);
  const box=card(group);
  title(box,'Запасы · '+s.name);
  note(box,lot(site.stock)||'Здесь пока пусто. Привези товар с другого склада или принеси бананы из сумки.');
  if(ids.length){
   const good=pick(box,id+'good','Партия',ids.map(k=>[k,GOODS[k].name+' × '+site.stock[k]]),local.good,v=>{local.good=v;}).value;
   local.good=good;
   const choices=loadOptions(o,id,context());
   const vehicle=pick(box,id+'load','Перевозка',choices.map(v=>[v.id,v.name+' · до '+v.capacity]),'hand');
   const max=choices.find(v=>v.id===vehicle.value)?.capacity||10;
   const qty=field(box,id+'amount'+good+vehicle.value,'Размер партии',Math.min(max,site.stock[good]),site.stock[good]);
   const q=marketQuote(o,id,good,api.ctx.livingMarket?.(id,good));
   const quote=note(box,'');
   const show=()=>{quote.textContent='Опт: '+money(bulkPrice(read(),id,good,+qty.value,api.ctx.livingMarket?.(id,good)))+' за партию. '+q.reason;};
   qty.addEventListener('input',show);show();
   const a=actions(box);
   if(!load?.good)act(a,'Загрузить','load',()=>[id,good,+qty.value,vehicle.value],'gold-button',!near);
   act(a,'Продать оптом','sell',()=>[id,good,+qty.value],'secondary',!near);
  }
  go(actions(carg),'Настроить доставку','logistics',id);
 }

 function staff(o){
  const c=selector(o,null);if(!c)return;
  const {id}=c;
  const workers=o.staff.filter(w=>w.site===id);
  title(body,'Смена · '+workers.length+' чел.');
  if(!workers.length)note(body,'На этом предприятии ты работаешь вручную. Ниже можно собрать команду.');
  const group=grid(body);
  for(const w of workers){
   const b=card(group);kicker(b,JOBS[w.job].name+' · '+badge(w.skill));title(b,w.name);
   stamp(note(b,''),v=>{const a=v.staff.find(q=>q.id===w.id);return a?.paid?money(a.wage)+'/мин · оплачено '+Math.ceil(a.shift)+' с':'Ожидает работы или оплаты';});
   const posts=Object.keys(o.sites).filter(v=>jobsFor(v).includes(w.job)&&id!==v);
   const actions1=actions(b);
   if(trainingPrice(w))act(actions1,'Обучить · '+money(trainingPrice(w)),'train',[w.id]);
   act(actions1,'Уволить','fire',[w.id],'secondary');
   if(posts.length){
    const sel=pick(b,'staff'+w.id,'Другое место',posts.map(k=>[k,SITES[k].name]),posts[0]);
    act(actions(b),'Перевести','assign',()=>[w.id,sel.value],'secondary');
   }
  }
  title(body,'Найм');
  note(body,'Первая минута входит в сумму на кнопке. Следующая смена оплачивается, когда есть работа. Если средств нет, сотрудник ждёт.');
  const slots=grid(body);
  for(const name of jobsFor(id)){
   const job=JOBS[name],hired=workers.some(w=>w.job===name)&&!['driver','sailor'].includes(name);
   if(hired)continue;
   const b=card(slots);kicker(b,money(job.wage)+'/мин');title(b,job.name);note(b,job.description);
   act(actions(b),'Нанять · '+money(job.hire+job.wage),'hire',[id,name]);
  }
 }
 function logistics(o){
  const ctx=context(),fleet=fleetOptions(o,ctx),ids=Object.keys(o.sites);
  const routes=card(body);title(routes,'Линии · '+o.routes.length+' / '+routeSlots(o));
  for(const r of o.routes){
   const div=row(routes,'ty-line'),d=row(div,'ty-copy'),a=actions(div);
   kicker(d,(fleet.find(i=>i.id===r.vehicle)?.name||r.vehicle)+' · '+(o.staff.find(i=>i.id===r.driver)?.name||'экипаж')+' · '+r.trips+' рейсов');
   title(d,SITES[r.from].name+' → '+SITES[r.to].name);
   note(d,GOODS[r.good].name+' × '+r.amount+' · '+money(r.fee)+' за круг · пауза '+r.interval+' с');
   stamp(note(d,''),v=>{const z=v.routes.find(q=>q.id===r.id);return z?z.status+(z.remaining?' · '+Math.ceil(z.remaining)+' с':''):'';});
   if(!r.stopping){
    act(a,r.paused?'Возобновить':'На паузу','toggleRoute',[r.id]);
    act(a,'Снять линию','stopRoute',[r.id],'secondary');
   }
   if(routePosition(r))btn(a,'Найти груз',()=>{const p=routePosition(read().routes.find(q=>q.id===r.id));if(p)api.target({...p,id:'line-'+r.id,name:'Рейс №'+r.id});},'secondary');
  }
  if(!o.routes.length)note(routes,'Свяжи предприятие со складом или сразу с магазином. Транспорт не может работать на двух линиях одновременно.');
  if(ids.length<2){note(routes,'Сначала открой два предприятия.');go(actions(routes),'Выбрать помещения','storage');return;}
  const plan=card(body);title(plan,'Новый маршрут');
  const input=row(plan,'ty-fields');
  const from=pick(input,'from','Откуда',ids.map(id=>[id,SITES[id].name]),ids.includes(siteId)?siteId:ids[0],()=>{delete draft.to;delete draft.vehicle;}).value;
  const to=pick(input,'to','Куда',ids.filter(k=>k!==from).map(id=>[id,SITES[id].name]),ids.find(k=>k!==from),()=>{delete draft.vehicle;}).value;
  const sea=SITES[from].region!==SITES[to].region;
  const possible=fleet.filter(f=>f.sea===sea);
  const stock=o.sites[from].stock;
  const good=pick(input,'goods'+from,'Товар',goods.map(v=>[v.id,v.name+' · '+(stock[v.id]||0)]),Object.keys(stock)[0]||(typeOf(from)==='factory'?'juice':'banana')).value;
  const job=sea?'sailor':'driver',driver=o.staff.some(w=>w.job===job&&w.site===from&&!o.routes.some(r=>r.driver===w.id));
  if(!driver){
   note(plan,'В месте отправления нужен '+JOBS[job].name.toLowerCase()+'.','ty-warn');
   go(actions(plan),'Подобрать сотрудника','staff',from);
  }
  if(!possible.length){
   note(plan,sea?'Для межрегиональной линии купи судно в порту. Затем выбери другое активное судно.':'Для сухопутной линии купи транспорт в гараже. До покупки грузы можно переносить вручную.');
   return;
  }
  const car=pick(input,'vehicle','Транспорт',possible.map(v=>[v.id,v.name+(v.busy?' · занят':'')]),possible.find(v=>!v.busy)?.id||possible[0].id);
  const q=routeQuote(o,from,to,car.value,ctx);
  const amount=field(input,'batch'+good+car.value,'Партия, шт.',Math.min(q.maxBatch||4,sea?10:car.value==='bike'?4:12),q.maxBatch||1000);
  const interval=field(input,'interval','Пауза, с',15,600);interval.min=5;
  note(plan,q.message+' '+(q.maxBatch?'До '+q.maxBatch+' шт. за рейс.':''));
  if(q.job&&q.job!==job)note(plan,'Для этого направления нужен другой транспорт.');
  note(plan,'Отправка только полной партии. Пауза 5–600 с после возвращения. Мелкие рейсы не всегда окупаются: попробуй 4 банана на велосипеде или 10 бутылок сока на корабле.');
  act(actions(plan),'Открыть линию','route',()=>[from,to,good,car.value,+amount.value,+interval.value],'gold-button',!q.ok);
 }
 function contracts(o){
  title(body,'Заказы · выполнено '+o.deals);
  note(body,'Привези всю партию на указанный склад и передай её на месте. Срок идёт с принятия заказа. Новые предложения каждые 15 минут.');
  const group=grid(body);
  for(const job of contractOffers(o)){
   const box=card(group);kicker(box,job.client);title(box,job.name);
   note(box,lot(job.goods));note(box,SITES[job.site].name+' · '+money(job.reward)+' · +5 репутации');
   const a=actions(box);
   if(job.status==='available'){
    act(a,'Взять · '+time(job.seconds),'accept',[job.id],'gold-button');
    act(a,'Отклонить','decline',[job.id],'secondary');
   }else if(job.status==='accepted'){
    stamp(note(box,''),v=>'До срока '+time(job.deadline-v.time));
    const own=o.sites[job.site];
    if(!own)go(a,'Выбрать предприятие',tabOf(SITES[job.site]),job.site);
    else{
     const ready=Object.entries(job.goods).every(([i,q])=>(own.stock[i]||0)>=q);
     if(!ready)go(a,'Проверить склад','storage',job.site);
     act(a,'Передать заказ','deliver',[job.id],'gold-button',!atSite(api.position,job.site)||!ready);
    }
    mark(a,SITES[job.site]);
   }else note(box,({done:'Выполнен',expired:'Срок вышел',declined:'Передан конкуренту'})[job.status]);
  }
 }
 function growth(o){
  const g=grid(body);brand(g,o);
  const b=card(g);kicker(b,'Уровень '+o.level+' из 10');title(b,RANKS[o.level]);
  meter(b,'Уровень компании',v=>v.level/10);
  note(b,o.level<10?'Следующая цель · '+reasons[o.level+1]:'Все заказы открыты. Развитие компании продолжается.');
  note(b,'Общие и личные компании работают на разных сменах в тех же помещениях. Переключатель меняет видимый филиал, его полки и заказы.');
  act(actions(b),o.hints?'Скрыть обучение':'Вернуть обучение','hints',[!o.hints],'secondary');
  const path=card(body);
  for(const order of Object.values(ORDERS)){
   const a=row(path,'ty-line'),d=row(a,'ty-copy');kicker(d,(order.level<=o.level?'✓ ':'')+'Уровень '+order.level);
   title(d,RANKS[order.level]);note(d,reasons[order.level]);k.e('strong','',order.name,a);
  }
 }
 const pages={overview,finance,farms,production,shops,staff,storage,logistics,contracts,growth};
 const transient=new Set(['time','elapsed','next','remaining','shift','left','lease','pressure','status']);
 function signature(o){
  // No DOM churn for second-by-second job/crop clocks. Progress and figures
  // have tiny independent readers; repaint only on a visible state transition.
  const site=o?.sites?.[siteId];
  const base=[scope,api.ready,o?.created,o?.level,o?.name,o?.color,o?.logo,o?.rep,
   Object.keys(o?.sites||{}).map(k=>[k,o.sites[k].level])];
  if(o){
   if(['overview','finance','growth'].includes(tab))base.push(o.serial,api.wallet,api.personal,o.hints);
   if(['overview','staff','logistics','production','farms'].includes(tab))base.push(o.staff,o.routes?.map(r=>[r.id,r.phase,r.trips,r.paused,r.stopping]));
   if(['overview','farms','production','shops','storage'].includes(tab)){
    const list=tab==='overview'?Object.values(o.sites):[site];
    for(const s of list)if(s)base.push(s,s.lease>0,s.plots?.map(p=>p?.next||p?.crop&&p.elapsed>=CROPS[p.crop].time),s.auto&&o.cash>0);
    base.push(o.loads,api.ctx?.wallet?.containers?.bag);
   }
   if(tab==='contracts')base.push(o.serial,contractOffers(o).map(c=>[c.id,c.status]),o.sites);
   if(tab==='logistics')base.push(o.routes,o.sites[draft.from]?.stock,fleetOptions(o,context()).map(v=>[v.id,v.busy]));
  }
  return JSON.stringify(base,(key,val)=>transient.has(key)?undefined:val);
 }
 function paint(reset){
  const keep=parent.scrollTop,previous=document.activeElement,query='button,input,select';
  const cursor=body.contains(previous)?[...body.querySelectorAll(query)].indexOf(previous):-1;
  const rail=body.querySelector('.ty-tabs')?.scrollLeft||0,areas=body.querySelector('.ty-sites')?.scrollLeft||0;
  live=[];body.replaceChildren();
  const o=read();if(!o){note(body,'Получаем данные компании…');return;}
  header(o);if(api.ready!==false)pages[tab](o);
  const nav=body.querySelector('.ty-tabs'),sites=body.querySelector('.ty-sites');
  for(const [el,left] of [[nav,rail],[sites,areas]]){
   if(!el)continue;
   el.scrollLeft=left;
   const focus=el.querySelector('[aria-pressed=true]');
   if(reset&&focus&&el.scrollWidth>el.clientWidth)el.scrollLeft=focus.offsetLeft-el.offsetLeft-(el.clientWidth-focus.offsetWidth)/2;
  }
  parent.scrollTop=reset?0:keep;
  if(!reset&&cursor>=0)body.querySelectorAll(query)[cursor]?.focus({preventScroll:true});
  last=signature(o);
 }
 paint(true);
 let rev=api.revision,backoff=0;
 body.addEventListener('pointerdown',()=>{backoff=performance.now()+500;});
 const timer=setInterval(()=>{
  if(!body.isConnected||parent.closest('[hidden]')){clearInterval(timer);return;}
  if(api.revision===rev&&api.ready!==false)return;
  for(const fn of live)fn();
  if(performance.now()<backoff||body.contains(document.activeElement)&&document.activeElement.matches('input,select'))return;
  const stamp=signature(read());rev=api.revision;
  if(stamp!==last)paint(false);
 },340);
}
