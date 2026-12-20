// The expedition ledger is exclusively mutated by the authoritative world.
// No frame timers, camera angles, or screen-space coordinates enter the save.
import {fishingTarget,streamAt} from './fishing-aim.js';
import {BALANCE} from './economy-config.js';
import {ISLAND_BY_ID} from './adventure-world.js';
export const ISLAND_ROUTES=[
 ['lagoon','Белый песок, два сигнальных камня и западный подводный грот.','Ближний риф'],
 ['temple','Северная галерея хранит печать. Два механизма открывают её из разных залов.','Археология'],
 ['volcano','Вершина над чёрными скалами. У подножия светится жила обсидиана.','Восхождение'],
 ['pirates','На старой пристани ищи карту. Часть груза лежит под водой к югу.','Цепочка улик'],
 ['hearts','Мостик над водопадом, вечерний костёр и грот с двумя замками.','Прогулка вдвоём']
].map(([id,detail,theme])=>{const {name,x,z,rx,rz}=ISLAND_BY_ID[id];return {id,name,x,z,rx,rz,detail,theme};});
export const PUZZLES=[
 ['tide','lagoon','Зов прилива','waveA','waveB','Сигнал от западного камня передай восточному. Успей за 18 секунд.','signal',18],
 ['gate','temple','Врата хранителей','gateA','gateB','Встаньте у разных рычагов. Активируйте оба за 8 секунд, не уходя от первого.','both',8],
 ['echo','temple','Каменное эхо','echoA','echoB','Порядок звука: запад, восток, снова запад. Чередуйте игроков.','echo',28],
 ['ore','volcano','Путь огня','oreA','oreB','Западный камень отдаст ядро. Первый игрок несёт его к восточному камню, второй принимает.','relay',50],
 ['chart','pirates','Разорванная карта','chartA','chartB','Каждый ищет свою половину: одну у старого лагеря, вторую восточнее. Порядок не важен.','halves',110],
 ['dusk','hearts','Вечерние огни','duskA','duskB','Один у западного огня, другой у восточного. Зажгите второй огонь через 3–20 секунд после первого.','light',20]
].map(([id,island,name,a,b,rule,mode,limit])=>({id,island,name,a,b,rule,mode,limit}));
const locations=[
 [-110,85,-90,88],[-111,-158,-97,-158],[-119,-174,-91,-174],[3,-173,29,-173],[85,78,97,78],[24,177,28,163]
];
export const ADVENTURE_POINTS=[
 ['lagoon','shell',-100,128,'Раковина на белом песке','shell',11,true],
 ['lagoon','pearl',-149,88,'Грот жемчужницы','pearl',28,true,[],'Розовая жемчужина лежала под сводом.'],
 ['lagoon','reefIdol',-100,73,'Лазурная фигурка макаки','idol',23,false,['tide']],
 ['temple','seal',-104,-163,'Печать хранителя','chest',22,false,['gate'],'На обороте: запад, восток, запад.'],
 ['temple','relic',-104,-177,'Сокровищница храма','chest',55,false,['seal','echo']],
 ['temple','triton',-104,-206,'Раковина тритона','shell',12,true],
 ['volcano','peak',16,-181,'Обзорная площадка кратера','lookout',15],
 ['volcano','obsidian',6,-188,'Обсидиановая пещера','ore',32,false,['ore']],
 ['volcano','opal',16,-226,'Огненный опал','pearl',19,true],
 ['pirates','map',80,65,'Пиратская карта','map',6,false,[],'Вахтенный журнал спрятан на севере, у старого причала.'],
 ['pirates','log',91,55,'Журнал боцмана','map',12,false,['map'],'К югу от бухты на дне лежит остов корабля. Ищи ключ.'],
 ['pirates','wreck',91,111,'Ключ у затонувшего корабля','chest',24,true,['log'],'Ключ подходит к сундуку в восточном гроте. Собери обе части схемы.'],
 ['pirates','cache',102,65,'Клад старого штурмана','chest',64,false,['wreck','chart'],'В сундуке компас капитана и серебро.'],
 ['hearts','blossom',14,168,'Янтарный цветок','idol',9],
 ['hearts','gem',21,153,'Грот двух огней','pearl',46,false,['dusk']],
 ['hearts','conch',17,211,'Раковина заката','shell',17,true],
 ['jungle','waterfall',-445.8,-105,'Потерянный груз торговца','chest',21,false,[],'«От тебя пахнет речной мятой! Я оставил благодарность в сундуке», — Марк.'],
 ['jungle','jungleCave',-438,-135,'Грот лесной тропы','ore',19],
 ['rome','crypt',368,93,'Подземная галерея Рима','chest',29],
 ['lagoon','lagoonCamp',-113,98,'Лагерь на белом песке','camp',0],
 ['hearts','heartsCamp',4,177,'Поляна у водопада','camp',0],
 ['jungle','freshwater',-441,-102,'Рыбалка у водопада','fish',0],
 ['jungle','pier',-166,2.4,'Рыбалка с причала','fish',0],
 ['rome','quay',151,-2.1,'Рыбалка на набережной','fish',0]
].map(([island,id,x,z,label,kind,reward,wet=false,needs=[],note=''])=>({id,x,z,label,kind,reward,wet,needs,island,note}));
for(const [i,p] of PUZZLES.entries()){
 const [ax,az,bx,bz]=locations[i];
 for(const [id,x,z,key] of [[p.a,ax,az,'А'],[p.b,bx,bz,'Б']])ADVENTURE_POINTS.push({id,x,z,label:p.name+' · '+key,kind:'puzzle',puzzle:p.id,needs:[],wet:false,island:p.island});
}
const byId=list=>Object.fromEntries(list.map(p=>[p.id,p]));
const points=byId(ADVENTURE_POINTS), puzzles=byId(PUZZLES), islandById=byId(ISLAND_ROUTES);
export const RACES=[
 ['bike','По дороге караванов','bike','Велосипед',[[-418.35,33.52],[-394,28],[-370,25],[-343,21],[-316,18]]],
 ['dune','Пыльная дуга','dune','Багги',[[-407,33],[-374,27],[-333,20],[-299,16],[-265,11],[-235,7]]],
 ['jetski','Бирюзовый слалом','jetski','Гидроцикл',[[-141,18],[-118,35],[-93,23],[-68,40],[-43,28],[-17,37]]],
 ['sea','Между двумя портами','sea','Любое судно',[[-142,0],[-95,-9],[-52,8],[-1,-6],[43,8],[93,-6],[126,0]]],
 ['chariot','Дорога к форуму','chariot','Колесница',[[253,-5],[264,0],[279,1],[293,2],[305,0]]],
 // Both circus routes are normal Adventure races, including the shared
 // countdown, anti-replay checkpoint order and split host/guest records.
 ['hippodrome','Большой цирк · круг Авроры','chariot','Колесница',[[387,90],[412,90],[436,90],[444,94],[446,100],[443,107],[436,110],[409,110],[385,110],[378,107],[375,100],[378,93],[387,90]],24],
 ['slalom','Большой цирк · змейка Флавии','chariot','Колесница',[[409,110],[422,108.7],[435,111.2],[443,107],[446,100],[444,94],[436,90],[423,91.3],[410,88.7],[397,91.3],[385,90],[378,93],[375,100],[378,107],[385,110],[397,108.7],[409,110]],28],
 ['parkour','По огненной тропе','parkour','Пешком',[[3,-173],[8,-165],[19,-165],[29,-173],[24,-182],[16,-181]]]
].map(([id,name,mode,vehicle,points,rival])=>({id,name,mode,vehicle,points,...(rival?{rival}:{})}));
const raceById=byId(RACES);
const circuit=new Map();
for(const r of RACES)if(r.rival){
 const legs=[],lengths=[0];
 for(let i=1;i<r.points.length;i++){
  const [x,z]=r.points[i-1],[u,v]=r.points[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
  legs.push({x,z,dx,dz,len,yaw:Math.atan2(dx,dz)});lengths.push(lengths.at(-1)+len);
 }
 circuit.set(r.id,{legs,lengths,total:lengths.at(-1)});
}
// The rival follows the measured course, never input or reported progress.
// At any elapsed time peers reconstruct the same vehicle without extra poses.
export function hippodromeRival(r,elapsed){
 const path=circuit.get(r?.id);if(!path||!Number.isFinite(elapsed))return null;
 const {legs,lengths,total}=path,d=total*Math.max(0,Math.min(1,elapsed/r.rival));
 let i=0;while(i+1<legs.length&&lengths[i+1]<d)i++;
 const a=legs[i],f=(d-lengths[i])/a.len;
 const b=legs[(i+1)%legs.length],blend=Math.max(0,(f-.65)/.35);
 const yaw=a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*blend;
 const lane=r.id==='hippodrome'?-1.35:1.04;
 return {x:a.x+f*a.dx+lane*Math.cos(yaw),z:a.z+f*a.dz-lane*Math.sin(yaw),yaw,
  speed:elapsed<0||elapsed>=r.rival?0:total/r.rival};
}
export const FISH=[
 ['perch','Речной окунь','fresh',14,34,4,50,'#b4b452'],
 ['tilapia','Тиляпия','fresh',19,43,9,30,'#709589'],
 ['carp','Зеркальный карп','fresh',31,72,17,15,'#dd9b52'],
 ['arowana','Золотая арована','fresh',55,91,36,5,'#efbf52'],
 ['mullet','Кефаль','shore',18,42,5,45,'#69babe'],
 ['bream','Дорада','shore',16,47,9,32,'#d7c484'],
 ['wrasse','Радужный губан','shore',12,35,13,16,'#e87259'],
 ['lion','Крылатка','shore',18,38,27,7,'#c66249'],
 ['bonito','Пеламида','deep',35,71,11,45,'#5ba1c0'],
 ['dorado','Корифена','deep',44,112,17,30,'#4cbb9d'],
 ['tuna','Тунец','deep',61,143,25,19,'#537faf'],
 ['sailfish','Парусник','deep',104,222,48,6,'#646fae']
].map(([id,name,water,min,max,price,weight,color])=>({id,name,water,min,max,price,weight,color}));
const fishById=byId(FISH);
export const RODS={reed:{name:'Бамбуковая',time:4.7,rare:1},line:{name:'Морская',time:3.4,rare:1.75}};
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const finite=Number.isFinite,integer=Number.isSafeInteger;
const bounded=(n,a,b)=>finite(n)&&n>=a&&n<=b;
const int=(n,a,b)=>integer(n)&&bounded(n,a,b);
const posOK=p=>p&&bounded(p.x,-940,940)&&bounded(p.z,-1750,550);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const num=o=>Object.keys(o??{}).length;
const other=role=>role==='guest'?'host':'guest';
const roles=['host','guest'];
const blank=()=>({cast:{},race:{},switches:{}});
export function emptyActivities(){
 return {v:1,visited:{},found:{},done:{},fish:{},puzzles:{},best:{},camps:{},live:blank(),gear:false,marker:null,casts:0,cooked:0,plates:0,duets:{},records:{},lastCatch:{}};
}
export function activityLevel(s){return 1+Math.floor((num(s.done)*2+num(s.visited)+num(s.puzzles)+num(s.fish)+num(s.found))/7);}
export const ADVENTURE_QUESTS=[
 ['shore','Первые следы','Причаль к одному из пяти новых островов и выйди на берег.',12,'lagoon',s=>num(s.visited)>0],
 ['wreck','Ключ от трюма','По карте и журналу боцмана найди затонувшее судно.',18,'pirates',s=>s.found.wreck],
 ['gate','Хранители храма','Открой ворота, реши эхо и забери реликвию из северной галереи.',32,'temple',s=>s.found.relic],
 ['chart','Сокровища капитана','Расшифруй схему из двух частей и открой восточный тайник.',25,'pirates',s=>s.found.cache],
 ['peak','Над облаками','Доберись до смотровой площадки в центре кратера.',15,'volcano',s=>s.found.peak],
 ['fish','Редкая чешуя','Вылови аровану, крылатку или парусника. Морская удочка повысит шансы.',23,'pier',s=>FISH.some(f=>f.weight<=7&&s.fish[f.id])],
 ['deep','В царстве кораллов','Достань жемчужину в западном подводном гроте лагуны.',20,'lagoon',s=>s.found.pearl],
 ['dusk','Два огонька','Зажги оба маячка в правильном ритме и зайди в грот.',24,'hearts',s=>s.found.gem],
 ['parkour','Из пепла','Пешком пройди огненную тропу по всем контрольным точкам.',27,'parkour',s=>s.best.parkour],
 ['sprint','Быстрее ветра','Финишируй в гонке между двумя портами.',24,'sea',s=>s.best.sea],
 ['conch','Музыка моря','Подними три раковины у берегов лагуны, храма и острова двух сердец.',35,'lagoon',s=>s.found.shell&&s.found.triton&&s.found.conch],
 ['goods','За семью струями','На дне ручья у большого водопада в джунглях отыщи потерянный груз Марка.',17,'waterfall',s=>s.found.waterfall],
 ['world','Большая экспедиция','Посети все пять новых островов.',55,'hearts',s=>num(s.visited)===ISLAND_ROUTES.length],
 ['meal','Уха у костра','Разбей лагерь на одной из двух полян и приготовь свежий улов.',14,'lagoon',s=>s.cooked>0],
 ['earth','След под камнем','Пройди лесной грот и подземную галерею Рима.',21,'crypt',s=>s.found.crypt&&s.found.jungleCave],
 ['duet','Работа в паре','Пройди любой парный механизм вдвоём с напарником.',15,'temple',s=>num(s.duets)>0]
].map(([id,name,detail,reward,target,test])=>({id,name,detail,reward,target,test}));
const questById=byId(ADVENTURE_QUESTS);
const toMarker=(x,z)=>({id:'shared',name:'Общая отметка',x:Math.round(x*10)/10,z:Math.round(z*10)/10});
const maxTime=1e10;
export function cleanActivities(raw,{live=false}={}){
 const s=emptyActivities();
 if(!raw||raw.v!==1)return s;
 for(const [name,keys] of [['visited',islandById],['found',points],['done',questById],['puzzles',puzzles],['duets',puzzles],['camps',{lagoon:1,hearts:1}]])
  for(const k of Object.keys(keys))if(raw[name]?.[k]===true)s[name][k]=true;
 s.gear=raw.gear===true;
 if(posOK(raw.marker))s.marker=toMarker(raw.marker.x,raw.marker.z);
 for(const k of ['cooked','plates','casts'])if(int(raw[k],0,1e9))s[k]=raw[k];
 for(const f of FISH){
  const x=raw.fish?.[f.id];if(x&&int(x.count,1,1e9)&&int(x.stock,0,x.count)&&int(x.cm,f.min,f.max))s.fish[f.id]={count:x.count,stock:x.stock,cm:x.cm};
 }
 for(const k of roles){
  for(const field of ['records','lastCatch']){
   const a=raw[field]?.[k],fish=fishById[a?.id];if(own(fishById,a?.id)&&int(a.cm,fish.min,fish.max))s[field][k]={id:a.id,cm:a.cm};
   if(field==='lastCatch'&&s[field][k]&&int(a.castId,1,s.casts))s[field][k].castId=a.castId;
  }
  for(const race of RACES){
   const t=raw.best?.[race.id]?.[k];
   if(int(t,1,3_600_000))(s.best[race.id]??={})[k]=t;
  }
  if(!live)continue;
  const c=raw.live?.cast?.[k];
  if(c&&int(c.id,1,1e9)&&own(RODS,c.rod)&&['fresh','deep','shore'].includes(c.water)&&bounded(c.bite,0,maxTime)&&posOK(c)){
   const active=s.live.cast[k]={id:c.id,bite:c.bite,rod:c.rod,water:c.water,x:c.x,z:c.z};
   // Pre-2.5.1 peers may send a transient cast with no trajectory.
   if(bounded(c.start,0,c.bite)&&c.bite-c.start<=6&&finite(c.tx)&&finite(c.tz)&&Math.hypot(c.tx-c.x,c.tz-c.z)<=13)
    Object.assign(active,{start:c.start,tx:c.tx,tz:c.tz});
  }
  const r=raw.live?.race?.[k];
  if(r&&own(raceById,r.id)&&int(r.next,1,raceById[r.id].points.length-1)&&bounded(r.start,0,maxTime)&&bounded(r.last,0,maxTime))s.live.race[k]={id:r.id,next:r.next,start:r.start,last:r.last};
 }
 if(live)for(const p of PUZZLES){
  const a=raw.live?.switches?.[p.id];
  if(a&&roles.includes(a.who)&&[p.a,p.b].includes(a.id)&&bounded(a.at,0,maxTime)&&int(a.step,1,2)&&typeof a.pair==='boolean')s.live.switches[p.id]={id:a.id,who:a.who,at:a.at,step:a.step,pair:a.pair};
 }
 return s;
}
export function validActivityAction(op,a){
 if(!Array.isArray(a)||a.length>2)return false;
 const k=a[0];
 switch(op){
 case 'gear':case 'quitRace':case 'eatFish':return a.length===0;
 case 'marker':return !a.length||a.length===2&&bounded(k,-939,939)&&bounded(a[1],-549,549);
 case 'visit':return a.length===1&&own(islandById,k);
 case 'discover':return a.length===1&&own(points,k);
 case 'cast':return a.length===1&&own(RODS,k);
 case 'uncast':case 'reel':return a.length===1&&int(k,1,1e9);
 case 'camp':return a.length===1&&['hearts','lagoon'].includes(k);
 case 'cookFish':case 'sellFish':return a.length===1&&own(fishById,k);
 case 'race':return a.length===1&&own(raceById,k);
 case 'check':return a.length===1&&int(k,1,20);
 default:return false;
 }
}
export function fishingWater(p,height){
 if(!posOK(p)||p.diving||p.ride)return null;
 if(p.aboard)return 'deep';
 if(streamAt(p.x,p.z,3)||dist(p,points.freshwater)<9)return 'fresh';
 if(dist(p,points.pier)<8||dist(p,points.quay)<8)return 'shore';
 if(!height||height(p.x,p.z)<-.5)return null;
 for(let i=0;i<8;i++){
  const t=Math.PI*.25*i;
  if(height(p.x+Math.cos(t)*6,p.z+Math.sin(t)*6)<-.18)return 'shore';
 }
 return null;
}
export function activityIsland(p,height){
 if(!posOK(p)||p.aboard||p.diving||height&&height(p.x,p.z)<-.1)return null;
 return ISLAND_ROUTES.find(r=>Math.hypot((p.x-r.x)/r.rx,(p.z-r.z)/r.rz)<=1.025)??null;
}
export function activityReach(p,t,height){
 if(!posOK(p)||!t||p.aboard||p.ride||dist(p,t)>(t.wet?4.25:t.kind==='camp'?4.4:3.3))return false;
 if(t.wet)return p.diving===true&&finite(p.y)&&p.y< -1.6&&(!height||p.y-height(t.x,t.z)<5.4);
 return !p.diving&&(!height||!finite(p.y)||Math.abs(p.y-height(t.x,t.z))<5.8);
}
export function routeEligible(r,p){
 if(!r||!posOK(p)||p.diving)return false;
 return r.mode==='sea'?!!p.aboard:r.mode==='jetski'?p.aboard&&p.vessel==='jetski':
 r.mode==='parkour'?!p.ride&&!p.aboard:!p.aboard&&p.ride===r.mode;
}
export function checkRadius(r){return r.rival?(r.id==='slalom'?2.65:3.85):r.mode==='parkour'?3.3:r.mode==='sea'||r.mode==='jetski'?10:6;}
export function racePoint(r,i){const [x,z]=r.points[i];return {x,z,id:'race-'+r.id+'-'+i,name:i?'Ворота '+i:'Старт · '+r.name};}
export function clueFor(t,s){
 if(!t)return '';
 if(t.puzzle)return puzzles[t.puzzle]?.rule??'';
 const key=(t.needs||[]).find(k=>!s.found[k]&&!s.puzzles[k]);
 return key?'Сначала: '+(points[key]?.label??puzzles[key].name)+'.':t.note;
}
export const isReward=t=>t&&!['camp','fish','puzzle'].includes(t.kind);
export const castLimit=c=>c.bite+RODS[c.rod].time;
const error=message=>({ok:false,message});
function solve(s,t,who,ctx,win){
 const p=puzzles[t.puzzle],now=ctx.now;
 if(s.puzzles[p.id])return error('Этот механизм уже открыт.');
 const pair=ctx.cooperative===true;
 if(pair&&!posOK(ctx.peer))return error('Дождись напарника у второго механизма.');
 const key=p.id,prev=s.live.switches[key],limit=pair?p.limit:Math.max(p.limit,42);
 if(!prev||prev.pair!==pair||now-prev.at>limit||prev.at>now){
  if(t.id!==p.a&&p.mode!=='halves')return error('Начни у механизма А. '+p.rule);
  s.live.switches[key]={who,at:now,step:1,id:t.id,pair};
  const job=pair?'Ход напарника': 'Теперь второй механизм';
  return win(job+' · '+limit+' с. '+(pair?p.rule:'Для одиночного прохождения переходи к другой точке.'));
 }
 if(prev.id===t.id)return error('Теперь второй механизм. Осталось '+Math.ceil(limit-(now-prev.at))+' с.');
 if(pair&&prev.who===who)return error('Это действие должен выполнить напарник.');
 if(pair&&['both','light'].includes(p.mode)&&dist(ctx.peer,points[prev.id])>4.5)return error('Напарник должен остаться у первой точки.');
 if(pair&&p.mode==='relay'&&dist(ctx.peer,t)>4.4)return error('Пусть напарник принесёт ядро сюда, к восточному камню.');
 if(p.mode==='light'&&now-prev.at<3)return error('Подожди ещё '+Math.ceil(3-(now-prev.at))+' с.');
 if(p.mode==='echo'&&prev.step===1){
  s.live.switches[key]={who,at:now,step:2,id:t.id,pair};
  return win('Последний отзвук: вернитесь к механизму А.');
 }
 delete s.live.switches[key];s.puzzles[key]=true;
 if(pair)s.duets[key]=true;
 return win('Разгадано: '+p.name+'.',pair?24:15);
}
export function applyActivities(s,op,args,ctx){
 if(!s||s.v!==1||!validActivityAction(op,args)||!ctx||!int(ctx.wallet?.money,0,BALANCE.maxBalance)||!bounded(ctx.now,0,maxTime)||!roles.includes(ctx.author))return error('Не удалось проверить действие экспедиции.');
 const k=args[0],{position:p,author:who,now,height,wallet}=ctx;
 if(!posOK(p))return error('Позиция вне карты.');
 const live=s.live,before=activityLevel(s);
 function win(message,reward=0){
  let done='';
  for(const q of ADVENTURE_QUESTS){
   if(!s.done[q.id]&&q.test(s)){s.done[q.id]=true;reward+=q.reward;done+=' «'+q.name+'»';}
  }
  const level=activityLevel(s),rank=level>before?(' Уровень '+level+'.'):'';
  if(level>before)reward+=(level-before)*8;
  reward=Math.min(reward,BALANCE.maxBalance-wallet.money);
  wallet.money+=reward;
  return {ok:true,reward,message:message+(reward?' +'+reward+' ден.':'')+rank+(done?' Готово:'+done:'')};
 }
 switch(op){
 case 'gear':
  if(s.gear)return error('Улучшенный баллон уже куплен.');
  if(wallet.money<45)return error('Нужно 45 денариев на два баллона.');
  wallet.money-=45;s.gear=true;return win('Запас воздуха увеличен до 43 секунд.');
 case 'marker':s.marker=args.length?toMarker(k,args[1]):null;return win(s.marker?'Метка нанесена на общую карту.':'Отметка снята.');
 case 'visit':{
  if(s.visited[k])return error('Остров уже открыт.');
  const r=islandById[k];
  if(p.aboard||p.diving||Math.hypot((p.x-r.x)/r.rx,(p.z-r.z)/r.rz)>1.025||p.y<-.65)return error('Сначала выйди на берег.');
  s.visited[k]=true;return win('Открыт новый берег: '+r.name+'.',6);
 }
 case 'discover':{
  const t=points[k];
  if(!activityReach(p,t,height))return error(t.wet?'Нырни глубже и подплыви к находке.':'Подойди ближе пешком.');
  if(t.kind==='puzzle')return solve(s,t,who,ctx,win);
  if(!isReward(t))return error('Выбери действие в журнале.');
  if(s.found[k])return error('Находка уже в журнале.');
  if(t.needs.some(id=>!s.found[id]&&!s.puzzles[id]))return error(clueFor(t,s));
  s.found[k]=true;
  return win(t.note||'Находка: '+t.label+'.',t.reward);
 }
 case 'camp':{
  const site=points[k+'Camp'];
  if(!activityReach(p,site,height))return error('Подойди к коврику на поляне.');
  if(s.camps[k])return error('Палатка уже стоит.');
  s.camps[k]=true;return win('Лагерь готов. У костра можно сварить уху.');
 }
 case 'cast':{
  const water=fishingWater(p,height);
  if(!water)return error('Нужен берег, причал, ручей или судно.');
  const prev=live.cast[who];
  if(prev&&now<=castLimit(prev)+.85)return error('Удочка уже в воде.');
  if(s.casts>=1e9)return error('Журнал улова заполнен.');
  const id=++s.casts,bite=now+2.7+Math.random()*3.2;
  const target=fishingTarget(p,water,height,who);
  live.cast[who]={id,rod:k,water,bite,x:p.x,z:p.z,start:now,tx:target.x,tz:target.z};
  return win('Леска натянута. Подсекай, когда поплавок нырнёт.');
 }
 case 'uncast':{
  if(live.cast[who]?.id!==k)return error('Этот заброс уже завершён.');
  delete live.cast[who];
  return {ok:true,message:'Удочка убрана.'};
 }
 case 'reel':{
  const cast=live.cast[who];
  if(!cast||cast.id!==k)return error('Этот заброс уже завершён.');
  if(cast.bite>now)return error('Пока рано. Жди поклёвки.');
  if(now>castLimit(cast)+(who==='guest'?.85:0))return error('Ушла! Забрось ещё раз.');
  if(dist(p,cast)>8||fishingWater(p,height)!==cast.water)return error('Вернись к месту заброса.');
  const species=FISH.filter(f=>f.water===cast.water);
  const weight=f=>f.weight*(f.weight<=7?RODS[cast.rod].rare:1);
  let roll=Math.random()*species.reduce((n,f)=>n+weight(f),0);
  const f=species.find(f=>(roll-=weight(f))<=0)??species.at(-1);
  const cm=f.min+Math.floor(Math.random()*(f.max-f.min+1));
  const harvest=(s.fish[f.id]??={count:0,stock:0,cm});
  if(harvest.count>=1e9)return error('Журнал улова заполнен.');
  delete live.cast[who];harvest.count++;harvest.stock++;harvest.cm=Math.max(harvest.cm,cm);
  s.lastCatch[who]={id:f.id,cm,castId:cast.id};
  if((s.records[who]?.cm??0)<cm)s.records[who]={id:f.id,cm};
  return win(f.name+' · '+cm+' см. Добавлено в улов.');
 }
 case 'sellFish':case 'cookFish':{
  const h=s.fish[k],f=fishById[k];if(!h?.stock)return error('Эту рыбу уже использовали.');
  if(op==='sellFish'){
   if(wallet.money+f.price>BALANCE.maxBalance)return error('Казна заполнена.');
   h.stock--;return win('Рыба продана: '+f.name+'.',f.price);
  }
  if(!Object.keys(s.camps).some(id=>activityReach(p,points[id+'Camp'],height)))return error('Готовь у костра в своём лагере.');
  if(s.cooked>=1e9||s.plates>1e9-2)return error('Слишком много порций.');
  h.stock--;s.cooked++;s.plates+=2;return win('Готовы две порции ухи.');
 }
 case 'eatFish':
  if(!s.plates)return error('Порций не осталось.');
  s.plates--;return win('Ты съел порцию ухи.');
 case 'race':{
  const r=raceById[k];
  if(!routeEligible(r,p))return error('Нужен режим: '+r.vehicle+'.');
  if(dist(p,racePoint(r,0))>checkRadius(r)+2)return error('Сначала доберись до старта.');
  const alt=live.race[other(who)];
  const together=alt?.id===k&&alt.start-now>1.2;
  const start=together?alt.start:now+(ctx.cooperative?6:3);
  live.race[who]={id:k,next:1,start,last:start};
  return win('Старт через '+Math.ceil(start-now)+' с. Держись в стартовых воротах.');
 }
 case 'quitRace':
  if(!live.race[who])return error('Сейчас нет заезда.');
  delete live.race[who];return win('Заезд отменён.');
 case 'check':{
  const run=live.race[who];if(!run||k!==run.next)return error('Пройди ворота по порядку.');
  const r=raceById[run.id],point=racePoint(r,k);
  if(now<run.start||now-run.start>3600)return error('Запусти испытание заново.');
  if(!routeEligible(r,p)||dist(p,point)>checkRadius(r)+.9)return error('Пройди ворота на нужном транспорте.');
  const segment=dist(point,racePoint(r,k-1));
  if(now-run.last<Math.max(.05,(segment-checkRadius(r)*2)/52))return error('Пройди весь участок трассы.');
  if(r.rival&&(now-run.start)*17+8<circuit.get(r.id).lengths[k])return error('Дождись старта и пройди весь круг.');
  if(k<r.points.length-1){run.last=now;run.next++;return win('Ворота '+k+' / '+(r.points.length-1));}
  const elapsed=Math.max(1,Math.floor((now-run.start)*1000)),best=s.best[r.id]??={};
  delete live.race[who];
  const first=num(best)===0,better=!best[who]||elapsed<best[who];
  const won=r.rival&&elapsed<r.rival*1000;
  const upset=won&&!Object.values(best).some(t=>t<r.rival*1000);
  const foe=r.rival?(won?' Обгон! Флавия позади.':' Флавия: '+r.rival+' с.'):'';
  if(better)best[who]=elapsed;
  return win('Финиш · '+(elapsed/1000).toFixed(2)+' с.'+foe+(better?' Новый рекорд!':''),(first?24:0)+(upset?18:0));
 }
 }
 return error('Неизвестное действие.');
}
