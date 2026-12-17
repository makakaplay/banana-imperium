/**
 * The field guide and the host use the same world-space routes.  No WebGL,
 * timers or random streams in this file. Only a discovery + the two counters
 * for each animal/flower must survive a save; all poses can be reconstructed.
 */
const profiles=[
 // id, group, title, icon, habitat, distinguishing mark, rarity, allow banana, allow pet
 ['macaque','animal','Лесная макака','🐒','Деревня и банановая роща','Семьи греются на ветках. Любопытные детёныши повторяют жесты.','обычный',1,1],
 ['capybara','animal','Капибара','🌿','Берег ручья у водопада','Слышит шаги с берега. Если идти тихо, подпустит совсем близко.','обычный',1,1],
 ['sloth','animal','Трёхпалый ленивец','🦥','Деревья между руинами и деревней','Отдыхает под веткой, обхватив её длинными когтями.','редкий'],
 ['toucan','bird','Большой тукан','🌅','Старая тропа к руинам','Яркий клюв хорошо заметен даже в тени листвы.','нечастый',1],
 ['parrot','bird','Красный ара','🦜','Окраина деревни и рощи','Пара взлетает вместе при резком приближении.','обычный',1],
 ['flamingo','bird','Розовый фламинго','🦩','Южная коса Изумрудной лагуны','На мелководье ищет корм, опустив клюв в воду.','нечастый'],
 ['turtle','animal','Береговая черепаха','🐢','Песок Изумрудной лагуны','Медленно выходит из тени к прогретому песку.','обычный',0,1],
 ['deer','animal','Пятнистый олень','🦌','Заросли за плантацией','Стадо замирает на светлой поляне, а при шуме уходит под деревья.','нечастый'],
 ['frog','animal','Зелёная квакша','🐸','Берег ручья под водопадом','В дождь перекликается с соседями особенно охотно.','обычный'],
 ['crab','animal','Красный краб','🦀','Мокрый песок к югу от порта джунглей','Следите за быстрыми боковыми перебежками у кромки воды.','обычный'],
 ['butterfly','insect','Золотой парусник','🦋','Цветы у тропы и у водопада','Складывает крылья под листьями, пережидая ливень.','обычный'],
 ['dragonfly','insect','Бирюзовая стрекоза','🪽','Солнечный ручей','Зависает в воздухе над бликами воды и резко меняет курс.','нечастый'],
 ['lizard','animal','Полосатая ящерица','🦎','Нагретые камни у руин','Прячется от шума за камнями. Днём ищите её на солнце.','обычный'],
 ['iguana','animal','Изумрудная игуана','🦎','Берег джунглей у порта','Длинный гребень и полосатый хвост выдают её в траве.','нечастый'],
 ['tapir','animal','Чепрачный тапир','🐾','Верховья ручья у водопада','Узнаваем по белой спине и гибкому хоботку. Больше гуляет на закате.','редкий'],
 ['gull','bird','Морская чайка','🪽','Оба порта и открытое море','Ловит потоки над причалом и скользит над гребнями волн.','обычный'],
 ['pigeon','bird','Сизый голубь','🕊️','Римский рынок и площадь форума','Ищет крошки у рынка, на ночь возвращается на насест.','обычный'],
 ['quetzal','bird','Сияющий квезаль','🪶','Цветущие деревья Острова двух сердец','На поворотах за зелёной спиной тянутся два длинных пера.','редкий'],
 ['shoal','marine','Серебряная стайка','🐟','Лагуна и портовые мели','Серебристые бока вспыхивают одновременно на повороте.','обычный'],
 ['angelfish','marine','Рыба-ангел','🐠','Кораллы к востоку от лагуны','Рыбка с полосатыми боками маневрирует среди кораллов.','обычный'],
 ['seaTurtle','marine','Морская черепаха','🐢','Риф обломков','Передние ласты работают как длинные крылья.','нечастый'],
 ['dolphin','marine','Афалина','🐬','Пролив между двумя портами','Стремительно идёт рядом с судном, но подныривает под носом.','нечастый'],
 ['ray','marine','Орляк','🌊','Морская пещера Изумрудной лагуны','Летит над морским дном, волнообразно изгибая плавники.','нечастый'],
 ['octopus','marine','Рифовый осьминог','🐙','У тоннеля к жемчужной пещере','Из-под камней выглядывают восемь подвижных щупалец.','редкий'],
 ['jellyfish','marine','Лунная медуза','🪼','Глубины у Острова двух сердец','Изящный полупрозрачный колокол сжимается в такт течению.','нечастый'],
 ['seahorse','marine','Морской конёк','🐴','Травы у западного края рифа','Цепляется завитком хвоста за стебли водорослей.','редкий'],
 ['whale','marine','Горбатый кит','🐋','Дальняя вода восточнее Огненной горы','Иногда показывается в глубине за вулканом. Поиск требует терпения.','очень редкий'],
 ['hibiscus','flower','Коралловый гибискус','🌺','Вдоль троп и у деревни','Открывается с первыми лучами; срезайте только один цветок с куста.','обычный'],
 ['orchid','flower','Облачная орхидея','🪻','Туман водопада и Остров двух сердец','Фиолетовые лепестки покрыты мелкими каплями воды.','редкий']
];
export const WILDLIFE=Object.freeze(Object.fromEntries(profiles.map(([id,group,name,icon,habitat,description,rarity,feed,pet])=>
 [id,Object.freeze({id,group,name,icon,habitat,description,rarity,feed:!!feed,pet:!!pet})])));
const stations=[
 // Habitat ID, species, anchor, roaming radius, population incl primary, perch height.
 ['village','macaque',-416.5,29.8,1.3,3,2.1],['grove','macaque',-393,26,2,4,2.55],
 ['falls','capybara',-440.8,-100.8,1.65,3],['brook','capybara',-425,-99,1.5,2],
 ['canopy','sloth',-456.5,-15,0,1,2.6],['old-path','toucan',-475.5,-47,3,2,2.5],
 ['ara','parrot',-426.3,28.5,2.2,3,2.15],['farm-ara','parrot',-328,51,3.8,2,2.7],
 ['spit','flamingo',-87,109,2.25,4],['sand','turtle',-128.3,87,1.35,2],
 ['farm','deer',-345,76,3.4,3],['spring','frog',-442.4,-104.1,.72,3],
 ['tideline','crab',-184.2,25,.89,4],['strand','crab',-119,67,.83,3],
 ['path','butterfly',-416,35.8,1.7,4],['cascade','butterfly',-439,-106,1.35,4],
 ['rapids','dragonfly',-432,-100.15,1.56,3],['ruins','lizard',-485,-70,1.3,2],
 ['seaside','iguana',-184.5,-36,1.85,1],['thicket','tapir',-435,-107,2.7,2],
 ['west-quay','gull',-168.6,3.9,5,4],['east-quay','gull',150,-3.1,5,4],
 ['strait','gull',5,9,12,5,3],['forum','pigeon',292,7,3.4,4],['market','pigeon',243,1,2.9,4],
 ['quetzal','quetzal',8,174,3.2,2,2.45],['silver','shoal',-64,87,3.6,9],
 ['shallows','shoal',-151,7,3.1,7],['coral','angelfish',-67,83,2.2,3],
 ['wreck','seaTurtle',70,-89,4.6,2],['passage','dolphin',-86,3,17,3],
 ['channel','dolphin',80,3,15,3],['deep','dolphin',-5,0,16,3],
 ['pearl','ray',-144,83,2.85,1],['grotto','octopus',-143,89,1.9,1],
 ['hearts','jellyfish',18,211,2.8,4],['reef','seahorse',45,-111,1.2,2],
 ['beyond','whale',100,-178,14,1],['blossom','hibiscus',-422.25,34.8,0,2],
 ['plantation','hibiscus',-341,57,0,3],['mist','orchid',-442,-108,0,2],['pink','orchid',19,169,0,3]
];
export const HABITATS=Object.freeze(Object.fromEntries(stations.map(([id,species,x,z,radius,count,perch=0],i)=>
 [id,Object.freeze({id,species,x,z,radius,count,perch,phase:(i*2.399963)%6.283185})])));
const {sin,cos,hypot,max,min,abs,atan2,PI,floor}=Math;
const clamp=t=>min(1,max(t,0));
const finite=v=>Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER;
const role=v=>v==='guest'?'guest':'host';
const has=(table,key)=>typeof key==='string'&&Object.hasOwn(table,key);
const timeOf=c=>finite(c.time)?c.time:finite(c.now)?c.now:0;
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const dist=(a,b)=>a&&b&&Number.isFinite(b.x)&&Number.isFinite(b.z)?hypot(a.x-b.x,a.z-b.z):Infinity;
const reachOf=s=>s.id==='whale'?24:s.id==='dolphin'?14:s.group==='marine'?6.5:s.group==='bird'?5:s.group==='insect'?3.5:3.25;
export function actionsFor(species,d){
 const s=WILDLIFE[species];
 if(!s||d>reachOf(s))return [];
 const actions=['wild.observe'];
 if(d<=2.6){
  if(s.pet)actions.push('wild.pet');
  if(s.feed)actions.push('wild.feed');
  if(s.group==='flower')actions.push('wild.pick');
 }
 return actions;
}
function closest(h,c){
 const d=dist(h,c.position),e=dist(h,c.peer);
 if(d===e&&c.peer&&c.position)return c.position.x<c.peer.x||c.position.x===c.peer.x&&c.position.z<c.peer.z?c.position:c.peer;
 return d<e?c.position:c.peer;
}
const speed={turtle:.16,deer:.34,frog:1.04,crab:.84,tapir:.18,capybara:.24,lizard:.72,macaque:.53};
const marineDepth={whale:2.1,octopus:4.7,seahorse:2.4,jellyfish:2.8,ray:3.1,seaTurtle:1.4,dolphin:.82,angelfish:1.6,shoal:1.22};
const swimmingSpeed={whale:.098,dolphin:.245,ray:.28,shoal:.61,octopus:.11,jellyfish:.118,seahorse:.184,seaTurtle:.19};
function wet(c){
 return c.climate?.rain>.54||['downpour','thunder','storm','rain','shower'].includes(c.climate?.id??c.weather?.id??c.weather);
}
/** Each secondary member has a distinct looping offset, without consuming save
 * slots, network bandwidth or behavior timers. Authority checks member 0 only. */
export function wildlifeAt(id,c,member=0){
 if(!has(HABITATS,id))return null;
 const h=HABITATS[id],k=h.species,s=WILDLIFE[k],g=s.group,t=timeOf(c);
 const clock=Number.isFinite(c.clock)?c.clock:(.31+t/780)%1;
 const night=clock<.22||clock>.803,rain=wet(c),seed=(Number(c.seed)>>>0)%997;
 const shift=h.phase+seed*.031,phase=shift+member*2.4;
 const target=closest(h,c),distance=dist(h,target);
 const angle=target?atan2(target.x-h.x,target.z-h.z):0;
 const r=h.radius,pet=c.wildlife?.[id],recent=max(pet?.lastFed??-100,pet?.lastPet??-100);
 const calm=t-recent<9,ox=member?sin(phase)*.6*max(1,r*.48):0,oz=member?cos(phase)*.58*max(.95,r*.48):0;
 let dx=0,dz=0,lift=0,yaw=phase,activity='rest',gait=0,flight=0,tilt=0;
 if(g==='marine'){
  if(k==='whale'&&(t+seed*.56)%245>88)return null;
  const a=t*(swimmingSpeed[k]??.36)+shift+member*.26;
  dx=sin(a)*r+ox;dz=cos(a)*r*.58+oz;
  yaw=atan2(cos(a),-sin(a)*.58);
  activity='swim';gait=1;
  if(k==='dolphin'&&target&&distance<22&&distance>3&&!rain&&(target.y??0)>-.52){
   // Track a moving vessel along its starboard/port quarter, never its keel.
   const w=smooth((22-distance)/8)*smooth((distance-3)/4);
   dx+=(target.x-h.x+cos(angle)*(5+member)-dx)*w;
   dz+=(target.z-h.z-sin(angle)*(5+member)-dz)*w;
   yaw=atan2(sin(yaw)*(1-w)+sin(angle)*w,cos(yaw)*(1-w)+cos(angle)*w);activity='escort';
  }
  const jump=max(0,sin(t*1.77+phase))**3;
  lift=-(marineDepth[k]??1.25)+sin(t*.72+phase)*.27;
  if(k==='dolphin'&&!rain){lift+=jump*1.55;tilt=.68*jump*cos(t*1.77+phase)*2;}
  if(k==='whale')lift+=1.55*max(0,sin(t*.29+phase));
  if(rain)lift-=.77;
 }else if(g==='bird'||g==='insect'){
  const insect=g==='insect',flamingo=k==='flamingo',sea=id==='strait';
  const loop=t*(insect?1.67:flamingo?.69:.56)+phase;
  const start=(t+shift*2)%23;
  const alarm=smooth((3.72-distance)/2.05);
  flight=sea?1:insect?(rain||night?.08:1):max(alarm,smooth((start-1)/2.3)*smooth((15-start)/2.3)*(night||rain?0:1));
  if(calm)flight*=.04;
  const step=flamingo?.75:k==='pigeon'?.68:0;
  dx=(sin(loop)*r*flight+step*sin(loop*.43)*(1-flight))+ox*.68;
  dz=(cos(loop)*r*.62*flight+step*cos(loop*.32)*(1-flight))+oz*.65;
  lift=(insect?.35:h.perch)+flight*(insect?.63+.3*sin(loop*1.58):1.57+.66*sin(loop*1.64)+.08*member);
  if(!insect)lift+=flamingo?0:.155;
  yaw=flight>.1?atan2(cos(loop),-.62*sin(loop)):angle+sin(loop*.45)*.26;
  activity=flight>.15?'flight':rain?'shelter':night?'sleep':'perch';
  gait=flight;
 }else if(g==='flower'){
  dx=ox;dz=oz;activity=night?'bud':'bloom';
  gait=(night?.27:1)*((t-(pet?.lastPicked??-100))<80?.28:1);
 }else if(k==='sloth'){
  lift=h.perch-.43;tilt=sin(t*.45+phase)*.12;activity='hang';
 }else{
  const a=t*(speed[k]??.35)+shift+member*.43;
  const shy=['deer','tapir','lizard','frog','crab','iguana'].includes(k);
  const flee=shy?smooth((5.5-distance)/3.3):0;
  const friendly=!shy&&distance<5,attract=friendly?smooth((5-distance)/1.9):0;
  const dayRest=night&&k!=='tapir'&&k!=='frog';
  const hide=(rain&&!['frog','capybara'].includes(k))||dayRest;
  const forage=sin(t*.46+phase)>.49;
  gait=hide?.08:flee>.1?1.45:forage?.23:.8;
  const stride=hide?.2:.61;
  const wander=1-max(flee,attract);
  const urge=(attract*min(.42,distance*.25)-flee*.83)*r;
  dx=ox*.68+r*stride*sin(a)*wander+sin(angle)*urge;
  dz=oz*.65+r*stride*cos(a*.82)*wander+cos(angle)*urge;
  yaw=calm||friendly?angle:flee>.5?angle+PI:atan2(cos(a),-.82*sin(a*.82));
  if(k==='crab')yaw+=PI/2;
  tilt=forage&&!friendly?-.13:0;
  activity=calm?'trust':flee>.4?'flee':hide?(dayRest?'sleep':'shelter'):friendly?'curious':forage?(k==='capybara'?'drink':'forage'):'walk';
  if(k==='frog')lift=.23*max(0,sin(t*5+phase))**3;
  if(k==='macaque'){
   const cycle=(t+shift*4+member*.41)%32;
   const climb=smooth((cycle-10)/3)*smooth((22-cycle)/3)*(calm||distance<3?0:1);
   dx*=1-climb;dz*=1-climb;
   lift=climb*h.perch;
   if(climb>.01)activity=climb>.94?'branch':'climb';
   else if(friendly&&(cycle<5||calm))activity=calm?'wave':'ask';
   else if(forage&&!hide)activity='fruit';
  }
 }
 const sample=c.height??(()=>g==='marine'?-8:1);
 let x=h.x+dx,z=h.z+dz,y=sample(x,z);
 const marine=g==='marine',flying=g==='bird'||g==='insect';
 const radius=k==='whale'?1.45:k==='dolphin'?.46:k==='crab'||k==='frog'||g==='insect'?.1:.24;
 const blocked=()=>!Number.isFinite(y)||(marine?y>-.6:!flying&&y<0)||
  ((!flying||lift<.51)&&c.solid?.(x,z,radius,y+max(0,lift)));
 // Short radial projection keeps wandering animals in their own biome. For an
 // obstructed centre (new house), try a deterministic apron then omit the pose.
 if(blocked()){
  let clear=false;
  for(let i=0;i<8;i++){
   const k=i===0?.45:i===1?0:.41*(i-1);
   x=h.x+(i<2?dx:sin(i*2.4+phase))*k;z=h.z+(i<2?dz:cos(i*2.4+phase))*k;
   y=sample(x,z);if(!blocked()){clear=true;break;}
  }
  if(!clear)return null;
 }
 if(marine){
  const at={x,z};
  for(const p of [c.position,c.peer,c.boat]){
   if(!p||p.y<-.6)continue;
   const away=dist(at,p);
   if(away<5.4)lift-=smooth((5.4-away)/2.5)*(k==='whale'?2.9:1.6);
  }
  y=max(y+(k==='whale'?1.53:.26),lift);
 }else y=max(0,y)+lift;
 return {id,species:k,x,y,z,yaw,activity,gait,flight,tilt,phase};
}

const fail=message=>({ok:false,message});
export function validateWildlife(action,id,ctx){
 if(!has(HABITATS,id)||!ctx?.position||!['wild.observe','wild.pet','wild.feed','wild.pick'].includes(action))return fail('Неизвестный обитатель.');
 const here=wildlifeAt(id,ctx),s=WILDLIFE[HABITATS[id].species];
 if(!here)return fail('След потерялся. Осмотрись поблизости.');
 const horizontal=dist(here,ctx.position);
 const vertical=Number.isFinite(ctx.position.y)?Math.abs(here.y-ctx.position.y):0;
 if(!actionsFor(s.id,horizontal).includes(action)||vertical>(action==='wild.observe'?9:3.5))return fail('Подойди поближе и не спугни обитателя.');
 return {ok:true,species:s.id,food:action==='wild.feed'?'ordinary':undefined};
}
export function applyWildlife(state,op,args,ctx){
 if(!Array.isArray(args)||args.length!==1)return fail('Выбери одно наблюдение.');
 const [id]=args,t=state.time;
 const result=validateWildlife(op,id,{...ctx,time:t,seed:state.seed,wildlife:state.wildlife});
 if(!result.ok)return result;
 const species=result.species,s=WILDLIFE[species],by=role(ctx.role);
 const record=state.wildlife[id]??{};
 let message=s.name+'. '+s.description;
 if(op!=='wild.observe'){
  const [counter,stamp,wait]=op==='wild.feed'?['fed','lastFed',12]:op==='wild.pet'?['pet','lastPet',6]:['picked','lastPicked',80];
  if(record[stamp]!=null&&t-record[stamp]<wait)return fail(op==='wild.pick'?'Дай цветку снова раскрыться.':'Дай немного отдохнуть.');
  if(op==='wild.feed'){
   const bag=ctx.wallet?.containers?.bag;
   if(!Number.isSafeInteger(bag?.ordinary)||bag.ordinary<=0)return fail('Нужен обычный банан из рюкзака.');
   bag.ordinary--;message=s.name+' принимает банан и подходит ближе.';
  }else if(op==='wild.pick')message=s.name+': цветок добавлен в гербарий.';
  else message=s.name+' доверяет тебе и позволяет себя погладить.';
  record[counter]=min(999999,(record[counter]??0)+1);record[stamp]=t;record.by=by;
  state.wildlife[id]=record;
 }
 if(!state.discoveries[species]){
  state.discoveries[species]={time:t,id,by};message='В журнал: '+message;
 }
 return {ok:true,species,id,message};
}
export function cleanWildlife(source){
 const data={};
 for(const [id,h] of Object.entries(HABITATS)){
  const value=source?.[id],s=WILDLIFE[h.species];
  if(!value||typeof value!=='object')continue;
  const safe={};
  for(const [counter,stamp,enabled] of [['fed','lastFed',s.feed],['pet','lastPet',s.pet],['picked','lastPicked',s.group==='flower']])
   if(enabled&&Number.isSafeInteger(value[counter])&&value[counter]>0&&value[counter]<=999999&&finite(value[stamp])){
    safe[counter]=value[counter];safe[stamp]=value[stamp];
   }
  if(Object.keys(safe).length)data[id]={...safe,by:role(value.by)};
 }
 return data;
}
export function cleanDiscoveries(source){
 const data={};
 for(const id of Object.keys(WILDLIFE)){
  const record=source?.[id];
  if(has(HABITATS,record?.id)&&HABITATS[record.id].species===id&&finite(record.time))
   data[id]={time:record.time,id:record.id,by:role(record.by)};
 }
 return data;
}
