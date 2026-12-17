import test from 'node:test'
import assert from 'node:assert/strict'
import {ROMAN_CHAPTERS,ROMAN_JOBS,ARENA_TRIALS,romanObjective,romanStatus,treasuryUnlocked,newRomanQuests,cleanRomanQuests,validRomanQuests,applyRomanQuest} from '../src/roman-quests.js'
import {RACES,emptyActivities,cleanActivities,applyActivities,hippodromeRival} from '../src/adventure-activities.js'
const role='host'
function fixture(){
 const state=newRomanQuests(),ctx={role,position:{x:0,z:0,y:1},now:10,height:()=>1,wallet:{money:2,containers:{bag:{ordinary:25,choice:0,gold:0}}},
  roman:{venues:{served:{romeTheatre:1,pompeiBaths:1,romeCafe:1,ostiaInn:1},rooms:{host:'palace',guest:'palace'}},transit:{routes:{'ostia:rome':true}}},
  adventure:{best:{hippodrome:{host:16000}},fish:{carp:{count:1}}},economy:{stats:{sold:25,contracts:1}},tycoon:{orgs:{shared:{sites:{romeShop:{sold:1},capuaFarm:{}},deals:1}}}}
 const run=(q,i)=>applyRomanQuest(state,'quest:step',[q.id,i],ctx)
 function go(q,i){
  const pt=q.steps[i]
  ctx.position={x:pt.x,y:pt.jump?1.8:1,z:pt.z}
  ctx.now+=1
  let result
  for(let tries=0;tries<50;tries++){
   result=run(q,i)
   if(result.ok||!pt.beat)break
   ctx.now+=.11
  }
  assert.ok(result.ok,q.id+' #'+i+': '+result.message)
  return result
 }
 return {state,ctx,run,go}
}
test('roman journal is bounded, strict and rejects remote progression',()=>{
 const {state,ctx,run}=fixture(),q=ROMAN_CHAPTERS[0]
 assert.equal(ROMAN_CHAPTERS.length,8);assert.ok(ROMAN_JOBS.length>=20);assert.ok(ARENA_TRIALS.length>=4)
 assert.ok(validRomanQuests(state));assert.deepEqual(cleanRomanQuests(null),state)
 for(const raw of [null,{},[],{...state,chapter:999},{...state,completed:{foo:3}},{...state,tasks:{aaaa:{step:4}}}]){
  assert.ok(!validRomanQuests(raw));assert.ok(validRomanQuests(cleanRomanQuests(raw)))
 }
 for(const id of ['__proto__','constructor','toString',{},''])assert.equal(applyRomanQuest(state,'quest:step',[id,0],ctx).ok,false)
 assert.equal(run(q,0).ok,false)
 Object.assign(ctx.position,q.steps[0])
 assert.equal(run(q,1).ok,false);assert.equal(run(ROMAN_CHAPTERS[2],0).ok,false)
 assert.equal(ctx.wallet.money,2)
})
test('all eight chapters and two dozen challenges can be completed in sequence, with no repeat payouts',()=>{
 const {state,ctx,go,run}=fixture()
 const seq=[...ROMAN_CHAPTERS.slice(0,5),...ROMAN_JOBS,...ROMAN_CHAPTERS.slice(5),...ARENA_TRIALS]
 assert.equal(new Set(seq.map(x=>x.id)).size,seq.length)
 for(const q of seq){
  for(const [i,p] of q.steps.entries()){
   assert.equal(romanObjective(state,q.id,ctx.now)?.step,i,q.id)
   assert.ok(Number.isFinite(p.x+p.z))
   go(q,i)
   assert.ok(validRomanQuests(state));assert.deepEqual(cleanRomanQuests(JSON.parse(JSON.stringify(state))),state)
   assert.equal(run(q,i).ok,false,q.id+' duplicate step')
  }
  const paid=ctx.wallet.money
  assert.ok(state.completed[q.id]);assert.equal(treasuryUnlocked(state),state.chapter>=3)
  assert.equal(applyRomanQuest(cleanRomanQuests(state),'quest:step',[q.id,q.steps.length-1],ctx).ok,false)
  assert.equal(ctx.wallet.money,paid)
 }
 assert.equal(state.chapter,8);assert.equal(romanStatus(state).level,8)
 assert.equal(romanStatus(state).name,'Банановый патриций')
 assert.ok(ctx.wallet.containers.bag.ordinary<25)
})
test('co-op relay requires different players and recovers after timeout, records a shared first finish only once',()=>{
 const {ctx,state,go,run}=fixture(),q=ARENA_TRIALS.find(t=>t.id==='relay')
 ctx.cooperative=true;ctx.peer={x:327,z:-57,y:1}
 go(q,0);ctx.position={...q.steps[1],y:1};ctx.now+=2
 assert.equal(run(q,1).ok,false)
 ctx.now+=100
 assert.equal(romanObjective(state,q.id,ctx.now).step,0)
 go(q,0)
 for(let i=1;i<q.steps.length;i++){
  ctx.role=i%2?'guest':'host';ctx.peer=ctx.position;go(q,i)
 }
 assert.equal(state.completed[q.id],3)
 const paid=ctx.wallet.money
 ctx.now+=30
 for(let i=0;i<q.steps.length;i++){ctx.role=i%2?'guest':'host';ctx.peer=ctx.position;go(q,i)}
 assert.equal(ctx.wallet.money,paid)
})
test('objective validation preflights cargo, career and arena rules',()=>{
 const {ctx,go,run,state}=fixture()
 const q=ROMAN_JOBS.find(t=>t.steps.some(p=>p.cost))
 const i=q.steps.findIndex(p=>p.cost)
 for(let j=0;j<i;j++)go(q,j)
 ctx.wallet.containers.bag.ordinary=0;ctx.position={...q.steps[i],y:1}
 const raw=JSON.stringify(state);assert.equal(run(q,i).ok,false)
 assert.equal(raw,JSON.stringify(state));assert.equal(ctx.wallet.containers.bag.ordinary,0)
 const p=ARENA_TRIALS.find(t=>t.steps.some(x=>x.jump))
 go(p,0);ctx.position={...p.steps[1],y:1};ctx.now+=1
 assert.equal(run(p,1).ok,false)
})
test('both Hippodrome courses use chariots, independent rival, shared start, gated best-time reward and durable records',()=>{
 const races=RACES.filter(t=>t.rival)
 assert.equal(races.length,2)
 for(const r of races){
  const s=emptyActivities(),ctx={now:1,author:'host',position:{},wallet:{money:0},cooperative:true}
  const run=(op,...args)=>applyActivities(s,op,args,ctx)
  const at=i=>{const [x,z]=r.points[i];ctx.position={x,z,ride:'chariot'}}
  at(0);ctx.position.ride='bike';assert.equal(run('race',r.id).ok,false)
  at(0);assert.ok(run('race',r.id).ok)
  ctx.author='guest';assert.ok(run('race',r.id).ok)
  assert.equal(s.live.race.host.start,s.live.race.guest.start)
  const rival=hippodromeRival(r,r.rival/2)
  assert.ok(Number.isFinite(rival.x+rival.z+rival.yaw))
  assert.equal(run('check',2).ok,false)
  const start=s.live.race.guest.start
  for(let i=1;i<r.points.length;i++){at(i);ctx.now=start+(r.rival-2)*i/(r.points.length-1);assert.ok(run('check',i).ok,'point '+i)}
  assert.equal(cleanActivities(s).best[r.id].guest,(r.rival-2)*1000)
  assert.ok(ctx.wallet.money>24)
 }
})
