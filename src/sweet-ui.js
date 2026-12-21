import {localeTag,tr} from './i18n.js';
import './sweet-ui.css';
import {PLOTS} from './sweet-build.js';
import {renderSweetLife} from './sweet-life-panel.js';
import {openStudio} from './sweet-editor.js';
import {extent} from './sweet-scene.js';

const tabs={realty:'Недвижимость',build:'Строительство',furniture:'Мебель',garden:'Сад',kitchen:'Кухня',pets:'Питомцы',stock:'Хранилище',photo:'Фотоальбом'};
const coin=n=>tr('{0} ден.',n.toLocaleString(localeTag()));
function select(kit,parent,label,map,current,change){
 const l=kit.e('label','sh-control',label,parent),d=kit.e('select','',undefined,l);
 for(const [id,name] of map){const o=kit.e('option','',name,d);o.value=id;}
 d.setAttribute('aria-label',label);d.value=current;d.onchange=()=>change(d.value);return d;
}
function download(name,url){
 const a=document.createElement('a');a.href=url;a.download=name;a.click();
}
export function renderSweetHome(parent,kit,api,data={}){
 parent.dataset.panel='home';
 const active=tabs[data.tab]?data.tab:'realty';
 const plot=PLOTS.find(p=>p.id===(data.plot||api.selected))??PLOTS[0];
 api.selected=plot.id;
 const move=(tab=active,id=plot.id)=>api.open(tab,id);
 const owned=api.state.build.owned[plot.id];
 const editor=active==='build'||active==='furniture';
 if(editor&&api.ready&&owned&&api.near===plot.id){
  openStudio(parent,api,plot,active,data.project);return;
 }
 const intro=kit.e('header','sh-mast',undefined,parent);
 kit.e('span','sh-kicker','SWEET HOME · БАНАНОВАЯ ИМПЕРИЯ',intro);
 kit.e('strong','sh-balance','Общая казна · '+coin(api.money),intro);
 const nav=kit.e('nav','sh-tabs',undefined,parent);nav.setAttribute('aria-label','Разделы дома');
 for(const [id,name] of Object.entries(tabs)){
  const b=kit.button(name,()=>move(id),nav);b.setAttribute('aria-pressed',String(active===id));
 }
 if(!api.ready){kit.e('p','sh-note','Ждём план дома от ведущего. Старому клиенту нужно обновить страницу.',parent);return;}
 if(active==='realty'){
  const choices=kit.e('div','sh-real-estate',undefined,parent);
  for(const site of data.plot?[plot,...PLOTS.filter(p=>p.id!==plot.id)]:PLOTS){
   const card=kit.e('article','sh-lot',undefined,choices);
   card.dataset.region=site.id;const them=api.state.build.owned[site.id],z=extent(site);
   card.classList.toggle('sh-lot-active',plot.id===site.id);
   kit.e('small','sh-kicker',them?'ВАШ УЧАСТОК':tr('{0} м²',z.width*z.depth)+' · '+coin(site.price),card);
   kit.e('h3','',site.name,card);kit.e('p','',site.description,card);
   const actions=kit.e('div','sh-tools-row',undefined,card);
   if(!them&&site.estate)kit.button('С обстановкой · '+coin(site.estate.price),()=>{
    api.selected=site.id;api.run('plotBuy',[site.id,'estate']);
   },actions,'gold-button');
   if(!them)kit.button(site.estate?'Только земля · '+coin(site.price):'Купить участок',()=>{api.selected=site.id;api.run('plotBuy',[site.id]);},actions,site.estate?'':'gold-button');
   else if(api.near===site.id)kit.button('Строить',()=>move('build',site.id),actions,'gold-button');
   else kit.button('Выбрать',()=>move('realty',site.id),actions);
   kit.button('Поставить метку',()=>api.mark(site.id),actions);
  }
  if(api.export){
   const backup=kit.e('div','sh-tools-row',undefined,parent);
   kit.button('Скачать резервную копию мира',()=>{
    try{const u=URL.createObjectURL(new Blob([api.export()],{type:'application/json'}));download('Banana-Imperium-Sweet-Home.banana.json',u);setTimeout(()=>URL.revokeObjectURL(u),1200);}
    catch(e){kit.e('p','sh-note',e.message,backup);}
   },backup);
  }
  if(owned)kit.e('p','sh-note',api.near===plot.id?'Выбери «Строить», чтобы увидеть дом на участке и расставить мебель.':'Поставь метку и подойди к участку. На месте появится кнопка «Строить».',parent);
  return;
 }
 if(active==='photo'){
  if(api.album){
   const gallery=kit.e('div','',undefined,parent);
   import('./together-gallery.js').then(({renderGallery})=>{
    if(gallery.isConnected)renderGallery(gallery,kit,{album:api.album,photo:api.photo,compact:true});
   }).catch(()=>kit.e('p','sh-note','Не удалось открыть альбом.',gallery));
  }else{
   kit.button('Войти в фоторежим',()=>api.photo(),parent,'gold-button');
   for(const entry of api.photos()){
    const img=kit.e('img','',undefined,parent);img.src=entry.image;img.alt='Снимок в игре';img.loading='lazy';
    kit.button('Скачать снимок',()=>download('Banana-'+entry.at+'.jpg',entry.image),parent);
   }
  }
  return;
 }
 select(kit,parent,'Участок',PLOTS.map(p=>[p.id,p.name]),plot.id,id=>move(active,id));
 if(editor){
  if(!owned){
   kit.e('p','sh-note','Сначала купи участок в разделе «Недвижимость».',parent);
   kit.button('Выбрать участок',()=>move('realty'),parent,'gold-button');
  }else{
   kit.e('p','sh-note','Подойди к участку, чтобы строить и менять обстановку.',parent);
   kit.button('Поставить метку',()=>api.mark(plot.id),parent,'gold-button');
  }
  if(api.near&&api.state.build.owned[api.near])kit.button('Строить здесь',()=>move('build',api.near),parent);
 }
 else renderSweetLife(active,parent,kit,{life:api.state.life,plot,role:api.role,owned:api.state.build.owned,coop:api.coop,
   now:api.clock(),clock:api.clock,money:api.money,run:(op,args)=>api.run(op,args)});
}
