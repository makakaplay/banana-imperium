import {fmt} from './layout.js';
import {mapUI} from './atlas.js';
import {optionsUI} from './ui-options.js';
import {VESSELS,MERCHANTS,FARMS,PRICES,RANKS,JOBS} from './economy-config.js';
const G={ordinary:'Обычные',choice:'Отборные',gold:'Золотые'};
const CONTAINER={bag:'Сумка',cargo:'Трюм',warehouse:'Склад джунглей',rome:'Склад Рима',farm:'Плантация',crate:'Ящик',basket:'Корзина'};
// Original illustrated lots. Static SVG is independent of renderer quality.
const palette={
 ordinary:['#fff0a0','#ecb64d','#b16b29'],choice:['#f3ed98','#adbe4d','#628037'],gold:['#fff7b1','#f5a928','#af5116']
};
function fruit(row,grade){
 const [light,mid,shade]=palette[grade];
 const ns='http://www.w3.org/2000/svg';
 function el(type,attrs,parent){
  const node=document.createElementNS(ns,type);
  for(const [k,v]of Object.entries(attrs))node.setAttribute(k,v);
  parent?.append(node);return node;
 }
 const mark=el('svg',{class:'fruit',viewBox:'0 0 74 66','aria-hidden':'true',focusable:'false'});
 const key='peel-'+grade;
 const grad=el('linearGradient',{id:key,x1:0,x2:0,y1:0,y2:1},el('defs',{},mark));
 [light,mid,shade].forEach((v,i)=>el('stop',{offset:[0,.54,1][i],'stop-color':v},grad));
 el('ellipse',{cx:39,cy:56,rx:25,ry:4,fill:'#794623',opacity:'.16'},mark);
 el('path',{d:'M11 16Q12 1 36 4Q26 19 11 16 M12 14Q23 3 19 0Q7 0 12 14',fill:'#456c47'},mark);
 for(const [angle,scale]of [[-29,.9],[-8,1],[9,.88]]){
  const bunch=el('g',{transform:'translate(13 17) rotate('+angle+') scale('+scale+')'},mark);
  el('path',{d:'M0 0L6 0 8 6C14 17 31 26 50 19L53 19C45 42 17 44 5 26Q1 19 2 9Z',fill:'url(#'+key+')',stroke:'#805222','stroke-width':1.2},bunch);
  el('path',{d:'M5 10Q19 37 47 23 M7 22Q20 42 41 31',fill:'none',stroke:light,'stroke-width':1.6,opacity:'.73'},bunch);
  el('path',{d:'M0 0H6L7 4H1Z M50 18L54 19 53 22 49 21Z',fill:'#60452d'},bunch);
 }
 if(grade==='gold')el('path',{d:'M54 2Q55 13 65 13Q55 14 54 24Q53 14 43 13Q53 13 54 2M67 2L68 6 72 7 68 8 67 12 66 8 62 7 66 6Z',fill:'#d4841f'},mark);
 row.prepend(mark);
}
const savedDate=stamp=>{
 const date=new Date(stamp);
 return stamp&&Number.isFinite(date.getTime())?date.toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'}):'Дата неизвестна';
};
function savedWorldsUI(b,k,api,data){
 const shelf=k.e('div','world-shelf',undefined,b);
 const notice=k.e('p','form-note','',shelf);notice.setAttribute('role','status');
 const refresh=()=>{
  // The host can reopen this sheet itself after saving. Never overwrite another dialog.
  if(!shelf.isConnected)return;
  shelf.remove();savedWorldsUI(b,k,api,{});
 };
 let working=false;
 async function run(fn,redraw=false){
  if(working)return;
  try{
   notice.textContent='';working=true;shelf.setAttribute('aria-busy','true');
   const ok=await fn();if(redraw&&ok!==false)refresh();
  }catch(err){
   notice.textContent=err?.message||'Мир не удалось открыть. Попробуй другую копию.';
   notice.scrollIntoView({block:'nearest'});
  }finally{working=false;shelf.removeAttribute('aria-busy');}
 }
 function nameField(parent,current,done,copy=false){
  const form=k.e('form','world-edit',undefined,parent);
  const input=k.e('input','',undefined,form);
  input.value=copy?'':current?.name??'';input.placeholder='Например, «Золотой берег»';
  input.setAttribute('aria-label',copy?'Название копии':'Название мира');input.autocomplete='off';input.maxLength=36;
  const submit=()=>{
   const value=input.value.trim();
   if(!value){input.focus();input.setCustomValidity('Дай миру имя.');input.reportValidity();return;}
   run(()=>copy?api.archiveWorld(value):current?api.renameWorld(current.id,value):api.newWorld(value),!!current);
  };
  input.oninput=()=>input.setCustomValidity('');
  form.onsubmit=event=>{event.preventDefault();submit();};
  k.button(copy?'В архив':current?'Сохранить имя':'Создать мир',submit,form,'gold-button');
  k.button('Отмена',()=>{form.remove();done();},form,'secondary');
  return input;
 }
 function download(world){
  return run(async()=>{
   const json=await api.exportWorld(world.id);
   if(!json)throw Error('Не удалось получить копию.');
   const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
   const a=k.e('a','',undefined,shelf);
   a.href=url;
   a.download='Banana-Imperium-'+world.name.replace(/[^\p{L}\p{N} -]/gu,'_')+'.json';
   a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  });
 }
 let worlds=[],recoveries=[];
 try{
  worlds=api.soloWorlds?.()??(api.hasSave?.()?[{id:'current',name:'Последний мир',savedAt:api.lastSavedAt?.()}]:[]);
  recoveries=api.saveRecoveries?.()??[];
 }catch(err){notice.textContent=err.message;}
 const current=worlds.find(x=>x.id==='current');
 const create=k.e('div','world-create',undefined,shelf);
 const controls=k.e('div','actions',undefined,create);
 function createForm(){
  controls.hidden=true;
  const input=nameField(create,null,()=>{controls.hidden=false;start.focus();});
  if(!data.creating)input.focus();
 }
 const start=api.newWorld&&k.button('Новый мир',createForm,controls,'gold-button');
 if(api.importFile){
  const file=k.e('input','',undefined,controls);file.hidden=true;file.type='file';file.accept='.json,.banana,application/json';
  file.onchange=()=>{
   const f=file.files?.[0];file.value='';
   if(f)run(()=>api.importFile(f),true);
  };
  k.button('Импортировать одиночный мир',()=>file.click(),controls,'secondary');
 }
 if(data.creating&&start)createForm();
 k.e('p','form-note',current?'При переходе в другой мир текущий останется в архиве. Скачай копию, чтобы перенести прогресс на другое устройство.':
 'Сохранения хранятся в этом браузере. Создай мир или перенеси одиночную игру из файла.',shelf);
 const card=(world,parent,recovery=false)=>{
  const latest=world.id==='current';
  const article=k.e('article','world-card'+(latest?' latest':''),undefined,parent);
  const intro=k.e('div','world-intro',undefined,article);
  k.icon(intro,recovery?'watch':latest?'new':'load');
  const label=k.e('div','',undefined,intro);
  k.e('strong','',world.name,label);
  const suffix=recovery?({'backup':'Автокопия','pre-import':'До импорта','pre-universe':'До обновления','pre-novarius':'До NOVARIUS'}[world.id]):world.info??(latest?'Текущий мир':'Архив');
  k.e('small','',[suffix,savedDate(world.savedAt),world.revision?'Запись №'+world.revision:''].filter(Boolean).join(' · '),label);
  const actions=k.e('div','actions',undefined,article);
  function confirmAction(btn,copy,verb,fn){
   actions.hidden=true;
   const box=k.e('div','world-confirm',undefined,article);
   k.e('p','',copy,box);
   const group=k.e('div','actions',undefined,box);
   k.button(verb,()=>run(fn,true),group);
   k.button('Отмена',()=>{box.remove();actions.hidden=false;btn.focus();},group,'secondary').focus();
  }
  if(recovery){
   const recover=k.button('Восстановить',()=>{
    if(!current)return run(()=>api.recoverWorld(world.id),true);
    confirmAction(recover,'Сделать эту копию текущей вместо «'+current.name+'»?','Восстановить мир',()=>api.recoverWorld(world.id));
   },actions,'secondary');
   return;
  }
  if(!world.damaged){
   k.button(latest?'Загрузить последнее':'Открыть',()=>run(()=>api.resumeWorld?api.resumeWorld(world.id):api.resume()),actions,latest?'gold-button':'');
   if(api.exportWorld)k.button('Скачать копию',()=>download(world),actions,'secondary');
   if(latest&&api.archiveWorld){
    const snapshot=k.button('Создать копию',()=>{
     actions.hidden=true;
     const input=nameField(article,world,()=>{actions.hidden=false;snapshot.focus();},true);
     input.focus();
    },actions,'secondary');
   }
   if(api.renameWorld){
    const rename=k.button('Переименовать',()=>{
     actions.hidden=true;
     const input=nameField(article,world,()=>{actions.hidden=false;rename.focus();});
     input.select();
    },actions,'secondary');
   }
  }
  if(!latest&&api.removeWorld){
   const remove=k.button('Удалить',()=>confirmAction(remove,'Удалить архивную копию «'+world.name+'»? Это нельзя отменить.','Удалить копию',()=>api.removeWorld(world.id)),actions,'secondary remove-world');
  }
 };
 if(current)card(current,shelf);
 if(recoveries.length&&api.recoverWorld){
  const backups=k.e('details','world-backups',undefined,shelf);
  k.e('summary','','Резервные копии · '+recoveries.length,backups);
  for(const world of recoveries)card(world,backups,true);
 }
 const archived=worlds.filter(x=>x.id!=='current');
 if(archived.length){
  k.e('h3','section-title','Архив · '+archived.length,shelf);
  for(const world of archived)card(world,shelf);
 }
}

export function renderPanel(id,b,k,api,data={}){
 b.dataset.panel=id;
 const ec=api.ec,s=ec?.state;
 const p=t=>k.e('p','',t,b);
 const h=t=>k.e('h3','section-title',t,b);
 const actions=()=>k.e('div','actions',undefined,b);
 const row=(title,desc,child)=>{const a=k.e('div','row',undefined,b),left=k.e('div','',undefined,a);k.e('strong','',title,left);if(desc)k.e('small','',desc,left);const right=k.e('div','',undefined,a);child?.(right);return a;};
 const call=(label,fn,parent,cl)=>k.button(label,()=>api.apply(fn()),parent,cl);
 const progress=(label,n,total)=>{
  const meter=k.e('div','gauge','',b);meter.setAttribute('role','meter');
  meter.setAttribute('aria-label',label);meter.setAttribute('aria-valuemin','0');
  meter.setAttribute('aria-valuemax',String(total));meter.setAttribute('aria-valuenow',String(n));
  k.e('div','',undefined,meter).style.width=Math.min(100,n/Math.max(1,total)*100)+'%';
 };
 const ledger=(pairs)=>{
  const list=k.e('dl','ledger',undefined,b);
  for(const [name,value] of pairs){
   const el=k.e('div','',undefined,list);k.e('dt','',name,el);k.e('dd','',value,el);
  }
  return list;
 };
 if(id==='duo'){
  const name=api.companion?.name;
  if(!name){p('Напарник пока не подключился.');return;}
  k.e('p','title-plate','ISLAND CREW · ВДВОЁМ',b);
  h('Рядом с '+name);
  p('Подойди вплотную. Для объятия или поцелуя достаточно одного нажатия.');
  const a=actions();
  k.button('Обняться',()=>api.doGesture('hug'),a,'gold-button');
  k.button('Поцеловаться',()=>api.doGesture('kiss'),a);
  k.button('Танцевать',()=>api.doGesture('dance'),a);
  k.button('Взяться за руки',()=>api.doGesture('hands'),a);
  return;
 }
 if(id==='settings'){optionsUI(b,k,api);return;}
 if(id==='about'){
  k.e('p','title-plate','NOVARIUS · 4.0.0',b);
  p('Первая гроздь бананов растёт у твоей хижины. Первый покупатель ждёт за океаном. Осталось найти лодку и уговорить Рим расплатиться денариями.');
  p('Banana Imperium — приключение в вымышленной античности. Пейзажи и модели созданы для игры.');
  p('Прогресс остаётся на этом устройстве. В режиме осмотра работают отдельные сохранения.');return;
 }
 if(id==='pause'){
  p(api.coopRole?'У напарника игра продолжается. Мир на двоих хранится отдельно от одиночного.':
    api.mode==='survey'?'Осмотр на паузе. Прогресс основной игры не изменится.':'Игра на паузе.');
  const saved=k.e('p','form-note',undefined,b);
  const when=()=>{
   const stamp=api.lastSavedAt?.();
   saved.textContent=stamp?'Последнее сохранение: '+savedDate(stamp):'';
  };
  when();
  const a=actions();
  k.button('Продолжить',()=>api.close(),a,'gold-button');
  const saveLabel=!api.coopRole?'Сохранить':api.coopRole==='host'?'Сохранить мир':api.cooperative?'Сохранить мою позицию':'Сохранить мой прогресс';
  k.button(saveLabel,async()=>{await api.save(true);when();},a);
  if(api.coopRole)k.button('Приглашение',()=>api.open('coop'),a);
  k.button('Настройки',()=>api.open('settings'),a,'secondary');
  h('Путешествие');
  const links=actions();links.classList.add('pause-links');
  k.button('NovaLink',()=>api.open('nova'),links,'secondary');
  for(const [key,name] of [['inventory','Инвентарь'],['map','Карта'],['journal','Журнал'],['adventure','Журнал исследователя'],['home','Наш дом'],
   ['together','Вместе'],['tycoon','Моя империя'],['living','События мира'],['roman','Римская империя'],['wardrobe','Гардероб']]){
   const btn=k.button(name,()=>api.open(key),links,'secondary');
   btn.prepend(k.icon(btn,key==='adventure'?'survey':key==='together'?'coop':key));
  }
  const foot=actions();
  if(api.recoverPosition)k.button('Я застрял',()=>api.recoverPosition(),foot,'secondary');
  k.button('Главное меню',()=>api.menu(),foot);
  return;
 }
 if(id==='load'){savedWorldsUI(b,k,api,data);return;}
 if(id==='map'){k.button('NOVARIUS · морской путь',()=>api.open('nova',{tab:'map'}),b,'secondary');mapUI(b,k,api,data);return;}
 if(id==='journal'){
  const explorer=actions();
  k.button('Журнал исследователя',()=>api.open('adventure'),explorer,'gold-button');
  const quests=api.questList(),acquired=quests.filter(q=>q.done).length;
  const entry=q=>{
   const el=row(q.title,q.detail);
   el.classList.add('entry',q.done?'done':q.current?'current':'next');
   const mark=k.e('span','entry-seal',q.done?'✓':q.current?'◆':'◇');
   mark.setAttribute('aria-label',q.done?'Выполнено':q.current?'Сейчас':'Впереди');el.prepend(mark);
  };
  h(api.rankName(s.rank));
  ledger([['Ранг',s.rank+' / '+(RANKS.length-1)],['Задания',acquired+' / '+quests.length],['Выручка',fmt(s.stats.earned)+' ден.']]);
  progress('Выполнено заданий',acquired,quests.length);
  for(const q of quests)entry(q);
  h('Достижения');for(const q of api.achievements())entry(q);return;
 }
 if(id==='inventory'){
  if(api.adventure)k.button('Мой транспорт',()=>api.open('dock',{garage:api.adventure.state.garage.active||s.vessel,type:'mine'}),actions(),'gold-button');
  if(api.cooperative)p('Рюкзак личный. Склады, трюм и казна общие.');
  if(api.reserve)k.button('Забрать прежние запасы',()=>api.apply(api.recover?.()),actions());
  p(`Занято ${fmt(ec.count('bag'))} из ${fmt(ec.capacity('bag'))}. Перед выходом в море сложи урожай в трюм.`);
  progress('Вместимость сумки',ec.count('bag'),ec.capacity('bag'));
  for(const [item,label]of Object.entries(G)){
   const lot=row(label,`${fmt(s.containers.bag[item])} шт.`,a=>{if(s.containers.bag[item])call('Выбросить 1',()=>ec.discard('bag',item,1),a,'secondary');});
   fruit(lot,item);
  }
  {const a=actions(),cost=ec.price('bag');const btn=call(cost===null?'Максимальная вместимость':'Расширить сумку · '+cost+' ден.',()=>ec.buy('bag'),a,'gold-button');btn.disabled=cost===null;}
  return;
 }
 if(id==='guide'){
  p('«Римляне клюнут на бананы, вот увидишь. Первая лодка за мой счёт. Только не забудь положить груз в трюм, а в Риме достать его обратно.»');
  const a=actions();k.button('Показать порт',()=>api.gotoMark('jungle'),a,'gold-button');return;
 }
 if(id==='dock'){
  const harbor=data.harbor==='rome'?'Римский порт':'Порт джунглей';
  if(!data.garage)h(harbor);
  if(api.coopRole==='guest'&&!api.cooperative){
   p('Судном и трюмом управляет ведущий. Сядь пассажиром, чтобы переправиться на другой берег.');
   if(api.boatNear())k.button('Сесть пассажиром',()=>api.board(),actions(),'gold-button');return;
  }
  if(data.garage&&api.adventure){
   // Garage previews use Three; title-menu dialogs must not load a renderer.
   const loading=p('Открываю салон…');
   import('./adventure-workshop.js').then(({workshop})=>{
    if(!loading.isConnected)return;
    loading.remove();workshop(b,k,api,data);
   },()=>{loading.textContent='Салон не загрузился. Закрой окно и попробуй снова.';});
   return;
  }
  if(api.cooperative)p('Корабли и трюм общие. На борту нажми F, чтобы взять или отпустить штурвал.');
  ledger([['Сумка',ec.count('bag')+' / '+ec.capacity('bag')],['Трюм',ec.count('cargo')+' / '+ec.capacity('cargo')],['Казна',fmt(s.money)+' ден.']]);
  const a=actions();
  if(api.boatNear()){
   call('Сложить всё в трюм',()=>ec.moveAll('bag','cargo'),a);
   call('Переложить в сумку',()=>ec.moveAll('cargo','bag'),a);
   if(data.harbor==='rome')call('Разгрузить на склад Рима',()=>ec.moveAll('cargo','rome'),a);
   k.button('Взойти на борт',()=>api.board(),a,'gold-button');
  }else p('Активное судно сейчас не в этом порту.');
  if(api.adventure){
   const garage=actions();
   k.button('Стоянка и мастерская',()=>api.open('dock',{...data,garage:'bike'}),garage,'gold-button');
   k.button('Мой транспорт',()=>api.open('dock',{...data,garage:api.adventure.state.garage.active||s.vessel,type:'mine'}),garage);
  }
  h('Флот');for(const [key,v]of Object.entries(VESSELS)){
   const owned=s.ships.includes(key);
   const custom=api.adventure?.state?.garage?.fleet?.[key];
   const hull=row(custom?.name?v.name+' · «'+custom.name+'»':v.name,`До ${v.capacity} плодов · ${Math.round(v.speed*(custom?.speed?1.1:1)*10)/10} м/с${owned?' · в собственности':key==='fishing'?' · доступна взаймы':''}`,a=>{
    if(api.adventure)k.button('Осмотр',()=>api.open('dock',{...data,garage:key}),a);
    if(owned||key==='fishing')call(s.vessel===key?'Активно':'Выбрать',()=>api.canChangeShip()?ec.selectShip(key):{ok:false,message:'Подойди к пустому судну у причала.'},a);
    if(!owned)call(`${fmt(v.cost)} ден.`,()=>api.canChangeShip()?ec.buy(key):{ok:false,message:'Купить и выбрать корабль можно у пустого судна.'},a);
   });
   if(key===s.vessel)hull.classList.add('assigned');
  }return;
 }
 if(id==='warehouse'){
  const store=data.store??'warehouse';
  p(`${CONTAINER[store]}: ${ec.count(store)} / ${ec.capacity(store)}.`);
  progress('Вместимость склада',ec.count(store),ec.capacity(store));
  const a=actions();call('Сумка → склад',()=>ec.moveAll('bag',store),a);call('Склад → сумка',()=>ec.moveAll(store,'bag'),a);call('Увеличить склад',()=>ec.buy('warehouse'),a);
  for(const [g,l]of Object.entries(G))fruit(row(l,`${s.containers[store][g]} шт.`),g);
  if(store==='warehouse'){
   h('Тара у склада');
   for(const id of ['basket','crate'])row(CONTAINER[id],`${ec.count(id)} / ${ec.capacity(id)}`,a=>{call('Убрать в тару',()=>ec.moveAll('bag',id),a);call('Взять в сумку',()=>ec.moveAll(id,'bag'),a);});
  }
  return;
 }
 if(id==='merchant'){
  const mid=data.merchant??'market', merchant=MERCHANTS[mid];
  h(data.name??merchant?.name??'Покупатель');
  const from=data.from??'bag',quote=ec.quote(mid,'ordinary',undefined,from);
  ledger([['Спрос',fmt(quote.demand)+' шт.'],['Бюджет покупателя',fmt(quote.budget)+' ден.'],[CONTAINER[from],fmt(ec.count(from))+' шт.']]);
  p('Чем больше партия, тем ниже цена следующих плодов. Спрос постепенно восстанавливается.');
  for(const [g,l]of Object.entries(G)){
   const q=ec.quote(mid,g,undefined,from);
   const max=q.amount??q.quantity??q.max??0;
   const lot=row(l,`${s.containers[from][g]} шт. · ${fmt(q.price??0)} ден./шт.`+(max?' · партия '+fmt(max)+' шт.':''),a=>{
    call('Продать 1',()=>ec.sell(mid,g,1,from),a);
    call(`Продать партию${max>0?' · '+fmt(q.total??0)+' ден.':''}`,()=>ec.sell(mid,g,undefined,from),a,'gold-button');
   });
   fruit(lot,g);
  }
  if(mid!=='court'&&data.from!=='rome'&&ec.count('rome')>0){const a=actions();k.button('Торговать со склада Рима',()=>api.open('merchant',{...data,from:'rome'}),a);}return;
 }
 if(id==='farm'){
  if(api.cooperative)p('Общее хозяйство: оба могут покупать землю, нанимать работников и запускать рейсы.');
  const f=s.farm;
  if(f.level){
   h(FARMS[f.level].name+' · '+f.level+' из '+(FARMS.length-1));
   ledger([['Созрело',fmt(f.available)+' шт.'],['Работники',s.workers.length+' / '+FARMS[f.level].staff],['Склад',ec.count('farm')+' / '+ec.capacity('farm')]]);
   if(f.planted)progress('Созревание',Math.round(ec.farmProgress()*100),100);
  }else p('На этой земле можно посадить свою первую банановую плантацию.');
  const a=actions();call(f.level?'Улучшить участок · '+(ec.price('land')??'максимум'):'Купить участок · '+(ec.price('land')??0)+' ден.',()=>ec.buy('land'),a,'gold-button');
  if(f.level){call('Посадить',()=>ec.plant(),a);call('Собрать в сумку',()=>ec.collect('bag'),a);call('Собрать на склад',()=>ec.collect('farm'),a);call('Со склада в сумку',()=>ec.moveAll('farm','bag'),a);}
  h('Работники');p('Наём: '+PRICES.hire+' ден. Зарплата за работу: сборщик '+JOBS.farmer.wage+', грузчик '+JOBS.porter.wage+', моряк '+JOBS.sailor.wage+' ден.');const workers=actions(); for(const [role,label] of [['farmer','Сборщик'],['porter','Грузчик'],['sailor','Моряк']])call('Нанять: '+label,()=>ec.hire(role),workers);
  for(const [index,w] of s.workers.entries())row('Работник '+(index+1),JOBS[w.role]?.name,r=>{for(const [role,label] of [['farmer','Поле'],['porter','Склад'],['sailor','Судно']])call(label,()=>ec.assignWorker(w.id,role),r).setAttribute('aria-pressed',String(w.role===role));});
  h('Торговый маршрут');p(s.route?`Рейс: ${({waiting:'ожидание',loading:'погрузка',out:'в пути в Рим',selling:'продажа',back:'возвращение'})[s.route.phase]??s.route.phase}. ${s.route.reason??''}`:'Посади урожай, найми работника и купи судно. После этого можно запустить регулярные рейсы.');
  const r=actions(); if(s.route)call('Остановить маршрут',()=>ec.stopRoute(),r);else for(const v of s.ships)call('Назначить: '+VESSELS[v]?.name,()=>ec.assignRoute('market',v),r);return;
 }
 if(id==='palace'){
  p('«Двор уважает тех, кто доставляет товар регулярно. Докажи, что ты способен вести хозяйство, и получишь доступ к казне.»');
  const a=actions();k.button('Предложить товар двору',()=>api.open('merchant',{merchant:'court'}),a,'gold-button');return;
 }
}
