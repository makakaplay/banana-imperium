import test from 'node:test'
import assert from 'node:assert/strict'
import {LIVING_EVENTS,eventsAt,upcomingEvents,eventObjective,applyLivingEvent,cleanEvents,RESIDENTS,residentAt,beatOpen,residentActivity} from '../src/living-events.js'

function game(time=0,seed=91){
  const state={time,seed,events:{},reputation:{},rewards:{}}
  const ctx={position:{x:-420,z:32},wallet:{money:42,containers:{bag:{ordinary:4,choice:0,gold:0}}},bagCapacity:30,role:'host'}
  const run=(op,...args)=>applyLivingEvent(state,op,args,ctx)
  return {state,ctx,run}
}
test('world calendar: reproducible windows, regional rotation, all festivals reachable, bounded population',()=>{
 const found=new Set(),ids=new Set()
 assert.equal(LIVING_EVENTS.length,25)
 for(let t=0;t<780*42;t+=33){
  const active=eventsAt(t,91)
  assert.deepEqual(active,eventsAt(t,91))
  assert.ok(active.length<=4)
  assert.equal(new Set(active.map(q=>q.id)).size,active.length)
  for(const ev of active){
   assert.ok(ev.start<=t && t<ev.end)
   found.add(ev.kind);ids.add(ev.id)
   assert.ok(ev.stations.length>=2)
   assert.equal(ev.id,eventsAt(ev.start,91).find(q=>q.kind===ev.kind)?.id)
   assert.ok(!eventsAt(ev.end,91).some(q=>q.id===ev.id))
  }
 }
 assert.equal(found.size,25)
 assert.ok(ids.size>100)
 assert.ok(eventsAt(0,91).some(q=>q.kind==='bananaFest'))
 assert.notDeepEqual(eventsAt(380,91).map(q=>q.kind),eventsAt(380,3521).map(q=>q.kind))
 const plan=upcomingEvents(400,91,8)
 assert.equal(plan.length,8)
 assert.ok(plan.every((q,i)=>q.festival&&q.start>(i?plan[i-1].start:400)))
})
test('two players contribute to one race, save, reconnect, one reward, never from a remote/stale click',()=>{
 const {state,ctx,run}=game()
 const ev=eventsAt(0,state.seed).find(q=>q.kind==='bananaFest')
 ctx.position={x:246,z:-4}
 assert.equal(run('event.join',ev.id).ok,false)
 for(let i=0;i<ev.stations.length;i++){
   const point=eventObjective(state,ev,ctx.role)
   assert.equal(point.station,i)
   ctx.position=point
   ctx.role=i%2?'guest':'host'
   state.time+=2
   assert.equal(run('event.action',ev.id,99).ok,false)
   const result=i===0?run('event.join',ev.id):i===ev.stations.length-1?run('event.claim',ev.id):run('event.action',ev.id,i)
   assert.equal(result.ok,true,result.message)
   state.events=cleanEvents(JSON.parse(JSON.stringify(state.events)))
 }
 assert.ok(eventObjective(state,ev,'guest').done)
 const total=ctx.wallet.money
 assert.ok(total>42+ev.reward)
 assert.deepEqual(state.rewards,{town_bananaFest:1})
 assert.ok(state.reputation.jungle>0)
 assert.equal(run('event.claim',ev.id).ok,false)
 state.time=ev.end+1
 assert.equal(run('event.join',ev.id).ok,false)
 assert.equal(ctx.wallet.money,total)
})
test('late race restarts safely; no orphan progress or synthetic reward',()=>{
 const {state,ctx,run}=game()
 const ev=eventsAt(0,state.seed).find(q=>q.kind==='bananaFest')
 ctx.position=ev.stations[0]
 assert.ok(run('event.join',ev.id).ok)
 state.time+=ev.limit+1
 assert.equal(eventObjective(state,ev,'host').station,0)
 ctx.position=ev.stations[1]
 assert.equal(run('event.action',ev.id,1).ok,false)
 ctx.position=ev.stations[0]
 assert.ok(run('event.join',ev.id).ok)
 assert.equal(ctx.wallet.money,42)
 assert.deepEqual(cleanEvents({constructor:{},ev_foo_1:{},ev_bananaFest_0:{step:103,by:1,started:0}}),{})
})
test('all 25 events can be finished solo in the physical station order; paid actions consume real stock',()=>{
 const done=new Set()
 for(let t=0;t<780*42;t+=21){
  for(const ev of eventsAt(t,91)){
   if(done.has(ev.kind)||t+30>ev.end)continue
   const {state,ctx,run}=game(t)
   for(let i=0;i<ev.stations.length;i++){
    const station=ev.stations[i]
    ctx.position=station
    const action=()=>i===0?run('event.join',ev.id):i===ev.stations.length-1?run('event.claim',ev.id):run('event.action',ev.id,i)
    if(station.beat){
     for(let j=0;j<20&&!beatOpen(state.time,ev,i);j++)state.time+=.29
    }
    if(ev.cost&&i===ev.stations.length-1){
     ctx.wallet.containers.bag.ordinary=0
     assert.equal(action().ok,false)
     ctx.wallet.containers.bag.ordinary=4
    }
    const result=action()
    assert.equal(result.ok,true,ev.kind+'/'+i+': '+result.message)
    state.time+=2
   }
   assert.equal(ctx.wallet.money,42+ev.reward)
   assert.equal(ctx.wallet.containers.bag.ordinary,4-(ev.cost||0))
   done.add(ev.kind)
  }
 }
 assert.equal(done.size,25)
})
test('workers, guards and rain shelter; no purchases from home or exploiting the vendor stand',()=>{
 assert.equal(residentActivity('citizen',.07,'clear'),'home')
 assert.equal(residentActivity('guard',.07,'clear'),'patrol')
 assert.equal(residentActivity('dock',.46,'storm'),'shelter')
 assert.equal(residentActivity('farmer',.39,'clear'),'work')
 assert.equal(residentActivity('citizen',.54,'clear'),'market')
 assert.equal(residentActivity('citizen',.73,'clear'),'leisure')
 const {state,ctx,run}=game()
 const person=RESIDENTS.find(q=>q.sells)
 let npc
 for(let t=0;t<2*780;t+=2){
  state.time=t;npc=residentAt(person,t,state.seed)
  if(npc.open)break
 }
 assert.ok(npc.open)
 ctx.position=npc
 assert.equal(run('npc.talk',person.id).ok,true)
 ctx.bagCapacity=4
 assert.equal(run('npc.buy',person.id).ok,false)
 ctx.bagCapacity=30
 assert.equal(run('npc.buy',person.id).ok,true)
 assert.equal(ctx.wallet.containers.bag.choice,1)
 assert.equal(ctx.wallet.money,31)
 state.events=cleanEvents(state.events)
 assert.equal(run('npc.buy',person.id).ok,false)
 ctx.role='guest';state.reputation[person.region]=100
 assert.equal(run('npc.buy',person.id).ok,true)
 assert.equal(ctx.wallet.money,22)
 state.time=780*.72
 assert.equal(run('npc.buy',person.id).ok,false)
})
