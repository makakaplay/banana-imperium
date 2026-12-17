// The town ledger is independent of Three. Only the host accepts an action and
// computes a payout; all clients derive stations, rotations and NPCs from time.
import {weatherAt} from './living-weather.js'

const DAY=780, TIME_ZERO=.31, SLOT=195
const regions=['jungle','rome','sea','island']
const clamp=t=>Math.max(0,Math.min(1,t))
const dayAt=t=>Math.floor(TIME_ZERO+t/DAY)
const clockAt=t=>(TIME_ZERO+t/DAY)%1
const nil=Object.freeze({})
const isNum=n=>Number.isFinite(n)&&n>=0&&n<=1e9
const station=(x,z,prop,label,beat=false)=>Object.freeze({x,z,prop,label,beat})
const item=(kind,region,name,description,reward,stations,extra={})=>Object.freeze({
 kind,region,name,description,reward,x:stations[0].x,z:stations[0].z,
 festival:false,stations:Object.freeze(stations),...extra
})
const S=station
const festivals=[
 item('bananaFest','jungle','Банановый фестиваль','Эстафета в деревне. Соберите две связки и донесите их до стола за 50 секунд.',23,[
  S(-425,30,'festival','Начать эстафету • 50 с'),S(-429,34,'banana','Снять первую связку'),
  S(-421,36,'banana','Снять вторую связку'),S(-419,29,'banquet','Накрыть на стол')
 ],{festival:true,limit:50}),
 item('romanFair','rome','Римская ярмарка','Подберите тару у гончара и продайте на ярмарке два обычных банана из рюкзака.',30,[
  S(231,5,'festival','Принять заказ ярмарки'),S(238,6,'amphora','Взять расписную чашу'),
  S(249,5,'market','Продать 2 обычных банана')
 ],{festival:true,cost:2}),
 item('oceanFest','sea','Океанский фестиваль','Регата сигнальщиков: дойдите до обоих флагов в порту джунглей и вернитесь к гонгу за 60 секунд.',26,[
  S(-197,3,'festival','Дать старт • 60 с'),S(-189,-2,'flag','Поднять лазурный флаг'),
  S(-175,2,'flag','Поднять флаг у причала'),S(-194,-3,'gong','Ударить в гонг')
 ],{festival:true,limit:60}),
 item('lanternFest','island','Фестиваль фонарей','Зажгите гирлянду по дороге на пляж острова Двух сердец. На последнем фонаре поймайте зелёный такт.',32,[
  S(9,173,'festival','Взять огонёк'),S(15,176,'lamp','Зажечь фонарь у тропы'),
  S(21,179,'lamp','Зажечь фонарь на пляже'),S(27,174,'lamp','Запустить огни',true)
 ],{festival:true}),
 item('harvestFest','jungle','Праздник урожая','Соберите выставочную корзину на плантации и в нужный момент снимите джем с огня.',29,[
  S(-345,68,'festival','Помочь на празднике'),S(-340,70,'melon','Взять спелый арбуз'),
  S(-331,67,'berry','Набрать клубнику'),S(-341,62,'stove','Снять джем с огня',true)
 ],{festival:true})
]
const wandering=[
 item('parrot','jungle','Побег Авроры','Лесничий просит отыскать алого попугая. Найдите перья и приманите птицу, когда загорится зелёное кольцо.',12,[
  S(-399,29,'feather','Осмотреть следы'),S(-391,27,'parrot','Подозвать Аврору',true)
 ]),
 item('butterfly','jungle','Крылья водопада','Сравните бабочек на двух цветках около водопада.',14,[
  S(-434,-110,'bloom','Отметить цветок у воды'),S(-436,-99,'butterfly','Зарисовать бабочку')
 ]),
 item('market','jungle','Спелый заказ','В деревне закончились бананы для завтрака. Отнесите один обычный банан из рюкзака повару.',12,[
  S(-399,22,'market','Спросить о заказе'),S(-412,36,'stove','Передать 1 обычный банан')
 ],{cost:1}),
 item('mimic','jungle','Театр макак','Поздоровайтесь с артистами и повторите их ритм на двух барабанах. Бейте на зелёный сигнал.',15,[
  S(-404,28,'troupe','Поприветствовать артистов'),S(-400,32,'drum','Повторить ритм',true),
  S(-406,36,'drum','Сыграть финал',true)
 ]),
 item('seed','jungle','Письмо агронома','Найдите спрятанный сорт среди рассады, затем покажите росток садовнику.',12,[
  S(-349,59,'letter','Открыть письмо'),S(-342,56,'sprout','Найти полосатый росток'),
  S(-330,58,'garden','Передать росток')
 ]),
 item('pastry','rome','Пекарский поединок','Украсьте пирог у форума и выньте его из печи, пока кольцо горит зелёным.',17,[
  S(283,-4,'pastry','Взять тесто'),S(290,-4,'berry','Добавить ягоды'),S(296,2,'stove','Вынуть пирог',true)
 ]),
 item('bargain','rome','Полдень обмена','Обменяйте обычный банан из рюкзака на награду торговой гильдии у северного ряда.',14,[
  S(223,-3,'market','Договориться о цене'),S(234,-5,'coin','Обменять 1 обычный банан')
 ],{cost:1}),
 item('courier','rome','Курьер ремесленника','Запечатайте послание и доставьте его к воротам за 55 секунд.',18,[
  S(225,3,'letter','Принять письмо • 55 с'),S(212,1,'seal','Поставить печать'),S(197,4,'mail','Сдать письмо')
 ],{limit:55}),
 item('mosaic','rome','Краски форума','Восстановите морскую мозаику по подсказке мастера. Ищите синий камень, затем золотой.',16,[
  S(280,4,'mosaic','Осмотреть мозаику'),S(286,-4,'blue','Взять лазурит'),S(294,3,'coin','Выложить солнце')
 ]),
 item('dance','rome','Танцы у колоннады','Вступите в круг и сделайте два шага в такт у лиры и барабана.',17,[
  S(266,3,'music','Встать в круг'),S(270,-2,'lyre','Первый шаг',true),S(276,3,'drum','Поклон',true)
 ]),
 item('chest','sea','Сундук прилива','Найдите ключ по следу ракушек на набережной Рима и откройте выброшенный волнами сундук.',21,[
  S(156,-2,'shell','Проверить ракушки'),S(165,-2,'key','Поднять бронзовый ключ'),S(172,3,'chest','Открыть сундук')
 ]),
 item('cargo','sea','Потерянный груз','Верните бочонок со старой пристани в пакгауз Остии.',12,[
  S(157,2,'barrel','Взять груз'),S(169,-3,'freight','Вернуть бочонок')
 ]),
 item('silk','sea','Корабль с востока','Узнайте в Остии нужный цвет сигнала. Поднимите у судна пурпурный вымпел.',16,[
  S(185,-3,'silk','Прочитать приказ капитана'),S(171,5,'flag','Взять вымпел'),S(159,-2,'mast','Подать сигнал',true)
 ]),
 item('nightCatch','sea','Похлёбка моряка','Приметьте косяк у пирса джунглей и вытяните сеть в зелёный такт.',16,[
  S(-181,-2,'net','Распутать сеть'),S(-169,3,'fish','Вытянуть сеть',true)
 ]),
 item('foundry','sea','Колокол маяка','Изготовьте бронзовый колокольчик и проверьте его голос у моря.',15,[
  S(-199,3,'stove','Отлить бронзу'),S(-190,2,'bell','Забрать колокол'),S(-174,-2,'gong','Дать сигнал',true)
 ]),
 item('dolphin','island','Сигнал в лагуне','Проверьте две подзорные трубы на пляже. На второй поймайте прыжок дельфина в зелёный момент.',19,[
  S(-110,102,'scope','Настроить подзорную трубу'),S(-101,109,'dolphin','Заметить прыжок',true)
 ]),
 item('bard','island','Бродячий музыкант','Подыграйте музыканту бухты Пиратов в такт световому кольцу.',15,[
  S(82,73,'music','Слушать путника'),S(89,76,'drum','Подыграть на барабане',true)
 ]),
 item('chart','island','Фрагменты атласа','Соберите обе половинки старой карты бухты Пиратов и откопайте клад.',22,[
  S(98,73,'map','Поднять обрывок карты'),S(89,65,'letter','Соединить обрывки'),S(82,70,'chest','Раскрыть тайник')
 ]),
 item('beach','island','Пляжная миля','Добегите до обоих флажков лагуны за 40 секунд.',17,[
  S(-110,94,'gate','Старт • 40 с'),S(-100,100,'flag','Коснуться флага'),S(-88,97,'gate','Финиш')
 ],{limit:40}),
 item('kite','island','Попутный ветер','Соберите воздушного змея на пляже Двух сердец и отпустите нить на зелёный сигнал.',18,[
  S(3,168,'silk','Взять шёлк'),S(9,163,'line','Намотать нить'),S(19,163,'kite','Запустить змея',true)
 ])
]
export const LIVING_EVENTS=Object.freeze([...festivals,...wandering])
const byKind=new Map(LIVING_EVENTS.map(e=>[e.kind,e]))
const daily=festivals.filter(e=>e.kind!=='lanternFest')
const groups=regions.map(region=>wandering.filter(e=>e.region===region))

function hash(seed,a){
 let n=Math.imul(seed^Math.imul(a+173,1597334677),2246822519)
 n=Math.imul(n^(n>>>16),3266489917)
 return (n^(n>>>13))>>>0
}
function windowFor(event,slot,start,end){
 return {...event,id:'ev_'+event.kind+'_'+slot,start:Math.max(0,start),end}
}
function fairs(day,seed){
 // Begin the first visit by the player's front door, then rotate daytime
 // hosts. Evening lights finish before midnight, so sleeping skips cleanly.
 const base=(day-TIME_ZERO)*DAY
 const f=daily[day%daily.length]
 const result=[windowFor(f,day,base+.278*DAY,base+.725*DAY)]
 if((day+(seed&1))%2===0)result.push(windowFor(festivals[3],day,base+.748*DAY,base+.976*DAY))
 return result
}
export function upcomingEvents(time,seed,count=5){
 const result=[],n=Math.max(0,Math.min(16,count|0))
 for(let i=0;result.length<n;i++){
  for(const fair of fairs(dayAt(time)+i,seed))if(fair.start>time)result.push(fair)
 }
 return result.slice(0,n)
}
export function eventsAt(time,seed){
 if(!isNum(time))return []
 const day=dayAt(time),slot=Math.floor(time/SLOT),start=slot*SLOT
 const events=fairs(day,seed).filter(q=>time>=q.start&&time<q.end)
 // Three concurrent encounters worldwide, never more than one in a region.
 // A coprime stride gives five different visits before a repeat. Reserving
 // the festival footprint for the entire slot prevents mid-task evictions.
 const off=(slot+hash(seed,73))%4
 for(let r=0;r<4;r++){
  if(r===off)continue
  const group=groups[r],stride=1+hash(seed,31+r)%4
  const encounter=group[(hash(seed,7+r)+slot*stride)%group.length]
  const busy=[...fairs(dayAt(start),seed),...fairs(dayAt(start)+1,seed)].some(f=>
   f.start<start+SLOT&&f.end>start&&f.stations.some(p=>encounter.stations.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<4.8)))
  if(!busy)events.push(windowFor(encounter,slot,start,start+SLOT))
 }
 return events
}

const no=message=>({ok:false,message})
const ok=message=>({ok:true,message})
const validKey=/^ev_([A-Za-z]+)_(\d{1,8})$/
const saleKey=/^sale_([A-Za-z]+)_(\d{1,8})$/
const MAX_ROWS=16
export function cleanEvents(raw){
 const out={}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return out
 for(const [id,p] of Object.entries(raw)){
  if(!p||!isNum(p.started)||!Number.isInteger(p.by)||p.by<1||p.by>3)continue
  const e=byKind.get(validKey.exec(id)?.[1]),sold=saleKey.exec(id)?.[1]
  if(e&&Number.isInteger(p.step)&&p.step>=1&&p.step<=e.stations.length)
   out[id]={step:p.step,started:p.started,by:p.by}
  else if(sold&&RESIDENTS.some(q=>q.sells&&q.id===sold))out[id]={started:p.started,by:p.by}
 }
 const rows=Object.entries(out)
 return rows.length<=MAX_ROWS?out:Object.fromEntries(rows.sort((a,b)=>b[1].started-a[1].started).slice(0,MAX_ROWS))
}
function record(state,id,value){
 // Progress only for active encounters, plus one sale per vendor/person/day.
 // Keep long-lived totals separately (bounded by the template count).
 const active=new Set(eventsAt(state.time,state.seed).map(e=>e.id))
 for(const key of Object.keys(state.events)){
  if(!active.has(key)&&Number(saleKey.exec(key)?.[2])!==dayAt(state.time))delete state.events[key]
 }
 state.events[id]=value
}
const reach=(p,q,r)=>!!p&&Math.hypot(p.x-q.x,p.z-q.z)<=r
const who=role=>role==='guest'?2:1
export function beatOpen(time,event,station){
 return (time+event.start*.13+station*.61)%3.8<1.88
}
export function eventObjective(state,event,role='host'){
 const progress=state?.events?.[event.id]||nil
 const done=progress.step===event.stations.length
 const late=!!(progress.step&&!done&&event.limit&&state.time-progress.started>event.limit)
 const step=late?0:(progress.step||0)
 const station=Math.min(step,event.stations.length-1)
 const p=event.stations[station]
 const joined=!late&&!!(progress.by&who(role))
 const remaining=event.limit&&step&&!done?Math.max(0,Math.ceil(event.limit+progress.started-state.time)):0
 const label=done?'Выполнено':late?'Повторить • '+event.limit+' с':p.label
 return {...p,label,station,done,joined,remaining}
}
export function applyLivingEvent(state,op,args,ctx){
 if(!Array.isArray(args)||typeof args[0]!=='string'||!ctx?.position)return no('Нужна точная точка встречи.')
 if(op==='npc.talk'||op==='npc.buy')return residentAction(state,op,args,ctx)
 const event=eventsAt(state.time,state.seed).find(e=>e.id===args[0])
 if(!event)return no('Событие уже завершилось.')
 const target=eventObjective(state,event,ctx.role),i=target.station
 if(target.done)return no('Эта награда уже получена.')
 const final=i===event.stations.length-1
 const expected=i===0?'event.join':final?'event.claim':'event.action'
 if(op!==expected||args.length!==(op==='event.action'?2:1)||op==='event.action'&&args[1]!==i)return no('Этап уже сменился. Загляни в «События мира».')
 if(!reach(ctx.position,target,3.8))return no('Подойди к отмеченному месту.')
 if(target.beat&&!beatOpen(state.time,event,i))return no('Попробуй ещё раз, когда кольцо станет зелёным.')
 const by=(i?state.events[event.id].by:0)|who(ctx.role)
 const started=i?state.events[event.id].started:state.time
 if(final){
  const cash=event.reward+(by===3?3:0)
  const bag=ctx.wallet?.containers?.bag
  if(event.cost&&(!Number.isSafeInteger(bag?.ordinary)||bag.ordinary<event.cost))return no('В рюкзаке не хватает обычных бананов: нужно '+event.cost+'.')
  if(!Number.isSafeInteger(ctx.wallet?.money)||ctx.wallet.money<0||ctx.wallet.money+cash>1e9)return no('Казна заполнена.')
  if(event.cost)bag.ordinary-=event.cost
  ctx.wallet.money+=cash
  const key='town_'+event.kind,rep=event.festival?3:1
  state.reputation[event.region]=Math.min(999,(state.reputation[event.region]||0)+rep)
  state.rewards[key]=Math.min(9999,(state.rewards[key]||0)+1)
  record(state,event.id,{step:i+1,started,by})
  return ok(event.name+' • +'+cash+' ден. • слава +'+rep+(by===3?' • вдвоём!':''))
 }
 record(state,event.id,{step:i+1,started,by})
 const next=event.stations[i+1],dx=next.x-target.x,dz=next.z-target.z
 const point=['восток','юго-восток','юг','юго-запад','запад','северо-запад','север','северо-восток'][(Math.round(Math.atan2(dz,dx)*4/Math.PI)+8)%8]
 return ok(next.label+' • '+Math.round(Math.hypot(dx,dz))+' м на '+point+(next.beat?' • на зелёный':''))
}

// Home, work/shelter, market, evening rendezvous. All segments pass through
// actual walkable space (see living-town-spots.audit.js). Moving a trader here
// never moves a 2.6.0 quest or economy trigger away from the player.
const citizen=(id,region,name,job,role,model,home,work,market,leisure,advice,extra={})=>Object.freeze({
 id,region,name,job,role,model,home,work,market,leisure,advice,...extra
})
// The provincial residents use the same parent clock, weather and policies as
// the original town. Points lie on pedestrian margins, not inside façades.
// The optional patrol period gives mobile jobs a real round during work time.
const provincial=(city,id,name,job,role,model,home,work,market,leisure,advice,round=0)=>
 citizen(id,'rome',name,job,role,model,home,work,market,leisure,advice,{city,round})
export const RESIDENTS=Object.freeze([
 citizen('tala','jungle','Тала','торговка','trader','gatherer',[-415,31],[-411,31],[-406,29],[-409,33],
  'На прилавке у меня отборные бананы. Помоги соседям и получишь скидку.',{sells:true}),
 citizen('nilo','jungle','Нило','садовник','farmer','farmer',[-346,70],[-343,66],[-340,60],[-346,59],
  'Ливень поливает грядки. Только в теплице почва останется сухой.'),
 citizen('tiko','sea','Тико','моряк','sailor','skipper',[-183,1],[-179,1.4],[-175,-1.7],[-172,1.6],
  'В шторм можно продолжать путь, но маленькую лодку качает сильнее.'),
 citizen('dina','sea','Дина','портовая рабочая','dock','dock',[166,1.4],[174,1.6],[180,2],[187,3],
  'В пакгаузе проверь, хватит ли места до следующего рейса.'),
 citizen('maro','island','Маро','рыбак','fisher','skipper',[-117,94],[-111,97],[-104,96],[-102,102],
  'У берега лагуны забрось поплавок. Он нырнул? Самое время подсекать.'),
 citizen('tia','rome','Тия','гончар','potter','potter',[228,-4],[235,-3],[239,3],[231,2],
  'На ярмарку бери обычные бананы в рюкзаке, а не в трюме.'),
 citizen('gai','rome','Гай','стражник','guard','guard',[278,-3],[285,-2],[293,2],[292,4],
  'Торговцы у главной дороги принимают груз даже ночью.'),
 citizen('vera','island','Вера','путешественница','traveller','matron',[3,179],[10,181],[15,183],[18,177],
  'Здесь, на острове Двух сердец, по вечерам зажигают фонари.'),
 citizen('lino','jungle','Лино','музыкант','bard','farmer',[-428,28],[-429,32],[-423,34],[-429,31],
  'Сыграй на барабане в зелёный такт. Можно и вдвоём: я начну, а ты продолжишь.'),
 citizen('cassia','rome','Кассия','хозяйка таверны','cook','severa',[249,-3],[253,-2],[251,2],[246,3],
  'У меня фрукты с южных склонов. Для друзей города они дешевле.',{sells:true}),
 citizen('beto','island','Бето','лодочник','sailor','skipper',[83,76],[88,73],[94,72],[92,79],
  'Рваную карту ищи на пляже. На другой половинке рисунок с тем же компасом.'),
 provincial('ostia','lupo','Лупо','портовый мастер','dock','dock',[212,109],[213,105],[222,109],[216,113],
  'Внизу у биржи привозят серебро и мрамор. Выбери «Склады», чтобы принять партию на месте.',32),
 provincial('ostia','nauta','Фабия','капитан','sailor','severa',[222,113],[215,113],[225,112.8],[231,113],
  'За ту скалу редко заходят рыбаки. А с нашей пристани хорошо видны дельфины.',37),
 provincial('ostia','guide','Илья','экскурсовод','traveller','citizen',[239,109],[241,109],[248,109],[244,113],
  'В пассаже у маяка туристы выбирают морские прогулки. Для каждой нужен сок и оливки.',24),
 provincial('ostia','portress','Нерия','распорядительница','trader','livia',[245,114],[241,114],[234,113],[228,113],
  'Большие партии выгоднее продавать оптом, а сувениры оставляй для гостей у причала.'),
 provincial('pompei','liviaPompei','Флора','управляющая','trader','livia',[507,103],[503,101],[509,103],[511,107],
  'В гостевом дворе номер готовят с хлебом, бананом и свежими цветами. Выставь всё на витрину.'),
 provincial('pompei','musicus','Нерон','лирник','bard','court',[521,107],[515,107],[508,107],[513,108],
  'Вечером играю у театра. Заходи и садись ближе к сцене, раз уж приехал издалека.'),
 provincial('pompei','maia','Майя','туристка','traveller','matron',[520,103],[527,103],[535,103],[544,103],
  'Сначала термы, потом горячий хлеб. Если успеем, ещё и сходим на вечернее представление.',34),
 provincial('pompei','etrusca','Лавиния','официантка','cook','severa',[538,103],[539,102],[544,102],[548,107],
  'Подаём ужин на двоих. Столик найдёшь под фиолетовым навесом.',23),
 provincial('pompei','thermae','Юлий','архитектор','potter','legate',[555,106.7],[547,107.1],[543,107],[536,107],
  'Под куполом терм пар висит даже в ясную погоду. Снаружи лучше всего видно золотой фонарь.',26),
 provincial('capua','laurus','Лавр','фермер','farmer','farmer',[549,-102],[553,-100],[544,-102],[543,-102],
  'Перед сбором винограда проверь место на складе. Четыре грозди дают две бутылки сока.',36),
 provincial('capua','figulus','Теренций','мастер артели','potter','potter',[520,-105.9],[518,-107],[523,-105.7],[527,-102],
  'Капуанская артель продаёт глину. Подмешай оливки для красок и обожги первую партию керамики.',25),
 provincial('capua','lucia','Луция','пекарь','cook','matron',[527,-106],[530,-107.6],[536,-106],[538,-102],
  'Замешивай тесто на четырёх мерках пшеницы. Пришлёшь сыр из артели, приготовлю ещё и завтрак.'),
 provincial('capua','tessera','Тесса','возница','dock','dock',[535,-105.8],[539,-106],[547,-106],[550,-105.7],
  'На площади ищи колесо с золотыми спицами. Сначала купи билет, а потом займи место.',32),
 provincial('rome','notarius','Миний','городской писарь','trader','legate',[301,-1.7],[305,-1.7],[312,-1.7],[316,-1.6],
  'Первый проезд открывает экспресс в обе стороны. С каждым почётным званием понемногу дешевеют билеты.'),
 provincial('rome','architectus','Маркелл','зодчий','potter','potter',[352,1.8],[359,1.8],[373,1.8],[368,1.8],
  'Подойди к Пантеону со стороны площади. На закате тень от портика достаёт до самой дороги.',53),
 provincial('rome','scriba','Корнелия','представительница двора','trader','severa',[402,-1.9],[398,-1.9],[391,-1.9],[386,-1.9],
  'Если принесёшь на склад форума мраморные бюсты и украшения, сможешь выполнить заказ храма.'),
 provincial('rome','viator','Элий','путешественник','traveller','citizen',[421,-1.25],[414,-1.25],[406,-1.25],[411,-1.25],
  'Привёз из Капуи льняную ткань. Пожалуй, здесь мне нужна новая туника.',43)
])
export function residentActivity(role,clock,weather){
 if(role==='guard')return 'patrol'
 const awake=role==='bard'||role==='cook'?.91:role==='dock'||role==='sailor'?.845:.808
 if(clock<.24||clock>awake)return 'home'
 if(['rain','storm','thunder','downpour'].includes(weather))return 'shelter'
 if(clock<.29)return 'commute'
 if(clock>.69)return 'leisure'
 if(clock>=.48&&clock<.601&&role!=='trader'&&role!=='cook')return 'market'
 return 'work'
}
// Time along the polyline determines both the position and the arm/leg pose.
// No per-person timers, no path packets, no invisible shopkeeper in low mode.
function itinerary(p,time,seed,weather){
 const c=clockAt(time),phase=hash(seed,p.id.charCodeAt(0))%37
 const hide=clamp((weather.rain-.23)/.48)
 const role=p.role
 const activity=residentActivity(role,c,weather.id)
 const late=role==='bard'||role==='cook'?.91:role==='dock'||role==='sailor'?.845:.808
 const walk=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t))
 const mix=(a,b,x,y)=>walk(a,b,(c-x)/(y-x))
 const {home,work,market,leisure}=p
 let at
 if(role==='guard')at=walk(home,market,.5-.5*Math.cos((time+phase)*.101))
 else if(c<.29)at=mix(home,work,.253,.277)
 else if(c<.46||role==='trader'||role==='cook')at=work
 else if(c<.55)at=mix(work,market,.472,.49)
 else if(c<.68)at=mix(market,work,.587,.608)
 else at=work
 if(role!=='guard'){
  if(p.round&&c>=.29&&c<.46){
   // Fade a walking round at both ends of a shift; no jumps at lunch.
   const fade=clamp(Math.min(c-.29,.46-c)/.02)
   at=walk(work,market,fade*(.5-.5*Math.cos((time+phase)*2*Math.PI/p.round)))
  }
  if(c>=.68)at=mix(work,leisure,.68,.702)
  if(c>=late-.045)at=mix(leisure,home,late-.045,late)
  if(c>.24&&c<late)at=walk(at,work,hide*clamp((c-.24)/.014)*clamp((late-c)/.026))
 }
 const open=!!(p.sells&&activity==='work'&&c<.68&&weather.rain<.35)
 return {x:at[0],z:at[1],activity,open,hidden:activity==='home'}
}
export function residentAt(person,time,seed,weather=weatherAt(time,seed,person.region)){
 const at=itinerary(person,time,seed,weather)
 const next=itinerary(person,time+.16,seed,weather)
 const dx=next.x-at.x,dz=next.z-at.z
 const walk=at.hidden?0:Math.min(1,Math.hypot(dx,dz)*9)
 return {...at,walk,yaw:walk>.01?Math.atan2(dx,dz):person.work[1]<0?0:Math.PI}
}
const saleId=(p,time)=>'sale_'+p.id+'_'+dayAt(time)
export function vendorOffer(state,person,role){
 const price=state.reputation[person.region]>=3?9:11
 const sold=!!(state.events[saleId(person,state.time)]?.by&who(role))
 return {x:person.work[0]+1.3,z:person.work[1],price,sold}
}
function residentAction(state,op,args,ctx){
 const person=RESIDENTS.find(q=>q.id===args[0])
 if(!person||args.length!==1)return no('Житель ушёл.')
 const t=state.time,region=person.region
 const weather=weatherAt(t,state.seed,region)
 const npc=residentAt(person,t,state.seed,weather)
 if(npc.hidden)return no(person.name+' уже дома. Загляни утром.')
 if(op==='npc.buy'){
  if(!person.sells||!npc.open)return no('Лавка сейчас закрыта.')
  const offer=vendorOffer(state,person,ctx.role)
  if(!reach(ctx.position,offer,3.8))return no('Подойди к прилавку.')
  if(offer.sold)return no('Следующую партию привезут завтра.')
  const bag=ctx.wallet?.containers?.bag
  if(!bag||!Number.isInteger(ctx.bagCapacity)||bag.ordinary+bag.choice+bag.gold>=ctx.bagCapacity)return no('Рюкзак полон.')
  if(!Number.isSafeInteger(ctx.wallet.money)||ctx.wallet.money<offer.price)return no('Не хватает денариев.')
  const key=saleId(person,t)
  record(state,key,{started:t,by:(state.events[key]?.by||0)|who(ctx.role)})
  ctx.wallet.money-=offer.price;bag.choice++
  return ok(person.name+': «Отборный банан в дорогу!» • −'+offer.price+' ден.')
 }
 if(!reach(ctx.position,npc,4.1))return no('Подойди к жителю поближе.')
 const news=eventsAt(t,state.seed).find(q=>q.region===region&&!eventObjective(state,q,ctx.role).done)
 const known=(state.reputation[region]||0)>=3
 const hello=known?'Рады тебя видеть!':clockAt(t)<.41?'Доброе утро!':clockAt(t)>.68?'Добрый вечер!':'Здравствуй!'
 const line=npc.activity==='shelter'?'Давай подождём под навесом, пока дождь стихнет.':
  news&&Math.floor(t/14)%2===0?(person.city&&person.city!=='rome'?'В Риме сейчас ':'У нас ')+news.name+'! Место можно отметить в календаре.':
  npc.open&&known?'Своим отборные по девять. Бери у прилавка.':person.advice
 return ok(person.name+': «'+hello+' '+line+'»')
}
