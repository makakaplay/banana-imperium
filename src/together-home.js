// Timeline and optional goals. Sweet Home, Tycoon and Adventures remain the
// owners of all economic data; nothing here credits an inventory or coins.
import {DUO_LABELS,DUO_DANCES} from './duo.js';
import {TABLES,cleanGame,tableView,updateGame,rhythmScore} from './together-games.js';
import {ROMAN_CITY_LIST} from './roman-places.js';

const own=(a,k)=>typeof k==='string'&&Object.hasOwn(a,k);
const nat=(n,min=0,max=1e9)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const actor=x=>x==='host'||x==='guest';
const list=(a,max)=>Array.isArray(a)?a.slice(0,max):[];
const tags=(raw,allowed)=>[...new Set(list(raw,allowed.length).filter(k=>allowed.includes(k)))];
const text=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(v)?v.trim():'';
const yes=message=>({ok:true,message}),no=message=>({ok:false,message});
const used=(r,k)=>r.some(v=>v.id===k);
const dayLimit=99999999;
export const dayNo=t=>Math.max(1,Math.min(dayLimit,Math.floor(.31+(Number.isFinite(t)?t:0)/780)+1));
export const dateISO=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function legalDate(mode,date){
 if(typeof date!=='string')return false;
 if(mode==='day')return /^[1-9]\d{0,7}$/.test(date);
 if(mode!=='real'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date.startsWith('0000'))return false;
 const d=new Date(date+'T12:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===date;
}
export function calendarToday(s,day,today=dateISO()){
 return s.calendar.filter(a=>a.mode==='day'?Number(a.date)===day:a.date<=today&&a.date.slice(5)===today.slice(5));
}
const cities=Object.fromEntries(ROMAN_CITY_LIST.map(p=>[p.id,[p.name+' вдвоём','Прогуляйтесь вместе по городу '+p.name+'.']]));
export const JOURNEYS=Object.freeze({
 ports:['Два берега','Один игрок отмечается в порту джунглей, второй в порту Рима. Можно в разное время.',[-169,0,'Порт джунглей'],[150,0,'Порт Рима']],
 summit:['Покорители вулкана','Вместе поднимитесь на смотровую площадку Огненной горы.',[16,-181,'Кратер']],
 lagoon:['Морские натуралисты','Встретьтесь под водой у входа в грот жемчужницы.',[-149,88,'Грот жемчужницы']],
 waterfall:['Высоты над рекой','Соберитесь на террасе у водопада в джунглях.',[-464,-105,'Панорама водопада']],
 roads:['Дороги империи','Встретьте рассветы в разных местах: один ищет форум Рима, другой — центр Помпей. Подойдите к меткам утром, с 5 до 12.',[290,7,'Форум Рима'],[532,105,'Площадь Помпей']],
 dusk:['Сумерки на двоих','Встретьтесь на мостике Острова двух сердец с 17 до 21 часа.',[14,168,'Мостик']],
});
export const ACHIEVEMENTS=Object.freeze({
 house:['Первый общий дом','Постройте дом или купите готовую усадьбу.'],
 villa:['Утро под колоннами','Поселитесь в римской вилле.'],
 pet:['Четыре лапы или крылья','Заведите питомца.'],
 garden:['Уютный сад','Соберите урожай шесть раз.',6],
 kitchen:['Два шеф-повара','Вместе закончите настоящее блюдо на кухне дома.'],
 picnic:['Корзинка с угощением','Разделите домашнее блюдо на пикнике.'],
 savings:['Копилка','Накопите сумму, выбранную в домашней казне.'],
 company:['Семейное дело','Создайте общую компанию.'],
 cafe:['Утро в нашем кафе','Откройте кафе у рифа в общей компании.'],
 yacht:['Белый парус','Купите яхту «Аврора».'],
 ride:['Первое путешествие','Прокатитесь в одном транспорте.'],
 ocean:['По морям','Выйдите вдвоём в море.'],
 islands:['Архипелаг','Откройте все пять островов в журнале экспедиций.',5],
 duet:['Друг без друга никак','Решите парный механизм на островах.'],
 chart:['Карта на двоих','Отыщите обе части пиратской карты вдвоём.'],
 ...cities,...JOURNEYS,
 gift:['Сюрприз в коробке','Примите первый подарок.'],
 date:['Первое свидание','Завершите маршрут свидания вместе.'],
 engaged:['Помолвка','Согласитесь на предложение.'],
 wedding:['Наша свадьба','Получите свадебное свидетельство.'],
 party:['Повод собраться','Завершите совместный праздник.'],
 embrace:['Рядом','Обнимитесь.'],
 walk:['Шаг в шаг','Прогуляйтесь за руки.'],
 rest:['Минутка тишины','Отдохните вместе на диване или в гамаке.'],
 sleep:['Доброе утро','Встретьте рассвет после общего сна.'],
 dance:['Танцевальная пара','Потанцуйте вдвоём.'],
 styles:['Смена ритма','Попробуйте три стиля танца.',3],
 rhythm:['В такт','Получите не меньше 70% на двоих в танцевальном испытании.'],
 photo:['Семейный архив','Сделайте пять снимков в фоторежиме.',5],
 games:['Вечер за столом','Закончите три настольные партии.',3],
 team:['Одна команда','Решите одну из совместных настольных задач.'],
 win:['Первая победа','Завершите состязание с победителем.'],
 goals:['Сбывшаяся мечта','Отметьте исполненной свою общую цель.']
});
export const LIMITS=Object.freeze({calendar:18,goals:12,notes:20});
const records=['photos','played','wins','teams','best','tournaments','duoPhotos'];
const split=['ports','roads'];
export function emptyHome(){
 return {seq:0,calendar:[],goals:[],tracked:[],memories:[],badges:{},progress:{},game:null,
  gestures:[],stats:Object.fromEntries(records.map(k=>[k,0])),journey:{},record:null};
}
export function cleanHome(v){
 const s=emptyHome();if(!v||typeof v!=='object')return s;
 if(nat(v.seq))s.seq=v.seq;
 const ids=new Set();
 const accept=(r,canAuto=false)=>r&&nat(r.id,1,s.seq)&&!ids.has(r.id)&&nat(r.day,1,dayLimit)&&(actor(r.by)||canAuto&&r.by==='world');
 const keep=(key,r,extra)=>{ids.add(r.id);s[key].push({id:r.id,by:r.by,day:r.day,...extra});};
 for(const c of list(v.calendar,LIMITS.calendar))if(accept(c)&&text(c.label,42)&&legalDate(c.mode,c.date))
  keep('calendar',c,{label:text(c.label,42),mode:c.mode,date:c.date});
 for(const g of list(v.goals,LIMITS.goals))if(accept(g)&&text(g.label,52)&&typeof g.done==='boolean')
  keep('goals',g,{label:text(g.label,52),done:g.done});
 let manual=0;
 for(const m of list(v.memories,LIMITS.notes+Object.keys(ACHIEVEMENTS).length)){
  if(!accept(m,true))continue;
  if(m.by==='world'&&own(ACHIEVEMENTS,m.key)&&!s.memories.some(a=>a.key===m.key))keep('memories',m,{key:m.key});
  else if(actor(m.by)&&text(m.note,120)&&++manual<=LIMITS.notes)keep('memories',m,{note:text(m.note,120)});
 }
 for(const [id,[,,total]] of Object.entries(ACHIEVEMENTS)){
  if(nat(v.badges?.[id],1,dayLimit))s.badges[id]=v.badges[id];
  if(typeof total==='number'&&nat(v.progress?.[id],1,total))s.progress[id]=v.progress[id];
 }
 for(const k of split)if(nat(v.journey?.[k],1,15))s.journey[k]=v.journey[k];
 s.tracked=tags(v.tracked,Object.keys(ACHIEVEMENTS)).slice(0,6);
 s.gestures=tags(v.gestures,Object.keys(DUO_LABELS));
 for(const k of records)if(nat(v.stats?.[k],0,k==='best'?100:1e9))s.stats[k]=v.stats[k];
 const r=v.record;
 if(r&&DUO_DANCES.includes(r.style)&&['easy','normal'].includes(r.level)&&nat(r.day,1,dayLimit)&&
  nat(r.host,0,36)&&nat(r.guest,0,36)&&nat(r.both,0,12)&&nat(r.percent,0,100))
  s.record={style:r.style,level:r.level,day:r.day,host:r.host,guest:r.guest,both:r.both,percent:r.percent};
 s.game=cleanGame(v.game);
 return s;
}
const row=(s,ctx,who=ctx.role)=>({id:++s.seq,by:who,day:dayNo(ctx.now)});
const inc=(s,k)=>s.stats[k]=Math.min(1e9,s.stats[k]+1);
function earn(s,ctx,key){
 if(!own(ACHIEVEMENTS,key)||s.badges[key])return false;
 const entry={...row(s,ctx,'world'),key};
 s.memories.push(entry);s.badges[key]=entry.day;
 return true;
}
const near=(a,b,r)=>!!a&&!!b&&Math.hypot(a.x-b.x,a.z-b.z,(a.y??0)-(b.y??0))<=r;
const at=(p,point,r)=>p&&Math.hypot(p.x-point[0],p.z-point[1])<=r;
function discover(s,ctx){
 const {home,tycoon,adventure:a,pose:p,peer:q,bond:b,economy,clock}=ctx;
 const lots=Object.values(home?.build?.owned??{}),life=home?.life,stats=life?.stats,org=tycoon?.orgs?.shared;
 const ships=economy?.ships??[];
 const before=s.seq;
 let change=false;
 const badge=(id,v)=>{if(v)earn(s,ctx,id);};
 const count=(id,v)=>{
  const max=ACHIEVEMENTS[id][2],value=Math.min(v||0,max);
  if(nat(value,1,max)&&value>(s.progress[id]??0)){s.progress[id]=value;change=true;}
  badge(id,value===max);
 };
 badge('house',lots.some(l=>l.kit||l.objects?.some(o=>o.kind==='roof')));
 badge('villa',lots.some(l=>l.kit==='villa'));badge('pet',Object.keys(life?.pets??{}).length);
 badge('company',org?.created);badge('cafe',org?.sites?.cafe?.open);
 badge('yacht',ships.includes('yacht'));badge('savings',stats?.goals);
 badge('kitchen',stats?.together);badge('picnic',stats?.picnics);count('garden',stats?.harvest);
 badge('duet',Object.keys(a?.duets??{}).length);badge('chart',a?.duets?.chart);
 count('islands',Object.keys(a?.visited??{}).length);
 badge('date',b?.datesDone);badge('gift',b?.giftsGiven);badge('party',b?.celebrations);
 badge('engaged',b?.status==='engaged'||b?.status==='married');badge('wedding',b?.certificate);
 const gesture=k=>s.gestures.includes(k);
 badge('embrace',gesture('hug')||gesture('backhug'));badge('walk',gesture('hands'));
 badge('rest',gesture('hammock')||gesture('sit')||gesture('lean'));badge('sleep',gesture('sleep'));
 const styles=DUO_DANCES.filter(gesture).length;
 badge('dance',styles||s.stats.tournaments);count('styles',styles);badge('rhythm',s.stats.best>=70);
 count('games',s.stats.played);count('photo',s.stats.photos);
 badge('team',s.stats.teams);badge('win',s.stats.wins);badge('goals',s.goals.some(g=>g.done));
 if(p&&q){
  const together=near(p,q,10);
  const aboard=together&&p.aboard&&q.aboard;
  badge('ride',aboard||together&&p.ride&&p.ride===q.ride&&p.seat!==q.seat);
  badge('ocean',aboard&&Math.abs(p.x)<130);
  for(const city of ROMAN_CITY_LIST)badge(city.id,together&&at(p,[city.x,city.z],city.radius)&&at(q,[city.x,city.z],city.radius));
  const hour=(clock??(.31+ctx.now/780)%1)*24;
  for(const [id,[,,left,right]] of Object.entries(JOURNEYS)){
   if(s.badges[id]||id==='roads'&&!(hour>=5&&hour<12))continue;
   if(right){
    // Evidence stays attached to the actor's slot, not the current caller:
    // host/guest may explore two destinations independently across revisits.
    const host=ctx.role==='guest'?q:p,guest=ctx.role==='guest'?p:q;
    const mask=(s.journey[id]||0)|(at(host,left,10)?1:0)|(at(host,right,10)?2:0)|
     (at(guest,left,10)?4:0)|(at(guest,right,10)?8:0);
    if(mask!==(s.journey[id]||0)){s.journey[id]=mask;change=true;}
    badge(id,(mask&9)===9||(mask&6)===6);
   }else if(together&&at(p,left,7)&&at(q,left,7)){
    if(id==='lagoon'&&!(p.y<-.3&&q.y<-.3))continue;
    if(id==='summit'&&(p.aboard||q.aboard||p.swimming||q.swimming))continue;
    if(id==='dusk'&&!(hour>=17&&hour<21))continue;
    badge(id,true);
   }
  }
 }
 return change||s.seq!==before;
}
export function cancelHome(s){
 if(!s.game||s.game.phase==='done')return false;
 s.game=null;return true;
}
export function tickHome(s,ctx){
 let changed=false;
 const g=s.game;
 if(g&&g.phase!=='done'){
  if(!ctx.peer||g.phase==='invite'&&ctx.now-g.start>90||g.phase==='play'&&ctx.now-g.start>600){
   changed=cancelHome(s);
  }else if(g.kind==='rhythm'&&g.phase==='play'){
   if(!near(ctx.pose,ctx.peer,7)||ctx.pose?.ride||ctx.peer?.ride||ctx.pose?.aboard||ctx.peer?.aboard)changed=cancelHome(s);
   else if(ctx.now>=g.start+g.duration){
    g.phase='done';changed=true;
    const result=rhythmScore(g);
    s.record={style:g.style,level:g.level,day:dayNo(ctx.now),...result};
    if(result.host&&result.guest){
     inc(s,'tournaments');s.stats.best=Math.max(s.stats.best,result.percent);
     if(!s.gestures.includes(g.style))s.gestures.push(g.style);
    }
   }
  }
 }
 return discover(s,ctx)||changed;
}
export const observeHome=tickHome;
export function applyHome(s,op,args,ctx){
 if(!s||!Array.isArray(args)||typeof op!=='string'||!actor(ctx?.role)||!Number.isFinite(ctx.now))return no('Мир ещё не готов.');
 if(s.seq>1e9-100)return no('Журнал заполнен.');
 const [a,b,c]=args,n=args.length;
 if(op.startsWith('game.')){
  const result=updateGame(s,op,args,ctx);
  if(result.ok&&op==='game.play'&&s.game.phase==='done'){
   const winner=tableView(s.game)?.result;
   inc(s,'played');if(winner==='both')inc(s,'teams');if(actor(winner))inc(s,'wins');discover(s,ctx);
  }
  return result;
 }
 if(op==='goal.add'&&n===1&&text(a,52)){
  const label=text(a,52);
  if(s.goals.length>=LIMITS.goals)return no('Заверши или убери одну из целей.');
  if(s.goals.some(g=>g.label===label))return no('Эта цель уже есть.');
  s.goals.push({...row(s,ctx),label,done:false});return yes('Новая общая цель.');
 }
 if(op==='goal.set'&&n===2&&typeof b==='boolean'){
  const g=s.goals.find(x=>x.id===a);
  if(!g||g.done===b)return no('Цель уже обновлена.');
  g.done=b;if(b)earn(s,ctx,'goals');
  return yes(b?'Готово!':'Снова в планах.');
 }
 if(op==='goal.track'&&n===2&&own(ACHIEVEMENTS,a)&&typeof b==='boolean'&&b!==s.tracked.includes(a)){
  if(b&&s.tracked.length===6)return no('Можно закрепить шесть целей.');
  s.tracked=b?[...s.tracked,a]:s.tracked.filter(v=>v!==a);
  return yes(b?'Цель закреплена.':'Цель откреплена.');
 }
 if(op==='memory.add'&&n===1&&text(a,120)){
  if(s.memories.filter(m=>m.note).length>=LIMITS.notes)return no('Удали одну из своих записей, чтобы добавить новую.');
  s.memories.push({...row(s,ctx),note:text(a,120)});return yes('Запись добавлена в общую историю.');
 }
 if(op==='calendar.add'&&n===3&&text(a,42)&&legalDate(b,c)){
  if(s.calendar.length>=LIMITS.calendar)return no('Календарь заполнен.');
  const label=text(a,42);
  if(s.calendar.some(i=>i.date===c&&i.label===label&&i.mode===b))return no('Такая дата уже есть.');
  s.calendar.push({...row(s,ctx),label,mode:b,date:c});return yes('Дата добавлена.');
 }
 const target=op==='calendar.remove'?s.calendar:op==='goal.remove'?s.goals:op==='memory.remove'?s.memories:null;
 if(target&&n===1){
  const i=target.findIndex(v=>v.id===a&&v.by===ctx.role);
  if(i<0)return no('Убрать запись может только её автор.');
  target.splice(i,1);return yes('Убрано.');
 }
 if(op==='home.photo'&&n===0){
  inc(s,'photos');if(near(ctx.pose,ctx.peer,5))inc(s,'duoPhotos');
  discover(s,ctx);return yes('');
 }
 if(op==='home.gesture'&&n===1&&own(DUO_LABELS,a)&&ctx.peer){
  if(!s.gestures.includes(a))s.gestures.push(a);
  discover(s,ctx);return yes('');
 }
 return no('Проверь данные или обнови раздел.');
}
