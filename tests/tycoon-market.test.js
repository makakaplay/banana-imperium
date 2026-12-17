import test from 'node:test'
import assert from 'node:assert/strict'
import { createEconomy } from '../src/economy.js'
import { emptyTycoon, cleanTycoon, applyTycoon, stepTycoon, marketQuote, contractOffers, batchInfo, bulkPrice } from '../src/tycoon-core.js'
import { SITES, GOODS, CROPS, RECIPES, ORDERS, capacity } from '../src/tycoon-catalog.js'
import { validTycoonData } from '../src/save.js'

function company(initial=18000){
  const ec=createEconomy({money:initial})
  const state=emptyTycoon()
  const ctx={role:'host',position:SITES.farm,personal:{host:0,guest:0},wallet:ec.state}
  const run=(op,...args)=>applyTycoon(state,op,['shared',...args],ctx)
  const yes=(op,...args)=>{const r=run(op,...args);assert.ok(r.ok,op+' '+args+': '+r.message);return r}
  const no=(op,...args)=>{
    const before=structuredClone(state);assert.equal(run(op,...args).ok,false,op)
    assert.deepEqual(state,before,op)
  }
  const go=(id,role='host')=>{ctx.position=SITES[id];ctx.role=role}
  const tick=n=>stepTycoon(state,n,ctx)
  return {state,ctx,ec,org:state.orgs.shared,run,yes,no,go,tick}
}

test('launch balance: legacy market 30 ordinary → business farm + initial sowing → first real supply contract',()=>{
  const {state,ec,org,yes,tick}=company(0)
  assert.ok(ec.harvest({id:'grove1',grade:'ordinary',amount:30}).ok)
  const revenue=ec.sell('market','ordinary',30).total
  assert.equal(revenue,151)
  assert.ok(revenue>=SITES.farm.price+CROPS.banana.seed)
  yes('fund','wallet',revenue);yes('buy','farm');yes('prepare','farm',0)
  yes('plant','farm',0,'banana');yes('water','farm',0)
  const fresh=contractOffers(org).find(o=>o.key==='fresh')
  yes('accept',fresh.id);tick(CROPS.banana.time);yes('harvest','farm',0)
  yes('deliver',fresh.id)
  assert.equal(ec.state.money,0)
  assert.equal(org.cash,revenue-SITES.farm.price-CROPS.banana.seed+fresh.reward)
  assert.equal(org.sites.farm.stock.banana,CROPS.banana.yield-fresh.goods.banana)
  assert.equal(org.deals,1)
  assert.ok(validTycoonData(state))
})

test('plant, carry and process by hand; second player controls checkout and both draw dividends after reload',()=>{
  const {state,ctx,org,go,yes,no,tick}=company()
  yes('fund','wallet',3000)
  for(const id of ['farm','factory','romeShop'])yes('buy',id)
  yes('prepare','farm',0);yes('plant','farm',0,'banana');yes('water','farm',0)
  no('harvest','farm',0);tick(38)
  yes('harvest','farm',0);no('harvest','farm',0)
  yes('load','farm','banana',7,'hand')
  go('factory','guest');no('unload','factory')
  go('factory');yes('unload','factory')
  yes('produce','factory','juice');tick(12)
  yes('load','factory','juice',2,'hand')
  go('romeShop');yes('unload','romeShop')
  go('romeShop','guest')
  yes('shelf','romeShop','juice',2)
  yes('open','romeShop',true);tick(6)
  const firstPrice=org.sites.romeShop.customer.price
  yes('serve','romeShop');no('serve','romeShop');tick(12)
  yes('serve','romeShop')
  assert.ok(org.income>firstPrice&&org.income>org.expenses)
  assert.equal(org.sites.romeShop.salesCount,2)
  const resumed=cleanTycoon(JSON.parse(JSON.stringify(state)))
  assert.deepEqual(resumed,state)
  assert.ok(applyTycoon(resumed,'split',['shared',20],ctx).ok)
  assert.deepEqual(ctx.personal,{host:10,guest:10})
  assert.equal(resumed.orgs.shared.cash,org.cash-20)
  assert.deepEqual(cleanTycoon(resumed),resumed)
})

test('every one of the 33 production chains can consume real inventory and sell its output',()=>{
  const {org,yes,no,go,tick}=company()
  yes('fund','wallet',10000);yes('buy','factory');go('factory')
  const s=org.sites.factory
  for(const [good,r] of Object.entries(RECIPES)){
    s.stock={}
    no('produce','factory',good)
    s.stock={...r.inputs}
    const cash=org.cash
    yes('produce','factory',good)
    assert.deepEqual(s.stock,{})
    assert.equal(org.cash,cash-r.cost)
    tick(r.time-1);assert.deepEqual(s.stock,{})
    tick(1);assert.deepEqual(s.stock,{[good]:r.qty})
    const amount=bulkPrice(org,'factory',good,r.qty)
    yes('sell','factory',good,r.qty)
    assert.equal(org.cash,cash-r.cost+amount)
    assert.deepEqual(s.stock,{})
  }
  assert.equal(Object.keys(RECIPES).length,33)
  assert.ok(org.income>org.expenses)
  const before=batchInfo(org,'factory','juice')
  yes('equipment','factory','sorter')
  yes('equipment','factory','packing')
  const after=batchInfo(org,'factory','juice')
  assert.ok(after.cost<before.cost&&after.time<before.time)
})

test('bulk pricing cannot be reset by splitting transactions; regional pressure recovers instead of permanently crashing',()=>{
  const make=()=>{
    const c=company()
    c.yes('fund','wallet',2000);c.yes('buy','factory');c.go('factory')
    c.org.sites.factory.stock.juice=60
    return c
  }
  const a=make(),b=make()
  const forecast=bulkPrice(a.org,'factory','juice',60)
  a.yes('sell','factory','juice',60)
  for(let n=0;n<60;n++)b.yes('sell','factory','juice',1)
  assert.equal(a.org.income,b.org.income)
  assert.equal(a.org.income,forecast)
  const quote=marketQuote(a.org,'factory','juice')
  assert.equal(quote.pressure,1)
  assert.ok(quote.price>0)
  assert.equal(marketQuote(a.org,'romeShop','juice').pressure,0)
  a.tick(200)
  assert.ok(marketQuote(a.org,'factory','juice').price>quote.price)
  assert.equal(marketQuote(a.org,'factory','juice').pressure,0)
})

test('all fifteen contracts respect stock, site, completion, market periods, and reject delayed packets',()=>{
  const {org,yes,no,go,tick}=company()
  yes('fund','wallet',12000)
  for(const id of Object.keys(SITES))yes('buy',id)
  org.level=10
  assert.equal(contractOffers(org).length,15)
  const ids=[]
  for(const offer of contractOffers(org)){
    assert.equal(offer.reward,ORDERS[offer.key].reward)
    ids.push(offer.id)
    yes('accept',offer.id);go(offer.site)
    no('deliver',offer.id)
    org.sites[offer.site].stock={...offer.goods}
    const previous=org.cash
    yes('deliver',offer.id)
    assert.equal(org.cash,previous+offer.reward)
    assert.deepEqual(org.sites[offer.site].stock,{})
    no('deliver',offer.id)
  }
  assert.equal(org.deals,15)
  tick(900)
  for(const id of ids){no('accept',id);no('deliver',id)}
  assert.ok(contractOffers(org).every(o=>o.status==='available'))
})

test('contracts straddling a new period stay active and cannot be re-accepted in that same period',()=>{
  const {org,yes,no,go,tick}=company()
  yes('fund','wallet',1000);yes('buy','farm')
  tick(890);const fresh=contractOffers(org)[0];yes('accept',fresh.id)
  tick(25);go('farm')
  assert.equal(contractOffers(org)[0].id,fresh.id)
  org.sites.farm.stock={...fresh.goods}
  yes('deliver',fresh.id)
  assert.equal(contractOffers(org)[0].status,'done')
  no('accept',contractOffers(org)[0].id)
})

test('preflight all logistics arities and protect a paid facility from impossible stock and phantom jobs',()=>{
  const {state,org,yes,no,go,tick}=company()
  yes('fund','wallet',1200);yes('buy','farm');yes('buy','factory')
  no('hire','farm','farmer',0)
  no('prepare','farm',0,1)
  no('plant','farm',0,'banana',5)
  go('factory');yes('auto','factory','juice')
  tick(7200)
  assert.equal(org.sites.factory.produced,0)
  const raw=structuredClone(state)
  raw.orgs.shared.sites.factory.stock={juice:capacity(org,'factory')+1,missing:1}
  raw.orgs.shared.sites.factory.job={good:'gift',duration:1,remaining:1,qty:2000}
  const clean=cleanTycoon(raw)
  assert.deepEqual(clean.orgs.shared.sites.factory.stock,{})
  assert.equal(clean.orgs.shared.sites.factory.job,null)
  assert.ok(validTycoonData(clean))
  assert.equal(Object.keys(GOODS).length,54)
})

test('positive volume expansion recipe rejects without a free place, then locks up all three outputs',()=>{
  const {org,yes,no,go,tick}=company()
  yes('fund','wallet',2000);yes('buy','factory');go('factory')
  const s=org.sites.factory
  s.stock={milk:1,chocolate:1,banana:capacity(org,'factory')-2}
  no('produce','factory','hot')
  yes('sell','factory','banana',1)
  yes('produce','factory','hot')
  assert.equal(s.job.qty,3)
  tick(RECIPES.hot.time)
  assert.equal(s.stock.hot,3)
  assert.equal(s.stock.banana+s.stock.hot,capacity(org,'factory'))
})

test('finance keeps the home reserve and individual stakes separate; solo mode cannot strand a partner dividend',()=>{
  const {state,org,yes,no,ctx}=company()
  yes('fund','wallet',500)
  ctx.cooperative=false
  no('split',200)
  ctx.cooperative=true
  no('split',201);no('split',502)
  ctx.personal.guest=1000000000
  no('split',2)
  const cash=org.cash
  assert.equal(applyTycoon(state,'split',['host',2],ctx).ok,false)
  assert.equal(cash,org.cash)
})

