import {chart} from './chart.js'
import {C,doors,port,marina,district,gates,stops,sites,lines,lineNames,venues,buses,cars,distance,near,pt,clamp} from './atlas.js'
import {departures,busAt,pickup} from './transit.js'
import {isHome,skillNames,furnishings,paint,outfits,jobs,shiftGoal,achievements,stageNames,profit,rentDue,dishes,circuit,canFit} from './state.js'
const greetings=[
 'К платформе ведёт бирюзовый лифт. На Центральной можно сменить линию.',
 'В гроте к западу от парка я видел золотую раковину.',
 'Загляни в «Батиаль». Иногда за стеклом собирается целая стая.',
 'На Лире виднее всего вечерний салют. Дорога на остров идёт по мосту.',
 'Старт гонки у порта. На велосипеде в поворотах проще.',
 'На фабрике принимают обычные бананы прямо из рюкзака.',
 'Здесь любят танцевать под струями «Аккорда».',
 'Восточнее купола строят аэропорт. Станцию открыли первой.'
]
const tabs={home:'Обзор',place:'Рядом',map:'Карта',metro:'Метро',vehicles:'Транспорт',realty:'Жильё',firms:'Бизнес',quests:'Задания',bank:'Банк',wardrobe:'Гардероб',sound:'Радио'}
const categories={balcony:'На балкон',cook:'Готовить',sleep:'Сон',watch:'Смотреть ТВ',shower:'Душ',hug:'Уснуть в обнимку',dance:'Танец',sit:'Присесть',swim:'Плавать'}
export function renderLink(b,k,game,data={}){
 b.dataset.panel='nova'
 const api=game.nova,a=api.person,s=api.state,p=api.pose,m=a.mode,h=api.currentPoint(),t=api.time,role=api.role
 const tab=data.tab??(m?'place':'home'),money=game.ec.state.money
 api.preview=null
 const el=(tag,cl,text,parent=b)=>k.e(tag,cl,text,parent)
 const box=(cl,parent=b)=>el('div',cl,undefined,parent)
 const button=(name,fn,parent=b,on=false)=>k.button(name,fn,parent,'nv-btn'+(on?' is-on':''))
 const row=(name,parent=b)=>{const r=box('nv-row',parent);if(name)el('span','',name,r);return r}
 const note=label=>el('p','nv-note',label)
 const title=label=>el('h3','nv-title',label)
 const run=(r,label,op,...args)=>button(label,()=>api.run(op,...args),r)
 const go=(r,label,key,extra={})=>button(label,()=>api.open({tab:key,...extra}),r,tab===key)
 const dest=(r,v,label='Маршрут')=>button(label,()=>api.mark(v),r)
 const arrow=(v,r=row(v.name))=>dest(r,v,Math.round(distance(p,v))+' м  ↗')
 const available=v=>h?.key===v.key&&(!m||m.kind==='room')
 const which=role=>role==='both'?'Общее':role==='host'?'Ведущий':'Гость'
 const jump=(r,label,id,opts)=>button(label,()=>game.open(id,opts),r)
 function editor(){
  b.classList.add('nv-design')
  const room=s.rooms[m.key],items=room.items,idx=data.idx??items.length
  const draft=data.draft??items[idx]?.slice()??[0,0,0,0]
  api.preview=draft
  const caption=title('Планировка'),summary=note('')
  const update=()=>{
   caption.textContent=furnishings[draft[0]]+' · '+draft[3]*90+'°'
   summary.textContent='X '+draft[1]+'   Z '+draft[2]+'  ·  '+(canFit(items,draft,idx)?'Место свободно':'Занято')
  }
  update()
  const rotate=(j,d,min,max)=>()=>{draft[j]=j===3?(draft[j]+d+4)%4:clamp(draft[j]+d,min,max);update()}
  const r=row()
  for(const [label,i,d] of [['←',1,-1],['↑',2,-1],['↓',2,1],['→',1,1],['↻',3,1]])button(label,rotate(i,d,i===1?-6:-5,i===1?6:5),r)
  const actions=row()
  button('Поставить',()=>{const result=api.run('decor',room.rev,idx,...draft);if(result?.ok)api.open({tab:'edit'})},actions,true)
  if(idx<items.length)button('Убрать',()=>{const result=api.run('decor',room.rev,idx,-1);if(result?.ok)api.open({tab:'edit'})},actions)
  go(actions,'Готово','place')
  const catalog=row()
  furnishings.forEach((name,i)=>button(name,()=>{draft[0]=i;update()},catalog))
  title('В комнате')
  const list=row()
  go(list,'Новый предмет','edit')
  items.forEach((v,i)=>go(list,(i+1)+' · '+furnishings[v[0]],'edit',{idx:i}))
 }
 if(tab==='edit'&&m?.kind==='room'&&s.rooms[m.key])return editor()
 b.classList.remove('nv-design')
 const bar=box('nv-top')
 el('span','',api.place()??'Морские маршруты',bar)
 el('strong','',money.toLocaleString('ru')+' ден.',bar)
 const nav=box('nv-tabs')
 for(const [key,name] of Object.entries(tabs).slice(0,6))go(nav,name,key)
 if(tab!=='home'&&!['place','map','metro','vehicles','realty'].includes(tab)&&tabs[tab])title(tabs[tab])
 if(!api.ready)note('Ожидание данных NOVARIUS от ведущего…')
 const inv=s.invite
 if(inv&&inv.from!==role&&inv.until>t){
  const r=row('Вместе · '+categories[inv.act])
  run(r,'Принять','accept');run(r,'Отклонить','decline')
 }
 function property(v){
  const d=s.deeds[v.key],r=row(v.name+' · '+(d?which(d.owner):v.cost+' ден.'))
  if(!available(v))arrow(doors[v.i],r)
  if(v.type==='hotel'){
   if(available(v)&&!m)run(r,a.lease[v.key]>t?'Ключ от номера':'Снять на 15 мин','visit',v.key)
   return
  }
  if(!d&&available(v)){
   run(r,'Купить','deed',v.key,role)
   if(game.cooperative)run(r,'На двоих','deed',v.key,'both')
  }
  if(d&&(d.owner===role||d.owner==='both')){
   if(available(v)&&!d.let&&!m)run(r,'Войти','visit',v.key)
   if(!m){
    run(r,d.let?'Завершить аренду':'Сдать','let',v.key)
    if(d.let)run(r,'Доход '+rentDue(d,t),'collect',v.key)
    else run(r,'Продать за '+Math.floor(.7*v.cost),'sell',v.key)
   }
  }
 }
 function business(v){
  const f=s.firms[v.key],r=row(v.name+' · '+(f?which(f.owner):v.cost+' ден.'))
  if(!available(v))arrow(doors[v.i],r)
  if(!f&&available(v)){
   run(r,'Купить','firm',v.key,role)
   if(game.cooperative)run(r,'Совместно','firm',v.key,'both')
  }
  if(f&&(f.owner===role||f.owner==='both')){
   const amount=profit(f,t)*(10+3*f.level)
   note('Уровень '+f.level+'   ·   Сотрудники '+f.staff+'/4   ·   Ресурсы '+f.stock+'/100')
   const u=row()
   if(amount)run(u,'Получить '+amount+' ден.','profit',v.key)
   else{
    if(f.staff<4)run(u,'Нанять · 65','staff',v.key)
    if(f.stock<=90)run(u,'Сырьё · 60','stock',v.key)
    if(f.level<5)run(u,'Расширить · 220','upgrade',v.key)
    if(v.key==='mill'&&available(v))run(u,'Переработать 5 обычных бананов','process',v.key)
   }
  }
 }
 function graphic(rail){
  const toolbar=row(rail?'Схема линий':'Острова и районы')
  const frame=box('nv-graphic')
  frame.tabIndex=0
  frame.setAttribute('role','region')
  frame.setAttribute('aria-label',rail?'Схема линий':'Карта островов')
  frame.innerHTML=chart(rail,p,api.peer)
  const focus=q=>{
   frame.classList.add('nv-large')
   zoom.textContent='Вся карта'
   zoom.setAttribute('aria-pressed','true')
   const u=clamp(.5+(q?.x??0)/1800),v=clamp(.5+((q?.z??C)-C)/1210)
   frame.scrollLeft=frame.scrollWidth*u-frame.clientWidth*.5
   frame.scrollTop=frame.scrollHeight*v-frame.clientHeight*.5
  }
  const zoom=button('Увеличить',()=>{
   if(!frame.classList.contains('nv-large'))return focus(api.active?p:null)
   frame.classList.remove('nv-large')
   zoom.textContent='Увеличить';zoom.setAttribute('aria-pressed','false')
   frame.scrollLeft=0;frame.scrollTop=0
  },toolbar)
  zoom.setAttribute('aria-pressed','false')
  if(api.active)button('Где я',()=>focus(p),toolbar)
  if(api.peer&&Math.abs(api.peer.z-C)<580)button('Напарник',()=>focus(api.peer),toolbar)
 }
 function metro(){
  if(m?.kind==='platform'){
   title(stops[m.id].name+' · '+lineNames[m.l])
   const list=departures(m.l,m.id,t)
   note('Билет · 3 ден. Выбери направление для автоматической посадки. Ожидание продолжится на платформе.')
   for(const d of list.filter((d,i)=>list.findIndex(x=>x.end===d.end)===i)){
    const r=row('До «'+stops[d.end].name+'» · '+(d.seconds>0?Math.ceil(d.seconds)+' с':d.ready?'двери открыты':'отправление'))
    if(d.ready)for(let i=0;i<4;i++)run(r,'Вагон '+(i+1),'train',d.k,i)
    else button('Ждать и сесть',()=>api.waitForTrain(d.end),r,true)
   }
   const r=row()
   button('Ждать на платформе',api.close,r,true)
   if(m.id===4)run(r,'Пересесть · '+lineNames[1-m.l],'platform',4,1-m.l)
   run(r,'Лифт на улицу','out')
   note('E у открытых дверей — посадка вручную. Во время ожидания E отменяет автопосадку.')
  }else if(m?.kind==='train'){
   title('М'+(1+m.l)+' · вагон '+(m.car+1))
   note(api.status())
   const r=row()
   run(r,m.sit?'Пройти по салону':'Сесть','seat')
   if(api.info?.v?.open)run(r,'Выйти на платформу','out')
   if(!a.job)run(r,'Смена машиниста','job',6)
   else if(a.job.id===6)run(r,'Подтвердить остановку','finish')
  }else if(h?.station){
   const r=row(h.name)
   for(const l of [0,1])if(lines[l].includes(h.id))run(r,'Лифт · '+lineNames[l],'platform',h.id,l)
  }
  graphic(true)
  for(const [l,ids] of lines.entries()){
   title('М'+(l+1)+' · '+lineNames[l])
   for(const id of ids){
    const v=stops[id],d=departures(l,id,t)[0],r=row((a.stations.includes(id)?'✓  ':'')+v.name+' · '+['под землёй','наземная','над землёй'][v.level+1])
    el('small','',d.seconds>0?Math.ceil(d.seconds)+' с':'Посадка',r)
    arrow(gates[id],r)
   }
  }
 }
 function assignment(){
  const target=shiftGoal(a.job)
  if(!target)return
  const remain=Math.ceil(target.delay-t+a.job.start)
  const r=row(target.name+(target.key?' · '+sites[target.key].name:' · следующий перегон'))
  if(target.point)dest(r,target.point)
  run(r,target.action+(remain>0?' · '+remain+' с':''),'finish')
  run(r,'Отмена','cancel')
 }
 function place(){
  if(a.job&&shiftGoal(a.job).key&&near(p,shiftGoal(a.job).point,18))assignment()
  if(m?.kind==='platform'||m?.kind==='train'||h?.station)return metro()
  if(m&&m.kind!=='room'){
   title(api.status()||'Поездка')
   const r=row()
   if(['auto','bus','passenger'].includes(m.kind))run(r,'Выйти','out')
   if(m.kind==='auto'){
    if(a.race)run(r,'Завершить гонку','cancel')
    else if(near(p,circuit[0],13))run(r,'Старт гонки','race')
    else dest(r,{...circuit[0],name:'Старт гонки'},'К старту')
   }
   go(r,'Радио','sound');button('Продолжить',api.close,r)
   return
  }
  if(!m&&api.peer&&near(p,api.peer,10)&&s[role==='host'?'guest':'host'].mode)run(row(),'Ехать вместе','join')
  if(api.npc){
   const u=api.npc
   title(u.name+' · '+u.job)
   note('«'+u.activity+'. '+(a.chats[u.id]?'Мы уже встречались! ':'')+greetings[(u.id+Math.floor(t/780))%greetings.length]+'»')
   if(t>=(a.chats[u.id]??0))run(row(),'Познакомиться','talk',u.id)
  }
  if(h?.bus!==undefined){
   title(h.name)
   const bus=busAt(h.bus,t)
   if(near(p,bus,10)&&bus.open)run(row(),'Сесть · 3 ден.','bus',h.bus)
   else note('До автобуса '+Math.round(distance(p,bus))+' м. Дождись его у знака.')
   return
  }
  if(!h?.key){
   if(h?.shipZ){
    title(h.name)
    const r=row('Трюм · '+game.ec.count('cargo')+' плодов')
    if(game.boatNear())button('Взойти на борт',game.board,r,true)
    dest(r,doors[sites.cargo.i],'Выгрузка');dest(row(),gates[14],'К метро')
   }else note('Подойди к вывеске, станции или причалу. Место появится здесь.')
   go(row(),'Карта города','map');return
  }
  const v=sites[h.key],id=v.key
  title(v.name)
  const r=row()
  if(!m){
   if(isHome(v))property(v)
   else run(r,['spin','wheel','rail','slide'].includes(v.type)?'Прокатиться · 6 ден.':v.type==='secret'?'Осмотреть тайник':v.type==='works'?'Посетить стройку':v.type==='wedding'?'Отметить визит':'Войти','visit',id)
  }else{
   run(r,'На улицу','out')
   if(['loft','sky'].includes(id))run(r,m.floor?'Лифт вниз':'Лифт на верхний этаж','level')
   button('Осмотреться',api.close,r)
  }
  if(id==='lyra')jump(r,'Свадьба и цветы','together',{tab:'bond'})
  if(id==='works')note('Novarius International строится. Поезда уже ходят, рейсы ещё не открыты.')
  if(v.type==='trade')run(r,'Выгрузить и продать · '+game.ec.count('cargo')+' шт.','cargo')
  if(v.type==='firm')business(v)
  if(['show','wedding'].includes(v.type))go(r,'Музыка','sound')
  if(v.type==='garage'){
   if(!m)go(r,'Выбрать машину','vehicles')
   else note('Для выезда из гаража сначала выйди на улицу и нажми V.')
  }
  if(!m)return
  if(isHome(v)){
   const rm=s.rooms[id]
   go(r,'Расставить мебель','edit');go(r,'Радио','sound')
   title('Умный дом')
   const controls=row()
   for(const [key,name] of Object.entries({light:'Свет',tv:'ТВ',shade:'Шторы',pet:'Кот'}))run(controls,(rm[key]?'✓ ':'')+name,'device',rm.rev,key)
   for(const [i,name] of ['Стены','Пол','Потолок'].entries()){
    const bar=row(name)
    paint.forEach((color,j)=>{const z=run(bar,rm.paint[i]===j?'✓':' ','paint',rm.rev,i,j);z.style.cssText='background:'+color+';width:35px;padding:2px;color:#0b5053;text-shadow:0 0 2px white';z.title=name+' '+(j+1)})
   }
   const u=row()
   for(const key of ['cook','sleep','watch','shower','dance','balcony'])run(u,categories[key],'use',key)
   jump(u,'Гардероб','wardrobe')
   if(game.cooperative){title('Пригласить напарника');const pair=row()
    for(const key of ['cook','sleep','hug','watch','dance'])run(pair,categories[key],'invite',key)
   }
  }
  if(v.type==='food'||v.type==='tower'&&!m.floor||id==='cafe'||v.type==='hall'){
   title('Меню')
   const order=row()
   dishes.forEach(([name,price],i)=>run(order,name+' · '+price,'meal',i))
  }
  if(v.type==='shop')go(r,'Витрина','wardrobe')
  if(['museum','garden','fish'].includes(v.type)){
   const labels={museum:'Раковина с северного рифа хранит рисунок древней береговой линии.',gallery:'Спектр меняется от зелёного до янтарного при повороте кристалла.',aqua:'Стаи солнечных рыб держатся у стекла на глубине семи метров.',eden:'Мятный лотос поглощает соль из воды и раскрывается к закату.',falls:'Вода каскада орошает шесть террас сада.'}
   note(labels[id])
   if(!a.collection.includes(id))run(r,'В коллекцию','exhibit')
  }
  if(v.type==='sport'){
   note('Нажми E в момент, когда ромб окажется в центре шкалы. За 75 очков и выше полагается приз. Рекорд '+(a.best[id]??0)+'/100.')
   run(r,'Начать раунд','play')
  }
  if(v.type==='pool')run(r,'Проплыть дорожку','use','swim')
  if(v.type==='cinema')run(r,'Сеанс','use','watch')
  if(v.type==='show'||id==='club')run(r,'Танцевать','use','dance')
  if(v.type==='service'){
   const i=jobs.findIndex(j=>j[1]===id)
   if(!a.job)run(r,'Заступить на смену','job',i)
   else if(a.job.id===i&&a.job.stage)go(r,'К месту вызова','quests')
  }
  if(!isHome(v))run(r,'Присесть','use','sit')
 }
 function map(){
  graphic(false)
  const actions=row()
  dest(actions,port,'Морской вокзал');dest(actions,marina,'Марина')
  jump(actions,'Джунгли и Рим','map',{legacy:true})
  if(api.peer){dest(actions,{...api.peer,name:'Напарник'},'К напарнику');button('Поделиться местом',()=>game.together.shareHere(),actions)}
  if(api.active){
   const q=row('В обратный рейс')
   for(const id of ['jungle','rome'])dest(q,game.mapData.HARBORS[id],game.mapData.HARBORS[id].name)
  }else{
   note('Иди к причалу, сядь на корабль и держи курс на север. Обойди цепь островов с запада или востока, затем следуй к жёлтой метке. У причала сбрось скорость и нажми E.')
   const q=row()
   for(const id of ['jungle','rome'])dest(q,game.mapData.HARBORS[id],game.mapData.HARBORS[id].name)
  }
  const search=el('input','nv-search');search.type='search';search.placeholder='Поиск места, станции, района';search.setAttribute('aria-label',search.placeholder)
  const list=box('nv-list')
  const filter=()=>{
   list.replaceChildren()
   const items=[...doors,...gates,...buses.flat()].filter(v=>v.type!=='secret'||a.collection.includes(v.key))
   items.sort((x,y)=>distance(x,p)-distance(y,p))
   for(const v of items.filter(v=>(v.name+' '+district(v).name).toLowerCase().includes(search.value.toLowerCase()))){
    const r=row((v.station?'М · ':'')+v.name,list);arrow(v,r)
   }
   if(!list.children.length)el('p','nv-note','Место не найдено',list)
  }
  search.oninput=filter;filter()
 }
 if(tab==='place')place()
 else if(tab==='metro')metro()
 else if(tab==='map')map()
 else if(tab==='vehicles'){
  title('Городской транспорт')
  if(!api.active)note('Прокат доступен на улицах NOVARIUS.')
  if(m)go(row(),'Текущая поездка','place')
  if(!m&&api.peer&&near(p,api.peer,10))run(row(),'Сесть с напарником','join')
  if(api.active&&!m){
   const r=row('Такси · 12 ден.')
   if(near(p,pickup(p),12)){
    const select=el('select','nv-search',undefined,r)
    stops.forEach(v=>{const x=el('option','',v.name,select);x.value=v.id})
    button('Вызвать',()=>api.run('taxi',+select.value),r)
   }else dest(r,{...pickup(p),name:'Стоянка такси'},'К точке посадки')
   const stop=buses.flat().sort((x,y)=>distance(x,p)-distance(y,p))[0]
   arrow(stop)
  }
  for(const v of cars){
   const r=row(v.name+' · '+Math.round(v.speed*3.6)+' км/ч · '+v.seats+' мест.')
   if(!m&&api.active){
    if(a.fleet.includes(v.id))run(r,'За руль','auto',v.id,'drive')
    else{run(r,'Прокат '+v.fare,'auto',v.id,'hire');run(r,'Купить '+v.price,'auto',v.id,'buy')}
   }
  }
  note('W/S или стик управляют скоростью, A/D поворачивают. Для выхода нажми E. На гонки можно взять велосипед, мотоцикл или авто.')
  dest(row(),{...circuit[0],name:'Старт гонки'},'Гоночный маршрут')
 }else if(tab==='realty'){
  title('Жильё и аренда')
  note('Подойди к входу, чтобы купить жильё или снять номер. Внутри доступна планировка.')
  venues.filter(isHome).forEach(property)
  jump(row(),'Дома других территорий','home')
 }else if(tab==='firms'){
  title('Предприятия')
  note('Покупка доступна у входа. На каждые 20 секунд работы нужен один комплект сырья на сотрудника. Забери выручку перед расширением.')
  venues.filter(v=>v.type==='firm').forEach(business)
  dest(row(),doors[sites.cargo.i],'Поставки бананов');jump(row(),'Моя империя','tycoon')
 }else if(tab==='wardrobe'){
  const shop=m?.kind==='room'&&h?.type==='shop'
  if(!shop)dest(row(),doors[sites.style.i],'К магазину одежды')
  outfits.forEach((name,i)=>{
   const r=row(name);if(a.closet.includes(i)||shop)run(r,a.wear.includes(i)?'Снять':a.closet.includes(i)?'Надеть':'Купить · 24','clothes',i)
  })
  jump(row(),'Цвет и одежда макаки','wardrobe')
 }else if(tab==='quests'){
  title(stageNames[a.story]??'Свободное путешествие')
  note('Репутация '+a.rep+' · Станции '+a.stations.length+'/15 · Тайники '+a.collection.filter(k=>sites[k].type==='secret').length+'/4 · Вдвоём '+a.pairs)
  if(a.story<4)dest(row(),[port,gates[4],doors[0],doors[10]][a.story],'Следующая цель')
  if(a.day<Math.floor(t/780))run(row('Задание дня · 3 репутации за знакомство с городом'),'Обменять на 24 ден.','daily')
  title('Профессии')
  if(a.job)assignment()
  else{
   const r=row();jobs.forEach(([name],i)=>run(r,name,'job',i))
  }
  if(game.cooperative)note('Три вечера вдвоём · '+Math.min(a.pairs,3)+'/3. Примите три приглашения в общем доме. Первая серия приносит в казну 60 ден.')
  title('Навыки')
  note(Object.entries(skillNames).map(([id,name])=>name+' '+(id==='fish'?api.fishing:a.skills[id])).join('  ·  '))
  title('Достижения')
  achievements(s,role,money).forEach(([name,won])=>note((won?'✓  ':'○  ')+name))
  title('Коллекция');note(a.collection.map(k=>sites[k].name).join(' · ')||'Исследуй пещеры, сады и выставки.')
  title('Хроника города')
  s.events.slice(0,12).forEach(e=>note('День '+(1+Math.floor(e.time/780))+' · '+e.name))
 }else if(tab==='bank'){
  title('Общая казна · '+money+' ден.')
  if(!s.ledger.length)note('Операции появятся после первой поездки или покупки.')
  s.ledger.forEach(rec=>row(which(rec.role)+' · '+rec.name+'   '+(rec.delta>0?'+':'')+rec.delta))
 }else if(tab==='sound'){
  title('Городское радио')
  const r=row()
  ;['По району','Электроника','Тихий час','Тропики','Пульс','Лира','Эмбиент'].forEach((name,i)=>button(name,()=>{api.radio=i;api.open({tab})},r,i===api.radio))
  note('Сводка · '+(Math.floor(t/60)%4===0?'Шоу на площади Света уже идёт.':'Следующее шоу на площади через '+Math.ceil(240-t%240)+' с.')+' Стройка терминала продолжается.')
  jump(row(),'Звук и графика','settings')
 }else{
  title(api.active?'NOVARIUS · '+(api.place()??'Город'):'Первый рейс в NOVARIUS')
  if(!api.active){
   note('Острова к северу от Рима и Джунглей. Погрузи бананы на свой корабль и следуй к вокзалу. Вход в город свободный.')
   const r=row()
   dest(r,game.mapData.HARBORS.jungle,'Порт Джунглей');dest(r,game.mapData.HARBORS.rome,'Порт Рима');dest(r,port,'Курс на NOVARIUS')
  }else if(h||m)go(row(),h?.name??'Поездка','place')
  const grid=box('nv-grid')
  const cards=[['quests','Задания',stageNames[a.story]],['metro','Метро',a.stations.length+' / 15'],['map','Карта','12 районов'],['vehicles','Транспорт','Такси и прокат'],['realty','Недвижимость','Мой дом'],['firms','Бизнес','6 отраслей'],['bank','Банк','Денарии'],['inventory','Инвентарь','Рюкзак'],['wardrobe','Гардероб','Образ'],['album','Фотоальбом','Вместе'],['sound','Радио','Эфир'],['settings','Настройки','Управление']]
  for(const [key,name,detail] of cards){
   const btn=button(name,()=>key==='album'?game.open('together',{tab:'album'}):tabs[key]?api.open({tab:key}):game.open(key),grid)
   btn.prepend(el('b','',detail,btn))
  }
  const r=row()
  button('Сделать фото',()=>game.sweet.photo(),r);jump(r,'Вместе','together')
 }
}
