import test from 'node:test'
import assert from 'node:assert/strict'
import {emptyTycoon,applyTycoon,cleanTycoon,stepTycoon,serviceQuote,marketQuote,bulkPrice} from '../src/tycoon-core.js'
import {SITES,GOODS,CROPS,RECIPES,TOURISM,SUPPLIES,ORDERS} from '../src/tycoon-catalog.js'
import {routeWaypoints} from '../src/tycoon-freight.js'
import {validTycoonData} from '../src/save.js'
const clinic=()=>{
 const state=emptyTycoon(),ctx={role:'host',position:null,wallet:{money:14000},hour:12}
 const org=state.orgs.shared
 const act=(op,...args)=>applyTycoon(state,op,['shared',...args],ctx)
 const yes=(op,...args)=>{const a=act(op,...args);assert.ok(a.ok,[op,...args,a.message].join(' · '))}
 const no=(op,...args)=>{const before=structuredClone(state);assert.equal(act(op,...args).ok,false,op);assert.deepEqual(state,before)}
 const go=(id,role='host')=>{ctx.position=SITES[id];ctx.role=role}
 const tick=seconds=>stepTycoon(state,seconds,ctx)
 const roundTrip=()=>{
  const snapshot=JSON.parse(JSON.stringify(state))
  assert.ok(validTycoonData(snapshot))
  assert.deepEqual(cleanTycoon(snapshot),snapshot)
 }
 yes('fund','wallet',14000)
 return {state,ctx,org,yes,no,go,tick,roundTrip}
}
test('Real grape harvest travels through Capua press to Pompei reception, with two actors and no synthetic output',()=>{
 const {org,yes,no,go,tick,roundTrip}=clinic()
 for(const s of ['capuaFarm','capuaWorks','pompeiHotel'])yes('buy',s)
 const farm=org.sites.capuaFarm,shop=org.sites.pompeiHotel,shopId='pompeiHotel'
 go('capuaFarm');yes('prepare','capuaFarm',0);yes('plant','capuaFarm',0,'grape');yes('water','capuaFarm',0)
 tick(CROPS.grape.time);yes('harvest','capuaFarm',0);no('harvest','capuaFarm',0)
 const q=farm.stock.grape
 yes('load','capuaFarm','grape',q,'hand')
 go('capuaWorks');yes('unload','capuaWorks');yes('produce','capuaWorks','grapeJuice')
 roundTrip();tick(RECIPES.grapeJuice.time)
 yes('load','capuaWorks','grapeJuice',2,'hand')
 go(shopId);yes('unload',shopId)
 go(shopId,'guest')
 yes('shelf',shopId,'grapeJuice',2)
 yes('offer',shopId,'cafe',0);yes('open',shopId,true)
 tick(7)
 assert.equal(shop.customer?.service,'cafe')
 roundTrip()
 const before=org.cash,expected=shop.customer.price
 go(shopId,'host');no('unshelf',shopId,'grapeJuice',2)
 yes('serve',shopId);go(shopId,'guest');no('serve',shopId)
 assert.equal(shop.served,1)
 assert.equal(shop.shelf.grapeJuice,1)
 assert.equal(org.cash,before+expected-TOURISM.cafe.fee)
 assert.ok(shop.bookings[0]>org.time)
 assert.ok(!serviceQuote(org,shopId).available)
 roundTrip()
 tick(TOURISM.cafe.duration+6)
 assert.ok(shop.customer)
 yes('serve',shopId);tick(150)
 assert.equal(shop.served,2)
 assert.equal(shop.customer,null)
 roundTrip()
})
test('Specialities require real shelf stock, reject stale prices and block restocking reserved goods',()=>{
 for(const def of Object.values(TOURISM)){
  const {org,go,yes,no,tick,roundTrip}=clinic()
  const id=def.sites[0]
  yes('buy',id);go(id)
  const site=org.sites[id]
  no('offer',id,def.id,-1);no('offer',id,'__proto__',1)
  yes('offer',id,def.id,500);yes('open',id,true)
  tick(30);assert.equal(site.customer,null)
  for(const [good,n] of Object.entries(def.inputs)){
   site.stock[good]=n
   yes('shelf',id,good,n)
  }
  tick(30);assert.equal(site.customer,null)
  yes('offer',id,def.id,0)
  tick(13);assert.ok(site.customer,def.id)
  no('offer',id,'',0)
  for(const [good,n] of Object.entries(def.inputs))no('unshelf',id,good,n)
  roundTrip()
  const old=org.cash
  yes('serve',id);no('serve',id)
  assert.ok(org.cash>old)
  assert.deepEqual(site.shelf,{})
  yes('offer',id,'',0);yes('offer',id,def.id,0)
  assert.equal(site.bookings.length,1)
  tick(90);roundTrip()
 }
})
test('No producer input is a free prop: municipal materials require a paid local order, space and an actual supplier',()=>{
 const {org,go,yes,no,roundTrip}=clinic()
 for(const id of new Set(Object.values(SUPPLIES).map(s=>s.site)))yes('buy',id)
 for(const [id,resource] of Object.entries(SUPPLIES)){
  const s=org.sites[resource.site]
  go('farm');no('procure',resource.site,id,3)
  go(resource.site);no('procure',resource.site,id,-2);no('procure',resource.site,id,999)
  const before=org.cash
  yes('procure',resource.site,id,3)
  assert.equal(org.cash,before-3*resource.cost)
  assert.equal(s.stock[id],3)
  assert.ok(bulkPrice(org,resource.site,id,3)<3*resource.cost)
  roundTrip()
  assert.ok(Object.values(RECIPES).some(r=>r.inputs[id]))
 }
 assert.ok(GOODS.marble&&GOODS.cloth&&GOODS.pottery&&GOODS.cheese)
 assert.ok(ORDERS.coast&&ORDERS.garden)
 assert.ok(marketQuote(org,'pompeiHotel','flowers').price>marketQuote(org,'capuaFarm','flowers').price)
})
test('A hired cashier and seller can run tourist groups away from the hosts, then stop after consuming the last supply',()=>{
 const {org,go,yes,tick,roundTrip}=clinic()
 const id='ostiaShop'
 yes('buy',id);go(id)
 yes('hire',id,'seller');yes('hire',id,'cashier')
 const s=org.sites[id]
 s.stock={banana:12,cloth:3}
 yes('offer',id,'beach',0);yes('open',id,true)
 go('capuaFarm')
 tick(320)
 assert.equal(s.served,3)
 assert.equal((s.stock.cloth||0)+(s.shelf.cloth||0),0)
 assert.equal((s.stock.banana||0)+(s.shelf.banana||0),9)
 roundTrip()
})
test('New freight branches start at loading aprons, cross at common road junctions, and terminate in the right settlement',()=>{
 for(const id of ['capuaFarm','capuaWorks','pompeiHotel','ostiaShop','ostiaPort']){
  const path=routeWaypoints(id,'romePort')
  const s=SITES[id]
  assert.ok(Math.hypot(path[0][0]-s.x,path[0][1]-s.z)<5)
  assert.ok(path.length>3)
  assert.deepEqual(routeWaypoints('romePort',id),path.slice().reverse())
 }
 assert.ok(!routeWaypoints('capuaWorks','capuaFarm').some(([x])=>x<510))
})
