import test from 'node:test'
import assert from 'node:assert/strict'
import {emptyTycoon,applyTycoon,stepTycoon,cleanTycoon} from '../src/tycoon-core.js'
import {SITES,freeStorage,total,CROPS,RECIPES,capacity} from '../src/tycoon-catalog.js'
import {validTycoonData} from '../src/save.js'
import {routeQuote,vehicleReserved,freightOn,freightQuantity} from '../src/tycoon-logistics.js'

function company(batch=12){
  const state=emptyTycoon(),ctx={role:'host',position:SITES.farm,garage:{fleet:{bike:{owner:'host',hub:1,shared:true}}},
    wallet:{money:3000,vessel:'fishing',ships:['trade']},personal:{host:0,guest:0}}
  const run=(op,...args)=>{
    const a=applyTycoon(state,op,['shared',...args],ctx)
    assert.equal(a.ok,true,[op,...args,a.message].join(' '))
  }
  run('fund','wallet',3000)
  run('buy','farm');run('buy','factory');run('buy','romeShop')
  for(const job of ['farmer','picker','driver'])run('hire','farm',job)
  for(const job of ['producer','sailor'])run('hire','factory',job)
  run('prepare','farm',0);run('plant','farm',0,'banana');run('autoFarm','farm',0)
  ctx.position=SITES.romeShop;ctx.role='guest'
  for(const job of ['seller','cashier'])run('hire','romeShop',job)
  run('open','romeShop',true)
  run('route','farm','factory','banana','bike',4,5)
  run('route','factory','romeShop','juice','trade',batch,10)
  run('auto','factory','juice')
  return {state,ctx,run}
}
function verify(state){
  assert.ok(validTycoonData(state))
  const org=state.orgs.shared,r=RECIPES.juice
  const {farm,factory,romeShop:shop}=org.sites
  assert.ok(org.cash>=0)
  assert.equal(org.cash+org.assets,3000+org.income-org.expenses)
  // All units must reside in exactly one of inventory, shipment, production,
  // display, sale, or the input cost of an already finished processing job.
  const inbound=good=>org.routes.reduce((sum,r)=>sum+(r.good===good?r.cargo:0),0)
  const stock=(s,k)=>s.stock[k]||0
  assert.equal(org.harvested,stock(farm,'banana')+stock(factory,'banana')+inbound('banana')+
    (factory.produced/r.qty+(factory.job?1:0))*r.inputs.banana)
  assert.equal(factory.produced,stock(factory,'juice')+inbound('juice')+stock(shop,'juice')+
    (shop.shelf.juice||0)+shop.salesCount)
  assert.equal(org.harvested%CROPS.banana.yield,0)
  for(const [id,s] of Object.entries(org.sites)){
    const reserved=org.routes.reduce((sum,r)=>sum+(r.to===id?r.cargo:0),0)
    assert.equal(capacity(org,id),freeStorage(org,id)+total(s.stock)+total(s.shelf)+reserved+(s.job?.qty||0))
    assert.ok(Object.values(s.stock).every(n=>Number.isSafeInteger(n)&&n>=0))
  }
  assert.deepEqual(cleanTycoon(JSON.parse(JSON.stringify(state))),state)
}

test('two owners, seven employees: a complete farm-to-Rome operation conserves all stock and working capital',()=>{
  const {state,ctx}=company(12)
  const offline=structuredClone(state),wallet=structuredClone(ctx)
  let live=state
  for(const duration of [39,37,44,106,13,401,1160,1800,3600]){
    stepTycoon(live,duration,ctx)
    verify(live)
    live=cleanTycoon(JSON.parse(JSON.stringify(live)))
  }
  assert.equal(live.time,7200)
  assert.deepEqual(ctx,wallet)
  stepTycoon(offline,7200,{...ctx,offline:true})
  assert.deepEqual(live,offline)
  const org=live.orgs.shared
  assert.ok(org.income>org.expenses)
  assert.ok(org.sites.romeShop.salesCount>200)
  assert.ok(org.stats.transport>0&&org.stats.wages>0&&org.stats.production>0&&org.stats.farm>0)
  assert.ok(org.routes.every(r=>r.trips>0))
})

test('a tuned vessel shortens dispatch; a larger economical batch improves real margin',()=>{
  const a=company(6),b=company(12)
  const org=b.state.orgs.shared,r=org.routes[1]
  const quote=ctx=>routeQuote(org,r.from,r.to,r.vehicle,ctx,r)
  assert.ok(quote({...b.ctx,garage:{fleet:{...b.ctx.garage.fleet,trade:{speed:true}}}}).duration<quote(b.ctx).duration)
  stepTycoon(a.state,1800,a.ctx);stepTycoon(b.state,1800,b.ctx)
  verify(a.state);verify(b.state)
  assert.ok(org.income-org.expenses>a.state.orgs.shared.income-a.state.orgs.shared.expenses)
})

test('manual manifests cannot consume a second company vehicle or charge the guest twice',()=>{
  const {state,ctx}=company(12)
  const orgs=Object.values(state.orgs),org=state.orgs.shared
  assert.equal(vehicleReserved(orgs,'bike'),true)
  assert.equal(vehicleReserved(orgs,'trade'),true)
  ctx.wallet.ships.push('raft');ctx.wallet.vessel='raft'
  ctx.wallet.containers={cargo:{ordinary:5},bag:{ordinary:15}}
  ctx.position=SITES.port
  ctx.boat={x:-156,z:0}
  const run=(op,...a)=>applyTycoon(state,op,['shared',...a],ctx)
  assert.ok(run('buy','port').ok)
  assert.ok(run('import','port','ordinary',15).ok)
  assert.ok(run('load','port','banana',9,'raft').ok)
  assert.equal(freightQuantity(orgs,'raft'),9)
  assert.equal(freightOn(orgs,'raft'),true)
  ctx.role='host'
  assert.equal(run('load','port','banana',6,'raft').ok,false)
  assert.equal(run('unload','port').ok,false)
  ctx.role='guest'
  assert.equal(run('unload','port').ok,true)
  assert.equal(run('unload','port').ok,false)
  assert.equal(org.sites.port.stock.banana,15)
  assert.equal(freightQuantity(orgs,'raft'),0)
  assert.ok(validTycoonData(state))
})
