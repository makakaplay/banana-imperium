import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyTycoon, cleanTycoon, applyTycoon, stepTycoon, marketQuote, contractOffers, rankOf } from '../src/tycoon-core.js'
import { SITES, GOODS, RECIPES, freeStorage, LOGOS, rentCost } from '../src/tycoon-catalog.js'

function company(start=12000){
  const state=emptyTycoon()
  const ctx={role:'host',position:SITES.farm,personal:{host:840,guest:450},wallet:{money:start,containers:{bag:{ordinary:30,choice:4,gold:1}}}}
  const run=(op,...args)=>applyTycoon(state,op,['shared',...args],ctx)
  const good=(...args)=>{const r=run(...args); assert.ok(r.ok,args.join(' ')+': '+r.message); return r}
  const bad=(...args)=>{
    const before=JSON.stringify([state,ctx.wallet,ctx.personal]), r=run(...args)
    assert.equal(r.ok,false,args.join(' '));assert.equal(JSON.stringify([state,ctx.wallet,ctx.personal]),before)
  }
  const go=id=>{ctx.position=SITES[id]}
  const tick=n=>stepTycoon(state,n,ctx)
  return {state,ctx,org:state.orgs.shared,run,good,bad,go,tick}
}

test('explicit capital, separate personal and household accounts, no fabricated transfers',()=>{
  const {state,ctx,good,bad,org}=company(500)
  assert.equal(org.cash,0)
  bad('buy','farm');bad('fund','wallet',501)
  for(const n of [0,-1,1.1,NaN,Infinity,'10',true]) bad('fund','personal',n)
  good('brand','Маяк','#246b62',LOGOS[0])
  bad('brand','<img />','#000000',LOGOS[1])
  good('fund','wallet',300);ctx.role='guest';good('fund','personal',150)
  assert.deepEqual(ctx.personal,{host:840,guest:300})
  assert.equal(ctx.wallet.money,200);assert.equal(org.cash,450)
  good('withdraw','personal',50);good('split',200)
  assert.deepEqual(ctx.personal,{host:940,guest:450});assert.equal(org.cash,200)
  assert.equal(org.expenses,0);assert.equal(org.income,0)
  assert.equal(applyTycoon(state,'fund',['host','personal',1],ctx).ok,false)
  assert.equal(applyTycoon(state,'fund',['guest','personal',50],ctx).ok,true)
  assert.equal(state.orgs.guest.cash,50);assert.equal(org.cash,200);assert.equal(ctx.personal.guest,400)
})
test('real raw inventory → irreversible 12-second batch → paid wholesale, with region and supply effects',()=>{
  const {state,ctx,good,bad,go,tick,org}=company()
  good('fund','wallet',1500);good('buy','factory');bad('buy','factory')
  bad('import','factory','ordinary',4);go('factory');bad('produce','factory','juice')
  good('import','factory','ordinary',24);bad('import','factory','ordinary',7)
  assert.equal(ctx.wallet.containers.bag.ordinary,6)
  const site=org.sites.factory
  good('produce','factory','juice');bad('produce','factory','juice')
  assert.equal(site.stock.banana,20);assert.equal(site.job.qty,2)
  assert.equal(freeStorage(org,'factory'),SITES.factory.capacity-22)
  tick(11);assert.ok(site.job);assert.ok(!site.stock.juice)
  const copy=cleanTycoon(JSON.parse(JSON.stringify(state)))
  tick(1);stepTycoon(copy,1,ctx)
  assert.equal(site.job,null);assert.equal(site.stock.juice,2)
  assert.deepEqual(copy.orgs.shared.sites.factory.stock,site.stock)
  const q=marketQuote(org,'factory','banana')
  assert.ok(marketQuote(org,'romeShop','juice').price>marketQuote(org,'shop','juice').price)
  good('sell','factory','banana',20);bad('sell','factory','banana',1)
  assert.ok(org.income>0&&org.expenses===RECIPES.juice.cost)
  assert.ok(marketQuote(org,'factory','banana').price<q.price)
  good('sell','factory','juice',2);bad('sell','factory','juice',2)
  assert.equal(org.cash,1500-org.assets+org.income-org.expenses)
  assert.ok(rankOf(org)>1)
})
test('shop rent prepaid only; the cashier can serve a shopper exactly once; a stale high price turns buyers away',()=>{
  const {state,ctx,good,bad,go,tick,org}=company()
  good('fund','wallet',1500);good('rent','romeShop');bad('rent','romeShop')
  assert.equal(org.cash,1500-rentCost('romeShop'))
  go('romeShop');good('import','romeShop','ordinary',4);good('shelf','romeShop','banana',4)
  bad('shelf','romeShop','banana',1)
  good('open','romeShop',true);good('price','romeShop','banana',10)
  const site=org.sites.romeShop
  tick(40);assert.ok(!site.customer)
  good('price','romeShop','banana',5);tick(12);assert.ok(site.customer)
  assert.deepEqual(cleanTycoon(state).orgs.shared.sites.romeShop.customer,site.customer)
  bad('unshelf','romeShop','banana',4)
  ctx.role='guest';good('serve','romeShop');ctx.role='host';bad('serve','romeShop')
  assert.equal(site.salesCount,1);assert.equal(org.income,5)
  assert.equal(site.shelf.banana,3)
  tick(300);assert.equal(site.open,false);assert.equal(site.lease,0);bad('open','romeShop',true)
  good('buy','romeShop');good('open','romeShop',true);assert.equal(site.shelf.banana,3)
})
test('real contract stock delivered at the actual site: no double rewards, expiry and decline',()=>{
  const {state,good,bad,go,tick,org}=company()
  good('fund','wallet',3000);good('buy','farm');go('farm')
  const offer=contractOffers(org).find(x=>x.site==='farm')
  assert.ok(offer?.goods.banana>0)
  good('accept',offer.id);bad('accept',offer.id);bad('deliver',offer.id)
  good('import','farm','ordinary',offer.goods.banana)
  go('factory');bad('deliver',offer.id);go('farm');good('deliver',offer.id)
  assert.equal(org.income,offer.reward);assert.ok(org.rep>0);bad('deliver',offer.id)
  const copy=cleanTycoon(state)
  assert.equal(applyTycoon(copy,'deliver',['shared',offer.id],{role:'guest',position:SITES.farm}).ok,false)
  const second=contractOffers(org).find(x=>x.status==='available')
  assert.ok(second)
  good('accept',second.id);tick(second.seconds+1);bad('deliver',second.id)
  const third=contractOffers(org).find(x=>x.status==='available')
  if(third){good('decline',third.id);bad('accept',third.id)}
})
test('strict semantic guards and no negative balances, over-capacity imports or forged IDs',()=>{
  const {state,good,bad,ctx,org}=company()
  good('fund','wallet',SITES.farm.price);good('buy','farm')
  bad('upgrade','farm');bad('withdraw','wallet',1)
  ctx.wallet.containers.bag.ordinary=200
  bad('import','farm','ordinary',SITES.farm.capacity+1)
  for(const id of ['__proto__','toString','constructor','prototype',null,[],{},7]){
    bad('buy',id);bad('sell','farm',id,1);bad('accept',id);bad('import','farm',id,1)
  }
  bad('buy','factory',-500);bad('earn',15000)
  assert.equal(org.cash,0)
  const broken=cleanTycoon({v:1,ops:['bad'],orgs:{host:{cash:-1000,sites:{fake:{stock:{gold:999}}}}}})
  assert.equal(broken.orgs.host.cash,0);assert.equal(broken.orgs.host.sites.fake,undefined)
  assert.deepEqual(broken.ops,[])
  assert.deepEqual(cleanTycoon(null),emptyTycoon())
  assert.ok(Object.hasOwn(GOODS,'juice'))
  assert.ok(JSON.stringify(state).length<8192)
})
