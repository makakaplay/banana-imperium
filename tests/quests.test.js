import test from 'node:test'
import assert from 'node:assert/strict'
import { createQuestSystem } from '../src/quests.js'
import { createEconomy } from '../src/economy.js'
import { FARMS, PRICES } from '../src/economy-config.js'

function guide(ec = createEconomy(), flags = {}, pos = { x: -420, aboard: false }) {
  const q = createQuestSystem(() => pos)
  const list = () => q.list(ec.state, flags)
  const row = id => list().find(r => r.id === id)
  const award = id => q.awards(ec.state, flags).find(a => a.id === id)
  const next = (id, target) => {
    const active = list().filter(r => r.current)
    assert.equal(active.length, id ? 1 : 0)
    assert.equal(active[0]?.id, id)
    if (target) {
      assert.equal(active[0].target,target)
      assert.equal(q.currentTarget(ec.state, flags),target)
    }
  }
  return {ec,flags,pos,next,list,row,award}
}
function yes(result) { assert.equal(result.ok,true,result.message) }
const arrived = {move:true,guide:true,port:true,load:true,sail:true,land:true,unload:true}
const back = {...arrived,return:true}

test('first trip, a paid sale for real cargo, return, land and first home harvest', () => {
  const {ec,flags,pos,next,row,award}=guide()
  next('move','home')
  flags.move = true
  next('harvest','grove')
  yes(ec.harvest({id:'j-a',amount:12,grade:'ordinary'}))
  next('harvest')
  assert.match(row('harvest').title,/12/)
  yes(ec.harvest({id:'j-b',amount:10,grade:'choice'}))
  next('guide','home')
  flags.guide = true
  next('port','jungle')
  flags.port = true
  next('load','jungle')
  yes(ec.moveAll('bag','cargo'))
  pos.aboard = true
  next('sail','rome')
  flags.sail = true
  next('land','rome')
  flags.land = true
  pos.aboard = false
  pos.x = 150
  next('unload','rome')
  yes(ec.moveAll('cargo','bag'))
  flags.unload = true
  next('sale','market')
  assert(!ec.sell('market','gold',1).ok)
  next('sale')
  yes(ec.sell('market','ordinary'))
  yes(ec.sell('market','choice'))
  next('return','jungle')
  assert.equal(award('voyage').done,false)
  flags.return = true
  pos.x = -169
  next('farm','farm')
  assert.equal(award('voyage').done,true)
  assert.equal(row('hundred').done,true)
  yes(ec.buy('land'))
  assert.ok(ec.state.money<100)
  assert.equal(row('hundred').done,true)
  next('plant','farm')
  yes(ec.plant())
  next('collect','farm')
  assert.equal(ec.collect().ok,false)
  ec.tick(FARMS[1].growth)
  yes(ec.collect())
  next('hire')
  assert.equal(award('handgrown').done,true)
})

test('an optional action missed at departure never sends the player back before a sale', () => {
  const {ec,next,row} = guide(createEconomy(),{...arrived,guide:false,unload:false,load:false},{x:152,aboard:false})
  yes(ec.harvest({id:'one',amount:5,grade:'ordinary'}))
  next('sale','market')
  for(const id of ['guide','harvest','load','unload'])assert.equal(row(id).done,false)
})

test('regular line requires a real vessel; assigning, suspending and fulfilling are different facts', () => {
  const {ec,next,flags,row,award} = guide(createEconomy({money:600, stats:{harvested:20,manualSales:1,sold:20,earned:109}}),{...back})
  yes(ec.buy('land'));yes(ec.plant());yes(ec.hire('farmer'))
  ec.tick(FARMS[1].growth+5)
  assert.equal(award('handgrown').done,false)
  next('ship','jungle')
  assert.equal(ec.assignRoute().ok,false)
  yes(ec.buy('raft'))
  next('route','farm')
  yes(ec.assignRoute('market','raft'))
  next('contract')
  assert.equal(row('route').done,true)
  assert.equal(row('contract').done,false)
  yes(ec.stopRoute())
  const resume=guide(createEconomy(ec.snapshot()),JSON.parse(JSON.stringify(flags)))
  assert.equal(resume.row('route').done,true)
  resume.next('contract','farm')
  yes(resume.ec.assignRoute('market','raft'))
  resume.ec.tick(80)
  assert.ok(resume.ec.state.stats.autoSold>0)
  assert.equal(resume.row('contract').done,true)
  resume.next('fleet')
  assert.equal(resume.row('court').done,false)
})

test('rank alone is not a court contract, and an automated sale is not a manual visit', () => {
  const first=guide(createEconomy({stats:{sold:23,autoSold:23,earned:101,contracts:1,harvested:20}}),{...arrived},{x:150})
  assert.equal(first.row('sale').done,false)
  const ec=createEconomy({money:10000,ships:['raft','trade'],farm:{level:2,planted:8},
    stats:{sold:300,manualSales:2,contracts:1,harvested:25,produced:16,earned:1600},workers:[{role:'farmer'}]})
  const {flags,row,award}=guide(ec,{...back},{x:404})
  assert.equal(ec.state.rank,7)
  assert.equal(award('patron').done,true)
  assert.equal(row('court').done,false)
  yes(ec.harvest({id:'rare',amount:1,grade:'gold'}))
  const trade=ec.sell('court','gold')
  yes(trade)
  flags['sale:'+trade.merchant]=true
  assert.equal(row('court').done,true)
})

test('exploration and side jobs rely on actual discoveries, do not credit wallets, and remain idempotent', () => {
  const {ec,flags,award,row,list}=guide()
  assert.equal(award('wildGold').done,false)
  assert.equal(award('islander').done,false)
  flags['wild:gold']=true
  flags['treasure:sea-chest-islet']=true
  flags['view:r-beacon']=true
  const snapshot=ec.snapshot()
  assert.equal(award('wildGold').done,true)
  assert.equal(award('islander').done,true)
  assert.equal(award('beacon').done,true)
  assert.equal(row('warehouse').done,false)
  const records = list()
  assert.equal(new Set(records.map(r => r.id)).size,records.length)
  assert.ok(records.every(r => r.title && r.detail && typeof r.done==='boolean' && typeof r.current==='boolean'))
  assert.deepEqual(records,list())
  assert.deepEqual(ec.snapshot(),snapshot)
  const copy=guide(createEconomy({money:PRICES.warehouse[0]}))
  yes(copy.ec.buy('warehouse'))
  assert.equal(copy.row('warehouse').done,true)
  assert.equal(copy.award('islander').done,false)
})

test('a shortfall redirects to funding, not an unaffordable purchase', () => {
  const {ec,next,pos}=guide(createEconomy({stats:{harvested:20,manualSales:1,sold:1,earned:5},money:5}),{...back})
  next('farm','grove')
  yes(ec.harvest({id:'j-r',amount:20,grade:'choice'}))
  next('farm','jungle')
  yes(ec.moveAll('bag','cargo'))
  pos.aboard = true
  next('farm','rome')
  pos.aboard = false;pos.x=150
  next('farm','rome')
  yes(ec.moveAll('cargo','bag'))
  next('farm','market')
  yes(ec.sell('market','choice'))
  next('farm','farm')
})
