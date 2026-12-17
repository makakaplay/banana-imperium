import './adventure-panel.css';
import { ISLAND_ROUTES,ADVENTURE_POINTS,RACES,FISH,RODS,PUZZLES,ADVENTURE_QUESTS,activityReach,activityLevel,fishingWater,checkRadius,routeEligible,racePoint,isReward,clueFor } from './adventure-activities.js';
const tabs={islands:'Маршруты',fishing:'Рыбалка',journal:'Задания',puzzles:'Механизмы',races:'Гонки',camp:'Лагерь',collection:'Коллекции'};
const area={fresh:'Пресная вода',deep:'С борта судна',shore:'У побережья'};
const size=o=>Object.keys(o??{}).length;
const point=id=>ADVENTURE_POINTS.find(t=>t.id===id);
const island=id=>ISLAND_ROUTES.find(t=>t.id===id);
const cm=(s,role)=>s.records[role]?.cm||0;
const pending=(api,p)=>Math.round(Math.hypot(api.position.x-p.x,api.position.z-p.z))+' м';
const time=t=>t?(t/1000).toFixed(2)+' с':'—';
const goal=id=>island(id)??point(id)??(RACES.some(r=>r.id===id)?racePoint(RACES.find(r=>r.id===id),0):null);
const svg=(p,w,h,body)=>{
 const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
 s.setAttribute('viewBox','0 0 '+w+' '+h);s.setAttribute('aria-hidden','true');
 // Only fixed cartographic symbols from the module below, never saved fields.
 s.innerHTML=body;
 p.append(s);return s;
};
const path=(fill,d)=>'<path fill="'+fill+'" d="'+d+'"/>';
const disc=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const stroke=(c,d,w=1.5)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>';
const palm=(x,y,s)=>'<g transform="translate('+x+','+y+') scale('+s+')">'+stroke('#4c4335','M0 0Q-5 -22 3 -32',3)+path('#123f39','M3 -32Q-9 -44 -17 -28Q-7 -32 3 -32Q-11 -29 -10 -16Q-2 -27 3 -32Q5 -21 19 -22Q13 -31 3 -32Q15 -37 23 -30Q15 -45 3 -32Q8 -40 17 -43Q3 -46 3 -32Z')+'</g>';
function islandSketch(p,id){
 const tone={lagoon:['#b8e4d7','#398c84','#93d0b1'],temple:['#f5d896','#416d68','#a7b875'],volcano:['#f0aa78','#38565e','#786461'],pirates:['#f3d9ac','#548987','#9bb9a1'],hearts:['#f5c5b7','#506e78','#928d97']}[id];
 const marks={
  lagoon:palm(51,64,1.3)+palm(184,69,.89)+palm(203,71,1.2)+path('#ffe4ad','M0 70Q63 48 110 64T240 66V71Q168 89 108 70T0 79Z'),
  temple:path('#806d4d','M64 70h111v-7H64ZM70 63h99v-6H70ZM77 57h84V28H77ZM69 28h101L120 7Z')+path('#e9c88b','M76 25H163L120 11ZM82 57V31h9v26Zm16 0V31h9v26Zm32 0V31h9v26Zm16 0V31h9v26Z')+path('#473f37','M112 57V37Q120 28 126 37V57Z')+palm(185,65,.95),
  volcano:path('#3d3840','M20 70L84 47L105 16H137L151 38L215 70Z')+path('#865855','M80 68L109 24L118 19L103 62L134 40L161 69Z')+path('#ffb067','M105 16H137L141 22H127L139 40L131 38L150 61L125 43L122 24L97 46Z')+stroke('#e4b79a','M110 10Q126 2 146 5T183 2',5),
  pirates:stroke('#563e2f','M115 69V11M154 69V24M70 53H179',3)+path('#663f30','M62 53H195L171 69H80Z')+path('#ffebc1','M111 12Q96 33 82 44H111ZM118 16V47H149L132 21ZM157 25V48H181Z')+path('#b45236','M117 9H141L137 14L142 18H117Z')+palm(34,68,1.24),
  hearts:stroke('#5a4338','M17 65Q71 45 39 22M38 43L9 26M38 39L73 13M203 71Q193 47 217 18M202 46L181 27',4)+[[16,24,17],[42,14,19],[68,27,19],[191,32,14],[217,23,20],[236,39,14]].map(([x,y,r],i)=>disc(x,y,r,['#c67074','#e88f89','#a85763'][i%3])).join('')+stroke('#705049','M50 54Q118 77 191 46M50 62Q111 86 191 54',2)
 };
 return svg(p,240,90,path(tone[0],'M0 0H240V90H0Z')+disc(174,24,15,'#fff0c8')+
  path(tone[2],'M0 58L39 26L56 40L75 28L120 56L145 38L174 54L207 33L240 50V70H0Z')+
  path(tone[1],'M0 59Q57 54 88 60T169 59T240 57V90H0Z')+marks[id]+
  stroke('#ffedc8','M17 80h34m28 -3h21m22 7h65m16 -6h12M16 70h11m38 3h7m90 2h13m40 -4h17',1.25));
}
function fishSketch(p,f,i){
 const deep=i>7;const narrow=i%3===0;
 return svg(p,96,53,'<g transform="'+(narrow?'translate(0 6) scale(1 .78)':'')+'">'+
  path('#47706c',deep?'M20 26L5 5L12 26L4 46Z':'M26 26Q8 10 5 13L9 25L5 38Q13 37 26 26Z')+
  path('#46635a',f.id==='sailfish'?'M28 21Q37 -5 72 2Q68 10 69 21Z':'M32 17L45 4L59 8L70 20Z')+
  path(f.color,'M14 26Q50 -6 82 22L89 27L81 31Q56 52 14 26Z')+
  path('#eed5a3','M22 30Q54 41 83 30Q52 53 22 30Z')+disc(73,23,3.8,'#fff1c8')+disc(74,23,2.4,'#1c3238')+
  stroke('#344c4d','M67 16Q57 26 68 33M81 28H88',1.25)+path('#41494a','M60 26L47 32L52 22Z')+
  (i%2?stroke('#38535a','M36 17L39 24M45 14L47 22M54 14L55 19',2):stroke('#fee8b2','M27 27Q43 21 57 21',1.1))+'</g>');
}
function fishingScene(p){
 return svg(p,440,112,path('#abd7ce','M0 0H440V112H0Z')+disc(363,27,18,'#ffecaa')+
  path('#679b8d','M0 57L31 29L67 41L91 12L119 29L123 20L141 37L173 42L219 58L311 58L343 33L363 49L394 27L440 47V68H0Z')+
  path('#196563','M0 49Q77 72 141 56T301 56T440 51V112H0Z')+
  path('#164c4b','M0 86Q146 97 253 83T440 99V112H0Z')+
  stroke('#8ec8b8','M34 77H112M169 73H208M223 99H274M237 71H289M367 79H405M127 93H166M281 67H354',1.4)+
  stroke('#744b30','M4 86Q92 6 169 10',5)+stroke('#fcf2d6','M169 10Q195 18 215 61',1.2)+
  '<g class="ia-float">'+stroke('#fff7d9','M214 66V32',2)+path('#ff724b','M209 45Q214 34 219 45L219 52H209Z')+path('#f7d492','M209 52H219Q214 68 209 52Z')+stroke('#fff1b7','M199 63Q218 66 232 63',1.2)+'</g>');
}

const clients=new WeakMap();
export function renderAdventure(parent,k,api,data={}){
 parent.dataset.panel='adventure';
 const body=k.e('div','ia-ledger',undefined,parent);
 let tab=Object.hasOwn(tabs,data.tab)?data.tab:'islands',ticker=null;
 let signature='',pendingRace='';
 const role=api.role==='guest'?'guest':'host';
 const refresh=()=>{
  const state=api.state;
  if(!state)return '';
  const {garage,...adventure}=state;
  return String(api.ready)+'/'+JSON.stringify(adventure);
 };
 function act(op,args=[]){
  const rr=api.run(op,args);if(rr?.message)api.notify(rr.message);
  if(rr?.ok||rr?.queued){
   api.cue?.(op==='race'?'race':'click');
   if(rr.ok&&op==='race')api.close();
   if(rr.queued&&op==='race')pendingRace=args[0];
   if(rr.ok)paint(false);
  }
  return rr;
 }
 const mark=(where,name)=>{if(where)api.target({x:where.x,z:where.z,name:name??where.name??where.label,id:where.id});};
 function change(id){tab=id;paint(true);}
 const btn=(p,label,fn,gold=false)=>k.button(label,fn,p,gold?'gold-button':'');
 const el=(p,c,t)=>k.e('div',c,t,p);
 const title=(p,t)=>k.e('h3','ia-title',t,p);
 const note=(p,t)=>k.e('p','ia-note',t,p);
 const kicker=(p,t)=>k.e('small','ia-kicker',t,p);
 const actions=p=>el(p,'ia-actions');
 function paint(newTab=false){
  const old=parent.scrollTop;
  const focused=body.contains(document.activeElement)?[...body.querySelectorAll('button')].indexOf(document.activeElement):-1;
  body.replaceChildren();ticker=null;signature=refresh();
  const s=api.state;
  const banner=el(body,'ia-band');
  const lead=el(banner,'ia-lead');
  kicker(lead,'ISLAND ADVENTURES · '+(api.cooperative?'ЭКИПАЖ':'ЭКСПЕДИЦИЯ'));
  k.e('strong','', 'Исследователь · ур. '+activityLevel(s),lead);
  const score=el(banner,'ia-score');
  for(const [label,n,total] of [['Острова',size(s.visited),5],['Задания',size(s.done),ADVENTURE_QUESTS.length],['Улов',size(s.fish),FISH.length]]){
   const col=el(score,'');k.e('strong','',n+' / '+total,col);k.e('small','',label,col);
  }
  const nav=k.e('nav','ia-tabs',undefined,body);nav.setAttribute('aria-label','Разделы экспедиции');
  for(const [id,name] of Object.entries(tabs)){
   const b=btn(nav,name,()=>change(id));b.setAttribute('aria-pressed',String(tab===id));
  }
  if(!api.ready){note(body,'Жду журнал от ведущего. Для совместной экспедиции нужна версия 2.5 у обоих.');return;}
  if(tab==='islands'){
   const dock=el(body,'ia-inset');
   const left=el(dock,'');title(left,'Сначала к причалу');
   note(left,'Возьми лодку в порту джунглей. Выбери остров, следуй метке и сбавь ход у берега. Высадка и находки — E или кнопка действия.');
   const a=actions(dock);
   btn(a,'К причалу',()=>mark({x:-169,z:0,id:'jungle',name:'Порт джунглей'}),true);
   btn(a,'Вернуться в деревню',()=>mark({x:-420,z:32,id:'home',name:'Деревня макак'}));
   const grid=el(body,'ia-grid');
   for(const r of ISLAND_ROUTES){
    const c=el(grid,'ia-card ia-island'),seen=s.visited[r.id];
    const sketch=el(c,'ia-sketch');islandSketch(sketch,r.id);kicker(c,(seen?'✓ Открыт':'Не исследован')+' · '+pending(api,r));
    title(c,r.name);note(c,r.detail);
    const rails=actions(c);btn(rails,'Проложить курс',()=>mark(r));
    if(seen)btn(rails,'Испытания',()=>change('puzzles'));
   }
   const gear=el(grid,'ia-card ia-diver');kicker(gear,'ПОД ВОДОЙ · '+(s.gear?'43':'24')+' с');title(gear,'Глубокий вдох');
   note(gear,'Удерживай Q или ↓, чтобы нырнуть. Плыви джойстиком или WASD. Пробел или прыжок поднимет наверх. Без воздуха макака всплывёт сама.');
   if(!s.gear)btn(actions(gear),'Баллон · 45 ден.',()=>act('gear'),true);
   else note(gear,'✓ Улучшенное снаряжение у всей команды.');
  }else if(tab==='fishing'){
   const water=fishingWater(api.position,api.height);
   const areaBox=el(body,'ia-inset ia-fishing'),left=el(areaBox,'ia-water');
   const scene=el(left,'ia-pond');fishingScene(scene);
   const panel=el(areaBox,'ia-casting');kicker(panel,area[water]??'Выбери место у воды');
   title(panel,'Снасти');
   note(panel,'Лови прямо в мире. На берегу или в лодке нажми R либо «Забросить». У знака с рыбой можно нажать E. Когда поплавок нырнёт, нажми E ещё раз или коснись «Подсечь!».');
   const options=actions(panel);
   for(const [id,f] of Object.entries(RODS)){
    const b=btn(options,f.name,()=>{api.fishing?.choose(id);paint(false);});
    b.setAttribute('aria-pressed',String((api.fishing?.rod??'reed')===id));
   }
   note(panel,'Бамбуковая даёт больше времени на подсечку. С морской чаще попадаются редкие рыбы.');
   btn(actions(panel),'Вернуться в мир',()=>api.close(),true);
   const result=s.lastCatch[role];
   if(result)note(left,'Твой улов: '+FISH.find(f=>f.id===result.id).name+' · '+result.cm+' см.');
   const move=actions(left);
   for(const [id,t] of [['pier','К причалу'],['freshwater','К ручью'],['quay','К набережной']])btn(move,t,()=>mark(point(id)));
   if(api.cooperative){
    const a=cm(s,'host'),b=cm(s,'guest');
    const vs=el(body,'ia-strip');
    k.e('strong','',a===b?'Соревнование · ничья':'Лидер · '+(a>b?'ведущий':'напарник'),vs);
    k.e('span','', 'Ведущий '+a+' см · напарник '+b+' см',vs);
   }
   title(body,'Атлас рыболова');
   const grid=el(body,'ia-grid');
   for(const [index,f] of FISH.entries()){
    const item=s.fish[f.id],c=el(grid,'ia-card ia-fish');
    const specimen=el(c,'ia-specimen');fishSketch(specimen,f,index);
    const text=el(specimen,'');kicker(text,area[f.water]);title(text,f.name);
    note(c,(item?'Поймано: '+item.count+' · рекорд '+item.cm+' см · в запасе '+item.stock:f.min+'–'+f.max+' см · '+(f.weight<=7?'Редкая':'Не поймана')));
    if(item?.stock>0){
     const x=actions(c);btn(x,'Продать · '+f.price+' ден.',()=>act('sellFish',[f.id]));btn(x,'У костра',()=>change('camp'));
    }
   }
  }else if(tab==='journal'){
   note(body,'Награды автоматически попадают в казну. Если идёте вдвоём, учитывается вклад каждого.');
   const grid=el(body,'ia-grid');
   for(const q of [...ADVENTURE_QUESTS].sort((a,b)=>Number(!!s.done[a.id])-Number(!!s.done[b.id]))){
    const c=el(grid,'ia-card'+(s.done[q.id]?' ia-done':''));
    kicker(c,s.done[q.id]?'✓ Получено · '+q.reward+' ден.':'Награда · '+q.reward+' ден.');title(c,q.name);note(c,q.detail);
    if(!s.done[q.id]&&goal(q.target))btn(actions(c),'Взять курс',()=>mark(goal(q.target)));
   }
  }else if(tab==='puzzles'){
   note(body,api.cooperative?'У каждого игрока своя точка. Встаньте рядом с камнями и по очереди нажимайте E.':'В одиночку последовательно подходи к обеим точкам. На переход даётся не менее 42 секунд.');
   const grid=el(body,'ia-grid');
   for(const q of PUZZLES){
    const complete=s.puzzles[q.id],a=s.live.switches[q.id];
    const c=el(grid,'ia-card'+(complete?' ia-done':''));
    kicker(c,(complete?'✓ ':'')+island(q.island).name);title(c,q.name);
    note(c,api.cooperative?q.rule:({echo:'Нажми А, затем Б, затем снова А.',light:'Зажги А и не раньше чем через 3 секунды — Б.'}[q.mode]??'Нажми А и доберись до Б.'));
    if(complete){note(c,s.duets[q.id]?'Открыто вдвоём':'Механизм открыт');continue;}
    const x=actions(c);
    if(!s.visited[q.island])btn(x,'К острову',()=>mark(island(q.island)));
    else{
     for(const [id,name] of [[q.a,'А'],[q.b,'Б']])btn(x,'К точке '+name,()=>mark(point(id)),a&&a.id!==id);
     if(a){const text=note(c,'');text.dataset.at=a.at;text.dataset.limit=api.cooperative?q.limit:Math.max(q.limit,42);text.dataset.side=a.id===q.a?'Б':'А';}
    }
   }
   ticker=()=>{for(const t of grid.querySelectorAll('[data-at]')){
    const left=Math.ceil(+t.dataset.at+(+t.dataset.limit)-api.now),msg=left>0?'Следующая: '+t.dataset.side+' · '+left+' с':'Время вышло. Начни заново.';
    if(t.textContent!==msg)t.textContent=msg;
   }};
   ticker();
  }else if(tab==='races'){
   note(body,'Приходи на старт уже за рулём. После отсчёта проезжай через золотые ворота по порядку. Повторный заезд улучшает рекорд, но не дублирует награду.');
   if(api.cooperative)note(body,'Сравните время на одной трассе. Если второй стартует до конца общего отсчёта, гонка начнётся одновременно.');
   const grid=el(body,'ia-grid');
   for(const r of RACES){
    const c=el(grid,'ia-card'),t=racePoint(r,0),d=Math.hypot(t.x-api.position.x,t.z-api.position.z),running=s.live.race[role]?.id===r.id;
    kicker(c,r.vehicle+' · '+(r.points.length-1)+' ворот');title(c,r.name);
    note(c,'До старта '+Math.round(d)+' м. '+(api.cooperative?'Ведущий: '+time(s.best[r.id]?.host)+' · напарник: '+time(s.best[r.id]?.guest):'Рекорд: '+time(s.best[r.id]?.host)));
    const x=actions(c);btn(x,'К старту',()=>mark(t));
    if(running){btn(x,'Продолжить',()=>api.close(),true);btn(x,'Отменить заезд',()=>act('quitRace'));}
    if(d<=checkRadius(r)+2){
     const b=btn(x,running?'Заново':'Старт',()=>act('race',[r.id]),true);
     b.disabled=!routeEligible(r,api.position);
     if(b.disabled)note(c,'Для старта: '+r.vehicle+'.');
    }
   }
  }else if(tab==='camp'){
   const grid=el(body,'ia-grid');
   const current=ADVENTURE_POINTS.find(t=>t.kind==='camp'&&s.camps[t.island]&&activityReach(api.position,t,api.height));
   for(const t of ADVENTURE_POINTS.filter(t=>t.kind==='camp')){
    const c=el(grid,'ia-card'),near=activityReach(api.position,t,api.height);
    kicker(c,island(t.island).name);title(c,t.label);
    note(c,s.camps[t.island]?'Палатка установлена · '+pending(api,t):'Встань рядом с ковриком и нажми E, чтобы разбить лагерь.');
    const x=actions(c);btn(x,'К стоянке',()=>mark(t));
    if(near&&!s.camps[t.island])btn(x,'Поставить палатку',()=>act('camp',[t.island]),true);
    if(current===t){
     if(api.photo)btn(x,'Сфотографировать',()=>api.photo());
     if(api.cooperative&&api.gesture){btn(x,'Танец',()=>api.gesture('dance'));if(api.picnic)btn(x,'Пикник вдвоём',()=>api.picnic());}
    }
   }
   const pot=el(body,'ia-inset'),station=el(pot,'');title(station,'Котелок на двоих');
   note(station,'Одна рыба даёт две порции ухи. В запасе: '+s.plates+'.');
   const a=actions(station);
   if(s.plates>0)btn(a,'Съесть порцию',()=>act('eatFish'));
   const reserve=FISH.filter(f=>s.fish[f.id]?.stock);
   if(!reserve.length)btn(a,'На рыбалку',()=>change('fishing'));
   else if(!current)note(station,'Подойди к своей палатке, чтобы приготовить улов.');
   else for(const f of reserve)btn(a,'Сварить · '+f.name,()=>act('cookFish',[f.id]),true);
  }else if(tab==='collection'){
   const total=ADVENTURE_POINTS.filter(isReward).length;
   const band=el(body,'ia-strip');k.e('strong','', 'Находки '+size(s.found)+' / '+total,band);k.e('span','', 'Вдвоём '+size(s.duets)+' · гонки '+size(s.best)+' / '+RACES.length,band);
   for(const r of [...ISLAND_ROUTES,{id:'jungle',name:'Джунгли'},{id:'rome',name:'Рим'}]){
    const all=ADVENTURE_POINTS.filter(t=>t.island===r.id&&isReward(t));
    title(body,r.name+' · '+all.filter(t=>s.found[t.id]).length+' / '+all.length);
    if(r.rx&&!s.visited[r.id]&&!all.some(t=>s.found[t.id])){note(body,'Высадись на берег, чтобы открыть местные подсказки.');continue;}
    const grid=el(body,'ia-grid');
    for(const t of all){
     const c=el(grid,'ia-card'+(s.found[t.id]?' ia-done':'')),blocked=t.needs.some(id=>!s.found[id]&&!s.puzzles[id]);
     kicker(c,s.found[t.id]?'✓ В коллекции':t.wet?'На глубине':'На суше');title(c,t.label);
     if(s.found[t.id]){if(t.note)note(c,t.note);continue;}
     if(blocked)note(c,clueFor(t,s));
     else btn(actions(c),t.wet?'К месту погружения':'Показать на компасе',()=>mark(t));
    }
   }
  }
  parent.scrollTop=newTab?0:old;
  if(!newTab&&focused>=0)body.querySelectorAll('button')[focused]?.focus({preventScroll:true});
  if(newTab)body.querySelector('button[aria-pressed=true]')?.focus({preventScroll:true});
 }
 clients.set(parent,body);paint(true);
 let poll=0;
 function live(){
  if(!body.isConnected||clients.get(parent)!==body||parent.closest('.modal')?.hidden)return;
  const now=performance.now();
  if(now>poll){
   poll=now+260;
   if(pendingRace&&api.state.live.race[role]?.id===pendingRace){api.close();return;}
   if(refresh()!==signature)paint(false);
  }
  ticker?.();
  setTimeout(live,270);
 }
 setTimeout(live,100);
}
