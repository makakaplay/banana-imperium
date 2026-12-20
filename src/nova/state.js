import {BALANCE,GRADES} from '../economy-config.js'
import {sites,venues,stops,lines,doors,gates,port,marina,near,ground,pt,cars,buses,outside,clamp} from './atlas.js'
import {train,busAt,pickup,taxiPath,trip} from './transit.js'

export const roles=['host','guest']
export const furnishings=['Диван','Стол','Кресло','Монстера','Светильник','Кровать','Робот','Экран']
export const paint=['#d9ece7','#f2ca99','#517a91','#322e4f','#e3aea4','#81bcab']
export const dishes=[['Лимонад',3],['Банановое суфле',7],['Ужин шефа',15]]
export const outfits=['Визор','Ботинки','Шлем','Серьги','Куртка','Парный шарф','Браслет']
export const jobs=[
 ['Водитель','garage','drive'],['Курьер','terminal','trade'],['Продавец','mart','trade'],
 ['Повар','cafe','cook'],['Официант','moka','cook'],['Технолог','mill','manage'],
 ['Машинист',null,'drive'],['Фельдшер','med','sport'],['Патруль','police','drive'],
 ['Пожарный','fire','sport'],['Спасатель','rescue','sport'],['Энергетик','power','manage']
]
// Each stop is checked on the host. A shift may continue across a save or a reconnect.
export const shifts=[
 ['Взять пассажира у гаража на автомобиле','terminal','Высадить у вокзала на автомобиле'],
 ['Забрать пакет','tech','Доставить детали в магазин'],
 ['Собрать заказ','mall','Передать товар на фуд-корт'],
 ['Получить ингредиенты','cafe','Сдать блюдо в зале бистро'],
 ['Взять поднос','vista','Подать заказ на крыше'],
 ['Начать проверку линии','mill','Проверить выпуск в цехе'],
 ['Подтвердить открытие дверей',null,''],
 ['Взять аптечку','gym','Передать аптечку тренеру'],
 ['Получить маршрут','pier','Завершить патруль на набережной'],
 ['Взять рукав','works','Проверить гидрант на стройке'],
 ['Взять спасательный круг','marina','Осмотреть буй у марины'],
 ['Включить батарею','garage','Подключить гараж к сети']
]
export function shiftGoal(j){
 if(!j)return null
 const [name,base]=jobs[j.id],route=shifts[j.id]
 const key=j.stage?route[1]:base
 return {name,key,point:key?doors[sites[key].i]:null,action:route[j.stage?2:0],delay:key?(j.stage?12:0):16}
}
export const skillNames={drive:'Вождение',trade:'Торговля',fish:'Рыбалка',sport:'Спорт',cook:'Кулинария',manage:'Управление'}
export const circuit=[[280,360],[360,360],[360,40],[40,40],[40,360],[280,360]].map(([x,z])=>pt(x,z))
export const roomHeight=(v,f=0)=>v.key==='deep'?-7:v.key==='sky'?(f?186:153):v.key==='loft'?79+f*5:
 v.key==='vista'?57:v.type==='hotel'?36:v.key==='condo'?48:3
export const isHome=v=>['home','hotel'].includes(v?.type)
export const roomDefault=()=>({items:[],paint:[0,1,0],light:1,shade:0,pet:0,tv:0,rev:0})
const profile=()=>({mode:null,shot:null,visited:[],stations:[],collection:[],skills:{drive:0,trade:0,fish:0,sport:0,cook:0,manage:0},
 rep:0,closet:[],wear:[],fleet:[],job:null,challenge:null,race:null,day:-1,pairs:0,meals:0,story:0,
 chats:{},lease:{},history:[],best:{},next:0,rev:0})
export const newCity=()=>({v:1,host:profile(),guest:profile(),deeds:{},firms:{},rooms:{},ops:[],ledger:[],invite:null,events:[]})
export function achievements(state,role,money){
 const a=state[role]
 return [['Первое знакомство',a.visited.includes('port')],['Подземный путешественник',a.stations.length===15],
 ['Выше облаков',!!state.deeds.loft],['Банановый магнат',money>=10000],['Всегда вместе',a.pairs>=3],
 ['Исследователь',venues.slice(0,9).every(v=>a.visited.includes(v.key))]]
}
const idx=(i,n)=>Number.isInteger(i)&&i>=0&&i<n
const number=n=>Number.isFinite(n)&&n>=0&&n<=2e9
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const list=(x,n,fn)=>Array.isArray(x)&&x.length<=n&&x.every(fn)
const key=k=>typeof k==='string'&&Object.hasOwn(sites,k)
const account=k=>roles.includes(k)||k==='both'
const pair=p=>obj(p)&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<900&&p.z>=-1750&&p.z< -500
const eligible=(r,role)=>r&&(r.owner==='both'||r.owner===role)
function validMode(m){
 if(m===null)return true
 if(!obj(m))return false
 switch(m.kind){
 case 'room':return key(m.key)&&idx(m.floor,2)&&(!m.action||['sleep','cook','sit','dance','shower','watch','swim','hug','balcony'].includes(m.action))
 case 'platform':return idx(m.l,2)&&lines[m.l].includes(m.id)
 case 'train':return idx(m.l,2)&&idx(m.k,4)&&idx(m.car,4)&&typeof m.sit==='boolean'
 case 'bus':return idx(m.l,2)
 case 'taxi':return list(m.path,6,pair)&&m.path.length>=2&&number(m.start)
 case 'ride':return key(m.key)&&number(m.start)&&['wheel','spin','rail','slide'].includes(sites[m.key].type)
 case 'auto':return idx(m.car,cars.length)
 case 'passenger':return roles.includes(m.driver)&&idx(m.car,cars.length)
 default:return false
 }
}
export function validCity(s){
 if(!obj(s)||s.unloaded!==undefined&&!number(s.unloaded)||s.v!==1||!obj(s.deeds)||!obj(s.firms)||!obj(s.rooms)||!list(s.ops,64,x=>typeof x==='string'&&/^[a-f0-9]{24}$/.test(x))||
  !list(s.events,36,e=>obj(e)&&number(e.time)&&typeof e.name==='string')||
  !list(s.ledger,28,e=>obj(e)&&roles.includes(e.role)&&Number.isSafeInteger(e.delta)&&typeof e.name==='string')||
  (s.invite!==null&&(!obj(s.invite)||!roles.includes(s.invite.from)||!number(s.invite.until)||!key(s.invite.key)||!['cook','hug','sleep','dance','watch'].includes(s.invite.act))))return false
 for(const role of roles){
  const a=s[role]
  if(!obj(a)||!validMode(a.mode)||!list(a.visited,90,k=>k==='port'||key(k))||!list(a.stations,15,n=>idx(n,15))||
    !list(a.collection,16,key)||!list(a.closet,7,i=>idx(i,7))||!list(a.wear,7,i=>a.closet.includes(i))||
    !list(a.fleet,7,i=>idx(i,7))||!obj(a.lease)||!obj(a.chats)||!obj(a.skills)||!obj(a.best)||!Array.isArray(a.history)||
    !Object.keys(skillNames).every(k=>number(a.skills[k]))||![a.rep,a.rev,a.meals,a.pairs,a.story,a.next].every(number)||
    !Object.values(a.lease).every(number)||!Object.values(a.chats).every(number)||!Number.isInteger(a.day)||
    a.shot&&(!key(a.shot.key)||!number(a.shot.at)||!idx(a.shot.score,101))||
    a.job&&(!idx(a.job.id,jobs.length)||!number(a.job.start)||a.job.stage!==undefined&&!idx(a.job.stage,2)||a.job.id===6&&(!idx(a.job.train,4)||!idx(a.job.line,2)||a.job.stage))||
    a.challenge&&(!key(a.challenge.key)||!number(a.challenge.start))||
    a.race&&(!idx(a.race.i,circuit.length)||!number(a.race.start)))return false
 }
 for(const [k,d] of Object.entries(s.deeds))if(!key(k)||sites[k].type!=='home'||!obj(d)||!account(d.owner)||!number(d.since)||typeof d.let!=='boolean')return false
 for(const [k,f] of Object.entries(s.firms))if(!key(k)||sites[k].type!=='firm'||!obj(f)||!account(f.owner)||!number(f.since)||
   !idx(f.staff,5)||!idx(f.level,6)||!idx(f.stock,101))return false
 for(const [k,r] of Object.entries(s.rooms))if(!key(k)||!isHome(sites[k])||!obj(r)||!list(r.paint,3,i=>idx(i,6))||r.paint.length!==3||
  ![r.light,r.tv,r.shade,r.pet].every(v=>idx(v,2))||!number(r.rev)||!list(r.items,36,it=>Array.isArray(it)&&it.length===4&&
   idx(it[0],8)&&Math.abs(it[1])<=6&&Math.abs(it[2])<=5&&Number.isInteger(it[1])&&Number.isInteger(it[2])&&idx(it[3],4)))return false
 return true
}
export function canFit(items,item,skip=-1){
 const box=([id,x,z,r])=>{
  const [w,d]=[[2.6,1],[1.8,1.4],[1,1],[.85,.85],[.6,.6],[2.5,2],[.8,.8],[1.7,.6]][id]
  return {x,z,w:(r%2?d:w)/2,d:(r%2?w:d)/2}
 }
 const a=box(item)
 return Math.abs(a.x)+a.w<=6.8&&Math.abs(a.z)+a.d<=5.4&&!(Math.abs(a.x)<2&&a.z>3)&&
 !(a.x-a.w< -6.06&&a.z+a.d>3.1)&&
 items.every((it,i)=>{const b=box(it);return i===skip||Math.abs(a.x-b.x)>=a.w+b.w||Math.abs(a.z-b.z)>=a.d+b.d})
}
export const profit=(f,t)=>f.staff?Math.min(f.stock,Math.floor(Math.max(0,t-f.since)/20)*f.staff):0
export const rentDue=(d,t)=>d.let?Math.min(24,Math.floor(Math.max(0,t-d.since)/60))*10:0
export const pulse=(time,start,i)=>.5+.5*Math.sin((time-start)*(2.2+i%4*.53))
export const stageNames=['Прибыть к причалу','Открыть Центральную','Посетить Sky Tower','Продать груз бананов','Город открыт']
const add=(a,v)=>{if(!a.includes(v))a.push(v)}
const fail=message=>({ok:false,message})
const ok=message=>({ok:true,message})
const refused=()=>fail('Подойди к месту действия или проверь условия.')
export function validCommand(op,args){
 return typeof op==='string'&&/^[a-z]{2,18}$/.test(op)&&list(args,8,v=>typeof v==='string'&&/^[a-z0-9_-]{1,28}$/.test(v)||Number.isSafeInteger(v)&&Math.abs(v)<2e9)
}
// Mutate an isolated candidate only. Balances, stock, clocks and fares always come from the host.
export function change(s,op,args,{role,position:p,peer,now:t,wallet,boat,fish=0}){
 if(!validCommand(op,args)||!pair(p)||!number(t)||p.aboard||p.diving||p.ride)return refused()
 const other=role==='host'?'guest':'host',a=s[role],b=s[other],m=a.mode
 const [id,n,q,x,z,r]=args,v=key(id)?sites[id]:null,home=m?.kind==='room'?sites[m.key]:null
 const here=v&&(home===v||!m&&near(p,doors[v.i],7.5)),paired=near(p,peer,10)&&!peer?.aboard
 const access=v&&eligible(s.deeds[id],role),firm=v&&s.firms[id]
 const atDock=!m&&(near(p,port,26)||near(p,marina,26)||near(p,doors[sites.cargo.i],8))
 const set=next=>{a.mode=next;a.rev++}
 const learn=k=>a.skills[k]++
 const event=name=>{s.events.unshift({time:t,name});s.events.length=Math.min(36,s.events.length)}
 const pay=(delta,name)=>{
  if(wallet.money+delta<0||wallet.money+delta>BALANCE.maxBalance||!Number.isSafeInteger(delta))return false
  wallet.money+=delta
  s.ledger.unshift({role,delta,name});s.ledger.length=Math.min(28,s.ledger.length);return true
 }
 const cost=(n,name)=>pay(-Math.round(n*(a.rep>=15?.9:1)),name)
 const visit=k=>{if(!a.visited.includes(k)){add(a.visited,k);a.rep++;event(k==='port'?'Первый рейс':sites[k].name)}}
 const poor=()=>fail('Недостаточно денариев.')
 const stop=(l,i)=>{set({kind:'platform',l,id:i});add(a.stations,i);if(i===4&&a.story===1)a.story=2}
 if(op==='arrival'&&atDock&&!a.visited.includes('port')){
  visit('port');a.story=1;pay(45,'Первое знакомство');return ok('Добро пожаловать в NOVARIUS · +45 ден.')
 }
 if(op==='platform'&&idx(n,2)&&lines[n].includes(id)){
  if(m?m.kind!=='platform'||m.id!==4||id!==4:!near(p,gates[id],8))return refused()
  stop(n,id);return ok(stops[id].name)
 }
 if(op==='train'&&m?.kind==='platform'&&idx(id,4)&&idx(n,4)){
  const car=train(m.l,id,t)
  if(!car.open||car.id!==m.id)return fail('Двери закрыты. Дождись следующего состава.')
  if(!cost(3,'Метро'))return poor()
  set({kind:'train',l:m.l,k:id,car:n,sit:true})
  return ok('Вагон '+(n+1)+' · '+stops[car.next].name)
 }
 if(op==='seat'&&m?.kind==='train'){m.sit=!m.sit;return ok(m.sit?'У окна':'Можно ходить по вагону')}
 if(op==='out'&&m){
  a.challenge=null
  if(m.kind==='train'){
   const car=train(m.l,m.k,t)
   if(!car.open)return fail('Выход после полной остановки.')
   stop(m.l,car.id);return ok(stops[car.id].name)
  }
  if(m.kind==='bus'&&!busAt(m.l,t).open||m.kind==='taxi'&&!trip(m.path,t-m.start,false,18,0).done||m.kind==='ride'&&t-m.start<24)return fail('Дождись остановки.')
  if(m.kind==='auto'){a.race=null;if(b.mode?.kind==='passenger'){b.mode=null;b.rev++}}
  set(null);return ok('Выход')
 }
 if(op==='bus'&&!m&&idx(id,2)){
  const bus=busAt(id,t)
  if(!near(p,bus,10)||!bus.open)return refused()
  if(!cost(3,'Электробус'))return poor()
  set({kind:'bus',l:id});return ok('Маршрут '+(id+1))
 }
 if(op==='taxi'&&!m&&idx(id,stops.length)&&near(p,pickup(p),12)){
  const path=taxiPath(pickup(p),pickup(stops[id]))
  if(path.length<2)return fail('Остановка уже рядом.')
  if(!cost(12,'Такси'))return poor()
  set({kind:'taxi',path,start:t});return ok('До станции «'+stops[id].name+'»')
 }
 if(op==='auto'&&!m&&idx(id,7)&&['buy','hire','drive'].includes(n)&&ground(p.x,p.z)>1.9){
  if(n==='drive'?!a.fleet.includes(id):a.fleet.includes(id))return refused()
  if(n!=='drive'&&!cost(n==='buy'?cars[id].price:cars[id].fare,cars[id].name))return poor()
  if(n==='buy')add(a.fleet,id)
  set({kind:'auto',car:id});return ok(cars[id].name)
 }
 if(op==='join'&&!m&&paired&&b.mode){
  const u=b.mode
  if(u.kind==='auto'&&cars[u.car].seats>1)set({kind:'passenger',driver:other,car:u.car})
  else if(u.kind==='taxi'||u.kind==='ride'&&t-u.start<3)set(structuredClone(u))
  else return refused()
  return ok('Поехали вместе')
 }
 if(op==='visit'&&here&&!m){
  if(v.type==='secret'){
   if(a.collection.includes(id))return fail('Сокровище уже найдено.')
   add(a.collection,id);pay(48,'Тайник')
  }
  if(v.type==='home'&&(!access||s.deeds[id].let))return fail('Нужны ключи от свободного жилья.')
  if(v.type==='hotel'&&!(a.lease[id]>t)){
   if(!cost(v.cost,'Номер на 15 минут'))return poor()
   a.lease[id]=t+900
  }
  if(isHome(v))s.rooms[id]??=roomDefault()
  visit(id);if(id==='sky'&&a.story===2)a.story=3
  if(['wheel','spin','rail','slide'].includes(v.type)){
   if(!cost(6,v.name))return poor()
   set({kind:'ride',key:id,start:t})
  }else if(!outside(v))set({kind:'room',key:id,floor:0})
  return ok(v.type==='secret'?'Жемчужина · +48 ден.':v.name)
 }
 if(op==='level'&&['sky','loft'].includes(home?.key)){m.floor=1-m.floor;a.rev++;return ok(m.floor?'Верхний этаж':'Нижний этаж')}
 if(op==='deed'&&here&&v.type==='home'&&!s.deeds[id]&&['both',role].includes(n)){
  if(!pay(-v.cost,v.name))return poor()
  s.deeds[id]={owner:n,let:false,since:t};s.rooms[id]=roomDefault();event('Ключи · '+v.name);return ok('Ключи получены')
 }
 if(access&&['sell','let','collect'].includes(op)){
  const d=s.deeds[id]
  if(op==='collect'){
   const amount=rentDue(d,t)
   if(!amount||!pay(amount,'Аренда'))return refused()
   d.since=t;return ok('Аренда · +'+amount)
  }
  if(roles.some(k=>s[k].mode?.key===id)||d.let&&op==='sell')return fail('Сначала освободи жильё.')
  if(op==='let'){d.let=!d.let;d.since=t;return ok(d.let?'Заселён арендатор':'Жильё свободно')}
  if(!pay(Math.floor(.7*v.cost),'Продажа жилья'))return refused()
  delete s.deeds[id];delete s.rooms[id];return ok('Жильё продано')
 }
 if(isHome(home)&&['decor','paint','device'].includes(op)){
  const room=s.rooms[home.key]
  if(id!==room.rev)return fail('Интерьер уже изменён. Открой его снова.')
  if(op==='paint'&&idx(n,3)&&idx(q,paint.length))room.paint[n]=q
  else if(op==='device'&&['light','shade','pet','tv'].includes(n))room[n]=1-room[n]
  else if(op==='decor'&&idx(n,37)){
   if(q===-1&&n<room.items.length)room.items.splice(n,1)
   else{
    const item=[q,x,z,r]
    if(!idx(q,8)||!idx(r,4)||n>room.items.length||n===36||!Number.isInteger(x)||!Number.isInteger(z)||!canFit(room.items,item,n))return fail('Освободи место на сетке.')
    room.items[n]=item
   }
  }else return refused()
  room.rev++;return ok('Интерьер сохранён')
 }
 if(op==='meal'&&home&&(home.type==='food'||home.type==='tower'&&!m.floor||home.key==='cafe'||home.type==='hall')&&idx(id,3)){
  if(!cost(dishes[id][1],dishes[id][0]))return poor()
  a.meals++;m.dish=id;m.action='sit';a.rev++;return ok('Заказ подан · '+dishes[id][0])
 }
 if(op==='use'&&home&&(['sit','dance'].includes(id)||isHome(home)&&['cook','sleep','shower','watch','balcony'].includes(id)||id==='swim'&&home.type==='pool'||id==='watch'&&home.type==='cinema')){
  if(id==='cook'){if(!cost(2,'Ингредиенты'))return poor();learn('cook');a.meals++}
  if(id==='swim'){learn('sport');m.since=t}
  if(id==='watch'&&isHome(home))s.rooms[home.key].tv=1
  m.action=id;a.rev++;return ok('Нажми направление, чтобы встать')
 }
 if(op==='invite'&&isHome(home)&&paired&&b.mode?.key===m.key&&['cook','hug','sleep','dance','watch'].includes(id)){
  s.invite={from:role,key:m.key,act:id,until:t+35};return ok('Приглашение отправлено')
 }
 if(op==='decline'){s.invite=null;return ok('Отменено')}
 if(op==='accept'&&s.invite?.from===other&&home&&paired&&s.invite.key===home.key&&home.key===b.mode?.key&&s.invite.until>=t){
  for(const w of [a,b]){w.pairs++;w.mode.action=s.invite.act;w.rev++;if(s.invite.act==='cook'){w.skills.cook++;w.meals++}}
  const bonus=[a,b].some(w=>w.pairs===3)
  if(bonus&&pay(60,'Три вечера вдвоём'))event('Парное задание · +60 ден.')
  event('Вместе · '+home.name);s.invite=null;return ok(bonus?'Три вечера вдвоём':'Время вдвоём')
 }
 if(op==='clothes'&&idx(id,outfits.length)){
  if(!a.closet.includes(id)){if(home?.type!=='shop')return refused();if(!cost(24,outfits[id]))return poor();a.closet.push(id)}
  if(a.wear.includes(id))a.wear=a.wear.filter(i=>i!==id);else a.wear.push(id)
  return ok(outfits[id])
 }
 if(op==='cargo'&&(!m&&near(p,doors[sites.cargo.i],9)||home?.type==='trade')&&near(boat,port,27)){
  const stock=wallet.containers.cargo
  let sum=0
  for(const [k,g] of Object.entries(GRADES)){sum+=stock[k]*Math.round(g.price*1.8);stock[k]=0}
  if(!sum||!pay(sum,'Бананы · разгрузка'))return fail('Трюм пуст или казна заполнена.')
  s.unloaded=t;learn('trade');a.rep++;if(a.story===3)a.story=4
  return ok('Разгружено · +'+sum+' ден.')
 }
 if(op==='firm'&&here&&v.type==='firm'&&!firm&&['both',role].includes(n)){
  if(!pay(-v.cost,v.name))return poor()
  s.firms[id]={owner:n,level:1,stock:0,staff:0,since:t};event('Открытие · '+v.name);return ok('Предприятие открыто')
 }
 if(eligible(firm,role)&&['staff','stock','upgrade','profit','process'].includes(op)){
  const f=firm,units=profit(f,t)
  if(op==='profit'){
   const amount=units*(10+f.level*3)
   if(!amount||!pay(amount,v.name))return fail('Нет готовых заказов.')
   f.stock-=units;f.since=t;learn('manage');return ok('Выручка · +'+amount)
  }
  if(units)return fail('Сначала получи выручку.')
  if(op==='staff'&&f.staff<4){if(!pay(-65,'Наём'))return poor();f.staff++}
  else if(op==='stock'&&f.stock<=90){if(!pay(-60,'Ресурсы'))return poor();f.stock+=10}
  else if(op==='process'&&id==='mill'&&here&&wallet.containers.bag.ordinary>=5&&f.stock<=90){
   wallet.containers.bag.ordinary-=5;f.stock+=10
  }else if(op==='upgrade'&&f.level<5){if(!pay(-220,'Расширение'))return poor();f.level++}
  else return refused()
  f.since=t;return ok(v.name+' · производство обновлено')
 }
 if(op==='job'&&idx(id,jobs.length)&&!a.job){
  if(id===6&&m?.kind!=='train')return fail('Займи место в поезде.')
  a.job={id,start:t,stage:0,train:id===6?m.k:0,line:id===6?m.l:0};return ok('Смена началась')
 }
 if(op==='finish'&&a.job){
  const j=a.job,{name,key:k,point,delay}=shiftGoal(j),skill=jobs[j.id][2]
  if(t-j.start<delay)return fail('Осталось '+Math.ceil(delay-t+j.start)+' с до проверки.')
  if(!k){
   if(m?.kind!=='train'||m.k!==j.train||m.l!==j.line||!train(m.l,m.k,t).open)return fail('Подтверди открытие дверей на следующей станции.')
  }else{
   if(j.id===0&&(m?.kind!=='auto'||cars[m.car].seats<2))return fail('Нужен автомобиль с пассажирским местом.')
   if(home?.key!==k&&!((!m||m.kind==='auto')&&near(p,point,8)))return fail('Сначала доберись до цели.')
   if(!j.stage){
    j.stage=1;j.start=t
    return ok(shiftGoal(j).action+' · '+sites[shiftGoal(j).key].name)
   }
   if((j.id===3||j.id===5)&&home?.key!==k)return fail('Войди в помещение для проверки.')
  }
  if(!pay(32,name))return fail('Казна заполнена.')
  learn(skill);a.job=null;a.rep++;event('Смена · '+name);return ok(name+' · +32 ден.')
 }
 if(op==='cancel'){a.job=null;a.race=null;return ok('Задание отменено')}
 if(op==='race'&&m?.kind==='auto'&&m.car>0&&near(p,circuit[0],13)&&!a.race){
  a.race={i:1,start:t};return ok('Старт!')
 }
 if(op==='gate'&&m?.kind==='auto'&&a.race&&near(p,circuit[a.race.i],15)){
  if(++a.race.i===circuit.length){
   const elapsed=t-a.race.start;a.race=null
   if(elapsed<25||elapsed>190)return ok('За лимитом времени')
   a.best[m.car]=Math.min(a.best[m.car]??1e4,elapsed)
   learn('drive');pay(55,'Гонка');return ok(elapsed.toFixed(1)+' с · +55 ден.')
  }
  return ok('Контрольная точка')
 }
 if(op==='play'&&home?.type==='sport'&&t>=a.next){
  if(!a.challenge||a.challenge.key!==home.key){a.challenge={key:home.key,start:t};return ok('Попади в центр · E')}
  const score=Math.round((1-Math.abs(pulse(t,a.challenge.start,home.i)-.5)*2)*100)
  a.shot={key:home.key,at:t,score};a.challenge=null;a.next=t+2;learn('sport');a.best[home.key]=Math.max(a.best[home.key]??0,score)
  if(score>=75)pay(8,home.name)
  return ok(score+' / 100'+(score>=75?' · +8 ден.':''))
 }
 if(op==='exhibit'&&home&&['museum','garden','fish'].includes(home.type)&&!a.collection.includes(home.key)){
  add(a.collection,home.key);a.rep++;event('Экспонат · '+home.name);return ok('Добавлено в коллекцию')
 }
 if(op==='talk'&&idx(id,400)&&t>=(a.chats[id]??0)){
  a.rep++;a.chats[id]=t+60;return ok('Знакомство · репутация +1')
 }
 if(op==='daily'&&a.day<Math.floor(t/780)&&a.rep>=3){
  a.day=Math.floor(t/780);a.rep-=3;pay(24,'Задание дня');return ok('Город благодарит · +24 ден.')
 }
 return refused()
}
