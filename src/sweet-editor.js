// Comfort & Balance • the board owns only view state. Every operation, even
// a multi-item pattern, is quoted locally and always rebuilt by the authority.
import {Group} from 'three';
import {PROJECTS,BUNDLES,MATERIALS,drawCells,previewEdit,resale,starterItems} from './sweet-build.js';
import {makeSweetKit,makeSweetObject,CATALOG} from './sweet-assets.js';
import {mountBuilderView} from './sweet-builder-view.js';
import './sweet-editor.css';

const sections={homes:'Готовые дома',build:'Строительство',living:'Мебель',roman:'Рим',kitchen:'Кухня',bedroom:'Спальня',light:'Освещение',decor:'Декор',garden:'Сад',festival:'Праздник',sets:'Комплекты'};
const surfaces={floor:'Пол',wall:'Стены',roof:'Крыша'};
const swatches=['#f2dfbe','#d5ae78','#b77a51','#874e39','#af6257','#cf8993','#376e65','#729366','#5591a5','#394f65','#725577','#354036'];
const tools=[
 {id:'line',name:'Стена по линии',kind:'wall',unit:' / 2 м',price:4},
 {id:'area',name:'Заполнить пол',kind:'floor',unit:' / секц.',price:5},
 {id:'cover',name:'Автокрыша',kind:'roof',unit:' / секц.',price:5}
];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const round=v=>Math.round(v*2)/2,precise=v=>Math.round(v*100)/100;
const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' д.';
const isWall=k=>['wall','door','window'].includes(k);
const isBase=k=>['foundation','terrace','floor'].includes(k);
const surface=id=>Object.hasOwn(surfaces,id);
const colorOf=id=>({wall:'#dba978',floor:'#c49361',roof:'#ab5d3b',door:'#a86d42',window:'#c5935c',lamp:'#e1b976',bed:'#376e65',loveseat:'#376e65',rug:'#ad5a40',armchair:'#cb7a5a',chair:'#b57643',stove:'#985b44',hammock:'#438684',canopy:'#be7a72'}[id]||(/^r[A-Z]/.test(id)?'#9d4555':'#b2855d'));
function inCategory(d,cat){
 if(cat==='roman')return /^r[A-Z]/.test(d.id);
 if(cat==='light')return ['lamp','lantern','firepit','rLamp','rTorch','rBrazier'].includes(d.id);
 if(cat==='living')return d.category==='living'||d.category==='terrace';
 return d.category===cat;
}
// A preference on this device only: never part of a trade, room or save file.
// Search and favorites reuse the same catalog IDs and the same placement ledger.
const favoriteKey='banana-imperium/studio-favorites-3';
const normalize=s=>s.trim().toLocaleLowerCase('ru-RU').replaceAll('ё','е');
const catalogIndex=[
 ...PROJECTS.map(d=>({d,group:'homes'})),
 ...tools.map(d=>({d,group:'build'})),
 ...Object.values(CATALOG).map(d=>({d,group:d.category==='terrace'?'living':d.category,item:true})),
 ...BUNDLES.map(d=>({d,group:'sets'}))
].map(entry=>{
 const {d,item,group}=entry;
 const categories=item?Object.keys(sections).filter(s=>inCategory(d,s)):[group];
 const terms=normalize([d.name,...categories.map(s=>sections[s])].join(' '));
 return {...entry,categories,terms};
});
function savedFavorites(){
 try{
  const data=JSON.parse(localStorage.getItem(favoriteKey)||'[]');
  if(Array.isArray(data))return new Set(catalogIndex.filter(({d})=>data.includes(d.id)).map(({d})=>d.id));
 }catch{/* Blocked storage or an invalid preference must not lock the studio. */}
 return new Set();
}
function iconGroup(kinds,color){
 const g=new Group();
 for(const [i,id] of kinds.entries()){
  const m=makeSweetObject(id,color);
  m.position.set((i%2-.5)*1.55,0,(Math.floor(i/2)-.5)*1.27);g.add(m);
 }
 return g;
}
function model(cat,d){
 if(cat==='homes'){
  const group=makeSweetKit(d.id,d);
  if(d.id==='veranda')for(const [kind,x,z,r,c] of starterItems(d).slice(4)){
   const o=makeSweetObject(kind,c);o.position.set(x,0,z);o.rotation.y=r*Math.PI/2;group.add(o);
  }
  return group;
 }
 if(cat==='sets')return iconGroup(d.items,d.color);
 if(d.kind){
  const g=new Group();
  for(let i=0;i<(d.id==='line'?2:4);i++){
   const k=makeSweetObject(d.kind,colorOf(d.kind));
   k.position.set(2*(i%2),0,2*Math.floor(i/2));g.add(k);
  }
  return g;
 }
 return makeSweetObject(d.id,colorOf(d.id));
}
function el(tag,css,parent,label){
 const node=document.createElement(tag);node.className=css;
 if(label!=null)node.textContent=label;
 if(parent)parent.append(node);return node;
}
function btn(parent,name,text,fn,title=text){
 const node=el('button','',parent,text);node.type='button';node.dataset.action=name;
 node.title=title;if(title)node.setAttribute('aria-label',title);node.onclick=fn;
 return node;
}
function press(b,on){b.setAttribute('aria-pressed',String(!!on));}
function scrolling(host){
 host.onwheel=e=>{
  if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&host.scrollWidth>host.clientWidth){
   e.preventDefault();host.scrollLeft+=e.deltaY;
  }
 };
}
const same=(a,b)=>a?.id===b?.id&&a?.plot===b?.plot;
const kitPos=p=>({x:p.kitX||0,z:p.kitZ||0});
export function openStudio(parent,api,plot,tab,project){
 parent.dataset.panel='studio';
 const root=el('div','cb-studio',parent),id=plot.id;
 const header=el('header','cb-header',root);
 const title=el('div','cb-title',header);
 el('small','',title,'МАСТЕРСКАЯ');el('strong','',title,plot.name);
 let personal=false,folded=false,closed=false,owned=api.state.build.owned[id],peer=null;
 let cat=project?'homes':tab==='furniture'||owned.kit?'living':owned.objects.length?'build':'homes';
 let state=null,quote=null,command=null,selected=null,stamp=null,releaseHint=0,lastBalance=-1;
 const balance=btn(header,'budget','',()=>{
  personal=!personal;refreshBalance();render();
  info(personal?'Платишь из своего кошелька. Пополнить: «Наш дом» → «Хранилище».':'Расходы и возвраты идут в общую казну.');
 },'Источник оплаты: общая казна или личный кошелёк');
 const history=el('div','cb-history',header);
 for(const [command,label,text,key] of [['undo','↶','Отменить действие','Z'],['redo','↷','Повторить действие','Y']]){
  const item=btn(history,command,label,()=>historyAction(command),text);
  item.title=text+' · Ctrl+'+key;
  item.setAttribute('aria-keyshortcuts','Control+'+key+' Meta+'+key);
 }
 btn(header,'exit','Готово ✓',()=>{close();api.close();},'Выйти из строительства');
 const stage=el('div','cb-stage',root);
 const actions=el('div','cb-rail',stage);
 const upper=el('div','cb-upper',stage);
 const measure=el('div','cb-measure',stage);
 const north=el('span','cb-north',measure);north.setAttribute('aria-hidden','true');
 const units=el('div','',measure);el('strong','',units,plot.size+' × '+plot.size+' м');
 const metric=el('small','',units);
 const status=el('span','cb-hint',stage);status.setAttribute('role','status');
 const partner=el('span','cb-partner',stage);partner.hidden=true;
 const context=el('div','cb-context',stage);context.hidden=true;
 const bottom=el('div','cb-bottom',root);
 const paint=el('div','cb-paint',bottom);paint.hidden=true;
 const controls=el('div','cb-controls',bottom);
 const toolbar=el('div','cb-tools',bottom),nav=el('nav','cb-tabs',toolbar);
 const favorites=savedFavorites();
 let filter='';
 const search=el('input','cb-search',toolbar);
 search.setAttribute('aria-label','Поиск по каталогу');
 search.type='search';search.placeholder='Поиск по всем разделам';search.autocomplete='off';search.maxLength=60;
 search.oninput=()=>{reset();folded=false;catalog();render();};
 search.onkeydown=ev=>{
  if(ev.key==='Enter'){ev.preventDefault();search.blur();}
  if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();toggleFilter('search');searchButton.focus();}
 };
 function toggleFilter(mode){
  reset();folded=false;filter=filter===mode?'':mode;
  catalog();render();
  if(filter==='search')search.focus();
 }
 const searchButton=btn(toolbar,'search','',()=>toggleFilter('search'),'Поиск');
 const favoritesButton=btn(toolbar,'favorites','★',()=>toggleFilter('favorites'),'Избранное');
 const fold=btn(toolbar,'fold','⌄',()=>{folded=!folded;foldCatalog();},'Свернуть или развернуть каталог');
 const row=el('div','cb-row',bottom);
 scrolling(nav);scrolling(row);
 let view;
 try{view=mountBuilderView(stage,{plot,onTap:tap,onDrag:drag,canDrag,onFrame:positionContext});}
 catch(e){
  root.replaceChildren();
  el('strong','cb-error',root,'Не удалось запустить камеру. Закрой другие вкладки с 3D и вернись к строительству.');
  btn(root,'exit','Выйти',api.close);return;
 }
 function camera(action){
  if(action==='inside'&&state?.mode==='kit')return;
  view.orbit(action);
  press(actions.querySelector('[data-action="grid"]'),view.view.grid);
  press(actions.querySelector('[data-action="top"]'),view.view.tilt>1.5);
  const cut=actions.querySelector('[data-action="inside"]');
  press(cut,view.view.interior);cut.textContent=view.view.interior?'⌂':'◫';
  if(action==='grid')info(view.view.grid?'Привязка: сетка 0,5 м':'Свободное размещение мебели');
  if(action==='inside')info(view.view.interior?'Интерьер · крыша и ближние стены скрыты':'Фасад · все стены и крыша видны');
 }
 for(const [key,text,title] of [
  ['home','◎','По центру участка'],['top','▽','Вид сверху или под углом'],['left','↺','Повернуть вид влево'],
  ['right','↻','Повернуть вид вправо'],['zoomIn','+','Приблизить'],['zoomOut','−','Отдалить'],
  ['inside','⌂','Интерьер или фасад'],['grid','⊞','Привязка к сетке']
 ]){
  const button=btn(actions,key,text,()=>camera(key),title);
  button.dataset.tool={home:'В центр',top:'Сверху',left:'Влево',right:'Вправо',zoomIn:'Ближе',zoomOut:'Дальше',inside:'Интерьер',grid:'Сетка'}[key];
 }
 press(actions.querySelector('[data-action="grid"]'),view.view.grid);
 press(actions.querySelector('[data-action="inside"]'),view.view.interior);
 function surfaceButtons(){
  upper.replaceChildren();upper.hidden=!owned.kit;
  if(owned.kit)for(const [key,label] of Object.entries(surfaces)){
   const b=btn(upper,'surface',label,()=>select(key,true));b.dataset.surface=key;
  }
 }
 function info(text,bad=false){
  clearTimeout(releaseHint);status.textContent=text;status.classList.toggle('bad',bad);
  releaseHint=setTimeout(hint,2600);
 }
 function hint(){
  clearTimeout(releaseHint);
  const text=!state?owned.objects.length||owned.kit?'Коснись предмета или выбери новый в каталоге':'Выбери проект или проведи первую стену':
   state.mode==='kit'?'Выбери место и поверни дом':state.mode==='paint'?'Выбери материал или оттенок':state.mode==='fill'?
   state.kind==='cover'?'Нажми внутри замкнутой комнаты':state.anchor?'Укажи вторую точку':'Укажи первую точку':
   state.mode==='bundle'?'Предметы сами займут свободные места':state.mode==='select'?'Потяни предмет, чтобы его переместить':
   state.mode==='sell'?'Выручка вернётся в выбранный кошелёк':isWall(state.kind)?'Нажми на стену, чтобы заменить секцию':'Укажи место на участке';
  status.textContent=text;status.classList.remove('bad');
 }
 function refreshBalance(){
  const m=personal?api.personal:api.money;
  if(lastBalance!==m||balance.dataset.source!==String(personal)){
   balance.dataset.source=String(personal);
   balance.textContent=(personal?'Кошелёк':'Казна')+' · '+money(m);
   lastBalance=m;
  }
  return m;
 }
 function foldCatalog(){
  row.hidden=folded||state?.mode==='paint';
  fold.textContent=row.hidden?'⌃':'⌄';
  fold.title=row.hidden?'Развернуть каталог':'Свернуть каталог';
  toolbar.hidden=state?.mode==='paint';
  press(fold,!row.hidden);
 }
 for(const [key,label] of Object.entries(sections)){
  const b=btn(nav,'tab',label,()=>{
   reset();cat=key;filter='';folded=false;catalog();render();
   b.scrollIntoView({block:'nearest',inline:'nearest'});
  });
  b.dataset.cat=key;
 }
 function catalog(){
  const searching=filter==='search',favoriteOnly=filter==='favorites';
  search.hidden=!searching;nav.hidden=searching;
  press(searchButton,searching);press(favoritesButton,favoriteOnly);
  for(const node of nav.children)press(node,!filter&&node.dataset.cat===cat);
  view.cards.reset();row.replaceChildren();row.scrollLeft=0;
  const terms=normalize(search.value).split(/\s+/).filter(Boolean);
  for(const {d,item,group,terms:index,categories} of catalogIndex){
   const matches=favoriteOnly?favorites.has(d.id):searching&&terms.length?
    terms.every(word=>index.includes(word)):categories.includes(cat);
   if(!matches)continue;
   if(item&&api.trophyUnlocked?.(d.id)===false)continue;
   const b=btn(row,'card','',()=>choose(d,group),d.name+' · '+money(d.price));
   b.dataset.card=d.id;
   b.classList.toggle('saved',favorites.has(d.id));
   const img=el('img','',b);img.alt='';img.draggable=false;
   el('strong','',b,d.name);el('small','',b,money(d.price)+(d.unit||''));
   if(group==='homes'&&owned.kit){b.disabled=true;b.title='На участке уже есть готовый дом';}
   view.cards.card(img,d.id,()=>model(group,d));
  }
  if(!row.children.length){
   const text=favoriteOnly?'Выбери предмет в каталоге и нажми ☆, чтобы добавить его сюда.':
     searching?'Ничего не найдено. Попробуй другое название.':'В этом разделе пока нет предметов.';
   el('span','cb-empty',row,text).setAttribute('role','status');
  }
  foldCatalog();
 }
 function favoriteControl(id){
  const button=btn(controls,'favorite','',()=>{
   const saved=!favorites.has(id);
   if(saved)favorites.add(id);else favorites.delete(id);
   sync();
   try{
    localStorage.setItem(favoriteKey,JSON.stringify([...favorites]));
    info(saved?'В избранном':'Убрано из избранного');
   }catch{info('Избранное доступно только до закрытия мастерской.',true);}
   if(filter==='favorites')catalog();
   else for(const child of row.children)if(child.dataset.card===id)child.classList.toggle('saved',saved);
  });
  function sync(){
   const on=favorites.has(id);
   press(button,on);button.textContent=on?'★':'☆';button.title=on?'Убрать из избранного':'В избранное';
   button.setAttribute('aria-label',button.title);
  }
  sync();
 }
 function reset(){
  if(selected)api.focus?.(null);
  selected=null;state=null;command=null;stamp=null;quote=null;
 }
 function choose(d,group=cat){
  reset();
  if(group==='homes')state={mode:'kit',kind:d.id,x:0,z:0,turn:0,card:d.id};
  else if(group==='sets')state={mode:'bundle',kind:d.id,...kitPos(owned),turn:owned.kitRot||0,card:d.id};
  else if(d.kind)state={mode:'fill',kind:d.id==='area'?'floor':d.id,color:colorOf(d.kind),x:0,z:0,card:d.id};
  else state={mode:'place',kind:d.id,x:0,z:0,turn:0,color:colorOf(d.id),card:d.id};
  state.group=group;
  if(state.mode==='place'&&view.view.interior===false&&!['roof','wall','door','window','fence'].includes(state.kind))camera('inside');
  render();
 }
 function item(key){return owned.objects.find(o=>o.id===key);}
 function select(key,openPaint=false){
  const o=item(key);
  if(!o&&!(owned.kit&&surface(key)))return;
  if(api.locked?.(id,key)){info('Этот предмет сейчас меняет напарник.',true);return;}
  reset();
  if(api.focus?.(id,key)===false){info('Этот предмет уже выбран напарником.',true);return;}
  selected=key;stamp=JSON.stringify(o||[owned[key],owned[key+'Mat']]);
  state={mode:openPaint||!o?'paint':'select',kind:o?.kind||key,x:o?.x??owned.kitX??0,z:o?.z??owned.kitZ??0,turn:o?.rot||0,
   color:o?.color||owned[key]||colorOf(key),material:o?.material||owned[key+'Mat']};
  if(key==='roof'&&view.view.interior)camera('inside');
  if((key==='floor'||key==='wall')&&!view.view.interior)camera('inside');
  render();
 }
 function positionContext(){
  const {zoom,angle,tilt,grid}=view.view;
  const direction=Math.atan2(Math.sin(angle),Math.sin(tilt)*Math.cos(angle)).toFixed(3);
  north.style.setProperty('--north',direction+'rad');
  const label=(grid?'Шаг 0,5 м':'Без сетки')+' · '+Math.round(zoom*100)+'%';
  if(metric.textContent!==label)metric.textContent=label;
  if(context.hidden||!state)return;
  const pos=view.project(state.x,state.z,1);
  const margin=6;
  context.style.left=clamp(pos.x-context.offsetWidth/2,margin,stage.clientWidth-context.offsetWidth-margin)+'px';
  const up=pos.y-context.offsetHeight-16;
  context.style.top=clamp(up<35?pos.y+24:up,margin,stage.clientHeight-context.offsetHeight-margin)+'px';
 }
 function canDrag(hit){
  if(!hit)return false;
  const d=item(hit.id);
  if((!state||state.mode==='select')&&d&&!isBase(d.kind)&&d.kind!=='roof')return !api.locked?.(id,d.id);
  return ['place','kit','move','bundle'].includes(state?.mode);
 }
 function drag(start,hit){
  if(!start||!hit)return;
  if(!state||state.mode==='select'){
   if(!item(start.id))return;
   if(start.id!==selected)select(start.id);
   if(selected!==start.id)return;
   state.mode='move';state.origin={x:state.x,z:state.z};
  }
  if(state?.mode==='move'&&state.origin)hit={x:state.origin.x+hit.x-start.x,z:state.origin.z+hit.z-start.z};
  locate(hit);
 }
 function tap(hit){
  if(!hit)return;
  if(!state||state.mode==='select'){
   if(hit.id)select(hit.id);
   else if(state?.mode==='select'){state.mode='move';locate(hit);}
   else{reset();render();}
   return;
  }
  if(state.mode==='paint'||state.mode==='sell')return;
  if(state.mode==='fill'&&state.kind!=='cover'&&(!state.anchor||state.finished)){
   const p=snapEnd(hit);
   state.anchor=p;state.finished=false;state.x=p.x;state.z=p.z;render();return;
  }
  locate(hit);
 }
 function snapEnd(hit){
  const p={x:round(hit.x),z:round(hit.z)};
  let best=.78;
  if(state.kind==='line')for(const o of owned.objects.filter(o=>isWall(o.kind))){
   for(const s of [-1,1]){
    const x=o.x+(o.rot%2?0:s),z=o.z+(o.rot%2?s:0),d=Math.hypot(x-hit.x,z-hit.z);
    if(d<best){best=d;p.x=x;p.z=z;}
   }
  }
  return p;
 }
 function locate(hit){
  if(!state)return;
  const flexible=!view.view.grid&&['place','move'].includes(state.mode)&&CATALOG[state.kind]?.category!=='build';
  const quant=flexible?precise:round;
  let x=quant(hit.x),z=quant(hit.z),turn=state.turn,replace=null;
  if(state.mode==='fill'){
   const p=snapEnd(hit);x=p.x;z=p.z;state.finished=true;
  }
  if(state.mode==='place'&&isWall(state.kind)){
   const o=item(hit.id);
   if(o&&isWall(o.kind)&&o.kind!==state.kind){x=o.x;z=o.z;turn=o.rot;replace=o.id;}
   else if(view.view.grid){
    let best=.66;
    for(const o of owned.objects.filter(o=>isWall(o.kind)))for(const i of [-1,1])for(const j of [-1,1]){
     const a=o.x+(o.rot%2?0:i)+(turn%2?0:j),b=o.z+(o.rot%2?i:0)+(turn%2?j:0);
     const d=Math.hypot(a-hit.x,b-hit.z);if(d<best){best=d;x=a;z=b;}
    }
   }
  }
  if(state.mode==='place'||state.mode==='move'){
   const def=CATALOG[state.kind];
   // Pull case goods gently toward a wall. Never force a snap through an
   // obstacle: the same authority preview must accept the suggested position.
   if(view.view.grid&&['bookcase','nightstand','wardrobe','dresser','counter','cupboard','loveseat','desk','sink','mirror','stove'].includes(def.id)){
    const hx=(turn%2?def.depth:def.width)/2,hz=(turn%2?def.width:def.depth)/2;
    const proposals=[];
    for(const w of owned.objects.filter(o=>['wall','window'].includes(o.kind))){
     const side=w.rot%2;
     if(Math.abs(side?w.z-z:w.x-x)>1.1)continue;
     const near=(v,base,h)=>base+(v<base?-1:1)*Math.ceil((h+.11)*2)/2;
     proposals.push([side?near(x,w.x,hx):x,side?z:near(z,w.z,hz)]);
    }
    if(owned.kit){
     const left=(owned.kitRot%2?2.87:3.87)-hx,top=(owned.kitRot%2?3.87:2.87)-hz;
     for(const s of [-1,1])proposals.push([(owned.kitX||0)+s*Math.floor(left*2)*.5,z],[x,(owned.kitZ||0)+s*Math.floor(top*2)*.5]);
    }
    for(const [a,b] of proposals){
     if(Math.hypot(a-hit.x,b-hit.z)>.66)continue;
     const preview=selected?previewEdit(api.state.build,'move',[id,selected,a,b,turn]):previewEdit(api.state.build,'place',[id,state.kind,a,b,turn,state.color]);
     if(preview.ok){x=a;z=b;break;}
    }
   }
  }
  if(state.x===x&&state.z===z&&state.turn===turn&&state.replace===replace&&state.mode!=='fill'&&state.mode!=='move')return;
  Object.assign(state,{x,z,turn,replace});render();
 }
 function plan(){
  if(!state)return null;
  const {kind,x,z,turn,color,material,mode,anchor,replace}=state;
  if(mode==='kit')return ['kitBuy',[id,kind,turn,x,z]];
  if(mode==='place'){
   if(replace)return ['replace',[id,replace,kind]];
   const flex=!Number.isInteger(2*x)||!Number.isInteger(2*z);
   const style=flex?material?'free:'+material:'free':material;
   return ['place',[id,kind,x,z,turn,color,...(style?[style]:[])]];
  }
  if(mode==='move'){
   const flex=!Number.isInteger(2*x)||!Number.isInteger(2*z);
   return ['move',[id,selected,x,z,turn,...(flex?['free']:[])]];
  }
  if(mode==='bundle')return ['bundle',[id,kind,x,z,turn]];
  if(mode==='paint')return [surface(selected)?'surface':state.all?'decorate':'paint',[id,selected,color,...(material?[material]:[])]];
  if(mode==='sell')return ['resell',[id,selected]];
  if(mode==='fill'&&state.finished)return ['fill',[id,kind,anchor?.x??x,anchor?.z??z,x,z,color]];
  return null;
 }
 function estimate(){
  command=plan();
  quote=command&&previewEdit(api.state.build,...command);
  if(!quote)return;
  if(quote.ok&&quote.cost>refreshBalance())quote={...quote,ok:false,message:'Не хватает '+money(quote.cost-lastBalance)};
  if(quote.ok&&state.replace&&api.locked?.(id,state.replace))quote={...quote,ok:false,message:'Секцию редактирует напарник.'};
 }
 let shown=null;
 function diagram(){
  const paintMode=state?.mode==='paint'&&quote?.ok,after=quote?.after;
  const projected=paintMode?after:owned;
  if(projected!==shown){view.sync(projected);shown=projected;}
  const data={selected,partner:peer?.id,valid:quote?.ok,showWalls:(state?.group||cat)==='build'||state?.mode==='fill'};
  if(!state||!command||state.mode==='paint'||state.mode==='sell'){
   data.anchor=state?.anchor;view.update(data);return;
  }
  const {kind,x,z,turn,color,material,mode,replace,anchor}=state;
  const sort=mode==='place'&&replace?'replace':mode;
  data.hidden=sort==='move'?selected:replace;
  data.exterior=mode==='kit'||kind==='roof'||kind==='cover';
  if(mode==='kit'){
   const d=PROJECTS.find(d=>d.id===kind);
   data.house=after||{kit:kind,kitRot:turn,kitX:x,kitZ:z,floor:d.floor,wall:d.wall};
  }
  if(sort==='place'||sort==='move'||sort==='replace')data.items=[{kind,x,z,rot:turn,color,material}];
  else if(after)data.items=after.objects.slice(owned.objects.length);
  else if(mode==='fill')data.items=drawCells(owned,kind,anchor?.x??x,anchor?.z??z,x,z,plot.size).map(o=>({...o,color}));
  else if(mode==='bundle'){
   const d=BUNDLES.find(d=>d.id===kind);
   data.items=d.items.map((k,i)=>({kind:k,x:x+1.5*(i%2),z:z+1.5*Math.floor(i/2),rot:turn,color:d.color}));
  }
  data.anchor=anchor;
  view.update(data);
 }
 function palette(){
  paint.hidden=state?.mode!=='paint';paint.replaceChildren();
  if(paint.hidden)return;
  const mat=el('div','cb-samples',paint),colors=el('div','cb-colors',paint);
  scrolling(mat);scrolling(colors);
  for(const [key,[name,col]] of Object.entries(MATERIALS)){
   const b=btn(mat,'finish',name,()=>{
    state.material=key;state.color=col;
    estimate();diagram();highlight();updateStatus();
   });
   b.dataset.mat=key;b.style.setProperty('--swatch',col);
  }
  for(const color of swatches){
   const b=btn(colors,'hue','',()=>{
    state.color=color;estimate();diagram();highlight();updateStatus();
   },'Цвет '+color);
   b.dataset.color=color;b.style.setProperty('--swatch',color);
  }
  function highlight(){
   for(const b of mat.children)press(b,b.dataset.mat===state.material);
   for(const b of colors.children)press(b,b.dataset.color===state.color);
  }
  highlight();
 }
 function historyAction(op){
  const rr=api.run(op,[id,...(personal?['personal']:[])]);
  if(rr?.ok||rr?.queued){reset();refresh(true);}
  else if(rr?.message)info(rr.message,true);
 }
 function apply(){
  if(!command||!quote?.ok||!api.ready)return;
  const [op,args]=command;
  const rr=api.run(op,[...args,...(personal?['personal']:[])]);
  if(rr?.ok||rr?.queued){
   const built=state.mode==='kit';
   reset();
   if(built){
    cat='living';filter='';view.view.interior=true;press(actions.querySelector('[data-action="inside"]'),true);
    catalog();
   }
   refresh(true);
   if(rr?.queued)info('Изменение отправлено ведущему.');
  }else if(rr?.message)info(rr.message,true);
 }
 function rotate(){
  if(!state||!['kit','place','move','select','bundle'].includes(state.mode))return;
  if(state.mode==='select')state.mode='move';
  state.turn=(state.turn+1)%4;state.replace=null;render();
 }
 function copy(){
  if(!selected||!item(selected))return;
  const old=item(selected);reset();
  state={mode:'place',kind:old.kind,x:old.x,z:old.z,turn:old.rot,color:old.color,material:old.material,card:old.kind};
  render();
 }
 function updateStatus(){
  const confirm=controls.querySelector('[data-action="confirm"]');
  if(!confirm)return;
  const label={kit:'Построить',paint:'Применить',bundle:'Установить',move:'Переместить',place:state.replace?'Заменить':'Разместить',fill:'Построить',sell:'Продать'}[state.mode];
  const value=quote?.credit?' +'+money(quote.credit):quote?.cost?' · '+money(quote.cost):'';
  confirm.textContent=label+value;confirm.title=confirm.textContent;confirm.setAttribute('aria-label',confirm.title);
  confirm.disabled=!quote?.ok||!api.ready;
  if(quote&&!quote.ok){
   const unchanged=quote.message==='Эта отделка уже выбрана.'||quote.message==='Предмет уже здесь.';
   if(unchanged)hint();else{clearTimeout(releaseHint);status.textContent=quote.message;status.classList.add('bad');}
  }else hint();
 }
 function render(){
  if(closed)return;
  estimate();diagram();palette();foldCatalog();refreshBalance();
  context.replaceChildren();context.hidden=true;controls.replaceChildren();controls.hidden=!state||state.mode==='select';
  if(controls.hidden){controls.append(status);controls.hidden=false;}else stage.append(status);
  for(const b of row.children)if(b.dataset.card)press(b,b.dataset.card===state?.card);
  for(const b of upper.children)press(b,b.dataset.surface===selected);
  for(const b of actions.children)if(b.dataset.action==='inside')b.disabled=state?.mode==='kit';
  hint();
  if(!state)return;
  const cancel=()=>{reset();render();};
  if(state.mode==='select'){
   context.hidden=false;
   btn(context,'paint','Отделка',()=>{state.mode='paint';render();});
   btn(context,'move','✥',()=>{state.mode='move';render();},'Переставить');
   btn(context,'rotate','↻',rotate,'Повернуть на 90°');
   btn(context,'copy','Копия',copy,'Копировать');
   btn(context,'sell',resale(state.kind)?'Продать':'Убрать',()=>{state.mode='sell';render();});
   btn(context,'cancel','×',cancel,'Снять выбор');
   positionContext();return;
  }
  const name=surface(selected)?surfaces[selected]:state.mode==='kit'?PROJECTS.find(d=>d.id===state.kind)?.name:
   state.mode==='bundle'?BUNDLES.find(d=>d.id===state.kind)?.name:state.mode==='fill'?tools.find(t=>t.id===state.card)?.name:CATALOG[state.kind]?.name;
  el('strong','cb-choice',controls,name);
  if(state.card)favoriteControl(state.card);
  if(['place','move','kit','bundle'].includes(state.mode)&&!state.replace){
   const turn=btn(controls,'rotate','↻ 90°',rotate,'Повернуть на 90°');
   turn.title='Повернуть на 90° · R';turn.setAttribute('aria-keyshortcuts','R');
  }
  if(state.mode==='paint'&&!surface(selected)){
   const all=btn(controls,'all',isWall(state.kind)?'Все стены':isBase(state.kind)?'Весь пол':'Все такие',()=>{
    state.all=!state.all;press(all,state.all);estimate();diagram();updateStatus();
   });
   press(all,state.all);
  }
  if(command)btn(controls,'confirm','Подтвердить',apply);
  btn(controls,'cancel','×',cancel,'Отменить выбор');
  updateStatus();
 }
 function refresh(force=false){
  if(closed)return;
  const next=api.state.build.owned[id];
  if(!next){close();api.close();return;}
  const old=owned,was=lastBalance;
  owned=next;refreshBalance();
  const focus=api.partnerFocus;
  const remote=focus?.plot===id?focus:null;
  if(!same(remote,peer)){
   peer=remote;partner.hidden=!peer;
   if(peer)partner.textContent='Напарник · '+(surfaces[peer.id]||CATALOG[item(peer.id)?.kind]?.name||'Отделка');
   if(peer&&peer.id===selected){reset();info('Напарник уже редактирует этот предмет.',true);}
   force=true;
  }
  if(old!==next||force){
   const changed=old!==next&&JSON.stringify(old)!==JSON.stringify(next);
   if(changed&&selected&&stamp!==JSON.stringify(item(selected)||[owned[selected],owned[selected+'Mat']]))reset();
   if(old.kit!==next.kit){catalog();surfaceButtons();}
   if(changed||force)render();
  }
  if(was!==lastBalance&&state){estimate();diagram();updateStatus();}
 }
 function key(e){
  if(closed||e.altKey||e.repeat||e.isComposing||e.target===search)return;
  const ctrl=e.ctrlKey||e.metaKey;
  if(ctrl&&['KeyY','KeyZ'].includes(e.code))historyAction(e.code==='KeyY'||e.shiftKey?'redo':'undo');
  else if(e.code==='KeyR'&&!ctrl)rotate();
  else if(e.code==='KeyC'&&ctrl&&selected)copy();
  else if(e.code==='Enter'&&e.target?.tagName!=='BUTTON'&&state)apply();
  else if(e.code==='Delete'&&state?.mode==='select'){state.mode='sell';render();}
  else return;
  e.preventDefault();e.stopPropagation();
 }
 const modal=parent.closest('.modal');
 const observer=new MutationObserver(()=>{if(!root.isConnected||modal?.hidden)close();});
 observer.observe(parent,{childList:true});
 if(modal)observer.observe(modal,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('keydown',key,true);
 const timer=setInterval(()=>refresh(),120);
 function close(){
  if(closed)return;closed=true;observer.disconnect();clearInterval(timer);clearTimeout(releaseHint);
  window.removeEventListener('keydown',key,true);api.focus?.(null);view.dispose();
 }
 surfaceButtons();catalog();refresh(true);
 if(project&&cat==='homes'&&!owned.kit){
  const kit=PROJECTS.find(d=>d.id===project);if(kit)choose(kit);
 }
 requestAnimationFrame(()=>{if(!closed)header.querySelector('[data-action="exit"]').focus({preventScroll:true});});
}
