import './together-panel.css';
import {DUO_GROUPS,DUO_LABELS} from './duo.js';
import {ACHIEVEMENTS,calendarToday,dayNo} from './together-home.js';
import {TOGETHER_KEYS,validTogetherKey,togetherKeyLabel} from './together-prefs.js';
const tabs={actions:'Взаимодействия',bond:'Отношения',dates:'Свидания',gifts:'Подарки',dance:'Танцы',goals:'Цели',games:'Игры',calendar:'Календарь',album:'Фотоальбом',history:'Наша история',chat:'Общение'};
const labels={social:'Дружеские жесты',affection:'Нежность',rest:'Отдых',dance:'Танцы'};
const status={partners:'Напарники',couple:'Пара',engaged:'Помолвлены',married:'Женаты'};
const bondTabs=new Set(['bond','dates','gifts']);
const focusMemory=new WeakMap();
const phrases=['Иди сюда','Подожди меня','Поехали домой','Пойдём гулять','Смотри, что я нашёл','Давай потанцуем','Я приготовил подарок','Нужна помощь'];
function append(k,parent,tag,cl,t){return k.e(tag,cl,t,parent);}
export function renderTogetherPanel(body,k,api,data={}){
 const token={};focusMemory.set(body,token);body.dataset.panel='together';
 const tab=Object.hasOwn(tabs,data.tab)?data.tab:'actions';
 const add=(parent,tag,cl,t)=>append(k,parent,tag,cl,t);
 const btn=(p,label,fn,style)=>k.button(label,fn,p,style);
 const head=add(body,'header','together-head');
 add(head,'div','together-eyebrow','BANANA IMPERIUM · TOGETHER FOREVER');
 add(head,'h3','',status[api.state.bond?.status]??'Напарники');
 add(head,'p','',api.connected?'Два игрока · одна история':api.coop?'Напарник пока не подключился':'Одиночный мир · совместные действия требуют напарника');
 const nav=add(body,'nav','together-nav');nav.setAttribute('aria-label','Разделы «Вместе»');
 for(const [id,title] of Object.entries(tabs)){
  const b=btn(nav,title,()=>api.open(id),id===tab?'gold-button':'');
  b.dataset.tfTab=id;b.setAttribute('aria-current',tab===id?'page':'false');
 }
 const box=add(body,'section','together-section');
 let last='',loading=false,renderer=null;
 function section(title){return add(box,'h3','together-title',title);}
 function note(t,p=box){return add(p,'p','together-note',t);}
 function cardGrid(){return add(box,'div','together-grid');}
 function setting(){
  const prefs=add(box,'details','together-preferences');
  const summary=add(prefs,'summary','', 'Управление и согласие');
  summary.dataset.tfExpander='prefs';prefs.open=!!data.settings;
  prefs.ontoggle=()=>data.settings=prefs.open;
  const row=add(prefs,'label','together-key');row.append(document.createTextNode('Клавиша меню '));
  const select=add(row,'select','');
  for(const [id,name] of Object.entries(TOGETHER_KEYS))if(validTogetherKey(id)){
   const op=add(select,'option','',name);op.value=id;op.selected=id===api.prefs.key;
  }
  select.onchange=()=>api.setPrefs('key',select.value);
  for(const kind of ['social','dance','rest']){
   const label=add(prefs,'label','together-auto');
   const checkbox=add(label,'input','');checkbox.type='checkbox';checkbox.checked=!!api.prefs.auto[kind];
   label.append(document.createTextNode('Автоприём: '+labels[kind].toLowerCase()));
   checkbox.onchange=()=>api.setPrefs(kind,checkbox.checked);
  }
  note('Согласие на нежность и перенос нельзя включить автоматически. Для сна оба подходят к одной кровати.',prefs);
 }
 function actions(dance=false){
  section(dance?'Танцы':'Что сделаем вместе?');
  if(api.incoming){
   const inv=api.incoming,bar=add(box,'div','together-inline');
   note('Приглашение: '+(DUO_LABELS[inv.kind]??inv.kind),bar);
   btn(bar,'Принять',()=>api.respond(true,inv.id),'gold-button');
   btn(bar,'Отклонить',()=>api.respond(false,inv.id));
  }
  if(api.pending||api.active)btn(box,api.active?'Завершить действие':'Отменить приглашение',api.cancel);
  const items=Object.entries(DUO_GROUPS).filter(([id])=>dance?id==='dance':true);
  let count=0;
  for(const [kind,ids] of items){
   const options=ids.filter(id=>api.possible(id));if(!options.length)continue;
   add(box,'h4','together-group',labels[kind]??kind);const g=cardGrid();
   for(const action of options){
    const button=btn(g,DUO_LABELS[action]??action,()=>api.gesture(action));button.dataset.tfAction=action;count++;
   }
  }
  if(api.canBed&&!dance){
   const row=add(box,'div','together-inline');
   note('Двуспальная кровать рядом. Оба игрока нажимают E или сенсорную кнопку у кровати.',row);
   btn(row,'Подойти к кровати',api.close);
  }
  if(!count)note(api.connected?'Подойдите друг к другу пешком. Для сидения и гамака нужна мебель поблизости.':'Пригласи второго игрока, чтобы открыть парные действия.');
  if(!dance){
   const row=add(box,'div','together-inline');
   btn(row,'Наш дом',()=>api.home());btn(row,'Сделать фото',()=>api.photo());if(api.connected)btn(row,'Поделиться местом',api.shareHere);
   const house=api.state.home,goal=house?.goals?.find(g=>!g.done),recent=house?.memories?.at(-1);
   if(house){
    const overview=add(box,'div','together-today');
    const due=calendarToday(house,dayNo(api.time))[0];
    add(overview,'strong','',due?'Сегодня: '+due.label:goal?'Общая цель: '+goal.label:'Наши воспоминания');
    note(recent?(recent.note||ACHIEVEMENTS[recent.key]?.[0]||'Запись в журнале'):'Здесь появятся ваши общие события.',overview);
   }
  }else btn(box,'Открыть танцевальное испытание',()=>api.open('games',{kind:'rhythm'}));
  setting();
 }
 function chat(){
  section('Чат с напарником');
  const log=add(box,'div','together-chat-log');log.role='log';log.setAttribute('aria-label','Сообщения комнаты');
  const lines=api.state.chat??[];
  for(const m of lines){
   const row=add(log,'p',m.role===api.role?'together-chat-mine':'together-chat-peer');
   add(row,'small','',m.role===api.role?'Вы':api.partnerName??'Напарник');
   add(row,'span','',m.text);
  }
  if(!lines.length)note('Здесь появятся сообщения текущей комнаты. Чат не сохраняется в файле мира.',log);
  if(api.state.marker){
   const m=api.state.marker,bar=add(box,'div','together-inline');
   note('Общая отметка: '+m.label,bar);
   btn(bar,'Отметить маршрут',()=>api.mark(m.x,m.z,m.label),'gold-button');
  }
  if(!api.connected){note('Чат доступен, пока напарник в комнате.');return;}
  const form=add(box,'form','together-chat-form'),input=add(form,'input','');
  input.type='text';input.maxLength=120;input.placeholder='Короткое сообщение';input.setAttribute('aria-label','Сообщение напарнику');
  const send=btn(form,'Отправить',()=>{},'gold-button');send.type='submit';
  form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;const r=api.run('chat.send',[text]);if(r?.ok||r?.queued){input.value='';input.blur();}};
  const g=cardGrid();
  for(const text of phrases)btn(g,text,()=>api.run('chat.send',[text]));
  btn(box,'Поделиться текущим местом',api.shareHere);
 }
 function render(){
  const scroll=body.scrollTop;box.replaceChildren();
  if(tab==='actions'||tab==='dance')actions(tab==='dance');
  else if(tab==='chat')chat();
  else if(renderer){
   if(bondTabs.has(tab)){
    const row=add(box,'div','together-inline');note('Личный кошелёк: '+api.money+' ден.',row);
    btn(row,'Открыть кошелёк',()=>api.home('stock'));
   }
   renderer(box,k,api,tab,data);
  }
  else{
   note('Открываю раздел…');
   if(!loading){
    loading=true;
    (bondTabs.has(tab)?import('./together-bond-panel.js'):import('./together-home-panel.js')).then(m=>{
     renderer=bondTabs.has(tab)?m.renderBond:m.renderHome;loading=false;if(focusMemory.get(body)===token&&body.isConnected)render();
    }).catch(e=>{console.error(e);if(focusMemory.get(body)===token){box.replaceChildren();note('Не удалось открыть этот раздел.');}});
   }
  }
  body.scrollTop=scroll;
  last=sig();
 }
 function sig(){return [api.ready,api.revision,api.connected,api.incoming?.id,api.pending,api.active,api.prefs.key].join('|');}
 render();
 const timer=setInterval(()=>{
  if(!body.isConnected||body.closest('[hidden]')||focusMemory.get(body)!==token||body.dataset.panel!=='together'){clearInterval(timer);return;}
  if(box.contains(document.activeElement)&&document.activeElement?.matches('input,select,textarea,[contenteditable=true]'))return;
  if(sig()!==last)render();
 },430);
}
export function attachTogetherNotice(container,api){
 const el=document.createElement('aside');el.className='together-notice';el.hidden=true;el.setAttribute('aria-live','polite');container.append(el);
 let signature='';
 const node=(type,t)=>{const a=document.createElement(type);a.textContent=t;el.append(a);return a;};
 const control=(name,fn)=>{const b=node('button',name);b.type='button';b.onclick=fn;return b;};
 return {update(){
  const inv=api.incoming,playing=api.active,pend=api.pending;
  const bond=api.state.bond?.request;
  const game=api.state.home?.game;
  const invitation=bond?.by&&bond.by!==api.role&&!bond.later;
  const gameInvite=game?.phase==='invite'&&game.by!==api.role;
  const mode=inv?'in':playing?'play':pend?'wait':invitation?'bond':gameInvite?'game':'',sig=mode+'|'+(inv?.id??playing??pend??bond?.id??game?.id??'');
  if(signature===sig)return;signature=sig;el.replaceChildren();el.hidden=!mode;el.dataset.kind=mode;
  if(inv){
   node('strong',(api.partnerName??'Напарник')+' предлагает: '+(DUO_LABELS[inv.kind]??inv.kind));
   control('Принять',()=>api.respond(true,inv.id));control('Отклонить',()=>api.respond(false,inv.id));
  }else if(playing||pend){
   node('strong',playing?(DUO_LABELS[playing]??'Вместе'):'Ждём ответ напарника');control('Отменить',api.cancel);
  }else if(invitation){node('strong','Новое приглашение от напарника');control('Посмотреть',()=>api.open('bond'));}
  else if(gameInvite){node('strong','Напарник предлагает сыграть');control('Открыть игру',()=>api.open('games'));}
 },dispose:()=>el.remove()};
}
