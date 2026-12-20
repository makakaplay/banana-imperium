// Banana Tycoon • farm, workforce and dispatch. All mutators run on the
// authoritative ledger. No scene dependencies, timers or wall clocks.
import {CROPS,SITES,RECIPES,TOURISM,atSite,freeStorage,shelfCapacity,total} from './tycoon-catalog.js'
import {applyFreight,cleanFreight,stepFreight} from './tycoon-freight.js'
export {vehicleReserved,freightOn,freightQuantity,routeQuote,routePosition,routeSlots,fleetOptions,loadOptions} from './tycoon-freight.js'

export const PAY_PERIOD=60
export const MAX_STAFF=24
const LIMIT=1_000_000_000
const valid=(v,max=LIMIT)=>Number.isInteger(v)&&v>0&&v<=max
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
const site=(org,id)=>has(SITES,id)&&org?.sites?.[id]
const member=(org,id,type)=>site(org,id)&&SITES[id].type===type
const ok=message=>({ok:true,message}), no=message=>({ok:false,message})
const names=['Ливий','Майя','Август','Кира','Тиберий','Леа','Тит','Луна','Иво','Флора','Вито','Ника',
  'Мира','Марко','Лаура','Рауль','Роза','Паоло','Ада','Феликс','Лилия','Дориан','Оливия','Нерей']
const nameFor=id=>names[(id-1)%names.length]+(id>names.length?' '+Math.ceil(id/names.length):'')
const records=rows=>Object.freeze(Object.fromEntries(rows.map(([id,item])=>[id,Object.freeze({id,...item})])))
export const JOBS=records([
  ['farmer','Фермер',32,3,'Поливает посадки и повторно сеет выбранную культуру.'],
  ['picker','Сборщик',34,3,'Собирает спелые плоды, пока есть место на складе.'],
  ['seller','Продавец',46,4,'Переносит товары на полки открытой лавки.'],
  ['cashier','Кассир',48,4,'Обслуживает покупателей, пока вы в пути.'],
  ['warehouse','Кладовщик',40,3,'Ускоряет погрузку и разгрузку на всех линиях этого склада.'],
  ['driver','Водитель',42,3,'Ведёт одну наземную линию от своего предприятия.'],
  ['sailor','Моряк',56,5,'Ведёт один морской рейс с доставкой от склада до склада.'],
  ['producer','Технолог',52,5,'Повторяет производственный цикл при наличии сырья.'],
  ['manager','Управляющий',72,6,'Открывает ещё одну линию и снижает расходы на перевозки.']
].map(([id,name,hire,wage,description])=>[id,{name,hire,wage,description}]))
export const EQUIPMENT=records([
  ['tools','Инструмент садовника',38,'farm','Рост быстрее на 8% за ступень.'],
  ['cart','Ручная тележка',52,'farm','Ещё 10 ед. для личной перевозки от фермы.'],
  ['irrigation','Капельный полив',76,'farm','Автополив. На второй ступени рост быстрее ещё на 10%.'],
  ['tractor','Малый трактор',170,'farm','Готовит землю под посев, ускоряет рост на 12% и погрузку.'],
  ['trailer','Прицеп',95,'farm','Добавляет 8 мест в наземном транспорте с этой фермы.'],
  ['sorter','Сортировочная линия',120,'factory','Снижает стоимость партии на 1 ден. за ступень, минимум 1 ден.'],
  ['packing','Станция упаковки',168,'factory','Увеличивает скорость выпуска на 15% за ступень.']
].map(([id,name,price,type,description])=>[id,{name,price,type,description}]))

const jobsByType={farm:['farmer','picker'],factory:['producer'],shop:['seller','cashier']}
export function jobsFor(id){
  if(!has(SITES,id))return []
  const s=SITES[id]
  return [...(jobsByType[s.type]||[]),'warehouse',...(s.region==='island'?[]:['driver']),'sailor','manager']
}
const wage=(key,skill)=>JOBS[key].wage+skill-1
export const trainingPrice=w=>w?.skill>=1&&w.skill<3&&has(JOBS,w.job)?Math.ceil(JOBS[w.job].hire*0.75*w.skill):0
export function staffing(org,id,job){
  let skill=0
  if(org.staff)for(const w of org.staff)if(w.site===id&&w.job===job&&w.paid)skill=Math.max(skill,w.skill)
  return skill
}
function vacancy(org,id,key,skip=0){
  if(!site(org,id)||!jobsFor(id).includes(key))return false
  if(key==='driver'||key==='sailor')return true
  return !org.staff?.some(w=>w.job===key&&w.site===id&&w.id!==skip)
}
function manage(org,op,args,ctx){
  const [id,key]=args
  if(op==='hire'){
    if((org.staff?.length||0)>=MAX_STAFF)return no('В штате уже '+MAX_STAFF+' человека.')
    if(!vacancy(org,id,key))return no('Для этой профессии нет свободного места на предприятии.')
    const job=JOBS[key],n=(org.workerSeq||0)+1,name=nameFor(n)
    if(!valid(n))return no('Лимит номеров сотрудников.')
    if(org.cash<job.hire+job.wage)return no('Найм и первая минута: '+(job.hire+job.wage)+' ден.')
    // Both postings share the preflight balance check; no later network
    // callbacks or asynchronous work can split this transaction.
    if(!ctx.post(-job.hire,'hire','Найм · '+name+' · '+job.name,id))return no('Недостаточно капитала для найма.')
    ctx.post(-job.wage,'wages','Первая смена · '+name,id)
    org.workerSeq=n
    ;(org.staff??=[]).push({id:n,name,site:id,job:key,skill:1,wage:job.wage,paid:true,shift:PAY_PERIOD})
    return ok(name+' · '+job.name+' · −'+(job.hire+job.wage)+' ден.')
  }
  const w=org.staff?.find(a=>a.id===id)
  if(!w)return no('Сотрудник не найден.')
  if(op==='train'){
    const cost=trainingPrice(w)
    if(!cost)return no('Высшая квалификация уже получена.')
    if(!ctx.post(-cost,'training','Обучение · '+w.name,w.site))return no('На обучение нужно '+cost+' ден.')
    ++w.skill;w.wage=wage(w.job,w.skill)
    return ok(w.name+' · квалификация '+w.skill+' · ставка '+w.wage+' ден./мин.')
  }
  if(org.routes?.some(r=>r.driver===w.id))return no('Сначала завершите закреплённый маршрут.')
  if(op==='fire'){
    org.staff.splice(org.staff.indexOf(w),1)
    return ok(w.name+' завершает работу.')
  }
  if(w.site===key||!vacancy(org,key,w.job,w.id))return no('В этом месте нет подходящей вакансии.')
  w.site=key
  return ok(w.name+' · '+SITES[key].name)
}

// A shift is a minute of simulated time, not a per-render-frame fee. An
// idle site does not keep buying shifts after closing or running out of work.
function demand(org,w){
  const s=org.sites[w.site]
  if(!s)return false
  if(w.job==='farmer'||w.job==='picker'){
    const room=freeStorage(org,w.site)
    if(!room)return false
    return !!s.plots?.some(p=>{
      if(!p?.crop)return w.job==='farmer'&&p?.auto&&p.next&&org.cash>=w.wage+CROPS[p.next].seed
      if(plotYield(org,w.site,p.crop)>room)return false
      const ripe=p.elapsed>=CROPS[p.crop].time
      return w.job==='farmer'?!ripe:ripe
    })
  }
  if(w.job==='seller'){
    if(!s.open||total(s.shelf)>=shelfCapacity(s))return false
    const recipe=TOURISM[s.offer]?.inputs
    return recipe?Object.keys(recipe).some(g=>s.stock[g]&&(s.shelf[g]||0)<recipe[g]*s.level):total(s.stock)>0
  }
  if(w.job==='cashier')return s.open&&!!s.customer
  if(w.job==='producer'){
    const recipe=RECIPES[s.auto]
    return !!recipe&&(!!s.job||Object.entries(recipe.inputs).every(([k,n])=>s.stock[k]>=n))
  }
  if(w.job==='manager'&&s.open&&total(s.shelf)>0)return true
  return !!org.routes?.some(r=>(r.from===w.site||r.to===w.site)&&
    (w.job==='manager'||w.job==='warehouse'||r.driver===w.id)&&
    (r.phase!=='waiting'||!r.paused&&org.sites[r.from].stock[r.good]>=r.amount&&freeStorage(org,r.to)>=r.amount))
}
function payroll(org,dt,ctx){
  for(const w of org.staff||[]){
    if(w.shift>0)w.shift=Math.max(0,w.shift-dt)
    if(w.shift>0)continue
    w.paid=false
    if(org.cash<w.wage||!demand(org,w))continue
    if(ctx.post(-w.wage,'wages',w.name+' · '+JOBS[w.job].name+' · 1 мин.',w.site)){
      w.paid=true;w.shift=PAY_PERIOD
    }
  }
}

export const plotCount=(org,id)=>member(org,id,'farm')?Math.min(6,(org.sites[id].level||1)*2):0
export function equipmentPrice(org,id,key){
  if(!has(EQUIPMENT,key)||!member(org,id,EQUIPMENT[key].type))return 0
  const level=org.sites[id].equipment?.[key]||0
  return level<2?EQUIPMENT[key].price*(1+level):0
}
export function fertilityPrice(org,id){
  const level=org.sites[id]?.fertility||0
  return member(org,id,'farm')&&level<3?64*(1+level):0
}
function equipment(org,op,[id,key],ctx){
  if(op==='fertilize'){
    const price=fertilityPrice(org,id)
    if(!price)return no('Нужна своя ферма с плодородием ниже III.')
    if(!ctx.post(-price,'equipment','Плодородие земли',id))return no('На улучшение почвы нужно '+price+' ден.')
    const s=org.sites[id];s.fertility=(s.fertility||0)+1
    return ok('Плодородие '+s.fertility+' · урожайность увеличена.')
  }
  const price=equipmentPrice(org,id,key)
  if(!price)return no('Оборудование не подходит или уже улучшено.')
  if(!ctx.post(-price,'equipment',EQUIPMENT[key].name,id))return no('Не хватает капитала: нужно '+price+' ден.')
  const s=org.sites[id],gear=(s.equipment??={})
  gear[key]=(gear[key]||0)+1
  if(key==='tractor'){
    const plots=(s.plots??=[])
    for(let i=0;i<plotCount(org,id);i++)(plots[i]??=emptyPlot()).prepared=true
  }
  if(key==='irrigation')for(const p of s.plots||[])if(p?.crop)p.watered=true
  return ok(EQUIPMENT[key].name+' · уровень '+gear[key])
}

function emptyPlot(prepared=false){
  return {crop:'',elapsed:0,prepared,watered:false,auto:false,next:''}
}
export function plotYield(org,id,crop){
  if(!has(CROPS,crop)||!member(org,id,'farm'))return 0
  const s=org.sites[id],base=CROPS[crop].yield
  const increase=(s.fertility||0)*0.15+Math.max(0,staffing(org,id,'picker')-1)*0.075
  return base+Math.round(base*increase)
}
export function growthRate(org,id){
  const eq=org.sites[id]?.equipment||{}
  return 1+(eq.tools||0)*0.08+(eq.tractor||0)*0.12+(eq.irrigation===2?0.10:0)+
    Math.max(0,staffing(org,id,'farmer')-1)*0.1
}
function sow(org,id,p,crop,ctx){
  const c=CROPS[crop]
  if(org.cash<c.seed||!ctx.post(-c.seed,'farm','Саженцы · '+c.name,id))return false
  p.crop=crop;p.next='';p.elapsed=0;p.prepared=true
  p.watered=!!(org.sites[id].equipment?.irrigation||staffing(org,id,'farmer'))
  return true
}
function collect(org,id,p,ctx){
  const s=org.sites[id],key=p.crop,qty=plotYield(org,id,key)
  if(freeStorage(org,id)<qty)return 0
  s.stock[key]=(s.stock[key]||0)+qty
  s.received=Math.min(LIMIT,(s.received||0)+qty)
  org.harvested=Math.min(LIMIT,(org.harvested||0)+qty)
  const repeat=p.auto
  Object.assign(p,emptyPlot(!!s.equipment?.tractor))
  if(repeat){
    p.auto=true;p.next=key
    if(staffing(org,id,'farmer'))sow(org,id,p,key,ctx)
  }
  return qty
}

function cultivate(org,op,[id,i,key],ctx){
  if(!Number.isInteger(i)||i<0||i>=plotCount(org,id))return no('Выберите грядку на своей ферме.')
  if(op!=='autoFarm'&&!(ctx.near?ctx.near(id):atSite(ctx.position,id)))return no('Для ручной работы подойдите к ферме.')
  const s=org.sites[id],p=s.plots?.[i]||emptyPlot(!!s.equipment?.tractor)
  if(op==='autoFarm'){
    if(!p.crop&&!p.next)return no('Сначала выберите культуру и посадите её.')
    p.auto=!p.auto
    if(!p.auto)p.next=''
    return ok(p.auto?'Повторная посадка включена: нужен фермер. Сборщик снимает урожай.':'Повторная посадка выключена.')
  }
  if(op==='prepare'||op==='plant'){
    if(p.crop||p.next)return no('Грядка занята. Соберите урожай или отмените повторную посадку.')
    if(op==='prepare'){
      if(p.prepared)return no('Почва уже подготовлена.')
      p.prepared=true
    }else{
      if(!p.prepared)return no('Сначала подготовьте почву.')
      if(!has(CROPS,key))return no('Неизвестная культура.')
      if(!sow(org,id,p,key,ctx))return no('Для посева нужно '+CROPS[key].seed+' ден.')
    }
    const plots=(s.plots??=[])
    while(plots.length<i)plots.push(emptyPlot(!!s.equipment?.tractor))
    plots[i]=p
    return ok(op==='prepare'?'Почва готова к посадке.':CROPS[key].name+' · '+(p.watered?'растут.':'осталось полить.'))
  }
  if(!p.crop)return no('На грядке пока нет растений.')
  if(op==='water'){
    if(p.watered)return no('Уже полито.')
    p.watered=true
    return ok('Грядка полита.')
  }
  const c=CROPS[p.crop]
  if(!p.watered||p.elapsed<c.time)return no('Сначала дождитесь созревания.')
  const qty=collect(org,id,p,ctx)
  return qty?ok(c.name+' · на фермерский склад +'+qty+' шт.'):no('Не хватает места на фермерском складе.')
}

function growth(org,id,dt,ctx){
  const s=org.sites[id]
  if(!s?.plots?.length)return
  const farmer=staffing(org,id,'farmer'),picker=staffing(org,id,'picker')
  const rate=growthRate(org,id)
  for(const p of s.plots){
    if(!p)continue
    if(!p.crop&&p.next&&p.auto&&farmer)sow(org,id,p,p.next,ctx)
    if(!p.crop)continue
    if(farmer||s.equipment?.irrigation||ctx.waterByRain?.(id))p.watered=true
    if(!p.watered)continue
    const c=CROPS[p.crop]
    p.elapsed=Math.min(c.time,Math.round((p.elapsed+dt*rate)*1000)/1000)
    if(p.elapsed>=c.time&&picker)collect(org,id,p,ctx)
  }
}
const farms=Object.keys(SITES).filter(k=>SITES[k].type==='farm')
export function stepLogistics(org,dt,ctx){
  if(!Number.isFinite(dt)||dt<=0)return
  // Core normally calls once per second. Split direct larger calls to preserve
  // event order over a long step and stop at the two-hour offline ceiling.
  for(let left=Math.min(7200,dt);left>0;left-=1){
    const sec=Math.min(1,left)
    payroll(org,sec,ctx)
    for(const id of farms)growth(org,id,sec,ctx)
    stepFreight(org,sec,ctx)
  }
}

const lengths={
  hire:2,fire:1,train:1,assign:2,equipment:2,fertilize:1,prepare:2,plant:3,water:2,harvest:2,autoFarm:2,
  load:4,unload:1,route:6,stopRoute:1,toggleRoute:1
}
export function applyLogistics(org,op,args,ctx){
  if(!has(lengths,op)||!Array.isArray(args)||
     (args.length!==lengths[op]&&!(op==='load'&&args.length===3)&&!(op==='route'&&args.length===5)))return no('Проверьте параметры операции.')
  switch(op){
    case 'hire':case 'fire':case 'train':case 'assign':return manage(org,op,args,ctx)
    case 'equipment':case 'fertilize':return equipment(org,op,args,ctx)
    case 'prepare':case 'plant':case 'water':case 'harvest':case 'autoFarm':return cultivate(org,op,args,ctx)
    default:return applyFreight(org,op,args,ctx)
  }
}

function cleanPlots(org,id,plots){
  if(!Array.isArray(plots))return []
  return Array.from(plots.slice(0,plotCount(org,id)),raw=>{
    const crop=has(CROPS,raw?.crop)?raw.crop:''
    const next=!crop&&raw?.auto===true&&has(CROPS,raw.next)?raw.next:''
    const p=emptyPlot(!!crop||raw?.prepared===true||!!org.sites[id].equipment?.tractor)
    p.crop=crop;p.next=next;p.auto=!!(crop||next)&&raw?.auto===true
    p.watered=!!crop&&raw?.watered===true
    if(p.watered&&Number.isFinite(raw.elapsed))p.elapsed=Math.min(CROPS[crop].time,Math.max(0,raw.elapsed))
    return p
  })
}
export function cleanLogistics(org,raw={}){
  const roster=Array.isArray(raw?.staff)?raw.staff.slice(0,MAX_STAFF):[]
  const seq=valid(raw?.workerSeq)?raw.workerSeq:0
  org.staff=[];org.workerSeq=seq
  for(const w of roster){
    if(!w||!valid(w.id)||org.staff.some(a=>a.id===w.id)||!vacancy(org,w.site,w.job))continue
    const skill=valid(w.skill,3)?w.skill:1
    const shift=Number.isFinite(w.shift)&&w.shift>0&&w.shift<=PAY_PERIOD?w.shift:0
    org.staff.push({id:w.id,name:nameFor(w.id),site:w.site,job:w.job,skill,wage:wage(w.job,skill),paid:shift>0,shift})
    org.workerSeq=Math.max(org.workerSeq,w.id)
  }
  org.harvested=valid(raw?.harvested)?raw.harvested:0
  for(const [id,s] of Object.entries(org.sites)){
    const old=raw?.sites?.[id]
    if(old?.equipment){
      const equipment={}
      for(const [key,e] of Object.entries(EQUIPMENT)){
        if(e.type===SITES[id].type&&valid(old.equipment[key],2))equipment[key]=old.equipment[key]
      }
      s.equipment=equipment
    }
    if(!farms.includes(id))continue
    if(valid(old?.fertility,3))s.fertility=old.fertility
    if(old?.plots)s.plots=cleanPlots(org,id,old.plots)
  }
  cleanFreight(org,raw)
  return org
}
