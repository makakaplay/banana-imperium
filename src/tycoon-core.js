// Banana Tycoon — host-side reducer. Save data contains no user callbacks,
// prices supplied by clients, factories keyed by player names, or wall timers.
import { BALANCE } from './economy-config.js'
import { SITES, GOODS, RECIPES, ORDERS, LOGOS, LEASE_SECONDS, SUPPLIES, TOURISM, offerAt,
  rentCost, atSite, capacity, freeStorage, upgradeCost, shelfCapacity, total } from './tycoon-catalog.js'
import { cleanLogistics, applyLogistics, stepLogistics, staffing } from './tycoon-logistics.js'

const SCOPES=['shared','host','guest']
const ROLES=['host','guest']
const MAX=BALANCE.maxBalance
const has=(dict,key)=>typeof key==='string'&&Object.hasOwn(dict,key)
const int=(x,min=0,max=MAX)=>Number.isSafeInteger(x)&&x>=min&&x<=max
const natural=(x,max=MAX)=>int(x,0,max)?x:0
const quantity=(x)=>int(x,1,1000)
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
const ok=message=>({ok:true,message})
const fail=message=>({ok:false,message})
const unknown=()=>fail('Проверь действие и количество.')
const tooFar=()=>fail('Подойди к предприятию, чтобы сделать это вручную.')
const poor=()=>fail('Недостаточно денариев в компании.')
const full=()=>fail('Мало свободного места на складе.')
const nameOf=s=>{
  if(typeof s!=='string'||s.length>60)return ''
  const n=s.normalize('NFC').trim().replace(/ +/g,' ')
  return /^[\p{L}\p{N}][\p{L}\p{N}\p{M} .’'\-]{0,24}$/u.test(n)?n:''
}
const goodColor=s=>typeof s==='string'&&/^#[a-fA-F0-9]{6}$/.test(s)
const add=(stock,id,n)=>{
  const left=(stock[id]||0)+n
  if(left)stock[id]=left
  else delete stock[id]
}

const CAPS=['property','equipment']
const finance=['wages','transport','production','farm','hire','training','rent','sales','contracts','wholesale']
const categories=[...CAPS,...finance,'capital','dividend']
const LIMIT_LOG=20
const statsTemplate=()=>Object.fromEntries(finance.map(k=>[k,0]))
function blankOrg(){
  return {
    created:false,time:0,cash:0,sites:{},staff:[],routes:[],loads:{host:{},guest:{}},
    name:'Банановая гильдия',logo:LOGOS[0],color:'#237967',
    level:1,rep:0,serial:0,ledger:[],income:0,expenses:0,assets:0,stats:statsTemplate(),
    contracts:{},deals:0,pressure:{},hints:true
  }
}
function blankSite(id){
  const site={level:1,stock:{},income:0,expenses:0,sold:0,received:0,dispatched:0}
  const type=SITES[id].type
  if(type==='farm')Object.assign(site,{plots:[],equipment:{}})
  if(type==='factory')Object.assign(site,{job:null,auto:'',produced:0,equipment:{}})
  if(type==='shop')Object.assign(site,{name:'',layout:0,open:false,rented:false,lease:0,
    shelf:{},prices:{},customer:null,next:5,visits:0,salesCount:0})
  return site
}

export function emptyTycoon(){
  const state={v:1,savedAt:0,ops:[],time:0,remainder:0,orgs:{}}
  for(const scope of SCOPES){
    const org=state.orgs[scope]=blankOrg()
    cleanLogistics(org,{})
  }
  return state
}
function cleanStock(stock,max,dict=GOODS){
  const result={}
  if(!stock||typeof stock!=='object')return result
  for(const k of Object.keys(stock)){
    if(!has(dict,k)||!int(stock[k],1,max))continue
    result[k]=stock[k]
    max-=stock[k]
  }
  return result
}
function cleanSite(org,id,item){
  const site=org.sites[id]=blankSite(id)
  if(int(item.level,1,3))site.level=item.level
  for(const k of ['income','expenses','sold'])site[k]=natural(item[k],Number.MAX_SAFE_INTEGER)
  const type=SITES[id].type
  if(type==='factory'){
    if(has(RECIPES,item.auto))site.auto=item.auto
    site.produced=natural(item.produced)
    const j=item.job
    if(has(RECIPES,j?.good)&&int(j.duration,1,60)&&int(j.remaining,1,j.duration)&&j.qty===RECIPES[j.good].qty){
      site.job={good:j.good,remaining:j.remaining,duration:j.duration,qty:j.qty}
    }
  }
  if(type==='shop'){
    site.name=nameOf(item.name)
    site.layout=natural(item.layout,2)
    site.rented=item.rented===true
    site.lease=site.rented?natural(item.lease,LEASE_SECONDS):0
    site.open=item.open===true&&(!site.rented||site.lease>0)
    site.shelf=cleanStock(item.shelf,shelfCapacity(site))
    for(const k of Object.keys(GOODS))if(validPrice(k,item.prices?.[k]))site.prices[k]=item.prices[k]
    site.next=natural(item.next,60)
    site.visits=natural(item.visits)
    site.salesCount=natural(item.salesCount)
    if(offerAt(id,item.offer)){
      site.offer=item.offer
      site.tariff=natural(item.tariff,500)
    }
    if(int(item.served,1))site.served=item.served
    if(Array.isArray(item.bookings)){
      const times=item.bookings.filter(t=>int(t,org.time+1,org.time+90)).slice(0,site.level)
      if(times.length)site.bookings=times
    }
    const c=item.customer
    if(site.open&&site.offer&&site.offer===c?.service&&int(c.left,1,20)&&int(c.price,1,500)){
      const service=TOURISM[site.offer]
      const good=Object.keys(service.inputs)[0]
      if(c.good===good&&(site.bookings?.length||0)<site.level&&
        Object.entries(service.inputs).every(([g,n])=>site.shelf[g]>=n)){
        site.customer={good,price:c.price,left:c.left,service:site.offer}
      }
    }else if(site.open&&!site.offer&&!c?.service&&has(GOODS,c?.good)&&site.shelf[c.good]&&validPrice(c.good,c.price)&&int(c.left,1,20)){
      site.customer={good:c.good,price:c.price,left:c.left}
    }
  }
  site.stock=cleanStock(item.stock,capacity(org,id)-total(site.shelf)-(site.job?.qty||0))
}

export function cleanTycoon(raw){
  const state=emptyTycoon()
  if(raw?.v!==1||!raw.orgs)return state
  state.savedAt=natural(raw.savedAt,8.64e15)
  if(Array.isArray(raw.ops))state.ops=[...new Set(raw.ops.slice(-64).filter(x=>typeof x==='string'&&/^[a-f0-9]{24}$/.test(x)))]
  state.time=natural(raw.time)
  if(Number.isFinite(raw.remainder)&&raw.remainder>0&&raw.remainder<1)state.remainder=raw.remainder
  for(const scope of SCOPES){
    const source=raw.orgs[scope]
    if(!source||typeof source!=='object')continue
    const org=state.orgs[scope]
    org.cash=natural(source.cash)
    org.created=source.created===true||org.cash>0
    org.hints=source.hints!==false
    org.time=natural(source.time,state.time)
    org.name=nameOf(source.name)||org.name
    if(LOGOS.includes(source.logo))org.logo=source.logo
    if(goodColor(source.color))org.color=source.color
    if(int(source.level,1,10))org.level=source.level
    org.rep=natural(source.rep,100)
    for(const k of ['serial','income','expenses','assets','deals'])org[k]=natural(source[k],Number.MAX_SAFE_INTEGER)
    for(const k of finance)org.stats[k]=natural(source.stats?.[k],Number.MAX_SAFE_INTEGER)
    if(Array.isArray(source.ledger)){
      for(const row of source.ledger.slice(0,LIMIT_LOG)){
        if(!row||!int(row.amount,-MAX,MAX)||!categories.includes(row.category)||typeof row.text!=='string')continue
        org.ledger.push({id:natural(row.id,org.serial),time:natural(row.time,org.time),amount:row.amount,
          category:row.category,text:row.text.replace(/[<>\u0000-\u001f]/g,'').slice(0,84),site:has(SITES,row.site)?row.site:''})
      }
    }
    for(const order of Object.values(ORDERS)){
      const c=source.contracts?.[order.id]
      if(c&&int(c.epoch,0,Math.floor(org.time/ORDER_PERIOD))&&int(c.deadline,0,org.time+order.seconds)&&
         ['accepted','declined','done','expired'].includes(c.status)){
        org.contracts[order.id]={epoch:c.epoch,status:c.status,deadline:c.deadline}
      }
    }
    for(const [key,value] of Object.entries(source.pressure||{})){
      const [region,id,...rest]=key.split(':')
      if(!rest.length&&['jungle','rome','island'].includes(region)&&has(GOODS,id)&&int(value,org.time-org.time%30+1,org.time+PRESSURE_LIMIT))org.pressure[key]=value
    }
    for(const [id,site] of Object.entries(source.sites||{})){
      if(!has(SITES,id)||!site||typeof site!=='object')continue
      cleanSite(org,id,site)
      org.created=true
    }
    cleanLogistics(org,source)
  }
  return state
}

// One journal for each company. Cash contributed/returned by its owners and
// fixed-asset purchases change the balance sheet, not operating profit.
function post(org,amount,category,text,site=''){
  if(!int(amount,-MAX,MAX)||!int(org.cash+amount)||!categories.includes(category))return false
  org.cash+=amount
  const branch=org.sites[site]
  if(CAPS.includes(category)){
    org.assets-=amount
  }else if(has(org.stats,category)){
    org.stats[category]+=Math.abs(amount)
    const key=amount<0?'expenses':'income'
    org[key]+=Math.abs(amount)
    if(branch)branch[key]+=Math.abs(amount)
  }
  org.ledger.unshift({id:++org.serial,time:org.time,amount,category,text:String(text).slice(0,84),site:has(SITES,site)?site:''})
  if(org.ledger.length>LIMIT_LOG)org.ledger.length=LIMIT_LOG
  return true
}
function context(state,org,ctx,orgs=Object.values(state.orgs)){
  return {...ctx,orgs,now:org.time,time:org.time,near:id=>atSite(ctx.position,id),
    post:(amount,category,text,site)=>post(org,amount,category,text,site)}
}

export function rankOf(org){
  const sites=Object.entries(org.sites)
  let shops=0,farms=0,factories=0,produced=0,sold=0,rome=false,jungle=false
  for(const [id,site] of sites){
    const def=SITES[id]
    if(def.type==='farm')farms++
    if(def.type==='shop'&&(site.open||site.salesCount))shops++
    if(def.type==='factory')factories++
    produced+=site.produced||0
    sold+=site.sold
    if(site.sold&&def.region==='jungle')jungle=true
    if(site.sold&&def.region==='rome')rome=true
  }
  let level=2 // A funded business can pursue the first two small supply orders.
  if(!org.created||(!org.cash&&!org.income&&!org.assets&&!org.expenses))level=1
  else if(farms)level=3
  if(shops||org.staff.length)level=Math.max(level,4)
  if(factories&&produced)level=Math.max(level,5)
  if(produced&&sold>=30&&org.deals)level=Math.max(level,6)
  if(shops>=2&&sold>=60)level=Math.max(level,7)
  if(produced>=100&&factories>=2&&org.staff.length>=3)level=Math.max(level,8)
  if(jungle&&rome&&sold>=150&&produced>=60&&org.routes.length)level=Math.max(level,9)
  if(jungle&&rome&&shops>=2&&factories>=2&&sold>=500&&produced>=250&&org.deals>=7&&org.routes.length>=2)level=10
  return Math.max(org.level||1,level)
}

// Supply is represented by a recovery deadline (4 s per item). This avoids
// touching every product every tick, caps saturation and makes quotes stable
// across save/load. Competitors have slow cycles, not a random price per click.
const PRESSURE_LIMIT=200
const PRESSURE_PER_UNIT=4
const DRINKS=new Set(['ice','grapeJuice','juice','milk','cooler','nectar','smoothie','hot','brew'])
const competition=[
  {name:'Дом Флавиев',region:'rome',phase:0},
  {name:'Зелёный мыс',region:'jungle',phase:2.1},
  {name:'Лазурный флот',region:'island',phase:4.2}
]
function priceInfo(org,id,good,extra=0,modifier){
  const site=SITES[id], item=GOODS[good], region=site.region
  const prepared=has(RECIPES,good), drink=DRINKS.has(good)
  const base=region==='jungle'?(prepared?.97:.80):region==='rome'?(prepared?1.32:1.13):drink?1.47:prepared?1.08:.93
  const competitor=competition.find(c=>c.region===region)
  const wave=Math.sin(org.time/155+competitor.phase+good.length)
  const rivalry=1+.042*wave
  const key=region+':'+good
  const remaining=Math.max(0,(org.pressure[key]||0)-org.time)
  const pressure=Math.min(1,(remaining+extra*PRESSURE_PER_UNIT)/PRESSURE_LIMIT)
  const living=Number.isFinite(modifier?.price)?Math.max(1,Math.min(1.22,modifier.price)):1
  const destination=site.city==='pompei'&&['flowers','honey','cloth','cheese','hamper','furnishing'].includes(good)?1.12:
    site.city==='ostia'&&(drink||['souvenir','jewel','pottery'].includes(good))?1.1:
    site.city==='capua'&&['wheat','olive','grape','flax'].includes(good)?.93:1
  const unit=item.price*base*rivalry*(1-.46*pressure)*living*destination
  const price=Math.max(1,Math.round(unit))
  const wholesale=Math.max(1,Math.round(unit*(site.type==='port'?.92:.78)))
  return {price,wholesale,pressure,competitor:competitor.name,wave,drink,prepared,destination}
}
export function marketQuote(org,id,good,modifier){
  if(!has(SITES,id)||!has(GOODS,good))return {price:0,wholesale:0,reason:'Выбери товар.'}
  const {price,wholesale,pressure,competitor,wave,drink,prepared,destination}=priceInfo(org,id,good,0,modifier)
  const reason=modifier?.reason||(pressure>.12?'Много поставок: цена восстанавливается после паузы.':
    destination>1?SITES[id].city==='pompei'?'Гостиницы Помпей готовятся к приёму гостей.':'У причалов туристы ищут напитки и сувениры.':
    destination<1?'На фермах Капуи много местного сырья.':
    wave<-.75?competitor+' увеличивает предложение.':
    SITES[id].region==='rome'&&prepared?'В Риме ценят готовую продукцию.':
    SITES[id].region==='island'&&drink?'Туристы выбирают напитки и мороженое.':
    SITES[id].type==='port'?'В порту выше оптовая цена.':
    SITES[id].region==='jungle'&&!prepared?'В джунглях много местного сырья.':'Спрос устойчивый.')
  return {price,wholesale,reason,competitor,pressure}
}
export function bulkPrice(org,id,good,qty,modifier){
  if(!quantity(qty)||!has(SITES,id)||!has(GOODS,good))return 0
  let bill=0
  for(let n=0;n<qty;n++)bill+=priceInfo(org,id,good,n,modifier).wholesale
  return bill
}
function sold(org,ctx,id,good,qty){
  const key=SITES[id].region+':'+good
  // Pressure is common to the active businesses at a trading post.
  for(const firm of ctx.orgs){
    if(!firm.created)continue
    firm.pressure[key]=Math.min(firm.time+PRESSURE_LIMIT,Math.max(firm.time,firm.pressure[key]||0)+qty*PRESSURE_PER_UNIT)
  }
  org.sites[id].sold+=qty
  org.sites[id].dispatched=Math.min(MAX,org.sites[id].dispatched+qty)
}
function validPrice(good,unit){return has(GOODS,good)&&int(unit,1,GOODS[good].price*3)}
function sell(org,site,[id,good,qty],ctx){
  if(!site||!has(GOODS,good)||!quantity(qty))return unknown()
  if((site.stock[good]||0)<qty)return fail('Нет такой партии на складе.')
  const pay=bulkPrice(org,id,good,qty,ctx.livingMarket?.(id,good))
  if(!ctx.post(pay,'wholesale','Опт · '+GOODS[good].name+' × '+qty,id))return fail('Казна заполнена.')
  add(site.stock,good,-qty)
  sold(org,ctx,id,good,qty)
  return ok('Оптовая продажа: +'+pay+' ден.')
}

const ORDER_PERIOD=900
export function contractOffers(org){
  const result=[],epoch=Math.floor(org.time/ORDER_PERIOD)
  for(const def of Object.values(ORDERS)){
    if(def.level>org.level)continue
    const saved=org.contracts[def.id]
    // A current offer can straddle two market periods. Never replace a
    // previously accepted order before its own deadline.
    const active=saved&&(saved.epoch===epoch||saved.status==='accepted'&&saved.deadline>org.time)?saved:null
    result.push({...def,id:def.id+'-'+(active?.epoch??epoch),key:def.id,
      status:active?.status??'available',deadline:active?.deadline??0})
  }
  return result
}
function contract(org,op,id,ctx){
  if(typeof id!=='string')return unknown()
  const offer=contractOffers(org).find(o=>o.id===id)
  if(!offer)return fail('Предложение уже изменилось.')
  const key=offer.key,epoch=Math.floor(org.time/ORDER_PERIOD)
  if(op!=='deliver'){
    if(offer.status!=='available')return fail('Решение по этому предложению уже принято.')
    org.contracts[key]={epoch,status:op==='accept'?'accepted':'declined',deadline:org.time+offer.seconds}
    return ok(op==='accept'?'Заказ принят: '+offer.name+'.':'Заказ передан конкуренту.')
  }
  if(offer.status!=='accepted'||offer.deadline<=org.time)return fail('Этот заказ уже закрыт или ещё не принят.')
  const site=org.sites[offer.site]
  if(!site)return fail('Нужен собственный пункт: '+SITES[offer.site].name+'.')
  if(!ctx.near(offer.site))return tooFar()
  for(const [good,qty] of Object.entries(offer.goods)){
    if((site.stock[good]||0)<qty)return fail('На складе нужны '+GOODS[good].name+' × '+qty+'.')
  }
  if(!ctx.post(offer.reward,'contracts','Заказ · '+offer.name,offer.site))return fail('Казна заполнена.')
  for(const [good,qty] of Object.entries(offer.goods)){
    add(site.stock,good,-qty)
    sold(org,ctx,offer.site,good,qty)
  }
  // A job accepted just before a market refresh counts in the delivery
  // period too; no second payout by accepting a new copy immediately.
  org.contracts[key].status='done'
  org.contracts[key].epoch=epoch
  org.rep=Math.min(100,org.rep+5);org.deals++
  return ok('Заказ выполнен: +'+offer.reward+' ден.')
}

// Invested raw ingredients leave the stock immediately. An in-progress job
// already reserves its entire output so the end of a run can never overflow.
export function batchInfo(org,id,good,automatic=false){
  const site=org.sites[id], r=RECIPES[good]
  if(!site||!has(RECIPES,good)||SITES[id]?.type!=='factory')return {ok:false,message:'Выбери цех и рецепт.'}
  const sorter=site.equipment?.sorter||0,packing=site.equipment?.packing||0
  const skill=automatic?staffing(org,id,'producer'):0
  const time=Math.max(3,Math.ceil(r.time/(1+.24*(site.level-1)+.15*packing+.14*Math.max(0,skill-1))))
  const cost=Math.max(1,r.cost-sorter-(site.level===3?1:0))
  const base={time,cost,qty:r.qty}
  const stop=message=>({...base,ok:false,message})
  if(site.job)return stop('Цех занят до конца партии.')
  if(automatic&&!skill)return stop('Нужен оплаченный работник производства.')
  for(const [item,qty] of Object.entries(r.inputs)){
    if((site.stock[item]||0)<qty)return stop('Не хватает сырья: '+GOODS[item].name+' × '+qty+'.')
  }
  if(freeStorage(org,id)+total(r.inputs)<r.qty)return stop('Освободи склад готовой продукции.')
  if(org.cash<cost)return stop('Не хватает денариев на упаковку и переработку.')
  return {...base,ok:true,message:'Готов к запуску.'}
}
function startBatch(org,id,good,ctx,automatic=false){
  const info=batchInfo(org,id,good,automatic)
  if(!info.ok)return fail(info.message)
  const r=RECIPES[good],site=org.sites[id]
  if(!ctx.post(-info.cost,'production','Переработка · '+r.name,id))return poor()
  for(const [item,qty] of Object.entries(r.inputs))add(site.stock,item,-qty)
  site.dispatched=Math.min(MAX,site.dispatched+total(r.inputs))
  site.job={good,remaining:info.time,duration:info.time,qty:info.qty}
  return ok(r.name+' × '+info.qty+' · '+info.time+' с.')
}
function workFactory(org,id,site,ctx){
  if(site.job&&--site.job.remaining===0){
    const {good,qty}=site.job
    add(site.stock,good,qty)
    site.produced+=qty
    site.received=Math.min(MAX,site.received+qty)
    site.job=null
  }
  if(!site.job&&site.auto&&staffing(org,id,'producer'))startBatch(org,id,site.auto,ctx,true)
}

// A service is another point of sale, not a second economy. It shares the
// existing visitor, cashier, stock, price pressure, ledger and company scopes.
// Only an actual purchase books a room/seat and starts the occupancy timer.
export function serviceQuote(org,id,key=org?.sites?.[id]?.offer,market){
  const site=org?.sites?.[id]
  if(!site||!offerAt(id,key))return {available:false,reason:'Выбери услугу.'}
  const def=TOURISM[key]
  const busy=(site.bookings||[]).filter(t=>t>org.time)
  let value=0,need=''
  for(const [good,n] of Object.entries(def.inputs)){
    value+=n*priceInfo(org,id,good,0,market?.(id,good)).price
    if(!need&&(site.shelf[good]||0)<n)need='На витрине нужно: '+GOODS[good].name+' × '+n+'.'
  }
  const mark=1+.09*(site.level-1)+.002*org.rep
  const recommend=Math.min(500,value+Math.round(def.premium*mark))
  const price=site.offer===key&&site.tariff||recommend
  const wait=busy.length>=site.level?Math.min(...busy)-org.time:0
  const reason=wait?'Все места заняты ещё '+wait+' с.':need||
    (price>recommend*1.29?'Гости считают цену слишком высокой.':price<=def.fee?'Тариф не покроет сбор.':'')
  return {available:!reason,reason,need,price,recommend,capacity:site.level,busy:busy.length,wait,fee:def.fee}
}
function booking(org,id,site,ctx){
  const b=site.customer
  if(!site.open||!b||b.service!==site.offer||!offerAt(id,b.service))return fail('Гость ещё не подошёл.')
  const def=TOURISM[b.service]
  if((site.bookings?.length||0)>=site.level)return fail('Все места заняты.')
  if(!int(b.price,def.fee+1,500)||Object.entries(def.inputs).some(([good,n])=>(site.shelf[good]||0)<n))
    return fail('Проверь цену и пополни витрину.')
  if(!ctx.post(b.price,'sales',def.name,id))return fail('Казна заполнена.')
  // The host preflights price > fee, so this second booking cannot overdraw.
  ctx.post(-def.fee,['tour','shuttle','cruise'].includes(def.id)?'transport':'production','Обслуживание · '+def.name,id)
  for(const [good,n] of Object.entries(def.inputs)){
    add(site.shelf,good,-n)
    sold(org,ctx,id,good,n)
  }
  ;(site.bookings??=[]).push(org.time+def.duration)
  site.served=Math.min(MAX,(site.served||0)+1)
  site.salesCount++;site.customer=null
  if(site.served%5===0)org.rep=Math.min(100,org.rep+1)
  return ok(def.name+' · +'+(b.price-def.fee)+' ден. после сбора.')
}
function procure(org,id,site,good,n,ctx){
  if(!has(SUPPLIES,good)||SUPPLIES[good].site!==id||!int(n,1,60))return fail('Нужен местный поставщик и заказ на 1–60 штук.')
  if(freeStorage(org,id)<n)return full()
  const item=SUPPLIES[good],cost=n*item.cost
  if(!ctx.post(-cost,'production','Закупка · '+item.name+' × '+n,id))return poor()
  add(site.stock,good,n)
  site.received=Math.min(MAX,site.received+n)
  return ok('Принято: '+item.name+' × '+n+' · −'+cost+' ден.')
}
function serve(org,id,site,ctx){
  if(site.offer)return booking(org,id,site,ctx)
  const buyer=site.customer
  if(!site.open||!buyer||!site.shelf[buyer.good])return fail('Сначала дождись покупателя у кассы.')
  if(!ctx.post(buyer.price,'sales','Касса · '+GOODS[buyer.good].name,id))return fail('Казна заполнена.')
  add(site.shelf,buyer.good,-1)
  sold(org,ctx,id,buyer.good,1)
  site.customer=null
  site.salesCount++
  if(site.salesCount%10===0)org.rep=Math.min(100,org.rep+1)
  return ok('Покупатель заплатил '+buyer.price+' ден.')
}
function workShop(org,id,site,ctx){
  if(site.bookings?.some(t=>t<=org.time)){
    site.bookings=site.bookings.filter(t=>t>org.time)
    if(!site.bookings.length)delete site.bookings
  }
  if(site.rented&&site.lease>0&&--site.lease===0){
    site.open=false
    site.customer=null
  }
  if(!site.open)return
  const seller=staffing(org,id,'seller')
  // An attendant takes goods off the store-room inventory, a cashier handles
  // the waiting customer. Either task is also available to a player by hand.
  if(seller&&org.time%3===0){
    const room=shelfCapacity(site)-total(site.shelf)
    if(room>0){
      const requirements=TOURISM[site.offer]?.inputs
      const ids=Object.keys(site.stock).filter(g=>!requirements||requirements[g]&&(site.shelf[g]||0)<requirements[g]*site.level)
      // Prefer varieties not yet on display, then refill the least full row.
      const good=ids.sort((a,b)=>(site.shelf[a]||0)-(site.shelf[b]||0))[0]
      if(good){
        const qty=Math.min(seller,room,site.stock[good],requirements?requirements[good]*site.level-(site.shelf[good]||0):Infinity)
        add(site.stock,good,-qty)
        add(site.shelf,good,qty)
      }
    }
  }
  if(site.customer){
    const cashier=staffing(org,id,'cashier')
    if(--site.customer.left===0)site.customer=null
    else if(cashier&&site.customer.left<=16)serve(org,id,site,ctx)
    return
  }
  if(site.next>0&&--site.next>0)return
  const ids=Object.keys(site.shelf)
  if(!ids.length){site.next=3;return}
  const manager=staffing(org,id,'manager')
  const night=Number.isFinite(ctx.hour)&&(ctx.hour>=21||ctx.hour<6)
  const regional=SITES[id].region==='rome'?1.16:SITES[id].region==='island'?1.1:1
  // A skilled cashier turns the queue around faster but the customer still
  // needs four seconds to walk from the door to the display and the till.
  const trained=Math.max(0,staffing(org,id,'cashier')-1)
  const visitors=ctx.livingMarket?.(id,'')?.visitors;
  const flow=(Number.isFinite(visitors)?Math.min(1.4,Math.max(1,visitors)):1)*(1+.12*(site.level-1)+.04*Math.min(6,ids.length-1)+org.rep*.004+.05*manager+.15*trained)*regional
  site.next=Math.ceil((night?12:7)/flow)
  if(site.offer){
    const q=serviceQuote(org,id,site.offer,ctx.livingMarket)
    if(q.wait){site.next=Math.min(60,q.wait);return}
    site.visits++
    if(!q.available||q.price>q.recommend*(1+org.rep*.0015+site.visits%4*.06))return
    const good=Object.keys(TOURISM[site.offer].inputs)[0]
    site.customer={good,price:q.price,left:20,service:site.offer}
    return
  }
  site.visits++
  for(let i=0;i<ids.length;i++){
    const good=ids[(i+site.visits-1)%ids.length]
    const q=priceInfo(org,id,good,0,ctx.livingMarket?.(id,good))
    const price=site.prices[good]||q.price
    const budget=q.price*(1+org.rep*.0015+(site.visits%4)*.06)
    if(price>budget)continue
    site.customer={good,price,left:20}
    if(price<q.price)site.next=Math.max(3,site.next-2)
    return
  }
}

function transfer(org,op,args,ctx){
  if(op==='split'){
    const [sum]=args
    if(!int(sum,2)||sum%2||!ROLES.every(r=>int(ctx.personal?.[r])&&int(ctx.personal[r]+sum/2)))return fail('Укажи чётную сумму для двух личных кошельков.')
    if(!ctx.post(-sum,'dividend','Разделено поровну'))return poor()
    for(const role of ROLES)ctx.personal[role]+=sum/2
    return ok('По '+sum/2+' ден. каждому.')
  }
  const [source,sum]=args
  if(!['wallet','personal'].includes(source)||!int(sum,1))return unknown()
  const personal=source==='personal'
  const account=personal?ctx.personal:ctx.wallet,key=personal?ctx.role:'money'
  const money=account?.[key],delta=op==='fund'?sum:-sum
  if(!int(money)||!int(money-delta))return fail('Проверь баланс выбранного кошелька.')
  const title=personal?(ctx.role==='host'?'ведущий':'напарник'):'дом'
  if(!ctx.post(delta,op==='fund'?'capital':'dividend',(op==='fund'?'Взнос · ':'Вывод · ')+title))return fail('Проверь баланс компании.')
  account[key]=money-delta
  return ok((op==='fund'?'Внесено ':'Выведено ')+sum+' ден.')
}
function invest(org,op,id,ctx){
  if(!has(SITES,id))return unknown()
  const def=SITES[id],site=org.sites[id]
  if(op==='upgrade'){
    const price=upgradeCost(org,id)
    if(!price)return fail('Нужен собственный филиал ниже III уровня.')
    if(site.rented)return fail('Сначала выкупи помещение.')
    if(!ctx.post(-price,'property','Расширение · '+def.name,id))return poor()
    site.level++
    return ok(def.name+' · уровень '+site.level+'.')
  }
  if(op==='rent'){
    const price=rentCost(id)
    if(!price||site&&(!site.rented||site.lease>0))return fail('Это помещение нельзя арендовать.')
    if(org.cash<price)return poor()
    const shop=site||(org.sites[id]=blankSite(id))
    shop.rented=true;shop.lease=LEASE_SECONDS
    ctx.post(-price,'rent','Аренда · '+def.name,id)
    return ok('Аренда на 5 минут. Автопродления нет.')
  }
  if(site&&!site.rented)return fail('Филиал уже в собственности.')
  if(!ctx.post(-def.price,'property','Покупка · '+def.name,id))return poor()
  if(site){site.rented=false;site.lease=0}
  else org.sites[id]=blankSite(id)
  return ok(def.name+' · теперь в собственности.')
}
const BAG_GRADES={ordinary:'banana',choice:'red',gold:'gold'}
function importCrop(org,id,grade,n,ctx){
  if(!has(BAG_GRADES,grade)||!quantity(n))return unknown()
  const bag=ctx.wallet?.containers?.bag
  if(!int(bag?.[grade],n))return fail('Недостаточно бананов в сумке.')
  if(freeStorage(org,id)<n)return full()
  bag[grade]-=n
  add(org.sites[id].stock,BAG_GRADES[grade],n)
  org.sites[id].received=Math.min(MAX,org.sites[id].received+n)
  return ok('На склад: '+GOODS[BAG_GRADES[grade]].name+' × '+n+'.')
}
function retail(org,site,op,[id,b,c],ctx){
  if(SITES[id].type!=='shop')return unknown()
  switch(op){
    case 'offer':
      if(site.customer)return fail('Сначала обслужи гостя у кассы.')
      if((b!==''&&!offerAt(id,b))||!int(c,0,500)||b===''&&c||b!==''&&c&&c<=TOURISM[b].fee)
        return fail('Выбери услугу и тариф выше сбора либо 0 для рыночной цены.')
      if(!b){delete site.offer;delete site.tariff}
      else{site.offer=b;site.tariff=c}
      site.next=4
      return ok(b?TOURISM[b].name+' · '+(c?c+' ден.':'цена по рынку'):'Обычная торговля.')
    case 'open':
      if(typeof b!=='boolean')return unknown()
      if(b&&site.rented&&!site.lease)return fail('Срок аренды истёк. Продли её или выкупи помещение.')
      if(b===site.open)return fail(b?'Магазин уже открыт.':'Магазин уже закрыт.')
      site.open=b
      if(!b)site.customer=null
      return ok(b?'Магазин открыт.':'Магазин закрыт.')
    case 'layout':
      if(!int(b,0,2))return unknown()
      site.layout=b
      return ok('Расстановка обновлена.')
    case 'rename':{
      const name=nameOf(b)
      if(!name)return fail('До 25 букв и цифр без спецсимволов.')
      site.name=name
      return ok('Вывеска обновлена.')
    }
    case 'price':
      if(!has(GOODS,b)||!int(c,0,GOODS[b].price*3))return fail('Цена не может превышать тройную базовую стоимость.')
      if(c)site.prices[b]=c
      else delete site.prices[b]
      return ok(c?'Новая цена: '+c+' ден.':'Цена следует за рынком.')
    case 'serve':return serve(org,id,site,ctx)
    case 'shelf':
    case 'unshelf':{
      if(!has(GOODS,b)||!quantity(c))return unknown()
      const show=op==='shelf'
      const [from,to]=show?[site.stock,site.shelf]:[site.shelf,site.stock]
      const reserved=show?0:site.customer?.service?TOURISM[site.customer.service].inputs[b]||0:site.customer?.good===b?1:0
      if((from[b]||0)-reserved<c)return fail(reserved?'Эта партия уже зарезервирована гостем.':'Недостаточно товара.')
      if(show&&total(to)+c>shelfCapacity(site))return fail('Для такой партии нужно больше полок.')
      add(from,b,-c);add(to,b,c)
      return ok((show?'На витрину: ':'На склад: ')+GOODS[b].name+' × '+c+'.')
    }
    default:return unknown()
  }
}

const ARITY=Object.freeze({
  brand:3,fund:2,withdraw:2,split:1,buy:1,rent:1,upgrade:1,import:3,produce:2,
  auto:2,open:2,layout:2,rename:2,shelf:3,unshelf:3,serve:1,price:3,sell:3,
  accept:1,decline:1,deliver:1,hints:1,procure:3,offer:3
})
const PHYSICAL=new Set(['produce','import','shelf','unshelf','serve','sell','procure'])
function dispatch(org,op,args,ctx){
  if(!has(ARITY,op))return applyLogistics(org,op,args,ctx)||unknown()
  if(ARITY[op]!==args.length)return unknown()
  const [a,b,c]=args
  switch(op){
    case 'brand':{
      const name=nameOf(a)
      if(!name||!goodColor(b)||!LOGOS.includes(c))return fail('Выбери знак, цвет и название до 25 символов.')
      org.name=name;org.color=b;org.logo=c
      return ok('Компания «'+name+'» зарегистрирована.')
    }
    case 'hints':
      if(typeof a!=='boolean')return unknown()
      org.hints=a
      return ok(a?'Подсказки включены.':'Подсказки скрыты.')
    case 'fund':
    case 'withdraw':
    case 'split':return transfer(org,op,args,ctx)
    case 'buy':
    case 'rent':
    case 'upgrade':return invest(org,op,a,ctx)
    case 'accept':
    case 'decline':
    case 'deliver':return contract(org,op,a,ctx)
  }
  if(!has(SITES,a)||!org.sites[a])return fail('Сначала открой филиал.')
  if(PHYSICAL.has(op)&&!ctx.near(a))return tooFar()
  const site=org.sites[a]
  switch(op){
    case 'import':return importCrop(org,a,b,c,ctx)
    case 'sell':return sell(org,site,args,ctx)
    case 'procure':return procure(org,a,site,b,c,ctx)
    case 'produce':return startBatch(org,a,b,ctx)
    case 'auto':
      if(SITES[a].type!=='factory'||b!==''&&!has(RECIPES,b))return unknown()
      site.auto=b
      return ok(b?'Рецепт назначен. Для автозапуска нужен работник.':'Автозапуск отключён.')
    default:return retail(org,site,op,args,ctx)
  }
}

export function applyTycoon(state,op,args,ctx={}){
  if(state?.v!==1||!ROLES.includes(ctx.role)||typeof op!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,80}$/.test(op)||
    ['constructor','prototype'].includes(op)||!Array.isArray(args)||args.length>10||
    !args.every(x=>typeof x==='boolean'||typeof x==='string'&&x.length<=80&&
      !['__proto__','constructor','prototype'].includes(x)||typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=MAX))return unknown()
  const [scope,...rest]=args
  if(scope!=='shared'&&scope!==ctx.role)return fail('Можно управлять только своей или общей компанией.')
  if(op==='split'&&(scope!=='shared'||ctx.cooperative===false))return fail('Разделить прибыль можно в общей компании в режиме на двоих.')
  const org=state.orgs[scope]
  if(!org||!int(org.cash))return unknown()
  const result=dispatch(org,op,rest,context(state,org,ctx))
  if(result.ok){
    org.created=true
    org.level=rankOf(org)
  }
  return result
}

// Deterministic host simulation at 1 Hz. Same path for live and bounded
// catch-up: an offline minute never invents deliveries, workers or raw stock.
export function stepTycoon(state,dt,ctx={}){
  if(state?.v!==1||!Number.isFinite(dt)||dt<=0)return false
  const orgs=Object.values(state.orgs),live=orgs.filter(o=>o.created)
  if(!live.length)return false
  const delta=Math.min(7200,dt)+(state.remainder||0)
  const ticks=Math.min(MAX-state.time,Math.floor(delta))
  state.remainder=delta-Math.floor(delta)
  if(ticks<=0)return false
  const tasks=live.map(org=>({org,env:context(state,org,ctx,orgs),sites:Object.entries(org.sites)}))
  for(let n=0;n<ticks;n++){
    state.time++
    for(const {org,env,sites} of tasks){
      org.time++
      env.now=env.time=org.time
      stepLogistics(org,1,env)
      for(const [id,site] of sites){
        const type=SITES[id].type
        if(type==='factory')workFactory(org,id,site,env)
        if(type==='shop')workShop(org,id,site,env)
      }
      for(const c of Object.values(org.contracts)){
        if(c.status==='accepted'&&org.time>=c.deadline)c.status='expired'
      }
      if(org.time%30===0)for(const [k,until] of Object.entries(org.pressure))if(until<=org.time)delete org.pressure[k]
    }
  }
  for(const org of live)org.level=rankOf(org)
  return true
}

