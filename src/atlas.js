import {t,tr,localeTag} from './i18n.js';
import {SHOPS,LAND_CATALOG,vehicleSpot} from './adventure-garage.js';
// Portolan chart. The orthographic X/Z projection uses one chart unit per metre.
// The 3D terrain and its data only enter through panelAPI, never the main menu.
const X=700,Y=228,W=1400,H=456;
const point=(x,z)=>[x+X,z+Y];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
function shape(parent,tag,attrs,text){
 const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
 if(text!=null)node.textContent=text;
 parent.append(node);return node;
}
// Real centreline samples from jungle/trails.js and the Roman street builders.
const roads=[
 [[-427,32],[-420,32],[-396,28.2],[-369,24.7],[-332,19.7],[-298,15],[-262,10.8],[-216,4.7],[-190,0],[-169,0]],
 [[-369,24.7],[-355,34],[-337,45],[-335,50],[-335,74]],
 [[-424,32.2],[-429,29.3],[-430,19.2],[-463,-16],[-483,-45],[-488,-67],[-488,-73],[-481,-74],[-478,-71],[-459,-82],[-443,-94],[-439,-99],[-440,-105]],
 [[150,0],[558,0]],[[217,-71],[217,77]],[[206,-43],[291,-43]],[[266,-75.5],[266,77]],
 [[205,44],[367,44]],[[310,24],[310,80]],[[355,6],[355,82]],[[335,-4],[335,-42]],[[295,-57],[315,-57]],
 [[361,0],[361,17],[389,17]],[[420,-3],[420,-78]],[[364,-54],[444,-54]],[[438,43],[525,43]]
];
const labels={
 home:[-21,35,'end'],grove:[20,-19],farm:[20,33],falls:[19,0],ruins:[-21,-9,'end'],
 jungle:[-13,-32,'end'],islet:[0,54,'middle'],southislet:[-18,-36,'end'],reef:[23,-24],
 rome:[0,50,'middle'],market:[-19,-29,'end'],forum:[3,59,'middle'],arena:[-15,-31,'end'],palace:[97,61,'middle'], 'jungle-lodge':[-22,-20,'end'],'rome-domus':[12,25],'island-refuge':[-15,33,'end']
};
const symbols={
 home:'M-8 -1 0-8 8-1 M-6 -2V6H6V-2 M-2 6V1H2V6',
 grove:'M-7 -7Q-3 3 8-1Q1 12-6 3Z',
 farm:'M0 7V0Q-8 1-8-6Q-1-6 0 0Q2-8 8-8Q8-1 0 0',
 falls:'M-7 -6H4Q6 -6 6 2 M-4 -6Q-1 -5 -1 2 M2 -6Q3 -4 3 2M-8 6Q-6 3-3 5T3 5T8 5',
 ruins:'M-7 6H7 M-6 3V-2M0 3V-7M6 3V-4',
 jungle:'M0-4V8M-5-1H5M-7 3Q0 12 7 3 M0-4a2 2 0 1 1 .01 0',
 islet:'M-9 5Q0 0 9 5 M-2 2L0-4 M-6 -3Q0-8 6-3 M-3 -1Q0-6 4-1',
 southislet:'M-8 -3 0-7 8-3Z M-5 0V4M0 0V4M5 0V4M-8 7H8',
 reef:'M-8 3 -2-7 1 0 4-3 8 3 M-8 6H8',
 market:'M-7 -6H7L9 0H-9Z M-6 0V6H6V0 M0 -5V0',
 arena:'M-8 -3Q0-8 8-3V4Q0 9-8 4Z M-8 -3Q0 2 8-3 M-4 0V5M0 1V6M4 0V5',
 palace:'M-8 5  -9-4 -4 0 0-7 4 0 9-4 8 5Z M-6 8H6'
};
symbols.rome=symbols.jungle;symbols.forum=symbols.southislet;
for(const id of ['jungle-lodge','rome-domus','island-refuge'])symbols[id]=symbols.home;
const houseLabels={'jungle-lodge':'Лесной дом','rome-domus':'Дом Авентина','island-refuge':'Приют мореходов'};
let compiled;
// Build once per page; no geometry recalc on pan, zoom, revisits, or every frame.
function relief({LAND,landSample}){
 if(compiled)return compiled;
 const outlines=[];
 for(const [,cx,cz,rx,rz] of LAND){
  let d='';
  for(let i=0;i<164;i++){
   const a=i/164*Math.PI*2,dx=rx*Math.cos(a),dz=rz*Math.sin(a);
   let lo=.53,hi=1.15;
   for(let j=0;j<12;j++){const f=(lo+hi)*.5;if(landSample(cx+dx*f,cz+dz*f)>0)lo=f;else hi=f;}
   d+=(i?'L':'M')+point(cx+dx*lo,cz+dz*lo).map(v=>v.toFixed(1)).join(',');
  }
  outlines.push(d+'Z');
 }
 const w=W/2,h=H/2,c=document.createElement('canvas');
 c.width=w;c.height=h;
 const ctx=c.getContext('2d'),img=ctx.createImageData(w,h),pixels=img.data;
 const alt=new Float32Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)alt[j*w+i]=landSample(i*2-X+1,j*2-Y+1);
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
  const n=j*w+i,z=alt[n];if(z<=0)continue;
  const dx=alt[n+1]-alt[n-1],dy=alt[n+w]-alt[n-w];
  const shade=clamp((dx+dy)*.078,-.36,.5);
  const contour=z>3&&Math.floor(z/4)!==Math.floor((z-(dx+dy)*.18)/4);
  const speckle=((n*1171)%739)/739-.5;
  const light=1+shade+(contour?-.128:0)+speckle*.06;
  const meadow=i<w/2?[83,137,100]:[191,145,86];
  const rise=clamp(z/42,0,1),beach=clamp(1.45-z*.58,0,1);
  for(let k=0;k<3;k++){
   const base=meadow[k]+([208,186,140][k]-meadow[k])*rise;
   pixels[n*4+k]=(base+([242,211,148][k]-base)*beach)*light;
  }
  pixels[4*n+3]=255;
 }
 ctx.putImageData(img,0,0);
 compiled={outlines,image:c.toDataURL('image/png')};
 return compiled;
}
function chartArt(v,data){
 const {outlines,image}=relief(data);
 const g=shape(v,'g',{'pointer-events':'none','aria-hidden':'true'});
 const defs=shape(g,'defs',{}),grid=shape(defs,'pattern',{id:'latitudes',patternUnits:'userSpaceOnUse',width:50,height:50});
 shape(grid,'path',{d:'M50 0H0V50',stroke:'#c7e9e3','stroke-width':1,opacity:.22,fill:'none'});
 shape(g,'rect',{x:-W,y:-H,width:W*3,height:H*3,fill:'url(#latitudes)'});
 for(const d of outlines){
  for(const [width,col,opacity] of [[43,'#37bac1',.13],[26,'#66c7b9',.33],[16,'#abd4b9',.48],[6,'#ffe4a3',.96]]){
   shape(g,'path',{d,fill:width===6?'#d7c584':'none',stroke:col,opacity,'stroke-width':width,'stroke-linejoin':'round'});
  }
 }
 shape(g,'image',{href:image,width:W,height:H});
 for(const line of roads){
  const d='M'+line.map(([x,z])=>point(x,z).join(',')).join('L');
  shape(g,'path',{d,fill:'none',stroke:'#492c23','stroke-width':4.4,'stroke-linecap':'round',opacity:.65});
  shape(g,'path',{d,fill:'none',stroke:'#f9e3b2','stroke-width':2.1,'stroke-linecap':'round'});
 }
 // Decorative compass and scale vanish on a narrow overview; they remain true to zoom.
 const rose=shape(g,'g',{transform:'translate(1333 384)',class:'map-trim'});
 shape(rose,'circle',{r:39,stroke:'#f9dea1',fill:'none',opacity:.6});
 for(let r=0;r<8;r++){
  const a=shape(rose,'g',{transform:'rotate('+(r*45)+') scale('+(r%2?.54:1)+')'});
  shape(a,'path',{d:'M-7 -7L0 -47 7 -7 0 0Z',fill:'#edca82'});
  shape(a,'path',{d:'M0 -47L7 -7 0 0Z',fill:'#88633b'});
 }
 shape(rose,'circle',{r:4,fill:'#fff3cd'});
 shape(rose,'text',{x:0,y:-48,'text-anchor':'middle'},'С');
 shape(g,'path',{d:'M39 413v9h100v-9M89 414v8',fill:'none',stroke:'#e9cb8b','stroke-width':2,class:'map-trim'});
 shape(g,'text',{x:89,y:404,'text-anchor':'middle',class:'map-trim'},'100 м');
 for(const [x,y,t]of [[283,362,'Джунгли'],[700,64,'Архипелаг'],[1106,362,'Рим']]){
  shape(g,'text',{x,y,class:'region-type','text-anchor':'middle'},t);
 }
}
function navigation(v,kit,tools,player){
 let x=0,y=0,w=W,h=H;
 const pointers=new Map();
 function draw(){
  x=clamp(x,-w*.22,W-w*.78);y=clamp(y,-h*.28,H-h*.72);
  v.setAttribute('viewBox',[x,y,w,h].join(' '));
  v.classList.toggle('overview',w>850);
 }
 const world=(clientX,clientY)=>{
  const p=v.createSVGPoint();p.x=clientX;p.y=clientY;
  return p.matrixTransform(v.getScreenCTM().inverse());
 };
 function zoom(f,p={x:x+w/2,y:y+h/2}){
  f=clamp(w*f,255,W)/w;
  x+=(p.x-x)*(1-f);y+=(p.y-y)*(1-f);w*=f;h=w*H/W;draw();
 }
 function centre(cx,cy,width){
  w=width;h=w*H/W;x=X+cx-w/2;y=Y+cy-h/2;draw();
 }
 v.addEventListener('pointerdown',ev=>{
  if(ev.target.closest('[role=button]'))return;
  v.setPointerCapture(ev.pointerId);pointers.set(ev.pointerId,ev);
 });
 const gesture=()=>{
  const [a,b]=pointers.values();
  return b?[(a.clientX+b.clientX)*.5,(a.clientY+b.clientY)*.5,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)]:[a.clientX,a.clientY,0];
 };
 v.addEventListener('pointermove',ev=>{
  if(!pointers.has(ev.pointerId))return;
  const start=gesture();pointers.set(ev.pointerId,ev);const end=gesture();
  const a=world(start[0],start[1]),b=world(end[0],end[1]);
  x+=a.x-b.x;y+=a.y-b.y;
  if(start[2]>3&&end[2]>3)zoom(start[2]/end[2],a);else draw();
 });
 for(const evt of ['pointerup','lostpointercapture','pointercancel'])v.addEventListener(evt,e=>pointers.delete(e.pointerId));
 v.addEventListener('wheel',ev=>{ev.preventDefault();zoom(ev.deltaY>0?1.18:.85,world(ev.clientX,ev.clientY));},{passive:false});
 v.addEventListener('keydown',ev=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];
  if(delta){ev.preventDefault();x+=delta[0]*w*.14;y+=delta[1]*h*.14;draw();}
 });
 const add=(name,action,label)=>{
  const b=kit.button(name,action,tools);
  if(label){b.setAttribute('aria-label',label);b.title=label;}
 };
 add('＋',()=>zoom(.68),'Приблизить карту');add('－',()=>zoom(1/.68),'Отдалить карту');
 add('Вся карта',()=>centre(0,0,W));add('Моя позиция',()=>centre(player.x,player.z,505));
 draw();return centre;
}
export function mapUI(parent,kit,api,data={}){
 const {LANDMARKS,HARBORS,islands=[],RACES=[],ADVENTURE_POINTS=[],parking=[]}=api.mapData;
 const v=shape(parent,'svg',{class:'map',viewBox:'0 0 1400 456',role:'group','aria-label':'Карта архипелага, экспедиций и предприятий'});
 chartArt(v,api.mapData);
 const {route,time}=api.ec.state;
 const x1=X+HARBORS.jungle.shipX,x2=X+HARBORS.rome.shipX;
 const wake=shape(v,'g',{'pointer-events':'none','aria-hidden':'true'});
 shape(wake,'path',{d:'M'+x1+' '+Y+'H'+x2,fill:'none',stroke:route?'#ffcd68':'#ffefcc','stroke-width':3.5,'stroke-dasharray':route?'13 7':'5 12',opacity:.9});
 if(route){
  const t=clamp((time-route.startedAt)/Math.max(1,route.until-route.startedAt),0,1);
  const f=route.phase==='out'?t:route.phase==='back'?1-t:route.phase==='selling'?1:0;
  shape(wake,'path',{transform:'translate('+(x1+(x2-x1)*f)+' '+Y+')',d:'M-9 0 0-9 9 0 0 9Z',fill:'#ffcd68',stroke:'#363224','stroke-width':3});
 }
 const isles=shape(v,'g',{'pointer-events':'none','aria-hidden':'true'});
 for(let i=0;i<islands.length;i++){
  const p=islands[i], q=islands[i-1];
  if(q)shape(isles,'path',{d:'M'+point(q.x,q.z).join(' ')+'L'+point(p.x,p.z).join(' '),fill:'none',stroke:'#9ee8d5','stroke-width':1.8,'stroke-dasharray':'4 9',opacity:.43});
 }
 const routesLayer=shape(v,'g',{'pointer-events':'none','aria-hidden':'true',visibility:'hidden'});
 for(const route of RACES){
  if(route.points?.length>1)shape(routesLayer,'polyline',{points:route.points.map(([x,z])=>point(x,z).join(',')).join(' '),fill:'none',stroke:'#ffc581','stroke-width':2.8,'stroke-dasharray':'5 3',opacity:.87});
 }
 const stalls=shape(v,'g',{'pointer-events':'none','aria-hidden':'true',visibility:'hidden'});
 for(const p of parking){
  const n=shape(stalls,'g',{transform:'translate('+point(p.x,p.z)+')'});
  shape(n,'rect',{x:-5,y:-5,width:10,height:10,rx:1.9,fill:'#ecc889',stroke:'#34251c','stroke-width':1.4});
  shape(n,'path',{d:'M-2.5 2V-2.5H1Q3 0 1 1H-2.5',fill:'none',stroke:'#392d20','stroke-width':1.1});
 }
 const tools=kit.e('div','map-tools',undefined,parent);
 const centre=navigation(v,kit,tools,api.player);
 const legend=kit.e('div','map-key',undefined,parent);
 for(const [type,name]of [['player','Вы'],['boat','Судно'],['route',route?'Торговый рейс':'Морской путь']])kit.e('span','map-'+type,name,legend);
 const po=kit.e('p','map-hint','Выбери точку на карте или в списке, чтобы задать цель.',parent);
 let marking=false;
 if(api.adventure){
  const wanted=kit.button('Поставить отметку',()=>{
   marking=!marking;wanted.setAttribute('aria-pressed',String(marking));
   po.textContent=marking?'Нажми на нужное место карты. Напарник тоже увидит отметку.':'Выбери точку, чтобы задать цель.';
  },tools);wanted.setAttribute('aria-pressed','false');
  kit.button('Убрать отметку',()=>api.adventure.run('marker',[]),tools);
  v.addEventListener('click',ev=>{
   if(!marking)return;
   const hit=v.createSVGPoint();hit.x=ev.clientX;hit.y=ev.clientY;
   const where=hit.matrixTransform(v.getScreenCTM().inverse());
   const x=where.x-X,z=where.y-Y;
   if(!Number.isFinite(x+z)||Math.abs(x)>690||Math.abs(z)>225)return;
   api.adventure.run('marker',[x,z]);marking=false;wanted.setAttribute('aria-pressed','false');po.textContent='Отметка экспедиции';
   ev.stopPropagation();
  },true);
  const routes=kit.button('Гоночные трассы',()=>{
   const show=routesLayer.getAttribute('visibility')==='hidden';
   routesLayer.setAttribute('visibility',show?'visible':'hidden');routes.setAttribute('aria-pressed',String(show));
  },tools);routes.setAttribute('aria-pressed','false');
  const spaces=kit.button('Стоянки',()=>{
   const show=stalls.getAttribute('visibility')==='hidden';
   stalls.setAttribute('visibility',show?'visible':'hidden');spaces.setAttribute('aria-pressed',String(show));
  },tools);spaces.setAttribute('aria-pressed','false');
 }
 if(api.adventure){
  const adv=api.adventure,g=adv.state.garage;
  const target=data.vehicle||g.active;
  const spots=Object.keys(LAND_CATALOG).map(id=>vehicleSpot(g,id,adv.position,adv.peer)).filter(Boolean);
  for(const spot of spots){
   const selected=spot.id==='ride-'+target;
   const marker=shape(v,'g',{transform:'translate('+point(spot.x,spot.z)+')','pointer-events':'none'});
   shape(marker,'path',{d:'M0 0Q-9-13-9-17A9 9 0 0 1 9-17Q9-13 0 0',fill:selected?'#fcda87':'#247a68',stroke:'#253c2d','stroke-width':1.4});
   shape(marker,'circle',{cy:-17,r:3.4,fill:selected?'#214a3b':'#f1dfbf'});
  }
  const focus=spots.find(p=>p.id==='ride-'+target)??(target===api.ec.state.vessel?{...api.boat,name:'Активное судно'}:null);
  if(focus){
   kit.button('К транспорту',()=>centre(focus.x,focus.z,305),tools);
   if(data.vehicle){centre(focus.x,focus.z,305);po.textContent='Цель: '+focus.name;}
  }
  const select=kit.e('select','',undefined,tools);
  select.setAttribute('aria-label','Магазины и транспорт');
  const sites=SHOPS.filter(s=>!s.only).map(s=>({...s,id:'shop-'+s.id}));
  const marks=sites.concat(spots);
  const placeholder=kit.e('option','','Магазины и транспорт',select);placeholder.value='';placeholder.disabled=true;
  for(const m of marks){const o=kit.e('option','',m.name,select);o.value=m.id;}
  select.value='';select.style.cssText='max-width:100%;width:auto;min-width:120px;font-size:14px';
  select.onchange=()=>{const m=marks.find(p=>p.id===select.value);if(!m)return;api.setDestination(m);centre(m.x,m.z,305);po.textContent='Цель: '+m.name;};
 }
 const companyGroup=shape(v,'g',{visibility:data.company?'visible':'hidden',class:'map-company-layer'});
 if(api.tycoon){
  const traffic=shape(companyGroup,'g',{'pointer-events':'none','aria-hidden':'true'});
  const roadById=new Map(LANDMARKS.filter(p=>p.company).map(p=>[p.id.slice(3),p]));
  const show=kit.button('Предприятия',()=>{
   const all=companyGroup.getAttribute('visibility')==='hidden';
   companyGroup.setAttribute('visibility',all?'visible':'hidden');show.setAttribute('aria-pressed',String(all));
  },tools);show.setAttribute('aria-pressed',String(!!data.company));
  kit.e('span','map-company-label','Бизнес и доставка',legend);
  let prev='';
  function drawTraffic(){
   if(companyGroup.getAttribute('visibility')==='hidden')return;
   const frames=api.tycoon.routeMap??[],sig=JSON.stringify(frames);
   if(sig===prev)return;
   prev=sig;traffic.replaceChildren();
   for(const r of frames){
    const from=roadById.get(r.from),to=roadById.get(r.to);
    if(!from||!to)continue;
    const path=r.path?.length>1?r.path:[[from.x,from.z],[to.x,to.z]];
    shape(traffic,'path',{d:'M'+path.map(([x,z])=>point(x,z).join(' ')).join('L'),
     fill:'none',stroke:'#cfff94','stroke-width':2,'stroke-dasharray':'7 8',opacity:.68});
    const marker=shape(traffic,'g',{transform:'translate('+point(r.x,r.z)+')'});
    shape(marker,'path',{d:'M0 -7L9 0 0 7 -9 0Z',fill:'#e5f7a1',stroke:'#2d3d21','stroke-width':2});
   }
  }
  drawTraffic();const timer=setInterval(()=>{if(!v.isConnected){clearInterval(timer);return;}drawTraffic();},650);
 }
 if(api.living){
  const eventsLayer=shape(v,'g',{visibility:data.living?'visible':'hidden',class:'map-living-layer'});
  const show=kit.button('События',()=>{
   const on=eventsLayer.getAttribute('visibility')==='hidden';
   eventsLayer.setAttribute('visibility',on?'visible':'hidden');show.setAttribute('aria-pressed',String(on));
   if(on)drawEvents();
  },tools);show.setAttribute('aria-pressed',String(!!data.living));
  kit.e('span','map-living-label','События мира',legend);
  let rendered='';
  function drawEvents(){
   const list=api.living.events??[],sig=list.map(p=>p.id).join('|');
   if(sig===rendered)return;
   rendered=sig;eventsLayer.replaceChildren();
   for(const p of list){
    const g=shape(eventsLayer,'g',{class:'map-pin',role:'button',tabindex:'0','aria-label':p.name,transform:'translate('+point(p.x,p.z)+')'});
    shape(g,'circle',{r:12,fill:'#443050',stroke:'#f3c59a','stroke-width':2.1});
    shape(g,'path',{d:p.festival?'M0 -7L2 -2 7 0 2 2 0 7 -2 2 -7 0 -2 -2Z':'M0 -6L5 0 0 6 -5 0Z',fill:'#ffe0a6'});
    shape(g,'text',{x:14,y:4},p.name);
    const choose=()=>{api.setDestination({...p,id:'living-'+p.id});po.textContent='Цель: '+p.name;if(v.clientWidth<680)centre(p.x,p.z,500);};
    g.addEventListener('click',choose);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});
   }
  }
  drawEvents();
  const timer=setInterval(()=>{if(!v.isConnected){clearInterval(timer);return;}if(eventsLayer.getAttribute('visibility')==='visible')drawEvents();},900);
 }
 const finder=kit.e('div','map-tools map-finder',undefined,parent);
 const input=kit.e('input','',undefined,finder);
 input.type='search';input.placeholder='Найти место на карте';input.setAttribute('aria-label','Поиск места на карте');
 const filter=kit.e('select','',undefined,finder);
 filter.setAttribute('aria-label','Категория мест');
 for(const [key,name] of [['all','Все места'],['city','Города и достопримечательности'],['island','Острова'],['home','Дома'],['company','Предприятия'],['adventure','Активности']]){
  const o=kit.e('option','',name,filter);o.value=key;
 }
 const matches=kit.e('div','actions map-results',undefined,parent);
 matches.setAttribute('aria-live','polite');matches.hidden=true;
 const index=[];
 const added=new Set(LANDMARKS.map(p=>p.id));
 const known=api.adventure?.state?.visited??{};
 const names=LANDMARKS.concat(islands.filter(p=>!added.has(p.id)));
 const publicPoints=ADVENTURE_POINTS.filter(p=>['fish','race','camp'].includes(p.kind)&&(!islands.some(i=>i.id===p.island)||!!known[p.island]||api.mode==='survey'));
 for(const p of names.concat(publicPoints.map(p=>({...p,name:p.label})))){
  const [dx,dy,anchor='start']=labels[p.id]||[14,-16];
  const isle=islands.some(i=>i.id===p.id);
  const title=isle&&api.mode!=='survey'&&!known[p.id]?'Неизведанный остров':houseLabels[p.id]??p.name;
  const node=shape(p.company?companyGroup:v,'g',{role:'button',tabindex:'0','aria-label':title,transform:'translate('+point(p.x,p.z)+')',class:'map-pin'});
  shape(node,'circle',{r:16,fill:'transparent'});
  shape(node,'circle',{r:isle?10:12.4,fill:p.company?'#485c32':isle?'#174b49':'#18372f',stroke:p.company?'#dce691':isle?'#7ce4c9':'#ffdf9a','stroke-width':2.3});
  shape(node,'path',{d:p.company?'M-6 6V-1 L0 -6 6 -1V6Z M-2 6V0H2V6':symbols[p.id]||'M-5 0H5',stroke:'#ffebbc',fill:'none','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round'});
  shape(node,'text',{x:dx,y:dy,'text-anchor':anchor},title);
  const go=()=>{
   if(p.company)companyGroup.setAttribute('visibility','visible');
   api.setDestination({...p,name:title});po.textContent=tr('Цель: {0}',t(title));
   if(v.clientWidth<680)centre(p.x,p.z,588);
  };
  index.push({node,title,p,go,kind:p.company?'company':isle?'island':p.id.startsWith('home-')||houseLabels[p.id]?'home':p.kind?'adventure':'city'});
  node.onclick=go;node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}};
  node.onfocus=()=>{
   const r=node.firstChild.getBoundingClientRect(),frame=v.getBoundingClientRect();
   if(r.left<frame.left||r.right>frame.right||r.top<frame.top||r.bottom>frame.bottom)centre(p.x,p.z,620);
  };
 }
 const searchable=value=>value.trim().toLocaleLowerCase(localeTag()).normalize('NFD').replace(/\p{M}/gu,'');
 function find(){
  const q=searchable(input.value),kind=filter.value;
  matches.replaceChildren();matches.hidden=!q&&kind==='all';
  const visible=index.filter(entry=>{
   const show=(kind==='all'||entry.kind===kind)&&(searchable(entry.title).includes(q)||searchable(t(entry.title)).includes(q));
   entry.node.style.display=show?'':'none';
   return show;
  });
  if(matches.hidden)return;
  if(!visible.length){kit.e('span','','Ничего не найдено',matches);return;}
  for(const entry of visible.slice(0,8))kit.button(entry.title,()=>{entry.go();centre(entry.p.x,entry.p.z,410);},matches);
  if(visible.length>8)kit.e('span','','Ещё '+(visible.length-8)+' на карте',matches);
 }
 input.addEventListener('input',find);filter.addEventListener('change',find);
 const b=api.boat,ps=api.player;
 const current=shape(v,'g',{'pointer-events':'none','aria-hidden':'true'});
 shape(current,'path',{d:'M-12 0H12L7 7H-7ZM-8-3H0V-13ZM3 -3V-11L10 -3Z',transform:'translate('+point(b.x,b.z)+')',fill:'#faab41',stroke:'#4a250f','stroke-width':1.8});
 for(const [r,fill,stroke] of [[10,'#14303b','#69eeff'],[6,'#70f6ff','#152c33']])shape(current,'circle',{cx:X+ps.x,cy:Y+ps.z,r,fill,stroke,'stroke-width':2.3});
 if(api.adventure){
  const shared=shape(current,'g',{visibility:'hidden'});
  shape(shared,'path',{d:'M0-15 9-5 0 7 -9-5Z M0 7V14',fill:'#f5ca75',stroke:'#2d261d','stroke-width':2});
  const label=shape(shared,'text',{x:15,y:1,class:'map-companion-name'},'Отметка');
  label.setAttribute('fill','#ffe1a0');
  function copyMark(){
   const p=api.adventure.state.marker;
   shared.setAttribute('visibility',p?'visible':'hidden');
   if(p)shared.setAttribute('transform','translate('+point(p.x,p.z)+')');
  }
  copyMark();const t=setInterval(()=>{if(!v.isConnected){clearInterval(t);return;}copyMark();},400);
 }
 if(api.coopRole){
  const companionLabel=kit.e('span','map-companion','Напарник',legend);
  const partner=shape(current,'g',{class:'map-companion-point',visibility:'hidden'});
  shape(partner,'circle',{r:13,fill:'#29192d',stroke:'#ffcad7','stroke-width':2.8});
  const center=shape(partner,'circle',{r:6,fill:'#ee6fa5',stroke:'#241924','stroke-width':1.4});
  const tag=shape(partner,'text',{x:17,y:4,class:'map-companion-name','data-no-i18n':''},'');
  const locate=kit.button('Найти напарника',()=>{
   const p=api.companion;if(p)centre(p.x,p.z,620);
  },tools);
  function refresh(){
   const p=api.companion;locate.disabled=!p;
   companionLabel.textContent=p?tr('Напарник · {0}',p.name):'Напарник не подключён';
   partner.setAttribute('visibility',p?'visible':'hidden');
   if(p){
    partner.setAttribute('transform','translate('+point(clamp(p.x,-680,680),clamp(p.z,-210,210))+')');
    center.setAttribute('fill',p.color==='pink'?'#ff8cb8':'#92abff');
    tag.textContent=p.name;
   }
  }
  refresh();const tm=setInterval(()=>{if(!v.isConnected){clearInterval(tm);return;}refresh();},350);
 }
 kit.e('div','map-picker',undefined,parent);
 if(api.mode==='survey'){
  kit.e('h3','section-title','Быстрый переход · режим осмотра',parent);
  const a=kit.e('div','actions map-jumps',undefined,parent);
  for(const p of names)kit.button(p.name,()=>api.teleport(p),a);
 }
}
