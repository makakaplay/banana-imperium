// Freight calculations deliberately use the 2.5.1 title registry, not a second
// list of owned vehicles. Commercial panniers are separate from avatar seats.
import {ROMAN_PATHS} from './roman-places.js'
import {LAND_CATALOG,canDrive,canPilot,vehicleSpot,metrics} from './adventure-garage.js'
import {VESSELS} from './economy-config.js'
import {SITES,GOODS,capacity,freeStorage,total,atSite} from './tycoon-catalog.js'

const PANNIERS={bike:6,moto:10,buggy:48,dune:24,quad:20,chariot:22,jeep:38}
const vehicleIds=[...Object.keys(LAND_CATALOG),...Object.keys(VESSELS)]
const ships=new Set(Object.keys(VESSELS))
const land=new Set(Object.keys(LAND_CATALOG))
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
const site=(org,id)=>own(SITES,id)&&org?.sites?.[id]
const units=n=>Number.isSafeInteger(n)&&n>0&&n<=Number.MAX_SAFE_INTEGER
const actor=role=>role==='guest'?'guest':'host'
const ok=message=>({ok:true,message}), no=message=>({ok:false,message})
const here=(ctx,id)=>ctx.near?ctx.near(id):atSite(ctx.position,id)
const maxRoutes=10
const maxFreight=Math.max(...Object.values(VESSELS).map(v=>v.capacity))
const LIMIT=1_000_000_000
const valid=(v,max=LIMIT)=>Number.isInteger(v)&&v>0&&v<=max
const ticks=(v,max=LIMIT)=>Number.isFinite(v)&&v>0&&v<=max?v:0
const sitesFor=(org,ctx)=>ctx.orgs?.length?ctx.orgs:[org]
const logisticsOrgs=orgs=>Array.isArray(orgs)?orgs:[orgs]
export function vehicleReserved(orgs,id){
  return !!id&&logisticsOrgs(orgs).some(org=>org?.routes?.some(r=>r.vehicle===id))
}
export function freightOn(orgs,id){
  return !!id&&id!=='hand'&&logisticsOrgs(orgs).some(org=>org?.loads?.host?.vehicle===id||org?.loads?.guest?.vehicle===id)
}
export function freightQuantity(orgs,id){
  if(!id||id==='hand')return 0
  for(const org of logisticsOrgs(orgs)){
    const load=org?.loads?.host?.vehicle===id?org.loads.host:org?.loads?.guest?.vehicle===id?org.loads.guest:null
    if(load)return load.amount
  }
  return 0
}
function staff(org,id,job){
  return org.staff?.find(w=>w.job===job&&w.site===id&&w.paid)?.skill||0
}
function towCapacity(org,id,ctx,key){
  if(key==='hand')return 10+(org.sites[id].equipment?.cart||0)*10
  if(ships.has(key))return VESSELS[key].capacity
  return (PANNIERS[key]||0)+(org.sites[id].equipment?.trailer||0)*8
}
function permitted(ctx,id,role){
  return land.has(id)?canDrive(ctx.garage,id,role):
    ships.has(id)&&ctx.wallet?.ships?.includes(id)&&canPilot(ctx.wallet,id,role)
}
function unavailable(orgs,ctx,id,role,route=null){
  if(!permitted(ctx,id,role))return 'Транспорт не куплен или нет доступа.'
  if(ctx.wallet?.route?.vessel===id)return 'Судно уже на торговом маршруте.'
  if(orgs.some(o=>o?.routes?.some(r=>r.vehicle===id&&r!==route)))return 'Транспорт уже на линии.'
  if(freightOn(orgs,id))return 'Сначала выгрузите ручную партию.'
  if(ships.has(id)&&ctx.wallet?.vessel===id)return 'У причала выберите другое судно (можно бесплатную лодку).'
  if(ctx.position?.ride===id||ctx.peer?.ride===id)return 'Сначала оба игрока должны выйти из транспорта.'
  return ''
}

export function fleetOptions(org,ctx={}){
  const role=actor(ctx.role), rows=[],orgs=sitesFor(org,ctx)
  for(const id of vehicleIds){
    if(land.has(id)?!ctx.garage?.fleet?.[id]?.hub:!ctx.wallet?.ships?.includes(id))continue
    const model=LAND_CATALOG[id]||VESSELS[id]
    const reason=unavailable(orgs,ctx,id,role)
    rows.push({id,name:model.name,capacity:model.capacity||PANNIERS[id],
      speed:metrics(id,ctx.garage?.fleet?.[id]).speed,sea:ships.has(id),busy:!!reason,reason})
  }
  return rows
}

function present(ctx,id,vehicle){
  if(vehicle==='hand')return true
  const p=SITES[id]
  if(ships.has(vehicle)){
    const b=ctx.boat
    // Docks put the actor on land and the hull 25–36 m from the warehouse.
    return (p.type==='port'||p.region==='island')&&vehicle===ctx.wallet?.vessel&&b&&
      Math.hypot(p.x-b.x,p.z-b.z)<=46&&Math.abs(b.speed??0)<4
  }
  const v=vehicleSpot(ctx.garage,vehicle,ctx.position,ctx.peer)
  return !!v&&Math.hypot(p.x-v.x,p.z-v.z)<=16
}
export function loadOptions(org,id,ctx={}){
  if(!site(org,id))return []
  const orgs=sitesFor(org,ctx)
  const options=[{id:'hand',name:org.sites[id].equipment?.cart?'Тележка':'В руках',capacity:towCapacity(org,id,ctx,'hand')}]
  for(const key of vehicleIds){
    if(!permitted(ctx,key,actor(ctx.role))||vehicleReserved(orgs,key)||freightOn(orgs,key)||
      ctx.wallet?.route?.vessel===key||!present(ctx,id,key))continue
    const n=towCapacity(org,id,ctx,key)-(ships.has(key)?total(ctx.wallet?.containers?.cargo):0)
    if(n>0)options.push({id:key,name:(LAND_CATALOG[key]||VESSELS[key]).name,capacity:n})
  }
  return options
}

function manifest(s,amount){
  const counter=amount>0?'received':'dispatched'
  s[counter]=Math.min(LIMIT,(s[counter]||0)+Math.abs(amount))
}
function remove(s,good,n){
  s.stock[good]-=n
  if(!s.stock[good])delete s.stock[good]
  manifest(s,-n)
}
function add(s,good,n){
  s.stock[good]=(s.stock[good]||0)+n
  manifest(s,n)
}
function manual(org,op,args,ctx){
  const [id,good,amount,vehicle='hand']=args,role=actor(ctx.role),s=site(org,id)
  if(!s||!here(ctx,id))return no('Подойдите к зоне погрузки своего предприятия.')
  if(op==='unload'){
    const load=org.loads?.[role]
    if(!load)return no('У вас нет груза.')
    if(!present(ctx,id,load.vehicle))return no('Подведите загруженный транспорт к месту разгрузки.')
    if(freeStorage(org,id)<load.amount)return no('Нет места под всю партию. Груз остаётся у вас.')
    add(s,load.good,load.amount)
    delete org.loads[role]
    return ok('Принято: '+GOODS[load.good].name+' × '+load.amount+'.')
  }
  if(!own(GOODS,good)||!units(amount)||(s.stock?.[good]||0)<amount)return no('На складе нет такой партии.')
  if(sitesFor(org,ctx).some(o=>o?.loads?.[role]))return no('Сначала выгрузите текущую партию.')
  const carrier=loadOptions(org,id,ctx).find(v=>v.id===vehicle)
  if(!carrier)return no('Нужен собственный свободный транспорт у зоны погрузки.')
  if(amount>carrier.capacity)return no('Свободное место: '+carrier.capacity+' шт.')
  remove(s,good,amount)
  ;(org.loads??={})[role]={from:id,good,amount,vehicle}
  return ok(carrier.name+' · '+GOODS[good].name+' × '+amount+'. Выгрузите на своём складе.')
}

// A branch ends at its loading apron, not inside its workshop. The road
// tree follows the marked jungle trail and the Roman grid; remove the shared
// suffix when two inland sites use the same path towards their home port.
const jungle=[[-369,24.7],[-332,19.7],[-298,15],[-262,10.8],[-216,4.7],[-190,0],[-181,0]]
const rome=[[217,0],[171,0]]
// Share the actual imperial roads down to their junction with Via Sacra.
// Every branch ends at the original Roman ocean wharf, keeping ship and
// road legs separate. The new Ostia exchange is freight, not a second hull.
const viaSacra=[[270,0],[263,0],...rome]
const capua=[...ROMAN_PATHS.capua.slice(1,-2),...viaSacra]
const branches={
  ostiaPort:[[212,100.8],[212,111],...ROMAN_PATHS.ostia.slice(0,-2),[263,0],...rome],
  ostiaShop:[[246.8,102.5],[246.8,111],...ROMAN_PATHS.ostia.slice(0,-2),[263,0],...rome],
  pompeiHotel:[[503,99.5],[503,105],...ROMAN_PATHS.pompei.slice(1,-2),...viaSacra],
  capuaWorks:[[517,-109.5],[517,-104],...capua],
  capuaFarm:[[555,-97.5],[553,-100],[553,-104],[541,-104],[517,-104],...capua],
  farm:[[-373,27.5],[-373,25.2],...jungle],
  factory:[[-359,53.5],[-358,39.5],[-355,34],...jungle],
  shop:[[-406,17.5],[-403,25],[-403,29.3],[-396,28.2],[-373,25.2],...jungle],
  port:[[-181,2.7],[-181,0]],
  orchard:[[-331,34.4],[-334,31],[-341,32],[-355,34],...jungle],
  romePort:[[171,6.1],[171,0]],
  romeShop:[[216,8.5],...rome],
  warehouse:[[201,24.5],[206,24.5],[206,16.7],[210,16.7],[210,4],...rome],
  bakery:[[302,-69.5],[300,-64],[300,-57],[295,-57],[295,-43],[266,-43],[266,-10],[263,-5],[263,0],...rome],
  cafe:[[-82,95.5],[-65,94],[-64,60],[-68,9]]
}
const corridors=new Map()
const top=points=>points[points.length-1]
function path(from,to){
  const key=from+'>'+to,found=corridors.get(key)
  if(found)return found
  const a=SITES[from],b=SITES[to],sea=a.region!==b.region
  const start=(branches[from]||[[a.x,a.z]]).slice(),end=(branches[to]||[[b.x,b.z]]).slice()
  if(!sea){
    while(start.length>1&&end.length>1&&String(start[start.length-2])===String(end[end.length-2])){
      start.pop();end.pop()
    }
    if(String(top(start))===String(top(end)))end.pop()
  }
  const points=[...start,...end.reverse()],legs=[]
  let water=0,onLand=0
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
    const distance=Math.hypot(dx,dz),ship=sea&&i===start.length
    if(ship)water+=distance
    else onLand+=distance
    legs.push({x,z,dx,dz,distance,ship})
  }
  const result={legs,sea,water,onLand}
  corridors.set(key,result)
  return result
}
// Route dots interpolate the actual corridor (including terminal drayage),
// rather than drawing a ship driving through the interior of a continent.
export function routeWaypoints(from,to){
  if(!own(SITES,from)||!own(SITES,to)||from===to)return []
  const {legs}=path(from,to)
  return legs.length?[[legs[0].x,legs[0].z],...legs.map(l=>[l.x+l.dx,l.z+l.dz])]:[]
}
export function routePosition(route){
  if(!route||route.phase==='waiting'||!route.duration||!own(SITES,route.from)||!own(SITES,route.to))return null
  const {legs,sea,water,onLand}=path(route.from,route.to)
  const speed=route.speed||VESSELS[route.vehicle]?.speed||13,roadSpeed=sea?13:speed
  const ratio=route.remaining/route.duration
  let t=(water/speed+onLand/roadSpeed)*Math.max(0,Math.min(1,route.phase==='return'?ratio:1-ratio))
  for(let i=0;i<legs.length;i++){
    const {x,z,dx,dz,distance,ship}=legs[i],duration=distance/(ship?speed:roadSpeed)
    if(duration>=t||i===legs.length-1){
      const f=duration?Math.min(1,t/duration):1
      return {x:x+dx*f,z:z+dz*f,
        vehicle:route.vehicle,good:route.good,cargo:route.cargo,from:route.from,to:route.to}
    }
    t-=duration
  }
  return null
}
export function routeSlots(org){
  let slots=3
  for(const id in org.sites){
    if(SITES[id]?.type==='port'||SITES[id]?.type==='warehouse')slots+=org.sites[id].level
    if(staff(org,id,'manager'))slots++
  }
  return Math.min(maxRoutes,slots)
}
function candidates(org,from,job,active){
  return (org.staff||[]).filter(w=>w.site===from&&w.job===job&&
    !(org.routes||[]).some(r=>r!==active&&r.driver===w.id))
}
// 'amount' is a fixed batch. Waiting for the complete batch prevents costly
// one-fruit deliveries and lets the owner choose actual break-even quantities.
export function routeQuote(org,from,to,vehicle,ctx={},active=null){
  if(!site(org,from)||!site(org,to)||from===to)return no('Нужны два разных предприятия.')
  const {sea,water,onLand}=path(from,to),job=sea?'sailor':'driver'
  if(sea?!ships.has(vehicle):!land.has(vehicle))return {...no(sea?'Для этого маршрута нужно судно.':'Нужен наземный транспорт.'),job}
  const roster=candidates(org,from,job,active)
  const worker=active?roster.find(w=>w.id===active.driver):roster.find(w=>w.paid)||roster[0]
  const speed=metrics(vehicle,ctx.garage?.fleet?.[vehicle]).speed
  const skill=(worker?.skill||1)-1,manager=staff(org,from,'manager')
  const handling=staff(org,from,'warehouse')+staff(org,to,'warehouse')+(org.sites[from].equipment?.tractor||0)
  const factor=sea&&Number.isFinite(ctx.seaFactor)?Math.min(1,Math.max(.8,ctx.seaFactor)):1
  const movement=water/(speed*factor)+onLand/(sea?13:speed)
  const duration=Math.max(2,Math.ceil(movement+Math.max(1,(sea?7:5)-handling-skill)))
  const fee=Math.max(1,Math.ceil((sea?VESSELS[vehicle].upkeep+water/115:0)+onLand/95+1-skill-manager))
  const volume=towCapacity(org,from,ctx,vehicle)
  const batch=Math.min(volume,capacity(org,from),capacity(org,to))
  const q={capacity:volume,maxBatch:batch,fee,duration,job,driver:worker?.id,speed}
  const conflict=unavailable(sitesFor(org,ctx),ctx,vehicle,active?.author||actor(ctx.role),active)
  if(conflict)return {...q,...no(conflict)}
  if(!worker)return {...q,...no('В точке отправления нужен свободный '+(sea?'моряк.':'водитель.'))}
  if(!active&&org.routes?.length>=routeSlots(org))return {...q,...no('Лимит линий: откройте склад, порт или наймите управляющего.')}
  return {...q,...ok('Рейс: '+duration+' с в одну сторону · '+fee+' ден. за круг.'+(factor<.98?' Шторм: судно сбавляет ход.':''))}
}

function plan(org,op,args,ctx){
  if(op==='route'){
    const [from,to,good,vehicle,amount,interval=15]=args
    const q=routeQuote(org,from,to,vehicle,ctx)
    if(!q.ok)return no(q.message)
    if(!own(GOODS,good)||!valid(amount,q.maxBatch))return no('Партия от 1 до '+q.maxBatch+' шт.')
    if(!Number.isInteger(interval)||interval<5||interval>600)return no('Интервал между рейсами: 5–600 с.')
    const id=(org.routeSeq||0)+1
    if(!valid(id))return no('Лимит номеров маршрутов.')
    org.routeSeq=id
    ;(org.routes??=[]).push({id,from,to,good,vehicle,amount,interval,driver:q.driver,author:actor(ctx.role),
      phase:'waiting',remaining:0,duration:q.duration,speed:q.speed,cargo:0,fee:q.fee,trips:0,
      paused:false,stopping:false,status:'Ожидание погрузки'})
    return ok('Линия открыта. '+q.message)
  }
  const r=org.routes?.find(r=>r.id===args[0])
  if(!r||r.stopping)return no('Этот маршрут уже закрыт или заканчивает рейс.')
  if(op==='toggleRoute'){
    r.paused=!r.paused
    return ok(r.paused?'Новые рейсы приостановлены.':'Маршрут возобновлён.')
  }
  if(r.phase==='waiting')org.routes.splice(org.routes.indexOf(r),1)
  else r.stopping=true
  return ok(r.stopping?'Экипаж завершит текущий рейс.':'Маршрут закрыт.')
}
export function applyFreight(org,op,args,ctx){
  if(op==='load'||op==='unload')return manual(org,op,args,ctx)
  if(op==='route'||op==='stopRoute'||op==='toggleRoute')return plan(org,op,args,ctx)
  return no('Неизвестная операция компании.')
}

function dispatch(org,r,ctx){
  if(r.paused)return 'На паузе'
  const source=org.sites[r.from],stock=source.stock[r.good]||0
  if(stock<r.amount)return 'Ждём товар: '+stock+' / '+r.amount
  if(freeStorage(org,r.to)<r.amount)return 'Разгрузка: освободите место'
  const q=routeQuote(org,r.from,r.to,r.vehicle,ctx,r)
  if(!q.ok)return q.message
  if(q.maxBatch<r.amount)return 'Не хватает места в транспорте'
  if(!org.staff.find(w=>w.id===r.driver)?.paid)return 'Нужны деньги на зарплату'
  if(!ctx.post(-q.fee,'transport',SITES[r.from].name+' → '+SITES[r.to].name+' · '+GOODS[r.good].name+' × '+r.amount,r.from))
    return 'На рейс нужно '+q.fee+' ден.'
  // Escrow: cargo is not in the source anymore and counts against freeStorage
  // at destination. A stop request only takes effect after a safe return.
  remove(source,r.good,r.amount)
  r.phase='transit';r.remaining=r.duration=q.duration;r.speed=q.speed;r.fee=q.fee;r.cargo=r.amount
  return 'В пути'
}
export function stepFreight(org,dt,ctx){
  if(!org.routes?.length)return
  for(let i=0;i<org.routes.length;++i){
    const r=org.routes[i]
    r.remaining=Math.max(0,r.remaining-dt)
    if(r.remaining>0)continue
    if(r.phase==='waiting'){
      if(r.stopping){org.routes.splice(i--,1);continue}
      r.status=dispatch(org,r,ctx)
    }else if(r.phase==='transit'){
      const dest=org.sites[r.to]
      // A malformed/legacy save may be overbooked. Retain the consignment
      // until the receiver can take the entire batch; never discard overflow.
      const inbound=org.routes.reduce((sum,v)=>sum+(v.to===r.to?v.cargo:0),0)
      if(total(dest.stock)+total(dest.shelf)+(dest.job?.qty||0)+inbound>capacity(org,r.to)){
        r.status='Освободите место на складе';continue
      }
      add(dest,r.good,r.cargo)
      r.trips=Math.min(LIMIT,r.trips+1);r.cargo=0
      r.phase='return';r.remaining=r.duration;r.status='Возвращение'
      org.completedTrips=Math.min(LIMIT,(org.completedTrips||0)+1)
    }else if(r.stopping)org.routes.splice(i--,1)
    else {r.phase='waiting';r.remaining=r.interval;r.status=r.paused?'На паузе':'По расписанию'}
  }
}

export function cleanFreight(org,raw){
  const seq=valid(raw?.routeSeq)?raw.routeSeq:0,used=new Set(),drivers=new Set(),ids=new Set()
  const routes=[]
  for(const r of Array.isArray(raw?.routes)?raw.routes.slice(0,maxRoutes):[]){
    if(!r||!valid(r.id)||ids.has(r.id)||!valid(r.driver)||drivers.has(r.driver)||!site(org,r.from)||!site(org,r.to)||
      r.from===r.to||!own(GOODS,r.good)||used.has(r.vehicle))continue
    const sea=SITES[r.from].region!==SITES[r.to].region
    if(sea?!ships.has(r.vehicle):!land.has(r.vehicle))continue
    if(!valid(r.amount,towCapacity(org,r.from,null,r.vehicle)))continue
    if(!org.staff.some(w=>w.id===r.driver&&w.site===r.from&&w.job===(sea?'sailor':'driver')))continue
    const phase=r.phase==='transit'||r.phase==='return'?r.phase:'waiting'
    if(phase==='transit'&&r.cargo!==r.amount)continue
    const duration=valid(r.duration,3600)?r.duration:60, interval=valid(r.interval,600)&&r.interval>=5?r.interval:15
    routes.push({id:r.id,from:r.from,to:r.to,good:r.good,vehicle:r.vehicle,amount:r.amount,interval,
      driver:r.driver,author:actor(r.author),phase,remaining:ticks(r.remaining,phase==='waiting'?interval:duration),
      duration,speed:ticks(r.speed,32)||metrics(r.vehicle).speed,cargo:phase==='transit'?r.amount:0,
      fee:valid(r.fee,1000)?r.fee:1,trips:valid(r.trips)?r.trips:0,
      paused:r.paused===true,stopping:r.stopping===true,
      status:typeof r.status==='string'&&/^[\p{L}\p{N}\s.,:!·()…/–-]{0,100}$/u.test(r.status)?r.status:'По расписанию'})
    ids.add(r.id);used.add(r.vehicle);drivers.add(r.driver)
  }
  const loads={}
  for(const who of ['host','guest']){
    const l=raw?.loads?.[who]
    if(!l||!site(org,l.from)||!own(GOODS,l.good)||!valid(l.amount,maxFreight)||
      (l.vehicle!=='hand'&&(!vehicleIds.includes(l.vehicle)||used.has(l.vehicle)))||
      l.amount>towCapacity(org,l.from,null,l.vehicle))continue
    loads[who]={from:l.from,good:l.good,amount:l.amount,vehicle:l.vehicle}
    if(l.vehicle!=='hand')used.add(l.vehicle)
  }
  for(const [id,s] of Object.entries(org.sites)){
    for(const key of ['received','dispatched']){
      const n=raw?.sites?.[id]?.[key]
      if(valid(n))s[key]=n
    }
  }
  org.routes=routes;org.loads=loads;org.routeSeq=Math.max(seq,...ids)
  org.completedTrips=valid(raw?.completedTrips)?raw.completedTrips:0
}
