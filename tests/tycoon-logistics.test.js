import test from 'node:test'
import assert from 'node:assert/strict'
import {SITES, CROPS, freeStorage, capacity, total} from '../src/tycoon-catalog.js'
import {
  cleanLogistics, applyLogistics, stepLogistics, staffing, plotCount, plotYield, JOBS, EQUIPMENT,
  fleetOptions, loadOptions, routeQuote, routePosition, vehicleReserved, freightOn
} from '../src/tycoon-logistics.js'

function company(){
  const org={sites:{},cash:2000}
  for(const id of Object.keys(SITES))org.sites[id]={stock:{},shelf:{},level:1}
  cleanLogistics(org,{})
  const payments=[]
  const ctx={
    role:'host',position:SITES.farm,orgs:[org],
    wallet:{ships:['trade','raft'],vessel:'fishing',containers:{cargo:{ordinary:0}}},
    garage:{fleet:{bike:{owner:'host',hub:1,shared:true},jeep:{owner:'guest',hub:2,shared:false}}},
    boat:{x:-156,z:0}, near:id=>ctx.position===SITES[id],
    post:(n,category,label,id)=>{
      if(!Number.isSafeInteger(n)||n>=0||!label||!SITES[id])throw Error('invalid payment')
      if(org.cash+n<0)return false
      payments.push({n,category,label,id});org.cash+=n;return true
    }
  }
  const run=(op,...args)=>applyLogistics(org,op,args,ctx)
  const yes=(op,...args)=>{const r=run(op,...args);assert.equal(r?.ok,true,r?.message);return r}
  const no=(op,...args)=>{const old=JSON.stringify(org);assert.equal(run(op,...args)?.ok,false,op);assert.equal(JSON.stringify(org),old,op+' changed state')}
  const tick=n=>{for(let i=0;i<n;++i) stepLogistics(org,1,ctx)}
  const reload=()=>{const raw=JSON.parse(JSON.stringify(org));cleanLogistics(org,raw)}
  return {org,ctx,yes,no,tick,reload,payments}
}

test('farm: all crops require real inputs, watering and actual storage; no double harvest',()=>{
  const {org,yes,no,ctx,reload,tick}=company(),site=org.sites.farm
  assert.equal(plotCount(org,'farm'),2)
  no('plant','farm',0,'banana')
  no('prepare','farm',-1)
  no('prepare','farm',2)
  no('prepare','farm',0,'forged')
  yes('prepare','farm',0)
  no('plant','farm',0,'constructor')
  org.cash=0
  no('plant','farm',0,'banana')
  org.cash=2000
  for(const [id,c] of Object.entries(CROPS)){
    const old=org.cash
    if(!site.plots[0]?.prepared)yes('prepare','farm',0)
    yes('plant','farm',0,id)
    assert.equal(org.cash,old-c.seed)
    no('plant','farm',0,id)
    tick(c.time+1)
    no('harvest','farm',0)
    yes('water','farm',0)
    tick(c.time-1)
    no('harvest','farm',0)
    reload();tick(1)
    ctx.position=SITES.factory
    no('harvest','farm',0)
    ctx.position=SITES.farm
    site.stock.banana=capacity(org,'farm')
    no('harvest','farm',0)
    site.stock={}
    yes('harvest','farm',0)
    assert.equal(site.stock[id],c.yield)
    no('harvest','farm',0)
  }
})

test('wages, renewal, missed payroll, skills, reassignment, termination and automation',()=>{
  const {org,yes,no,tick,payments,reload}=company(),site=org.sites.farm
  no('hire','farm','producer')
  no('hire','shop','constructor')
  yes('hire','farm','farmer')
  yes('hire','farm','picker')
  const worker=org.staff[0]
  yes('train',worker.id)
  assert.equal(staffing(org,'farm','farmer'),2)
  yes('prepare','farm',0);yes('plant','farm',0,'banana')
  yes('autoFarm','farm',0)
  tick(90)
  assert.ok(site.stock.banana>=CROPS.banana.yield*2)
  assert.ok(payments.filter(x=>x.category==='wages').length>=4)
  assert.ok(payments.filter(x=>x.category==='farm').length>=3)
  reload()
  org.cash=0;tick(80)
  assert.equal(staffing(org,'farm','farmer'),0)
  const stocked=site.stock.banana
  tick(120);assert.equal(site.stock.banana,stocked)
  org.cash=500
  tick(100);assert.ok(site.stock.banana>stocked)
  yes('assign',worker.id,'orchard')
  no('assign',worker.id,'shop')
  yes('fire',worker.id)
  no('fire',worker.id)
  assert.equal(staffing(org,'orchard','farmer'),0)
})

test('no payroll drain with impossible jobs: insufficient input, closed tills or full storage',()=>{
  const {org,yes,tick}=company()
  yes('hire','factory','producer')
  yes('hire','farm','picker')
  yes('hire','shop','seller')
  yes('hire','shop','cashier')
  org.sites.factory.auto='juice';org.sites.factory.stock.banana=3
  org.sites.farm.stock.banana=capacity(org,'farm')-1
  yes('prepare','farm',0);yes('plant','farm',0,'banana');yes('water','farm',0)
  org.sites.shop.open=true
  const before=org.cash
  tick(600)
  assert.equal(org.cash,before)
  assert.ok(org.staff.every(w=>!w.paid))
})

test('equipment upgrades are capped, real, and respect site type',()=>{
  const {org,yes,no,tick}=company()
  org.cash=10000
  no('equipment','farm','packing')
  no('equipment','factory','irrigation')
  const base=plotYield(org,'farm','banana')
  for(const [key,e] of Object.entries(EQUIPMENT)){
    yes('equipment',e.type,key);yes('equipment',e.type,key);no('equipment',e.type,key)
  }
  yes('fertilize','farm')
  assert.ok(plotYield(org,'farm','banana')>base)
  if(!org.sites.farm.plots?.[0]?.prepared)yes('prepare','farm',0)
  yes('plant','farm',0,'banana');tick(CROPS.banana.time-1)
  yes('harvest','farm',0)
  assert.ok(org.sites.farm.stock.banana>base)
  org.sites.farm.level=3
  assert.equal(plotCount(org,'farm'),6)
})

test('manual shipments debit stock only once, survive reload and require arrival',()=>{
  const {org,ctx,yes,no,reload}=company()
  const source=org.sites.farm
  source.stock.banana=20
  for(const n of [0,-1,'3',3.5,NaN,Infinity,11,100])no('load','farm','banana',n)
  no('load','farm','banana',1,'bike') // parked in the port, not here
  no('load','farm','banana',1,'jeep')
  yes('load','farm','banana',10)
  no('load','farm','banana',1)
  reload()
  assert.equal(source.stock.banana,10)
  no('unload','factory')
  ctx.position=SITES.factory
  org.sites.factory.stock.juice=capacity(org,'factory')-1
  no('unload','factory')
  org.sites.factory.stock={}
  yes('unload','factory');no('unload','factory')
  assert.equal(org.sites.factory.stock.banana,10)
  ctx.position={...SITES.factory,ride:'bike'};ctx.near=id=>ctx.position.id===id
  yes('load','factory','banana',6,'bike')
  assert.equal(freightOn([org],'bike'),true)
  ctx.position=SITES.shop
  no('unload','shop')
  ctx.position={...SITES.shop,ride:'bike'}
  yes('unload','shop');assert.equal(freightOn([org],'bike'),false)
  assert.equal(org.sites.shop.stock.banana,6)
})

test('manual vessel honours registry, cargo and title; never loads the loan',()=>{
  const {ctx,org,yes,no}=company()
  ctx.position=SITES.port
  ctx.wallet.containers.cargo.ordinary=16
  org.sites.port.stock.juice=12
  no('load','port','juice',4,'fishing')
  ctx.wallet.vessel='raft'
  assert.equal(loadOptions(org,'port',ctx).find(v=>v.id==='raft')?.capacity,4)
  no('load','port','juice',5,'raft')
  yes('load','port','juice',4,'raft')
  ctx.position=SITES.romePort
  no('unload','romePort')
  ctx.boat.x=136.5
  yes('unload','romePort')
  assert.equal(org.sites.romePort.stock.juice,4)
})

test('automated shipping reserves destination, debits once, restores in flight, drains gracefully',()=>{
  const {ctx,org,no,yes,tick,reload,payments}=company()
  const from=org.sites.factory,to=org.sites.romeShop
  from.stock.juice=10
  const args=['factory','romeShop','juice','trade',6,15]
  no('route',...args)
  yes('hire','factory','sailor')
  no('route','factory','romeShop','juice','bike',1)
  no('route','factory','shop','juice','trade',1)
  no('route','factory','romeShop','juice','trade',91)
  const quote=routeQuote(org,'factory','romeShop','trade',ctx)
  assert.equal(quote.ok,true)
  assert.equal(quote.capacity,90)
  assert.ok(quote.fee>0)
  yes('route',...args)
  const r=org.routes[0]
  no('route',...args)
  assert.equal(vehicleReserved([org],'trade'),true)
  no('fire',org.staff[0].id)
  const cash=org.cash
  tick(1)
  assert.equal(from.stock.juice,4)
  assert.equal(r.cargo,6)
  assert.equal(r.phase,'transit')
  assert.equal(freeStorage(org,'romeShop'),capacity(org,'romeShop')-6)
  assert.equal(org.cash,cash-quote.fee)
  tick(Math.floor(r.duration/2))
  assert.ok(Number.isFinite(routePosition(r)?.x))
  yes('stopRoute',r.id)
  reload()
  tick(r.duration*3+5)
  assert.equal(to.stock.juice,6)
  assert.equal(org.routes.length,0)
  assert.equal(vehicleReserved([org],'trade'),false)
  assert.equal(payments.filter(x=>x.category==='transport').length,1)
  assert.equal(from.stock.juice,4)
  yes('fire',org.staff[0].id)
})

test('duplicate ownership, active, sold, legacy, reserved, paused and unfunded routes cannot dispatch',()=>{
  const {ctx,org,no,yes,tick}=company()
  const a=['farm','factory','banana','bike',4,15]
  yes('hire','farm','driver')
  ctx.orgs.push({routes:[{vehicle:'bike'}]});no('route',...a);ctx.orgs.pop()
  ctx.orgs.push({loads:{guest:{vehicle:'bike'}}});no('route',...a);ctx.orgs.pop()
  ctx.peer={ride:'bike'};no('route',...a);ctx.peer=null
  ctx.wallet.route={vessel:'trade'}
  ctx.wallet.vessel='raft'
  const fleet=fleetOptions(org,ctx)
  assert.ok(fleet.find(v=>v.id==='trade')?.busy)
  assert.ok(fleet.find(v=>v.id==='raft')?.busy)
  assert.ok(!fleet.find(v=>v.id==='jeep'&&!v.busy))
  yes('route',...a)
  const r=org.routes[0],farm=org.sites.farm,shop=org.sites.factory
  const old=org.cash
  tick(1);assert.equal(org.cash,old)
  farm.stock.banana=16;shop.stock.juice=capacity(org,'factory')
  tick(2);assert.equal(r.cargo,0)
  shop.stock={};org.cash=0
  tick(2);assert.equal(r.cargo,0);assert.equal(farm.stock.banana,16)
  org.cash=200;yes('toggleRoute',r.id);tick(5);assert.equal(r.cargo,0)
  yes('toggleRoute',r.id)
  const bike=ctx.garage.fleet.bike;delete ctx.garage.fleet.bike
  tick(1);assert.equal(r.cargo,0)
  ctx.garage.fleet.bike=bike
  tick(200)
  assert.equal(r.trips,4);assert.equal(shop.stock.banana,16);assert.equal(total(farm.stock),0)
  assert.ok(org.cash>=0&&org.cash<200)
})
