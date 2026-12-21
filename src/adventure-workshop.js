import {localeTag} from './i18n.js';
import * as T from 'three';
import {VESSELS} from './economy-config.js';
import './transport-catalog.css';
import {LAND_CATALOG,PAINTS,SHOPS,supports,shopAt,canPilot,canDrive,metrics,resale,vehicleSpot,TUNE} from './adventure-garage.js';
import {createLandVehicle} from './land-transport.js';
import {createVessel} from './marine/vessels.js';

// One turntable is leased only while a workshop is visible. No animation
// frame or extra WebGL context is consumed by the ordinary fleet catalogue.
let leased=null,retireTimer;
function preview(host,id,edition,land,k){
 let renderer;
 try{
  clearTimeout(retireTimer);
  if(!leased||leased.getContext().isContextLost())leased=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  renderer=leased;
 }catch{host.textContent='Предпросмотр недоступен на этом устройстве.';return;}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,140);
 const obj=land?createLandVehicle(id,edition):createVessel(id,0,edition);
 const box=new T.Box3().setFromObject(obj),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 obj.position.sub(center);
 const sun=new T.DirectionalLight('#fff0d6',2.24);
 sun.position.set(6,9,4);
 scene.add(obj,new T.HemisphereLight('#fffbee','#b1c8cc',1.9),sun);
 const canvas=renderer.domElement;
 canvas.setAttribute('aria-label','Модель: '+(LAND_CATALOG[id]??VESSELS[id]).name+'. Потяни для поворота.');
 canvas.style.cssText='display:block;width:100%;height:clamp(146px,26vh,270px);touch-action:pan-y;cursor:grab';
 host.style.cssText='position:relative;margin:8px 0;border-radius:12px;border:1px solid #ac925d;background:radial-gradient(ellipse at 48% 32%,#456b5c 0%,#123836 70%,#102a2a)';
 host.append(canvas);
 const coords=k.e('div','',land?'TERRA  /  II':'MARE  /  II',host);
 coords.style.cssText='position:absolute;top:10px;left:13px;font-size:10px;color:#ffe1a3;letter-spacing:2px;pointer-events:none';
 let angle=.94,drag=null,prevW=0,prevH=0,disposed=false,stop=null;
 function render(){
  if(disposed||!canvas.isConnected)return;
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),aspect=w/h;
  if(w!==prevW||h!==prevH){renderer.setSize(Math.min(1100,Math.round(w*1.35)),Math.min(530,Math.round(h*1.35)),false);prevW=w;prevH=h;}
  if(stop)return;
  const radius=Math.hypot(size.x,size.z),v=Math.max(radius/aspect,size.y*.97+radius*.323)*.56;
  camera.left=-v*aspect;camera.right=v*aspect;camera.top=v;camera.bottom=-v;
  camera.position.set(36*Math.sin(angle),12.8,36*Math.cos(angle));camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  renderer.render(scene,camera);
 }
 const start=e=>{if(stop)return;drag={x:e.clientX,angle};canvas.setPointerCapture?.(e.pointerId);};
 const move=e=>{if(drag){angle=drag.angle-(e.clientX-drag.x)*.012;render();}};
 const end=()=>{drag=null;};
 const listeners={pointerdown:start,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end};
 for(const [name,fn] of Object.entries(listeners))canvas.addEventListener(name,fn);
 const ro=new ResizeObserver(render);ro.observe(canvas);
 const wrap=k.e('div','actions',undefined,host);
 wrap.style.cssText='position:absolute;right:9px;bottom:7px;display:flex;gap:4px;margin:0';
 for(const d of [-1,1]){
  const btn=k.button(d<0?'↶':'↷',()=>{angle+=.55*d;render();},wrap);
  btn.setAttribute('aria-label',d<0?'Повернуть влево':'Повернуть вправо');
  btn.style.cssText='width:40px;height:40px;min-width:40px;min-height:40px;padding:0;background:#112e2c;color:#f8deb4;border:1px solid #8e825f;border-radius:50%';
 }
 const modal=host.closest('[role="dialog"]')?.parentElement??document.body;
 const observer=new MutationObserver(()=>{
  if(host.isConnected&&!host.closest('[hidden]'))return;
  disposed=true;observer.disconnect();ro.disconnect();stop?.();
  for(const [name,fn] of Object.entries(listeners))canvas.removeEventListener(name,fn);
  const resources=new Set();
  obj.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map);}});
  for(const a of resources)a.dispose();
  if(canvas.parentElement===host){
   canvas.remove();
   retireTimer=setTimeout(()=>{if(leased===renderer&&!canvas.isConnected){renderer.dispose();renderer.forceContextLoss();leased=null;}},740);
  }
 });
 observer.observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 render();
 return async button=>{
  if(stop){stop();return;}
  button.disabled=true;
  try{
   const {trial}=await import('./transport-trial.js');
   if(disposed||!host.isConnected)return;
   button.textContent='Закончить тест-драйв';
   stop=trial({host,renderer,object:obj,land,edition,id,onDone:()=>{
    stop=null;
    if(disposed)return;
    obj.position.copy(center).multiplyScalar(-1);obj.rotation.set(0,0,0);scene.add(obj);
    button.textContent='Тест-драйв · 20 с';render();
   }});
  }catch{button.textContent='Повторить загрузку';}
  finally{button.disabled=false;}
 };
}
const catalog={...LAND_CATALOG,...VESSELS};
const landKey=id=>Object.hasOwn(LAND_CATALOG,id);
const number=(n,d=0)=>n.toLocaleString(localeTag(),{maximumFractionDigits:d});
const price=n=>number(n)+' ден.';
const shortName={bike:'Велосипед',moto:'Мотоцикл',buggy:'Пикап',quad:'Квадроцикл',dune:'Багги',jeep:'Внедорожник',chariot:'Колесница',raft:'Плот',balsa:'Бальса',canoe:'Каноэ',fishing:'Рыбацкая',trade:'Торговая',sail:'Парусник',large:'Грузовое',jetski:'Гидроцикл',speedboat:'Катер',yacht:'Яхта'};
function meter(k,parent,name,reading,fill){
 const wrapper=k.e('div','cg-meter',undefined,parent);
 k.e('span','',name,wrapper);k.e('b','',reading,wrapper);
 const track=k.e('i','',undefined,wrapper);
 k.e('em','',undefined,track).style.width=Math.min(100,Math.max(0,fill*100))+'%';
}
function previewRow(k,parent,id,edition,land){
 const m=metrics(id,edition);
 const meters=k.e('div','cg-meters',undefined,parent);
 meter(k,meters,'Скорость',number(m.speed,1)+' м/с',m.speed/27.5);
 meter(k,meters,'Разгон до 90%',number(m.seconds90,2)+' с',.48/m.seconds90);
 meter(k,meters,land?'Отклик руля¹':'Поворот',number(m.turn,land?2:0)+(land?' с':'°/с'),land?.128/m.turn:m.turn/102);
 return m;
}
export function workshop(b,k,api,data){
 const s=api.ec.state,adv=api.adventure,state=adv.state.garage,role=adv.role;
 const position=adv.position,hub=shopAt(position),shop=SHOPS[hub-1],port=shop?.port;
 const own=key=>landKey(key)?!!state.fleet[key]?.hub:s.ships.includes(key);
 const type=data.type??(data.landShop?'land':'all'),sort=data.sort??'price';
 const list=Object.keys(catalog).filter(key=>type==='mine'?own(key):type==='land'?landKey(key):type==='water'?!landKey(key):true)
  .sort((a,b)=>(sort==='speed'?metrics(b,state.fleet[b]).speed-metrics(a,state.fleet[a]).speed:sort==='type'?Number(landKey(b))-Number(landKey(a)):0)||catalog[a].cost-catalog[b].cost);
 const id=list.includes(data.garage)?data.garage:list[0];
 const open=(garage=id,extras={})=>api.open('dock',{...data,sort,type,garage:garage||'browse',...extras});
 const run=(op,...args)=>api.apply(adv.run('garage.'+op,[id,...args]));
 const box=k.e('div','comfort-garage',undefined,b);
 const actions=(host=box)=>k.e('div','actions cg-actions',undefined,host);
 const note=(v,host=box)=>k.e('p','cg-note',v,host);
 const top=k.e('div','cg-top',undefined,box);
 if(port)k.button('← Причал',()=>api.open('dock',{harbor:hub===1?'jungle':'rome'}),top,'secondary');
 else k.e('span','',shop?.name??'Путевой каталог',top);
 k.e('strong','',price(s.money),top);
 const tabs=k.e('div','cg-tabs',undefined,box);
 for(const [key,name]of [['all','Все'],['land','Суша'],['water','Вода'],['mine','Мой транспорт']]){
  const btn=k.button(name,()=>open(key==='mine'?(state.active||s.vessel):id,{type:key}),tabs,'secondary');
  btn.setAttribute('aria-pressed',String(type===key));
 }
 if(!list.length){
  note('Собственного транспорта пока нет. Временная рыбацкая лодка бесплатна, её нельзя продать.');
  k.button('Показать каталог',()=>open('bike',{type:'all'}),actions(),'gold-button');
  return;
 }
 const land=landKey(id),item=catalog[id],edition=state.fleet[id]??{},mine=own(id);
 const papers=land?edition:s.shipPapers?.[id];
 const owner=!mine?'':papers?.owner==='crew'?'Общая собственность':papers?.owner===role?'Владелец: ты':'Владелец: напарник';
 const ownAccess=land?canDrive(state,id,role):canPilot(s,id,role);
 const active=land?state.active===id:s.vessel===id;
 const store=supports(hub,id)&&!position.aboard&&!position.diving;
 const busy=land?position.ride===id||adv.peer?.ride===id:active&&(position.aboard||adv.peer?.aboard||api.helm);
 const header=k.e('div','cg-header',undefined,box);
 k.e('span','',list.length+(list.length===1?' модель':list.length>1&&list.length<5?' модели':' моделей'),header);
 const sorting=k.e('select','',undefined,header);
 sorting.setAttribute('aria-label','Сортировка транспорта');
 for(const [key,name] of [['price','Дешевле сначала'],['speed','Быстрее сначала'],['type','По типу']]){
  const o=k.e('option','',name,sorting);o.value=key;
 }
 sorting.value=sort;sorting.onchange=()=>open('browse',{sort:sorting.value});
 const choices=k.e('div','cg-strip',undefined,box);
 let selection;
 for(const key of list){
  const cfg=catalog[key],btn=k.button('',()=>open(key),choices,'secondary');
  btn.dataset.vehicle=key;btn.setAttribute('aria-pressed',String(key===id));btn.setAttribute('aria-label',cfg.name);
  k.e('small','',landKey(key)?'СУША':'ВОДА',btn);
  k.e('strong','',shortName[key],btn);
  const title=own(key)?'✓ В гараже':price(cfg.cost);
  k.e('span','',title,btn);
  if(id===key)selection=btn;
 }
 requestAnimationFrame(()=>{if(choices.isConnected)choices.scrollLeft=selection.offsetLeft-(choices.clientWidth-selection.clientWidth)*.5;});
 const content=k.e('div','cg-content',undefined,box);
 const art=k.e('div','cg-art',undefined,content);
 const stage=k.e('div','cg-stage',undefined,art);
 const sample=preview(stage,id,edition,land,k);
 const test=k.button('Тест-драйв · 20 с',()=>sample?.(test),art,'secondary cg-try');
 test.disabled=!sample;
 const panel=k.e('div','cg-details',undefined,content);
 const custom=edition.name?' · «'+edition.name+'»':'';
 k.e('h3','cg-name',item.name+custom,panel);
 const status=mine?owner+(active?' · Активно':''):id==='fishing'?'Доступна взаймы':'Доступно к покупке';
 k.e('div','cg-price',price(item.cost)+'  ·  '+status,panel);
 const m=previewRow(k,panel,id,edition,land);
 note(number(m.speed*3.6,1)+' км/ч · '+m.seats+' места · '+(land?'без трюма':'трюм: '+m.capacity+' плодов'),panel);
 const main=actions(panel);
 if(!mine&&store){
  const buy=k.button('Купить · '+price(item.cost),()=>{
   if(land)run('acquire');
   else api.apply(api.canChangeShip()?api.ec.buy(id):{ok:false,message:'Подойди к пустому судну у причала.'});
  },main,'gold-button');
  buy.disabled=s.money<item.cost||!land&&!api.canChangeShip();
  if(s.money<item.cost)note('Не хватает '+price(item.cost-s.money)+'.',panel);
  else if(!land&&!api.canChangeShip())note('Для покупки нужно пустое судно рядом. Верни его через мастерскую.',panel);
 }
 if(mine||id==='fishing'){
  if(land){
   const spot=vehicleSpot(state,id,position,adv.peer);
   if(!active)k.button('Выбрать',()=>run('activate'),main);
   k.button('Найти на карте',()=>{api.setDestination(spot);api.open('map',{vehicle:id});},main,'secondary');
   if(store&&ownAccess)k.button('Вызвать сюда',()=>run('call'),main,'gold-button').disabled=!!busy;
  }else if(active){
   k.button('Найти на карте',()=>{api.setDestination({id:'ride-'+id,name:item.name,x:api.boat.x,z:api.boat.z});api.open('map',{vehicle:id});},main,'secondary');
   if(store&&ownAccess)k.button('Вернуть к причалу',()=>run('recall'),main).disabled=!!busy;
  }else if(store){
   k.button(id==='fishing'&&!mine?'Взять взаймы':'Выбрать судно',()=>api.apply(api.canChangeShip()?api.ec.selectShip(id):{ok:false,message:'Подойди к пустому судну у причала.'}),main,'gold-button').disabled=!api.canChangeShip()||!ownAccess;
  }
 }
 if(!store){
  const applicable=SHOPS.filter(h=>supports(h.id,id)&&!h.only).sort((a,b)=>Math.hypot(position.x-a.x,position.z-a.z)-Math.hypot(position.x-b.x,position.z-b.z));
  const nearest=applicable[0];
  k.button('К магазину · '+nearest.name,()=>adv.target({...nearest,id:'shop-'+nearest.id}),main,'gold-button');
 }
 if(land)note('¹ Время поворота на 90% заданного угла. Все показатели указаны на ровном участке.');
 else note('Максимум в штиль на полном ходу. Ветер, повороты и погода меняют скорость.');
 if(!mine){
  note(land?'После покупки транспорт ждёт на стоянке магазина. Управление: E или V.':'Первая рыбацкая лодка доступна взаймы. Для автоматических рейсов требуется своё судно.');
  return;
 }
 if(api.cooperative){
  const crew=actions();
  if(papers?.owner===role&&store){
   const toggle=k.button(papers.shared?'Запретить напарнику вести':'Разрешить напарнику вести',()=>run('share',!papers.shared),crew,'secondary');
   toggle.disabled=!!busy;
  }
  note((papers?.shared===false?'За рулём только владелец. ':'Управлять могут оба. ')+(land?'Первый садится за руль, второй нажимает E рядом с водителем.':'На борту F передаёт штурвал.')+' Пассажиру не нужна вторая покупка.');
 }
 if(!store)return;
 if(ownAccess){
  k.e('h3','section-title','Мастерская',box);
  const palette=actions();
  for(const [index,[name,color]] of PAINTS.entries()){
   const active=index===(edition.paint||0),btn=k.button(active?'✓':'',()=>run('paint',index),palette,'cg-color');
   btn.title=name;btn.setAttribute('aria-label','Цвет: '+name);btn.setAttribute('aria-pressed',String(active));
   btn.style.background=color?'#'+color.toString(16).padStart(6,'0'):'linear-gradient(130deg,#ceb272 50%,#245e55 52%)';
  }
  const mods=actions();
  k.button(edition.trim?'Снять вымпел':'Установить вымпел',()=>run('trim',!edition.trim),mods);
  for(const key of land?['speed']:['speed','turn']){
   const title=key==='speed'?'Скорость +10%':'Поворот +18%';
   k.button(title+(edition[key]?' · ✓':' · '+TUNE[key]+' ден.'),()=>run('tune',key),mods).disabled=!!edition[key]||s.money<TUNE[key];
  }
  if(!land){
   const names=actions(),field=k.e('input','cg-ship-name',undefined,names);
   field.value=edition.name||'';field.placeholder='Название судна';field.maxLength=20;field.setAttribute('aria-label','Название судна');
   k.button('Назвать',()=>run('rename',field.value.trim()),names);
  }
 }
 const refund=resale(papers);
 if(refund&&(papers.owner===role||papers.owner==='crew')&&api.mode!=='survey'){
  const sell=actions(),button=k.button('Продать · '+price(refund),()=>{
   sell.replaceChildren();
   k.e('span','cg-confirm','Продать за '+price(refund)+' без возврата улучшений?',sell);
   k.button('Подтвердить продажу',()=>run('sell'),sell,'gold-button');
   k.button('Отмена',()=>open(),sell,'secondary');
  },sell,'secondary cg-sell');
  button.disabled=!!busy||s.route?.vessel===id||!land&&active&&api.ec.count('cargo')>0;
  if(button.disabled)note('Перед продажей освободи транспорт, разгрузи активный трюм или заверши рейс.');
  else note('Возврат: 70% уплаченной цены. Мастерская не входит в стоимость выкупа.');
 }
}
