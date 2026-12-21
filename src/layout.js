import './style.css';
import './i18n-ui.css';
import {LANGUAGES,localeTag,tr} from './i18n.js';
import {CUSTOM_BINDINGS,normalizeBindings} from './universe-input.js';

const e=(tag,cl,text,parent)=>{
  const a=document.createElement(tag);
  if(cl)a.className=cl;
  if(text!==undefined)a.textContent=text;
  if(parent)parent.append(a);
  return a;
};
const svg=(tag,attrs,parent)=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  parent.append(node);return node;
};
const authoredText=new WeakMap();
const setText=(el,str)=>{if(authoredText.get(el)!==str){authoredText.set(el,str);el.textContent=str;}};
const numberFormats=new Map();
export const fmt=n=>{
 const lang=localeTag();
 if(!numberFormats.has(lang))numberFormats.set(lang,new Intl.NumberFormat(lang));
 return numberFormats.get(lang).format(Math.floor(n??0));
};

// Original engraved capitals: consistent logo even in an offline WebView.
const letters={
  B:[68,'M0 0H31Q62 0 62 20Q62 36 42 41Q67 44 67 64Q67 88 34 88H0V86L10 83V5L0 2Z M24 5V40H31Q47 40 47 22T29 5Z M24 45V82Q49 87 51 65Q52 45 30 45Z'],
  A:[84,'M0 88V86L8 83L41 -1H45L78 83L84 86V88H51V86L61 83L52 59H24L15 83L26 86V88Z M26 53H50L38 21Z'],
  N:[86,'M0 88V86L10 83V6L0 2V0H21L69 66V5L58 2V0H86V2L76 5V89H73L17 14V83L28 86V88Z'],
  I:[32,'M0 0H32V2L23 5V83L32 86V88H0V86L9 83V5L0 2Z'],
  M:[101,'M0 0H24L53 64L80 0H101V2L92 5V83L101 86V88H68V86L78 83V19L48 89H46L16 20V83L26 86V88H0V86L9 83V5L0 2Z'],
  P:[67,'M0 0H30Q64 0 64 25Q64 54 24 52V83L36 86V88H0V86L10 83V5L0 2Z M24 5V46Q49 50 49 25T24 5Z'],
  E:[67,'M0 0H61L63 20H60L53 6H24V40H47L51 30H54V56H51L47 46H24V82H55L64 66H67L63 88H0V86L10 83V5L0 2Z'],
  R:[77,'M0 0H32Q63 0 63 23Q63 40 43 46Q64 84 77 86V88H58Q48 84 29 49H24V83L34 86V88H0V86L10 83V5L0 2Z M24 5V44Q48 46 48 24T24 5Z'],
  U:[85,'M0 0H33V2L24 5V58Q24 82 46 82T69 58V5L58 2V0H85V2L76 5V58Q76 90 44 90Q10 90 10 58V5L0 2Z']
};
function wordmark(parent){
  const title=e('h1','brand',undefined,parent);
  title.setAttribute('aria-label','BANANA IMPERIUM');
  const logo=svg('svg',{viewBox:'-2 -3 528 178','aria-hidden':'true',focusable:'false'},title);
  const defs=svg('defs',{},logo);
  for(const [word,y,scale,track,stops] of [
    ['BANANA',0,1,6,['#fffdf2','#ffefd2','#e1ba7d']],
    ['IMPERIUM',108,.72,23,['#ffe6ad','#e3b46e','#d29648']]
  ]){
    const id='bi-'+word;
    const gradient=svg('linearGradient',{id,x1:'0%',x2:'0%',y1:'0%',y2:'100%'},defs);
    stops.forEach((c,i)=>svg('stop',{offset:(i*50)+'%','stop-color':c},gradient));
    const g=svg('g',{transform:'translate(0 '+y+') scale('+scale+')',fill:'url(#'+id+')','fill-rule':'evenodd'},logo);
    // Bevelled baselines, with a bright edge above the shadow rather than a glow.
    const inset=svg('g',{transform:'translate(0 3)',fill:'#754418'},g);
    const line=svg('g',{stroke:'#ffe1a1','stroke-width':.85},g);
    let x=0;
    for(const c of word){
      const [width,d]=letters[c];
      for(const row of [inset,line])svg('path',{d,transform:'translate('+x+' 0)'},row);
      x+=width+track;
    }
  }
}

const drawings={
  roman:'M2 9L12 3 22 9H2M4 20H20M6 10V18M10 10V18M14 10V18M18 10V18',
  living:'M4 20V6H20V20ZM4 10H20M8 3V8M16 3V8M8 15H10M14 15H16',
  tycoon:'M3 20h18M5 20V11h4v9M10 20V7h4v13M15 20V3h4v17 M4 8l5-3',
  farm:'M12 21V10M2 21H22 M12 14Q3 14 2 5Q12 5 12 14 M12 10Q12 2 22 2Q21 10 12 10',
  merchant:'M4 20V10H20V20ZM2 9L5 3H19L22 9Q18 14 15 9Q12 14 9 9Q5 14 2 9M9 20V15H15V20',
  warehouse:'M3 20V9L12 3 21 9V20ZM7 20V12H17V20M7 16H17M12 12V20',
  palace:'M2 8L12 2 22 8H2M4 11V18M9 11V18M15 11V18M20 11V18M2 21H22',
  guide:'M3 4H21V17H11L6 21V17H3ZM7 9H17M7 12H13',
  check:'M4 12L9 17 20 6',
  watch:'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5M6.5 12a5.5 5.5 0 1 1 11 0a5.5 5.5 0 1 1 -11 0',
  new:'M2 14l5 2h13l2-3-3 6H6z M12 2v13 M10 5 5 13h5z M14 4q6 3 6 8h-6z M4 22l4-1 4 1 4-1 4 1',
  resume:'M7 4 20 12 7 20Z',
  load:'M5 5v15h14V5M2 5h20V2H2zM9 10h6M9 15h6',
  survey:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M16 7l-2 7-6 3 2-7zM10 10l4 4',
  wardrobe:'M8 3 3 6l3 5 2-1v11h8V10l2 1 3-5-5-3q-4 5-8 0Z',
  settings:'M4 5h3m5 0h8M4 12h9m5 0h2M4 19h3m5 0h8M7 5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M13 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M7 19a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  about:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 7v1m-2 3h2v6m-2 0h4',
  home:'M2 12 12 3 22 12 M5 10v11h14V10M10 21v-7h4v7',
  inventory:'M5 19 3 10Q12 7 21 10L19 19Q12 23 5 19ZM7 9Q7 3 12 3T17 9M9 13l1 5m5-5-1 5M3 13q9 3 18 0',
  map:'M2 5 8 2l8 3 6-3v17l-6 3-8-3-6 3z M8 2v17M16 5v17',
  journal:'M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 6v15M6 9h3m6 0h3m-12 4h3m6 0h3',
  pause:'M7 5h3v14H7zM14 5h3v14h-3z',
  money:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 8l2.5 4-2.5 4-2.5-4Z',
  banana:'M4 4l3-1 1 4q4 8 13 5l1 2q-8 12-18 2-3-3 1-9zM5 7q1 14 16 6',
  interact:'M12 2q0 10 10 10-10 0-10 10 0-10-10-10Q12 12 12 2Z',
  jump:'M12 19V4M5 11l7-7 7 7M7 21H17',
  sprint:'M4 6l6 6-6 6m9-12 6 6-6 6',
  coop:'M8 3a3 3 0 1 1 0 6 3 3 0 1 1 0-6M2 19v-2a6 6 0 0 1 12 0v2ZM15 4a3 3 0 0 1 0 6M16 12q6 0 6 6v1h-5',
  vehicle:'M3 16v-5l2-1 2-5h10l2 5 2 1v5H3M5 10h14M5 16v3h3v-3M16 16v3h3v-3M6 13h2m8 0h2',
  close:'M5 5l14 14M19 5 5 19'
};
export function icon(parent,name){
  const g=svg('svg',{class:'glyph',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.65,
    'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'},parent);
  svg('path',{d:drawings[name]},g);return g;
}
function crest(parent){
  const frame=e('div','crest',undefined,parent);frame.setAttribute('aria-hidden','true');
  const s=svg('svg',{viewBox:'0 0 100 56',fill:'currentColor',focusable:'false'},frame);
  for(const side of ['','translate(100 0) scale(-1 1)']){
    const g=svg('g',{transform:side},s);
    svg('path',{d:'M50 50Q17 49 12 12Q17 54 50 51Z M13 16Q21 9 18 2Q11 9 13 16 M15 25Q4 21 5 11Q12 16 15 25 M17 28Q24 24 23 13Q16 17 17 28 M23 38Q11 38 6 28Q13 28 23 38 M26 40Q22 28 28 23Q32 31 26 40 M35 46Q25 54 17 44Q26 42 35 46 M38 48Q28 39 34 32Q39 35 38 48'},g);
  }
  svg('path',{d:'M50 3 52 10 58 11 52 13 50 19 48 13 42 11 48 10Z M38 16 41 16Q49 34 66 25L67 28Q63 42 50 39Q38 36 38 16Z M40 21Q45 41 64 28Q48 34 40 21Z M46 51 50 47 54 51 50 55Z','fill-rule':'evenodd'},s);
}

// Panning remains available; this index provides large targets even on small screens.
function mapIndex(body,button){
  const map=body.querySelector('svg.map');
  if(!map)return;
  const markers=Array.from(map.querySelectorAll('g[role="button"][aria-label]'));
  if(!markers.length)return;
  const list=e('details','map-index');
  e('summary','','Выбрать точку на карте',list);
  const grid=e('div','map-links',undefined,list);
  markers.forEach(node=>{
    const pick=button(node.getAttribute('aria-label'),()=>{
      node.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      list.open=false;
      body.scrollTop=0;
      list.querySelector('summary').focus({preventScroll:true});
    },grid);
    const select=()=>{
      for(const b of grid.children)b.removeAttribute('aria-pressed');
      for(const g of markers)g.removeAttribute('data-selected');
      pick.setAttribute('aria-pressed','true');node.setAttribute('data-selected','');
    };
    node.addEventListener('click',select);
    node.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' ')select();});
  });
  const actions=body.querySelector('.map-tools');
  if(actions){
    const [plus,minus]=actions.children;
    if(plus?.textContent==='＋')plus.setAttribute('aria-label','Приблизить карту');
    if(minus?.textContent==='－')minus.setAttribute('aria-label','Отдалить карту');
  }
  (body.querySelector('.map-picker')||body).append(list);
}

export function createLayout(host,commands){
  const canvas=e('canvas','',undefined,host);
  canvas.id='viewport';canvas.tabIndex=-1;canvas.setAttribute('aria-label','Игровой мир');
  const menu=e('section','menu',undefined,host);
  menu.setAttribute('aria-label','Главное меню');
  // Resolve beside the document, not relative to the generated stylesheet.
  menu.style.setProperty('--scene','url("'+new URL('assets/menu-universe.webp',document.baseURI).href+'")');
  const scene=e('div','title-scene',undefined,menu);scene.setAttribute('aria-hidden','true');
  const flecks=e('div','motes',undefined,menu);flecks.setAttribute('aria-hidden','true');
  for(let n=0;n<17;n++){
    const f=e('i','',undefined,flecks);
    f.style.cssText='left:'+(n*41%96)+'%;top:'+(n*17%82+15)+'%;animation-delay:-'+((n*57)%129)/10+'s;animation-duration:'+(9+n%5)+'s';
  }
  const menuInner=e('div','menu-inner',undefined,menu);
  crest(menuInner);wordmark(menuInner);
  e('p','edition','Banana Universe',menuInner);
  const menuButtons=e('div','menu-actions',undefined,menuInner);
  const button=(label,fn,parent=menuButtons,cl='')=>{
    const b=e('button',cl,label,parent);
    b.type='button';b.addEventListener('click',fn);return b;
  };
  function choice(key,label,fn,cl=''){
    const b=button(label,fn,menuButtons,cl);
    b.prepend(icon(b,key));return b;
  }
  const resume=choice('resume','Продолжить',()=>commands.resume(),'resume gold-button');
  resume.disabled=true;
  choice('new','Новая игра',()=>commands.newGame(),'new-game');
  choice('coop','Играть вдвоём',()=>commands.open('coop'),'play-together');
  choice('load','Сохранённые миры',()=>commands.load());
  const secondary=e('div','menu-secondary',undefined,menuInner);
  for(const [key,label,fn] of [
    ['wardrobe','Гардероб',()=>commands.open('wardrobe')],
    ['settings','Настройки',()=>commands.open('settings')],
    ['survey','Осмотр',()=>commands.survey()],
    ['about','Об игре',()=>commands.open('about')]
  ]){
    const btn=choice(key,label,fn,'sub-action');
    if(key==='survey'){btn.setAttribute('aria-label','Режим осмотра');btn.title='Режим осмотра · отдельное сохранение';}
    secondary.append(btn);
  }
  const languageControl=e('label','menu-language',undefined,menuInner);
  e('span','','Язык',languageControl);
  const languageSelect=e('select','',undefined,languageControl);
  languageSelect.id='game-language';
  for(const [code,label] of Object.entries(LANGUAGES)){
    const o=e('option','',label,languageSelect);
    o.value=code;o.lang=code;o.dir=code==='ar'?'rtl':'ltr';
    o.dataset.noI18n='';
  }
  const menuFoot=e('div','menu-foot',undefined,menu);
  e('span','', 'Версия 3.0.1',menuFoot);
  const loading=e('div','casting-off',undefined,host);loading.hidden=true;loading.setAttribute('role','status');
  icon(loading,'new');e('span','','Готовлю экспедицию…',loading);e('i','',undefined,loading);
  function setLoading(flag){
    loading.hidden=!flag;menu.inert=flag;menu.classList.toggle('loading',flag);
    menu.setAttribute('aria-busy',String(flag));
  }

  const hud=e('div','hud',undefined,host);hud.hidden=true;
  const top=e('div','hud-top',undefined,hud);
  const identity=e('div','hud-place',undefined,top);
  const sunDial=icon(identity,'watch'),location=e('div','place-lines','',identity);
  const place=e('strong','', 'Великие джунгли',location), time=e('small','','',location);
  const weatherName=e('small','living-weather-hud','',location);
  const goal=e('div','hud-goal',undefined,top);
  const quest=e('div','hud-quest','',goal);
  const compass=e('div','compass','',goal);
  const stats=e('div','hud-stats',undefined,top);
  const money=e('div','pill','',stats), cargo=e('div','pill','',stats);
  icon(money,'money');icon(cargo,'banana');
  const coins=e('span','','',money),items=e('span','','',cargo);
  cargo.title='Бананы в сумке';money.title='Денарии';
  const party=e('div','party-strip',undefined,hud);
  const crew=e('button','bi-crew','',party);crew.type='button';crew.hidden=true;
  crew.onclick=()=>commands.open('coop');
  const duo=e('button','bi-duo-button','Вместе',party);
  duo.type='button';duo.hidden=true;duo.title='Вместе (H)';duo.setAttribute('aria-keyshortcuts','H');duo.onclick=()=>commands.open('together');
  const build=e('button','comfort-build-hud','Строить',hud);
  build.hidden=true;build.type='button';build.onclick=()=>commands.build?.();
  const duoFx=e('div','bi-duo-fx',undefined,hud);duoFx.setAttribute('aria-hidden','true');
  const shortcuts=new Map();
  const controls=e('div','hud-buttons',undefined,hud);
  const options=[['I','Инвентарь','inventory'],['M','Карта','map'],['J','Журнал','journal'],['K','Гардероб','wardrobe'],['B','Наш дом','home'],['T','Моя империя','tycoon'],['G','События мира','living'],['Esc','Меню','pause']];
  for(const [key,name,id] of options){
    const b=button('',()=>commands.open(id),controls);
    shortcuts.set(id,b);b.dataset.shortcut=id;
    b.setAttribute('aria-label',name);b.setAttribute('aria-keyshortcuts',id==='pause'?'Escape':key);
    b.title=name+' ('+key+')';icon(b,id);e('kbd','',key,b);e('span','',name,b);
  }
  const photo=e('aside','sweet-photo-controls',undefined,host);photo.hidden=true;
  const marker=e('div','waypoint','',hud), prompt=e('button','prompt','',hud);
  prompt.type='button';prompt.onclick=()=>commands.interact();prompt.hidden=true;
  const interactKey=e('kbd','','E',prompt),interactText=e('span','','',prompt);
  const ship=e('div','ship-status','',hud);ship.hidden=true;
  const toast=e('div','toast','',host);toast.setAttribute('role','status');
  const touch=e('div','touch-controls',undefined,hud);
  const stick=e('div','stick',undefined,touch);stick.setAttribute('aria-label','Джойстик');
  const knob=e('div','knob',undefined,stick);
  const touchButtons=e('div','touch-actions',undefined,touch);
  const tbutton=(label,id)=>{
    const b=e('button','touch-'+id,undefined,touchButtons);
    b.type='button';b.setAttribute('aria-label',label);
    if(id==='special')b.textContent='F';else if(id!=='descend')icon(b,id);
    return b;
  };
  const ti=tbutton('Взаимодействовать','interact'),tj=tbutton('Прыжок','jump'),
    ts=tbutton('Ускорение','sprint'),tf=tbutton('Особое действие','special'),tv=tbutton('Транспорт','vehicle'),td=tbutton('Нырнуть','descend');
  tv.hidden=true;
  td.textContent='↓';td.hidden=true;
  const air=e('div','adventure-air','',hud);air.hidden=true;air.role='status';
  const airLabel=e('span','','',air),airBar=e('progress','','',air);airBar.setAttribute('aria-label','Запас воздуха');
  const modal=e('div','modal',undefined,host);modal.hidden=true;
  const sheet=e('section','sheet',undefined,modal);
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');
  const head=e('header','sheet-head',undefined,sheet);
  const seal=e('span','seal',undefined,head);const sheetTitle=e('h2','', '',head);
  sheetTitle.id='panel-heading';sheet.setAttribute('aria-labelledby',sheetTitle.id);
  const close=button('',()=>commands.close(),head,'close');
  icon(close,'close');close.setAttribute('aria-label','Закрыть');
  const body=e('div','sheet-body',undefined,sheet);
  modal.addEventListener('click',ev=>{if(ev.target===modal)commands.close();});
  modal.addEventListener('keydown',ev=>{
    if(ev.key!=='Tab')return;
    const list=Array.from(sheet.querySelectorAll('button:enabled,input:enabled,select:enabled,summary,[tabindex="0"]')).filter(el=>el.getClientRects().length);
    const end=list.at(-1),first=list[0];
    if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();end?.focus();}
    else if(!ev.shiftKey&&document.activeElement===end){ev.preventDefault();first?.focus();}
  });
  let tt,opener,currentPanelTitle,currentAccount;
  function notify(message){
    if(!message)return;
    toast.textContent=message;toast.classList.add('visible');
    clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('visible'),3300);
  }
  function panel(name,render,{keep=false}={}){
    const was=!modal.hidden,old=body.scrollTop;
    // Transactions re-open the same sheet. Keep its scroll and keyboard position.
    keep=keep||(was&&currentPanelTitle===name);
    if(!was)opener=document.activeElement;
    const current=was&&body.contains(document.activeElement)?document.activeElement:null;
    const index=current?Array.from(body.querySelectorAll('button,input,select')).indexOf(current):-1;
    currentPanelTitle=name;sheetTitle.textContent=name;modal.hidden=false;
    toast.classList.add('on-sheet');menu.inert=hud.inert=canvas.inert=true;
    body.replaceChildren();delete body.dataset.panel;render(body,{e,button,icon});
    const id=body.dataset.panel||'about';sheet.dataset.panel=id;
    seal.replaceChildren();icon(seal,id==='dock'?'new':drawings[id]?id:'about');
    const hasMap=!!body.querySelector('svg.map');
    sheet.classList.toggle('map-sheet',hasMap);
    if(hasMap)mapIndex(body,button);
    body.scrollTop=keep&&was?old:0;
    if(keep&&was&&index>=0){
      const target=body.querySelectorAll('button,input,select')[index];
      if(target&&!target.disabled){target.focus({preventScroll:true});return;}
    }
    (close.getClientRects().length?close:body.querySelector('.cb-canvas,button:enabled'))?.focus({preventScroll:true});
  }
  function hidePanel(){
    if(modal.hidden)return;
    modal.hidden=true;menu.inert=hud.inert=canvas.inert=false;
    toast.classList.remove('on-sheet');
    if(opener?.isConnected)opener.focus({preventScroll:true});opener=null;
    // Atlas timers and embedded previews use isConnected for disposal.
    body.replaceChildren();
  }
  const keyLabels={};
  function setBindings(current){
    const map=normalizeBindings(current);
    for(const {action,code} of CUSTOM_BINDINGS){
      const label=keyLabels[action]=(map[action]||code).replace(/^(Key|Digit)/,'');
      const btn=shortcuts.get(action);
      if(btn){
        setText(btn.querySelector('kbd'),label);btn.setAttribute('aria-keyshortcuts',label);
        btn.title=tr('{0} ({1})',tr(options.find(([, ,id])=>id===action)?.[1]??btn.getAttribute('aria-label')),label);
      }
    }
    setText(interactKey,keyLabels.interact);setText(tf,keyLabels.special);
    prompt.setAttribute('aria-keyshortcuts',keyLabels.interact);
    tv.setAttribute('aria-keyshortcuts',keyLabels.vehicle);
    tf.setAttribute('aria-keyshortcuts',keyLabels.special);
  }
  setBindings();
  const remap=text=>text?.replace(/\b[EFV]\b/g,m=>keyLabels[m==='E'?'interact':m==='F'?'special':'vehicle'])??'';
  let compassAngle=0;
  function display(model){
    build.hidden=!model.build;
    if(model.place!==undefined)setText(place,model.place);
    if(model.time!==undefined){
      setText(time,model.time);
      const hour=parseInt(model.time,10),night=hour<6||hour>=19;
      if(sunDial.classList.contains('night')!==night){
        sunDial.classList.toggle('night',night);
        sunDial.firstChild.setAttribute('d',night?'M11 3A9 9 0 1 0 21 14A9 9 0 0 1 11 3M17 3v5M14.5 5.5h5':drawings.watch);
      }
    }
    weatherName.hidden=!model.weatherLabel;setText(weatherName,model.weatherLabel??'');
    setText(quest,model.quest??'');
    const joint=Number.isFinite(model.personalMoney);
    setText(coins,tr(joint?'{0} общ.':'{0} ден.',fmt(model.money)));
    const account=joint?tr('Общий торговый счёт: {0} ден. Личный: {1} ден.',fmt(model.money),fmt(model.personalMoney)):tr('Денарии: {0}',fmt(model.money));
    if(currentAccount!==account){currentAccount=account;money.title=account;money.setAttribute('aria-label',account);}
    setText(items,fmt(model.count)+' / '+fmt(model.capacity));
    const bearing=Number.isFinite(model.bearing);
    if(bearing){
      const delta=model.bearing-compassAngle;
      compassAngle+=Math.atan2(Math.sin(delta),Math.cos(delta));
      compass.style.setProperty('--bearing',compassAngle.toFixed(3)+'rad');
    }
    compass.classList.toggle('steer',bearing);
    setText(compass,bearing?(model.heading||'').replace(/^◆\s*/,''):model.heading??'');
    const fill=model.capacity?Math.max(0,Math.min(1,model.count/model.capacity)):0;
    const percent=Math.round(fill*100)+'%';
    if(cargo.style.getPropertyValue('--fill')!==percent)cargo.style.setProperty('--fill',percent);
    prompt.hidden=!model.prompt;
    const promptText=model.prompt||'';
    const extraKey=/ · E \/ V$/.test(promptText);
    setText(interactKey,keyLabels.interact+(extraKey?' / '+keyLabels.vehicle:''));
    setText(interactText,remap(promptText.replace(/ · E(?: \/ V)?$/,'')));
    td.hidden=!model.canDive&&!model.canLeapOff;
    tv.hidden=!(/\bV\b/.test(model.prompt)||model.vehicleSeat);
    hud.classList.toggle('extra-touch',!td.hidden||!tv.hidden);
    const descendLabel=tr(model.canLeapOff?'Спрыгнуть в воду':'Нырнуть');
    if(td.getAttribute('aria-label')!==descendLabel)td.setAttribute('aria-label',descendLabel);
    const jumpLabel=tr(model.diving?'Всплыть':'Прыжок');
    if(tj.getAttribute('aria-label')!==jumpLabel)tj.setAttribute('aria-label',jumpLabel);
    air.hidden=!model.canDive&&!model.diving;
    if(!air.hidden){
     const n=Math.max(0,Math.ceil(model.air||0));airBar.max=model.maxAir||24;airBar.value=n;
     setText(airLabel,model.recoveringAir?'Подъём на поверхность…':model.diving?tr('Воздух · {0} с · ↑ {1}',n,keyLabels.jump):tr('Нырнуть · {0} / ↓',keyLabels.descend));
    }
    ship.hidden=!model.ship;setText(ship,remap(model.ship));
    marker.hidden=!model.marker;
    if(model.marker){
      marker.style.left='clamp(35px,'+model.marker.x+'%,calc(100% - 35px))';
      marker.style.top=model.marker.y+'%';setText(marker,model.marker.label);
    }
  }
  function showGame(v){
    menu.hidden=v;hud.hidden=!v;canvas.tabIndex=v?0:-1;
    if(!v){photo.hidden=true;photo.replaceChildren();}
  }
  return {canvas,menu,hud,photo,resume,languageSelect,display,panel,setLoading,notify,dismiss:()=>toast.classList.remove('visible'),hidePanel,get panelOpen(){return !modal.hidden;},
    showGame,setBindings,duoFx(action){
      const type=action??'';if(duoFx.dataset.action===type)return;
      duoFx.dataset.action=type;
      duoFx.textContent=type==='sleep'?'До утра…':type==='hug'||type==='kiss'?'♡':'';
    },setDuo(show,key='H'){duo.hidden=!show;duo.title='Вместе ('+key+')';duo.setAttribute('aria-keyshortcuts',key);},setCrew(label){crew.hidden=!label;setText(crew,label||'');},touch:{stick,knob,interact:ti,jump:tj,sprint:ts,special:tf,vehicle:tv,descend:td},menuFoot,e,button};
}
