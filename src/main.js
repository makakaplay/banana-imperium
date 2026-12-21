import {excludesNovarius,localWorldStorage} from './universe-storage.js';
import {mountLocalization,prepareCatalog,t} from './i18n.js';
import {createLayout,fmt} from './layout.js';
import {createCoopSave,createWorldLibrary,isCampaign} from './save.js';
import {normalizeBindings} from './universe-input.js';
import {controlStyle,recommendedQuality} from './universe-viewport.js';
const query=new URLSearchParams(location.search);
const invite=(query.get('room')??'').toLowerCase();
const profileKey='banana-imperium/profile-2.1';
let profile={};
try{profile=JSON.parse(localStorage.getItem(profileKey)||'{}')??{};}catch{}
const local=()=>{try{return window.localStorage;}catch{return null;}};
const prefKey='banana-imperium/settings';
const coarse=matchMedia('(pointer:coarse)').matches;
const defaults={quality:recommendedQuality({coarse,threads:navigator.hardwareConcurrency,ram:navigator.deviceMemory}),resolution:1,sensitivity:1,invertCamera:false,touchScale:1,touchOpacity:1,minimalHud:false,miniMap:!coarse,volume:.55,music:.37,effects:.72,ambient:.75,weatherFx:1,animateLights:true,reduceFlashes:matchMedia('(prefers-reduced-motion: reduce)').matches,reduceMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,weather:'clear',dayTime:.33};
let settings={...defaults};
try{settings={...settings,...JSON.parse(local()?.getItem(prefKey)||'{}')};}catch{}
let app=null,loading=false,openPanel=null,active=false,begin=null;
const {storage,notice:legacyNotice}=localWorldStorage(local());
const coopSaves=createCoopSave(storage);
const worldLibrary=createWorldLibrary(storage);
const hasSave=()=>{try{return Boolean(storage?.getItem('banana-imperium/normal')||storage?.getItem('banana-imperium/normal/backup'));}catch{return false;}};
const ui=createLayout(document.getElementById('game'),{
 newGame:()=>hasSave()?open('load',{creating:true}):newWorld(),
 resume:()=>start('normal',true),load:()=>open('load'),survey:()=>start('survey',true),
 open,close,interact:()=>app?.interact(),build:()=>app?.startBuild()
});
mountLocalization(document.getElementById('game'),{storage,languageSelect:ui.languageSelect});
if(legacyNotice)ui.notify(legacyNotice);
ui.resume.disabled=!hasSave();
function applyInterfaceSettings(){
 const root=document.getElementById('game'),visual=controlStyle(settings);
 settings.bindings=normalizeBindings(settings.bindings);
 root.style.setProperty('--touch-scale',visual.scale);
 root.style.setProperty('--touch-opacity',visual.opacity);
 root.classList.toggle('minimal-hud',visual.minimal);
 root.classList.toggle('reduce-motion',visual.motion);
 ui.setBindings?.(settings.bindings);
}
applyInterfaceSettings();
const profileFields=['resolution','adaptive','drawDistance','shadows','vegetation','water','particles','npcDensity','aa','detail','textures','reflections','post','clouds','faunaDensity','faunaDistance','birdDensity'];
function option(k,v){
 const changed=k==='quality'&&settings[k]!==v;
 if(changed){
  for(const key of profileFields)delete settings[key];
  settings.resolution=defaults.resolution;
 }
 settings[k]=v;applyInterfaceSettings();try{storage?.setItem(prefKey,JSON.stringify(settings));}catch{}
 app?.applySettings();
 if(changed&&openPanel?.id==='settings')open('settings');
}
async function panelModule(){return import('./panels.js');}
const panelNames={together:'Вместе',roman:'Римская империя',romanVenue:'Городское заведение',living:'События мира',tycoon:'Моя империя',adventure:'Журнал исследователя',home:'Наш дом',duo:'Действия вдвоём',coop:'Кооператив · на двоих',wardrobe:'Гардероб',settings:'Настройки',about:'О Banana Imperium',pause:'Пауза',load:'Сохранённые миры',map:'Карта мира',journal:'Журнал экспедиции',inventory:'Сумка',guide:'Перевозчик Капо',dock:'Порт и корабль',warehouse:'Склад',merchant:'Торговля',farm:'Плантация',palace:'Императорский двор'};
async function open(id,data={}){
 if(id==='duo')id='together';
 openPanel={id,data};app?.setPaused(true);
 if(active&&app?.panelAPI)app.panelAPI._current={id,data};
 if((!app||!active)&&!['settings','about','load','wardrobe','coop'].includes(id))return;
 try {
  if(id==='coop'||id==='wardrobe'){
   const {renderCoopPanel}=await import('./coop-ui.js');
   if(openPanel?.id!==id)return;
   ui.panel(panelNames[id],(b,k)=>renderCoopPanel(id,b,k,{room:app?.room,coopRole:app?.panelAPI?.coopRole,save:app?.save,stored:id==='coop'&&!app?.room?coopSaves.load('host'):null,invite,open,close,startRoom,importFile:file=>worldFile(file,'coop'),savedAt:()=>app?.panelAPI?.lastSavedAt?.(),connection:app?.panelAPI?.connection,exportFile:storedWorldFile,storage,partnerProfile:()=>app?.panelAPI?.companion,getProfile:()=>profile,setProfile:p=>{
    profile=p;try{storage?.setItem(profileKey,JSON.stringify(p));}catch{} app?.setProfile?.(p);
   }}));
   return;
  }
  if(id==='together'){
   const {renderTogetherPanel}=await import('./together-panel.js');
   if(openPanel?.id!==id||openPanel.data!==data||!app?.panelAPI?.together)return;
   ui.panel(panelNames[id],(b,k)=>renderTogetherPanel(b,k,app.panelAPI.together,data));
   return;
  }
  if(id==='roman'){
   const {renderRomanPanel}=await import('./roman-panel.js');
   if(openPanel?.id!==id||!app?.panelAPI?.roman)return;
   ui.panel(panelNames[id],(b,k)=>renderRomanPanel(b,k,app.panelAPI.roman,data));
   return;
  }
  if(id==='romanVenue'){
   const {renderRomanVenue}=await import('./roman-venue-panel.js');
   if(openPanel?.id!==id||!app?.panelAPI?.roman)return;
   ui.panel(panelNames[id],(b,k)=>renderRomanVenue(b,k,app.panelAPI.roman,data));
   return;
  }
  if(id==='living'){
   const {renderLivingPanel}=await import('./living-panel.js');
   if(openPanel?.id!==id||!app?.panelAPI?.living)return;
   ui.panel(data.tab==='nature'?'Журнал натуралиста':panelNames[id],(b,k)=>renderLivingPanel(b,k,app.panelAPI.living,data));
   return;
  }
  if(id==='tycoon'){
   const {renderTycoonPanel}=await import('./tycoon-panel.js');
   if(openPanel?.id!==id||!app?.panelAPI?.tycoon)return;
   ui.panel(panelNames[id],(b,k)=>renderTycoonPanel(b,k,app.panelAPI.tycoon,data));
   return;
  }
  if(id==='adventure'){
   const {renderAdventure}=await import('./adventure-panel.js');
   if(openPanel?.id!==id||!app?.panelAPI?.adventure)return;
   ui.panel(panelNames[id],(b,k)=>renderAdventure(b,k,app.panelAPI.adventure,data));
   return;
  }
  if(id==='home'){
   const {renderSweetHome}=await import('./sweet-ui.js');
   if(openPanel?.id!==id||!app?.panelAPI?.sweet)return;
   ui.panel(panelNames[id],(b,k)=>renderSweetHome(b,k,app.panelAPI.sweet,data));
   return;
  }
  const {renderPanel}=await panelModule();
  if(openPanel?.id!==id)return;
  ui.panel(id==='load'&&data.creating?'Новая игра':id==='dock'&&data.garage?'Салон транспорта':panelNames[id]??id,(b,k)=>renderPanel(id,b,k,(active?app?.panelAPI:null)??{mode:'normal',settings,setOption:option,hasSave,resume:()=>start('normal',true),importFile:file=>worldFile(file,'solo'),soloWorlds,resumeWorld,newWorld,exportWorld,archiveWorld,renameWorld,removeWorld,saveRecoveries,recoverWorld,lastSavedAt:()=>worldLibrary.current('normal')?.savedAt??0},data));
 }catch(e){console.error(e);ui.panel('Нет доступа',b=>b.textContent='Не удалось открыть окно.');}
}
async function worldFile(file,format){
 if(!file||file.size>524288)throw Error('Выбери файл сохранения размером до 512 КБ.');
 const [{parseWorldFile,importWorldFile},{validateWorldHome},{validateWorldRome},{validateWorldTogether}]=await Promise.all([import('./sweet-sync.js'),import('./sweet-home.js'),import('./roman-sync.js'),import('./together-sync.js')]);
 const validateWorld=data=>{
  if(excludesNovarius(data))throw new Error('Для мира NOVARIUS нужна версия 4.0. Этот файл не изменён.');
  return validateWorldHome(data)&&validateWorldRome(data)&&validateWorldTogether(data);
 };
 const text=await file.text();
 let raw;try{raw=JSON.parse(text);}catch{}
 if(excludesNovarius(raw))throw new Error('Для мира NOVARIUS нужна версия 4.0. Этот файл не изменён.');
 const info=parseWorldFile(text,validateWorld);
 if(format==='coop'&&!info.campaign||format==='solo'&&info.campaign)throw Error(format==='coop'?'Это файл одиночного мира. Импортируй его через «Загрузить сохранение».':'Это мир на двоих. Импортируй его через «Играть вдвоём».');
 const existing=format==='coop'?coopSaves.load('host').world:hasSave();
 if(existing&&!confirm(t('Загрузить этот мир вместо текущего? Предыдущий останется в резервной копии.')))return false;
 if(existing&&worldLibrary.current(format==='coop'?'coop-host':'normal'))worldLibrary.archive(format==='coop'?'coop-host':'normal');
 importWorldFile(storage,text,validateWorld);ui.resume.disabled=!hasSave();
 ui.notify('Мир импортирован. Теперь выбери продолжение игры.');return true;
}
function storedWorldFile(){return worldLibrary.export('coop-host');}
const worldLabel='Экспедиция';
function soloWorlds(){
 const current=worldLibrary.current('normal');
 return [...(current?[{...current,id:'current',info:'Последний открытый мир'}]:[]),...worldLibrary.list('normal')];
}
function resumeWorld(id='current'){
 if(id!=='current'){if(worldLibrary.current('normal'))worldLibrary.archive('normal');worldLibrary.restore('normal',id);}
 return start('normal',true);
}
function newWorld(name=worldLabel){
 if(hasSave()){
  if(!worldLibrary.current('normal')){
   throw new Error('Старое сохранение не читается. Оно не изменено; попробуй восстановить или импортировать резервную копию.');
  }
  worldLibrary.archive('normal');
 }
 return start('normal',false,null,name);
}
const exportWorld=(id='current')=>worldLibrary.export('normal',id);
const archiveWorld=name=>{worldLibrary.archive('normal',name);open('load');};
const renameWorld=(id,name)=>{worldLibrary.rename('normal',id,name);open('load');};
const removeWorld=id=>{worldLibrary.remove('normal',id);open('load');};
const saveRecoveries=()=>worldLibrary.recoveries('normal');
const recoverWorld=id=>{worldLibrary.recover('normal',id);ui.resume.disabled=!hasSave();open('load');};
function close(){openPanel=null;ui.hidePanel();if(active){app?.setPaused(false);ui.canvas.focus({preventScroll:true});}}
async function startRoom(role,code,resumeWorld=false){
 const {connectCoop,newRoomCode}=await import('./coop-net.js');
 const hosting=role==='host';
 const saved=hosting?coopSaves.load('host'):null;
 if(hosting&&resumeWorld&&!saved?.world)throw new Error('Сохранённый мир не найден в этом браузере.');
 if(hosting&&!resumeWorld&&saved?.world){
  if(!confirm(t('Начать новый мир на двоих? Текущий останется в списке сохранённых миров.')))return false;
  worldLibrary.archive('coop-host');
 }else if(hosting&&!resumeWorld&&saved?.warning&&!saved.world){
  throw new Error('Старый мир не читается. Прежде чем создавать новый, восстанови резервную копию.');
 }
 const room=hosting?newRoomCode():code;
 const coop={role,room,writer:newRoomCode(),homeVersion:hosting?1:0,teamVersion:hosting?1:0,peer:null,campaign:hosting?(resumeWorld?saved.world.campaign:newRoomCode()):null,
  initial:hosting&&resumeWorld?saved.world.data:null,warning:resumeWorld?saved?.warning:'',status:'connecting',detail:'Подключение…',session:null};
 let reveal;
 const firstPeer=new Promise(resolve=>{reveal=resolve;});
 coop.session=await connectCoop({role,room,onState:p=>{coop.peer=p;if(p)reveal(p);},onStatus:(status,detail)=>{coop.status=status;coop.detail=detail??'';}});
 if(hosting)coop.session.publish({campaign:coop.campaign,teamVersion:1,homeVersion:1});
 else{
  // Read the host's world ID before creating the economy or moving the guest.
  // A 2.2 host has no campaign; playing alongside it still works unsaved.
  let timer;const first=coop.peer??await Promise.race([firstPeer,new Promise(r=>{timer=setTimeout(()=>r(null),14000);})]);clearTimeout(timer);
  if(!first){coop.session.close();throw new Error('Ведущий не ответил. Убедись, что мир открыт у напарника, или попроси новую ссылку.');}
  if(first?.teamVersion===1)coop.teamVersion=1;
  if(first?.homeVersion===1)coop.homeVersion=1;
  if(isCampaign(first?.campaign)){
   coop.campaign=first.campaign;
   const previous=coopSaves.load('guest',coop.campaign);
   coop.initial=previous.world?.data??null;coop.warning=previous.warning;
  }
 }
 const ok=await start('coop',false,coop);
 if(!ok){coop.session.close();throw new Error('Не удалось запустить мир. Проверь WebGL 2 и повтори вход.');}
 if(hosting)open('coop');
 return ok;
}
async function start(mode,wantsSave,coop=null,newName){
 if(loading)return;loading=true;close();if(ui.setLoading)ui.setLoading(true);else ui.notify('Готовлю экспедицию…');
 try {
  if(!begin){const [m]=await Promise.all([import('./game.js'),prepareCatalog()]);begin=m.createGame;}
  else await prepareCatalog();
  if(app){app.stop();app=null;}
  app=await begin({ui,mode,wantsSave,storage,settings,option,open,close,hasSave,coop,profile,newName,toMenu:()=>{const out=app;out?.save();active=false;close();ui.showGame(false);ui.setCrew?.(null);out?.stop();app=null;if(import.meta.env.DEV||import.meta.env.VITE_QA==='1')delete window.__banana;ui.resume.disabled=!hasSave();}});
  active=true;ui.showGame(true);ui.dismiss?.();if(app.warning)ui.notify(app.warning);if(coop?.campaign||mode==='normal')app.save();ui.canvas.focus({preventScroll:true});
  if((import.meta.env.DEV||import.meta.env.VITE_QA==='1')&&query.get('test')==='1')window.__banana=app.tests;
  return true;
 }catch(e){active=false;ui.showGame(false);console.error('Запуск Banana Imperium',e);ui.notify(e?.userFacing?e.message:'Не удалось запустить 3D. Проверь поддержку WebGL 2, подключение и повтори запуск.');}
 finally{loading=false;ui.setLoading?.(false);}
}
window.addEventListener('keydown',ev=>{if(ev.code==='Escape'&&ev.target?.matches?.('input.cb-search'))return;if(active&&!openPanel&&ev.code==='KeyU'&&!ev.repeat&&!ev.ctrlKey&&!ev.metaKey){ev.preventDefault();open('roman');return;}if(active&&!openPanel&&ev.code==='KeyG'&&!ev.repeat&&!ev.ctrlKey&&!ev.metaKey){ev.preventDefault();open('living',{tab:ev.shiftKey?'nature':'events'});return;}if(active&&!openPanel&&ev.code==='KeyT'&&!ev.repeat&&!ev.target?.closest?.('input,textarea,select,[contenteditable=true]')){ev.preventDefault();open('tycoon');return;}if(active&&!openPanel&&ev.code==='KeyB'&&!ev.repeat){ev.preventDefault();open('home');return;}if(active&&!openPanel&&app?.onPhotoKey?.(ev)){ev.preventDefault();ev.stopImmediatePropagation();return;}if(active&&!openPanel&&!ev.repeat&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&ev.code===app?.togetherKey?.()&&!ev.target?.closest?.('input,textarea,select,[contenteditable=true]')){ev.preventDefault();open('together');return;}if(active&&!openPanel&&ev.code==='Escape'&&app?.stopTogether?.()){ev.preventDefault();ev.stopImmediatePropagation();return;}if(ev.code==='Escape'&&openPanel){ev.preventDefault();ev.stopImmediatePropagation();close();}},true);
if(query.get('mode')==='survey'||query.get('mode')==='normal')start(query.get('mode'),true);

if(/^[0-9a-f]{32}$/.test(invite))open('coop');
