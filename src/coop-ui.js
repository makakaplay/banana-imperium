import {t,tr,localeTag} from './i18n.js';
import {normalizeProfile,HATS,WEAR,COLORS,createWardrobe} from './wardrobe.js';
import {ROMAN_GARMENTS} from './roman-wardrobe.js';
import './wardrobe.css';
import {createWorldLibrary} from './save.js';

function control(parent,kit,caption,type,value){
 const row=kit.e('label','bi-field',undefined,parent);kit.e('span','',caption,row);
 const field=kit.e(type,'',undefined,row);field.value=value??'';field.setAttribute('aria-label',caption);return field;
}
const invitation=room=>{const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('room',room);return u.href;};
function shared(parent,kit,room){
 const code=control(parent,kit,'Приглашение','input',invitation(room)); code.readOnly=true;
 const state=kit.e('span','bi-copy-feedback','',parent);state.setAttribute('role','status');
 kit.button('Копировать приглашение',async()=>{
  try{await navigator.clipboard.writeText(code.value);state.textContent='Приглашение скопировано.';}
  catch{
   code.focus();code.select();
   state.textContent=document.execCommand?.('copy')?'Приглашение скопировано.':'Скопируй выделенную ссылку.';
  }
 },parent);
}

const help={
 blue:'Кобальтовый мех',pink:'Розовый мех',
 none:'Без дополнений',straw:'Солома, морская лента и перья',laurel:'Лавровые листья с золотым отливом',
 captain:'Индиго, сукно и латунный кант',scarf:'Красная ткань и бронзовая застёжка',
 satchel:'Кожа, пряжка и походный компас',cape:'Бордовое сукно с золотой каймой'
};
function profileFields(parent,kit,api,{compact=false,onChange=()=>{}}={}){
 const before=normalizeProfile(api.getProfile());
 let current=before;
 parent.classList.add('bi-profile-fields');
 if(compact)parent.classList.add('bi-profile-compact');
 const named=kit.e('div','bi-pref-biography',undefined,parent);
 const nick=control(named,kit,'Ник','input',current.name);
 nick.type='text';nick.maxLength=32;nick.autocomplete='off';nick.placeholder='Маринус';nick.spellcheck=false;
 const nickLimit=kit.e('small','bi-nick-count',undefined,named);nickLimit.setAttribute('aria-hidden','true');
 const colors=kit.e('fieldset','bi-colors',undefined,parent);
 kit.e('legend','', 'Цвет макаки',colors);
 const colorOptions=kit.e('div','bi-color-options',undefined,colors);
 const name='bi-macaque-color';
 let chosen=current.color;
 for(const [color,title]of Object.entries(COLORS)){
  const label=kit.e('label','bi-color-card',undefined,colorOptions);
  label.dataset.color=color;
  const input=kit.e('input','',undefined,label);
  input.type='radio';input.name=name;input.value=color;input.checked=color===chosen;input.setAttribute('aria-label',title);
  const icon=kit.e('span','bi-coat-dot',undefined,label);icon.setAttribute('aria-hidden','true');
  kit.e('strong','',title,label);
  const check=kit.e('span','bi-coat-check','✓',label);check.setAttribute('aria-hidden','true');
  input.addEventListener('change',()=>{if(input.checked){chosen=color;save();}});
 }
 const garments=kit.e('div','bi-garment-selects',undefined,parent);
 const hat=control(garments,kit,'Головной убор','select'),wear=control(garments,kit,'Одежда и аксессуары','select');
 for(const [key,title]of Object.entries(HATS)){if(Object.hasOwn(ROMAN_GARMENTS,key))continue;const p=kit.e('option','',title,hat);p.value=key;}
 for(const [key,title]of Object.entries(WEAR)){if(Object.hasOwn(ROMAN_GARMENTS,key))continue;const p=kit.e('option','',title,wear);p.value=key;}
 hat.value=current.hat;wear.value=current.wear;
 const note=compact?null:kit.e('small','bi-fabric-note',undefined,parent);
 let changedLast='hat';
 function adorn(p){
  nickLimit.textContent=Array.from(p.name).length+' / 16';
  if(note)note.textContent=help[p[changedLast]]??'Образ из гардероба Together Forever';
  onChange(p);
 }
 function save(){
  const p=normalizeProfile({name:nick.value,hat:hat.value,wear:wear.value,color:chosen});
  if(p.name!==current.name||p.hat!==current.hat||p.wear!==current.wear||p.color!==current.color){
   current=p;api.setProfile(p);
  }
  adorn(current);
 }
 hat.onchange=()=>{changedLast='hat';save();};wear.onchange=()=>{changedLast='wear';save();};
 nick.addEventListener('input',event=>{
  if(event.isComposing)return;
  const chars=Array.from(nick.value);
  if(chars.length>16)nick.value=chars.slice(0,16).join('');
  save();
 });
 nick.addEventListener('compositionend',save);
 nick.addEventListener('blur',()=>{save();nick.value=current.name;});
 adorn(current);
 return save;
}

// The existing game renderer is not needed to open the wardrobe from the
// title screen. A separate small transparent canvas renders only changed
// previews, never an animation loop. Release its GPU context on panel close.
function dressStage(parent,kit,getPartner=()=>null){
 let profile=normalizeProfile(), angle=.24, flipped=false, pending=0;
 let avatar,wardrobe,renderer,scene,camera,observer,layoutWatch,dead=false,pair=false,friend=null,friendWardrobe=null,friendLoading=false,loadFriend=null;
 let sizedWidth=0,sizedHeight=0,sizedDpr=0;
 const figure=kit.e('figure','bi-fitting',undefined,parent);
 const stage=kit.e('div','bi-fit-stage',undefined,figure);
 const heading=kit.e('span','bi-fit-ordinal','ATELIER • FIG. 01',stage);heading.setAttribute('aria-hidden','true');
 const title=kit.e('span','bi-fit-title','Примерка',stage);title.setAttribute('aria-hidden','true');
 const preview=kit.e('canvas','bi-fit-canvas',undefined,stage);
 preview.setAttribute('role','img');preview.setAttribute('aria-label','Трёхмерная модель макаки');
 const status=kit.e('span','bi-fit-status','Загружаю примерку…',stage);
 status.setAttribute('role','status');
 const info=kit.e('figcaption','bi-fit-caption',undefined,figure);
 const caption=kit.e('div','bi-fit-name',undefined,info);
 const nick=kit.e('strong','',profile.name,caption);
 nick.dataset.noI18n='';
 const detail=kit.e('span','',help[profile.color],caption);
 const turn=kit.button('Повернуть',()=>{
   flipped=!flipped;angle=flipped?Math.PI-.3:.24;
   turn.setAttribute('aria-pressed',String(flipped));
   turn.setAttribute('aria-label',flipped?'Показать макаку спереди':'Показать макаку со спины');
   schedule();
 },info,'bi-fit-turn secondary');
 turn.setAttribute('aria-pressed','false');turn.setAttribute('aria-label','Показать макаку со спины');
 turn.disabled=true;
 const showPair=kit.button('Примерить вдвоём',()=>{
  pair=!pair;showPair.textContent=pair?'Смотреть по одному':'Примерить вдвоём';
  showPair.setAttribute('aria-pressed',String(pair));if(pair)loadFriend?.();schedule();
 },info,'bi-fit-turn secondary');
 showPair.setAttribute('aria-pressed','false');
 function render(){
  pending=0;
  if(dead||!renderer||!avatar)return;
  const width=preview.clientWidth,height=preview.clientHeight;
  if(width<2||height<2)return;
  const dpr=Math.min(globalThis.devicePixelRatio||1,1.35);
  if(sizedWidth!==width||sizedHeight!==height||sizedDpr!==dpr){
   renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
   sizedWidth=width;sizedHeight=height;sizedDpr=dpr;
  }
  camera.aspect=width/height;
  camera.fov=camera.aspect<.83 ? 31+(1-camera.aspect)*12 : 32;
  camera.updateProjectionMatrix();
  avatar.group.rotation.y=angle;
  wardrobe.apply(profile);
  avatar.group.position.x=pair&&friend?-.42:0;
  if(friend){
   friend.group.visible=pair;friend.group.rotation.y=angle-.17;
   friendWardrobe.apply(normalizeProfile(getPartner()??{color:profile.color==='blue'?'pink':'blue',name:'Напарник',hat:'tfBloom',wear:'tfLinen'}));
  }
  camera.position.z=pair&&friend?3.7:2.95;camera.lookAt(0,1.06,0);
  renderer.render(scene,camera);
  status.hidden=true;figure.classList.add('is-ready');
 }
 function schedule(){
  if(!dead&&!pending&&renderer&&avatar)pending=requestAnimationFrame(render);
 }
 function update(value){
  const repaint=profile.hat!==value.hat||profile.wear!==value.wear||profile.color!==value.color;
  profile=value;
  figure.dataset.color=profile.color;
  nick.textContent=profile.name;
  detail.textContent=help[profile.color];
  preview.setAttribute('aria-label',tr('{0} макака, {1}, {2}',t(COLORS[profile.color]),t(HATS[profile.hat]),t(WEAR[profile.wear])));
  if(repaint)schedule();
 }
 function release(){
  if(dead)return;dead=true;
  if(pending)cancelAnimationFrame(pending);
  observer?.disconnect();layoutWatch?.disconnect();wardrobe?.dispose();avatar?.dispose();friendWardrobe?.dispose();friend?.dispose();
  renderer?.dispose();renderer?.forceContextLoss();
 }
 const panel=parent.closest('.modal');
 layoutWatch=new MutationObserver(()=>{if(!figure.isConnected||panel?.hidden)release();});
 layoutWatch.observe(parent,{childList:true});
 if(panel)layoutWatch.observe(panel,{attributes:true,attributeFilter:['hidden']});
 Promise.all([import('three'),import('./avatar.js')]).then(async([T,{createAvatar}])=>{
  if(dead)return;
  const model=await createAvatar();
  if(dead){model.dispose();return;}
  avatar=model;wardrobe=createWardrobe(model,{showName:false});
  try{renderer=new T.WebGLRenderer({canvas:preview,alpha:true,antialias:true,powerPreference:'low-power'});}
  catch{throw new Error('preview unavailable');}
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23;
  renderer.setClearColor(0x000000,0);
  scene=new T.Scene();scene.add(avatar.group,new T.HemisphereLight('#fff8eb','#62627d',1.72));
  const key=new T.DirectionalLight('#fff0d6',2.55),rim=new T.DirectionalLight('#ffd29e',2.92),
      fill=new T.DirectionalLight('#c2defd',.56);
  key.position.set(1.7,2.4,3);
  rim.position.set(-1.6,2.6,-1.5);
  fill.position.set(-2.2,1.6,1.7);
  scene.add(key,rim,fill);
  loadFriend=async()=>{
   if(friend||friendLoading||dead)return;
   friendLoading=true;
   try{const mate=await createAvatar();if(dead){mate.dispose();return;}
    friend=mate;friend.group.position.x=.42;friend.setQuality('low');friend.update(.15);friendWardrobe=createWardrobe(friend,{showName:false});
    scene.add(friend.group);schedule();
   }catch{}finally{friendLoading=false;}
  };
  if(pair)loadFriend();
  camera=new T.PerspectiveCamera(32,1,.04,24);
  camera.position.set(.13,1.34,2.95);camera.lookAt(0,1.06,0);
  avatar.setQuality('medium');avatar.update(.15);turn.disabled=false;
  if(typeof ResizeObserver==='function'){observer=new ResizeObserver(schedule);observer.observe(preview);}
  schedule();
 }).catch(()=>{
  if(!dead)status.textContent='3D-примерка здесь недоступна. Выбранный образ всё равно сохранится.';
 });
 // Pointer drag is optional; the same action is reachable by keyboard.
 let drag=null;
 preview.addEventListener('pointerdown',e=>{
  if(!renderer||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,angle};
  try{preview.setPointerCapture(e.pointerId);}catch{}
 });
 preview.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag?.id)return;
  angle=drag.angle+(e.clientX-drag.x)*.012;schedule();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(type,()=>{drag=null;});
 return update;
}
const displayDate={format:date=>new Intl.DateTimeFormat(localeTag(),{dateStyle:'short',timeStyle:'medium'}).format(date)};
const stamp=time=>time?displayDate.format(time):'нет отметки времени';
function downloadWorld(text){
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 const a=document.createElement('a');
 a.href=url;a.download='Banana-Imperium-World.banana.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1200);
}
function crewStatus(parent,kit,api,sharing){
 const card=kit.e('div','bi-saved-world',undefined,parent);
 const title=kit.e('strong','bi-connection-state','',card);title.setAttribute('role','status');
 const info=kit.e('small','bi-confirmed-save','',card);
 function update(){
  const connection=api.connection,status=connection?.status??'waiting';
  const unavailable=status==='closed'||status==='error';
  sharing.hidden=unavailable;
  let line=connection?.detail||'Ждём напарника…';
  if(status==='connected'&&!connection?.peer)line='Сверяем данные мира…';
  if(unavailable&&api.coopRole==='host')line='Комната закрыта. Сохрани мир и открой его заново из главного меню.';
  if(title.textContent!==line)title.textContent=line;
  const time=api.savedAt?.();
  const saved=time?'Сохранено в этом браузере: '+stamp(time):'Браузер ещё не подтвердил сохранение.';
  if(info.textContent!==saved)info.textContent=saved;
 }
 update();
 const modal=parent.closest('.modal');
 const timer=setInterval(()=>{
  if(!card.isConnected||modal?.hidden){clearInterval(timer);return;}
  update();
 },650);
}
function renderWorldLibrary(parent,kit,api,library){
 const kind='coop-host',current=library.current(kind),items=library.list(kind),copies=library.recoveries(kind);
 if(!current&&!items.length&&!copies.length)return;
 const box=kit.e('details','bi-crew-library',undefined,parent);
 kit.e('summary','','Мои миры и резервные копии',box);
 kit.e('p','','Копии хранятся в этом браузере. Для переноса на другое устройство скачай файл мира.',box);
 const status=kit.e('p','bi-room-status','',box);status.setAttribute('role','status');
 function run(fn){
  try{fn();}
  catch(e){status.textContent=e.message;status.scrollIntoView({block:'nearest'});}
 }
 const reopen=()=>api.open('coop');
 if(current){
  const card=kit.e('div','bi-saved-world',undefined,box);
  const title=control(card,kit,'Имя текущего мира','input',current.name);
  title.maxLength=36;
  const actions=kit.e('div','actions',undefined,card);
  kit.button('Изменить имя',()=>run(()=>{library.rename(kind,'current',title.value);reopen();}),actions);
  kit.button('Создать копию',()=>run(()=>{library.archive(kind,title.value);reopen();}),actions);
 }
 for(const item of items){
  const card=kit.e('div','bi-saved-world',undefined,box);
  const worldTitle=kit.e('strong','',item.name,card);
  if(!item.damaged)worldTitle.dataset.noI18n='';
  if(!item.damaged)kit.e('small','',stamp(item.savedAt),card);
  const actions=kit.e('div','actions',undefined,card);
  if(!item.damaged){
   kit.button('Открыть мир',()=>run(()=>{
    if(current&&!confirm(tr('Открыть «{0}»? Текущий мир останется в архиве.',item.name)))return;
    if(current)library.archive(kind);
    library.restore(kind,item.id);reopen();
   }),actions);
   kit.button('Скачать копию',()=>run(()=>downloadWorld(library.export(kind,item.id))),actions);
  }
  kit.button('Удалить копию',()=>run(()=>{
   if(confirm(tr('Удалить из архива «{0}»? Текущий мир останется без изменений.',item.name))){
    library.remove(kind,item.id);reopen();
   }
  }),actions);
 }
 if(copies.length){
  const variants={'backup':'Предыдущая запись','pre-import':'До замены мира','pre-universe':'До обновления 3.0','pre-archive':'До обновления архива'};
  const recovery=kit.e('div','bi-saved-world',undefined,box);
  kit.e('strong','','Восстановление',recovery);
  const select=control(recovery,kit,'Выбери резервную копию','select');
  for(const copy of copies){
   const option=kit.e('option','',variants[copy.id]+' · '+stamp(copy.savedAt),select);
   option.value=copy.id;
  }
  kit.button('Восстановить мир',()=>run(()=>{
   if(!confirm(tr('Вернуться к выбранной записи? Текущий мир останется в резервной копии.')))return;
   library.recover(kind,select.value);reopen();
  }),recovery);
 }
}
export function renderCoopPanel(id,parent,kit,api){
 parent.dataset.panel=id;
 if(id==='wardrobe'){
  const intro=kit.e('div','bi-tailor-intro',undefined,parent);
  kit.e('span','bi-tailor-kicker','МАСТЕРСКАЯ • ЭКСПЕДИЦИЯ',intro);
  kit.e('p','','Собери образ макаки. Напарник увидит твой цвет, ник и наряд в игре.',intro);
  const studio=kit.e('div','bi-tailor',undefined,parent);
  const update=dressStage(studio,kit,()=>api.partnerProfile?.());
  const entries=kit.e('div','bi-tailor-controls',undefined,studio);
  const apply=profileFields(entries,kit,api,{onChange:update});
  const done=kit.e('div','bi-tailor-done',undefined,entries);
  kit.button('Готово',()=>{apply();api.close();},done,'gold-button');
  kit.e('small','','Образ сохраняется на этом устройстве.',done);
  return;
 }
 if(api.room){
  kit.e('p','',api.coopRole==='host'?'Мир сохраняется в этом браузере. Чтобы вернуться после выхода, выбери «Продолжить мир» и отправь новое приглашение.':'Положение персонажа сохраняется в твоём браузере. Общая казна, вещи, корабли и хозяйство сохраняются с миром у ведущего.',parent);
  const sharing=kit.e('div','bi-crew-invitation',undefined,parent);
  shared(sharing,kit,api.room);
  crewStatus(parent,kit,api,sharing);
  const buttons=kit.e('div','actions',undefined,parent);
  kit.button(api.coopRole==='host'?'Сохранить мир':'Сохранить мою позицию',()=>api.save?.(true),buttons);
  kit.button('Гардероб',()=>api.open('wardrobe'),buttons);
  kit.button('Вернуться в игру',()=>api.close(),buttons,'gold-button');return;
 }
 kit.e('p','','Рюкзаки личные. Казна, груз, флот и плантация общие. Управлять ими могут оба. Мир хранится у ведущего; одиночная игра не меняется.',parent);
 const saved=api.stored?.world,library=createWorldLibrary(api.storage);
 if(saved){
  const card=kit.e('div','bi-saved-world',undefined,parent);
  kit.e('strong','',library.current('coop-host')?.name||'Сохранённый мир на двоих',card);
  const localTime=new Intl.DateTimeFormat(localeTag(),{dateStyle:'short',timeStyle:'short'}).format(saved.savedAt);
  kit.e('small','','Последнее сохранение: '+localTime,card);
 }
 if(api.stored?.warning)kit.e('p','bi-room-status',api.stored.warning,parent);
 const forms=kit.e('div','bi-crew-form',undefined,parent);
 const apply=profileFields(forms,kit,api,{compact:true});
 const code=control(forms,kit,'Код или ссылка','input',api.invite??'');
 code.placeholder='Вставь приглашение друга';code.autocomplete='off';code.spellcheck=false;code.maxLength=400;
 const state=kit.e('p','bi-room-status','',parent);state.setAttribute('role','status');
 const buttons=kit.e('div','actions',undefined,parent);
 let busy=false;
 function run(role,resume=false){
  if(busy)return;
  apply();let room=code.value.trim();
  if(role==='guest'){
   try{room=new URL(room).searchParams.get('room')??'';}catch{}
   room=room.toLowerCase();
   if(!/^[a-f0-9]{32}$/.test(room)){state.textContent='Нужна ссылка-приглашение или код комнаты из 32 символов.';code.focus();return;}
  }
  busy=true;
  const disabled=[...parent.querySelectorAll('button:enabled,input:enabled,select:enabled')];
  for(const b of disabled)b.disabled=true;
  state.textContent='Подключаюсь к комнате…';
  const retry=message=>{busy=false;state.textContent=message;
   for(const b of disabled)b.disabled=false;};
  api.startRoom(role,room,resume).then(started=>{if(!started)retry('');}).catch(err=>retry(err?.message??'Не удалось подключиться'));
 }
 if(saved)kit.button('Продолжить мир',()=>run('host',true),buttons,'gold-button');
 kit.button('Создать комнату',()=>run('host'),buttons,saved?'':'gold-button');
 kit.button('Войти по коду',()=>run('guest'),buttons);
 const files=kit.e('div','actions bi-world-files',undefined,parent);
 const input=kit.e('input','',undefined,files);input.hidden=true;input.type='file';input.accept='.json,.banana,application/json';
 input.onchange=async()=>{
  const f=input.files?.[0];input.value='';if(!f)return;
  try{if(await api.importFile(f))api.open('coop');}catch(e){state.textContent=e.message;}
 };
 kit.button('Импортировать мир',()=>input.click(),files);
 if(saved)kit.button('Скачать сохранение',async()=>{
  try{
   downloadWorld(api.storage?library.export('coop-host'):await api.exportFile());
  }catch(e){state.textContent=e.message;}
 },files);

 if(api.storage)renderWorldLibrary(parent,kit,api,library);
 code.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run('guest');}});
}
