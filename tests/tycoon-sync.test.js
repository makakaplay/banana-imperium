import test from 'node:test'
import assert from 'node:assert/strict'
import {createTeamBridge} from '../src/team.js'
import {createEconomy} from '../src/economy.js'
import {createTycoonSync} from '../src/tycoon-sync.js'
import {VESSELS} from "../src/economy-config.js"
import {validTycoonData} from '../src/save.js'
import {createSweetHome} from '../src/sweet-home.js'
import {SITES} from '../src/tycoon-catalog.js'

const makeLocal=()=>{
 const ec=createEconomy({money:5000}),purse={host:80,guest:90},pos={...SITES.factory}
 ec.state.containers.bag.ordinary=12
 const context=role=>({wallet:ec.state,personal:purse,mode:'normal',position:pos,role,garage:{fleet:{}},boat:{x:-156,z:0}})
 return {ec,purse,pos,context}
}
test('A host commits wallet, purse, fruit and idempotency together; a failed write cannot debit the player',()=>{
 const {ec,purse,context}=makeLocal()
 let flush=true,count=0,purseEdits=0
 const app=createTycoonSync({context,dirty:()=>{count++;return flush},purseChanged:()=>purseEdits++})
 const run=(op,...args)=>app.run(op,['shared',...args])
 assert.ok(validTycoonData(app.state))
 assert.equal(run('fund','wallet',5001).ok,false)
 assert.equal(run('fund','wallet',1200).ok,true)
 assert.equal(ec.state.money,3800)
 assert.equal(run('fund','personal',70).ok,true);assert.equal(purse.host,10)
 assert.equal(purseEdits,1)
 assert.equal(run('buy','factory').ok,true)
 assert.equal(run('import','factory','ordinary',4).ok,true)
 assert.equal(ec.state.containers.bag.ordinary,8)
 const before=structuredClone(app.state)
 flush=false
 for(const args of [['withdraw','wallet',30],['fund','personal',1],['import','factory','ordinary',3],['produce','factory','juice']]){
  assert.equal(run(...args).ok,false)
  assert.deepEqual(app.state,before)
  assert.equal(ec.state.money,3800);assert.equal(purse.host,10);assert.equal(ec.state.containers.bag.ordinary,8)
 }
 assert.equal(purseEdits,1);assert.equal(count,8)
 assert.equal(new Set(app.state.ops).size,4)
 assert.ok(validTycoonData(app.snapshot()))
})

test('Two clients exchange compressed deltas; positions, command scope, replay after host restart and personal-purse sync',t=>{
 const {ec,context}=makeLocal()
 let clock=500,idx=0,commits=0,max=0,last
 const guestCtx=makeLocal(),hostPos={...SITES.factory,y:2},guestPos={...SITES.romeShop,y:3}
 const setup={now:()=>clock,notify(){},makeId:()=>String(++idx).padStart(24,'0')}
 const client=createTeamBridge({...setup,host:false,local:guestCtx.ec})
 const coop={teamVersion:1,homeVersion:1}
 const hostHome=createSweetHome({coop,guest:false,raw:{sweet:{v:1,build:{owned:{}},life:{purse:{host:0,guest:120}}}}})
 const guestHome=createSweetHome({coop,guest:true})
 const ctx=role=>({...context(role),personal:hostHome.state.life.purse,position:role==='guest'?guestPos:hostPos})
 const opt={coop,context:ctx,dirty:()=>{commits++;return true},purseChanged:()=>hostHome.touch()}
 let host,server
 function restart(raw){
  server=createTeamBridge({...setup,host:true,local:ec,execute:(op,[name,args],p,id)=>host.apply(name,args,'guest',id)})
  host=createTycoonSync({...opt,team:server,raw})
 }
 restart()
 const guest=createTycoonSync({coop,guest:true,raw:{tycoon:{v:5}},team:client,context:guestCtx.context})
 function roundTrip(){
  let reply
  for(let i=0;i<100;i++){
   clock+=240
   const cmd=structuredClone({...guestPos,...client.packet,...guest.extra(),...guestHome.extra()})
   if(cmd.teamCommand)last=structuredClone(cmd)
   host.receive(cmd);hostHome.receive(cmd);server.receive(cmd);server.receive(cmd)
   const packet=structuredClone({...hostPos,...server.packet,...host.extra(),...hostHome.extra()})
   if(packet.ty)max=Math.max(max,packet.ty.n)
   if(i%5!==0){guest.receive(packet);guest.receive(packet);guestHome.receive(packet);reply=client.receive(packet)??reply}
   if(!packet.ty&&!packet.sweet&&guest.ready&&guestHome.ready&&!client.packet.teamCommand)break
  }
  assert.equal(client.api.state.money,ec.state.money)
  assert.deepEqual(guest.state,host.state)
  assert.deepEqual(guestHome.state.life.purse,hostHome.state.life.purse)
  return reply
 }
 const act=(op,...args)=>{assert.ok(guest.run(op,['shared',...args]).queued);return roundTrip()}
 assert.equal(guest.ready,false)
 assert.equal(guest.run('fund',['shared','wallet',300]).ok,false)
 roundTrip()
 assert.equal(guest.ready,true)
 assert.equal(guest.run('fund',['host','wallet',10]).ok,false)
 assert.equal(guest.apply('fund',['shared','wallet',1]).ok,false)
 assert.ok(act('fund','wallet',2000).ok)
 assert.ok(act('fund','personal',100).ok)
 assert.equal(guestHome.state.life.purse.guest,20)
 assert.equal(host.run('buy',['shared','factory']).ok,true)
 assert.equal(act('buy','factory').ok,false)
 assert.equal(act('import','factory','ordinary',4).ok,false)
 assert.equal(host.run('import',['shared','factory','ordinary',4]).ok,true)
 assert.equal(host.run('produce',['shared','factory','juice']).ok,true)
 host.step(14);roundTrip()
 assert.equal(guest.state.orgs.shared.sites.factory.stock.juice,2)
 assert.equal(act('fund','wallet',125).ok,true)
 const prev=ec.state.money,n=commits
 assert.equal(prev,2875)
 const snap=host.snapshot()
 guest.receive(null);host.receive(null);assert.equal(guest.ready,false)
 restart({tycoon:snap})
 host.receive(last);server.receive(last)
 assert.equal(ec.state.money,prev);assert.equal(commits,n)
 roundTrip()
 assert.equal(guest.state.orgs.shared.sites.factory.stock.juice,2)
 assert.ok(max>=1)
 t.diagnostic('rejoin commits='+commits+'; largest revision '+max+' parts')
})

test('Refuse repeat, backwards time and uncommitted offline earnings; limit a long gap to one two-hour batch',()=>{
 const {context}=makeLocal()
 let wall=1700000000000,stored,write=true
 const setup=raw=>{
  const app=createTycoonSync({context,raw,wall:()=>wall,dirty(){if(!write)return false;stored=app.snapshot();return true}})
  return app
 }
 const initial=setup()
 for(const a of [['fund','wallet',1500],['buy','factory'],['import','factory','ordinary',4],['produce','factory','juice']])
  assert.equal(initial.run(a[0],['shared',...a.slice(1)]).ok,true)
 const old=stored
 assert.equal(old.savedAt,wall);assert.equal(old.orgs.shared.sites.factory.stock.juice??0,0)
 wall+=86400000
 write=false
 const blocked=setup({tycoon:old})
 assert.equal(blocked.resume(),0)
 assert.equal(blocked.state.orgs.shared.sites.factory.stock.juice??0,0)
 write=true
 const live=setup({tycoon:old})
 assert.equal(live.resume(),7200)
 assert.equal(stored.savedAt,wall)
 assert.equal(stored.orgs.shared.sites.factory.stock.juice,2)
 assert.equal(live.resume(),0)
 const frozen=stored
 assert.equal(setup({tycoon:stored}).resume(),0)
 wall-=86400000
 const rewound=setup({tycoon:frozen})
 assert.equal(rewound.resume(),0);assert.equal(rewound.snapshot().savedAt,frozen.savedAt)
 wall+=86400000
 assert.equal(setup({tycoon:rewound.snapshot()}).resume(),0)
 assert.deepEqual(stored,frozen)
})

test('Two-hour offline production uses real staff, supplies and titled transport; a second reload cannot duplicate it',t=>{
 const {ec,purse}=makeLocal()
 ec.state.money=10000
 assert.ok(ec.buy('trade').ok);assert.ok(ec.selectShip('fishing').ok)
 let wall=1700000000000,stored
 const context=role=>({wallet:ec.state,personal:purse,mode:'normal',position:SITES.farm,role,
  garage:{fleet:{quad:{owner:'host',hub:1,shared:true}}},boat:{x:-156,z:0}})
 function boot(raw){
  const app=createTycoonSync({raw,wall:()=>wall,context,dirty(){stored=app.snapshot();return true}})
  return app
 }
 const setup=boot()
 const run=(op,...args)=>{const a=setup.run(op,['shared',...args]);assert.equal(a.ok,true,op+' '+a.message)}
 run('fund','wallet',5000)
 for(const site of ['farm','factory','romeShop'])run('buy',site)
 for(const [site,role] of [['farm','farmer'],['farm','picker'],['farm','driver'],['factory','producer'],
   ['factory','sailor'],['romeShop','seller'],['romeShop','cashier']])run('hire',site,role)
 for(const n of [0,1]){run('prepare','farm',n);run('plant','farm',n,'banana');run('autoFarm','farm',n)}
 run('route','farm','factory','banana','quad',12,15)
 run('route','factory','romeShop','juice','trade',10,15)
 run('auto','factory','juice');run('open','romeShop',true)
 const live=boot({tycoon:stored}),away=boot({tycoon:stored})
 live.step(7200)
 wall+=4*3600*1000
 assert.equal(away.resume(),7200)
 const o=stored.orgs.shared
 assert.deepEqual(o,live.state.orgs.shared)
 assert.equal(o.staff.length,7)
 assert.ok(o.income>o.expenses)
 assert.equal(o.cash,5000-o.assets+o.income-o.expenses)
 assert.ok(o.sites.romeShop.salesCount>0&&o.sites.factory.produced>=o.sites.romeShop.salesCount)
 assert.ok(o.routes.every(r=>r.trips>0))
 const reopened=boot({tycoon:stored})
 assert.equal(reopened.resume(),0)
 assert.equal(reopened.state.orgs.shared.cash,o.cash)
 assert.equal(reopened.state.orgs.shared.income,o.income)
 assert.equal(ec.state.money,5000-VESSELS.trade.cost)
 t.diagnostic('7200 simulated seconds, daytime: income '+o.income+', expenses '+o.expenses+
  ', net '+(o.income-o.expenses)+', sales '+o.sites.romeShop.salesCount+', trips '+o.routes.map(r=>r.trips).join('/'))
})
