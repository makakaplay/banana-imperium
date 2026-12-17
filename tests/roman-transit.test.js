import test from 'node:test'
import assert from 'node:assert/strict'
import {ROMAN_STOPS,applyRomanTransit,normalizeRomanTransit,transportAt,transitOptions,transitPath} from '../src/roman-transit.js'
function fixture(money=500){
 const state={transit:normalizeRomanTransit(null)}
 const ctx={now:1.04,position:ROMAN_STOPS.rome,wallet:{money},role:'host'}
 const run=(op,...args)=>applyRomanTransit(state,'transit.'+op,args,ctx)
 const ride=()=>transportAt(state,ctx.role,ctx.now)
 return {state,ctx,run,ride}
}
test('A host validates location, fares, actor, vehicle, funds, input and unearned express',()=>{
 const {state,ctx,run,ride}=fixture(0)
 const buy=()=>run('ticket','rome','pompei')
 const bad=()=>{assert.equal(buy().ok,false);assert.equal(ride(),null)}
 bad();ctx.wallet.money=100
 ctx.position={x:0,z:0};bad()
 ctx.position={...ROMAN_STOPS.rome,ride:'bike'};bad()
 ctx.position=ROMAN_STOPS.rome
 for(const args of [['rome','rome'],['rome','pompei',-10],['__proto__','rome'],['rome','bad']])assert.equal(run('ticket',...args).ok,false)
 assert.equal(run('express','rome','pompei').ok,false)
 assert.equal(run('leave').ok,false)
 assert.equal(run('board').ok,false)
 assert.equal(ctx.wallet.money,100)
 assert.ok(buy().ok)
 const price=ride().fare
 assert.equal(ctx.wallet.money,100-price)
 assert.equal(buy().ok,false)
 assert.equal(ctx.wallet.money,100-price)
 assert.equal(run('leave').ok,true);assert.equal(run('leave').ok,false)
 assert.ok(ctx.wallet.money<=100)
 assert.deepEqual(normalizeRomanTransit({tickets:{__proto__:[],host:{from:'bad'}}}),normalizeRomanTransit(null))
 assert.deepEqual(normalizeRomanTransit(state.transit),state.transit)
})
test('Paired tickets board a single coach with separate seats and a clock-driven trip across reload',()=>{
 const {ctx,state,run,ride}=fixture()
 const route=transitOptions(state,'host',ctx.now,'rome').find(e=>e.to==='capua')
 assert.ok(route.fare>0&&route.fare<30&&!route.express)
 for(const role of ['host','guest']){
  ctx.role=role
  assert.ok(run('ticket','rome','capua').ok)
  assert.ok(run('board').ok)
  assert.equal(run('board').ok,false)
  ctx.now+=1
 }
 assert.equal(ctx.wallet.money,500-2*route.fare)
 assert.equal(ride().depart,route.depart)
 assert.equal(run('leave').ok,false)
 ctx.now=(route.depart+route.arrive)/2
 const snapshot=JSON.parse(JSON.stringify(state))
 assert.deepEqual(normalizeRomanTransit(snapshot.transit),state.transit)
 const a=transportAt(state,'host',ctx.now),b=ride()
 assert.equal(a.stage,'moving')
 assert.notEqual(a.x+','+a.z,b.x+','+b.z)
 assert.equal(a.coachX,b.coachX);assert.equal(a.coachZ,b.coachZ)
 assert.ok(Number.isFinite(a.yaw))
 assert.ok(Math.hypot(a.x-ctx.position.x,a.z-ctx.position.z)>30)
 ctx.now=route.arrive+1
 for(const role of ['guest','host']){
  ctx.role=role
  assert.equal(ride().stage,'arrived')
  const result=run('leave')
  assert.ok(result.ok)
  assert.ok(Math.hypot(result.x-ROMAN_STOPS.capua.x,result.z-ROMAN_STOPS.capua.z)<2.5)
  assert.equal(ride(),null)
 }
 assert.equal(state.transit.routes['capua:rome'],true)
 ctx.position=ROMAN_STOPS.capua
 assert.ok(run('express','capua','rome').ok)
 assert.ok(ride().fast&&ride().arrive-ride().depart<route.duration)
 assert.equal(ctx.wallet.money,500-2*route.fare-ride().fare)
})
test('Missed coaches cannot teleport; rebooking uses an already paid ticket and requires the original stop',()=>{
 const {ctx,run,ride}=fixture()
 assert.ok(run('ticket','rome','ostia').ok)
 const cost=ride().fare
 ctx.now=ride().arrive+100
 assert.equal(ride().stage,'missed')
 ctx.position=ROMAN_STOPS.ostia
 assert.equal(run('board').ok,false)
 ctx.position=ROMAN_STOPS.rome
 assert.ok(run('board').ok)
 assert.ok(ride().boarded&&ride().depart>ctx.now)
 assert.equal(ctx.wallet.money,500-cost)
})
test('Directional path graph trims shared junctions and bounds all projected coach seats',()=>{
 const {ctx,state,run,ride}=fixture()
 for(const stop of Object.values(ROMAN_STOPS)){
  ctx.position=stop
  const options=transitOptions(state,ctx.role,ctx.now,stop.id)
  assert.ok(options.length)
  for(const trip of options){
   const line=transitPath(stop.id,trip.to)
   assert.deepEqual(line[0],[stop.x,stop.z])
   assert.deepEqual(line.at(-1),[ROMAN_STOPS[trip.to].x,ROMAN_STOPS[trip.to].z])
   assert.deepEqual(line,transitPath(trip.to,stop.id).slice().reverse())
   assert.ok(run('ticket',stop.id,trip.to).ok)
   assert.ok(run('board').ok)
   const {depart,arrive}=ride()
   let prev=null
   for(let i=0;i<=200;i++){
    ctx.now=depart+(arrive-depart)*i/200
    const here=ride()
    assert.ok(Number.isFinite(here.x+here.z+here.yaw))
    if(prev)assert.ok(Math.hypot(here.x-prev.x,here.z-prev.z)<6)
    prev=here
   }
   ctx.now=arrive+1
   assert.ok(run('leave').ok)
  }
 }
})
test('Live 3D traffic groups two seats into a coach, draws the ferry, streams out and releases resources',async()=>{
 const {createRomanTraffic}=await import('../src/roman-traffic.js')
 const {Scene}=await import('three')
 const scene=new Scene()
 const traffic=createRomanTraffic({scene,world:{height:()=>2.35}})
 const {ctx,state,run,ride}=fixture()
 for(const [from,to] of [['rome','capua'],['junglePier','romePier']]){
  ctx.position=ROMAN_STOPS[from]
  for(const role of ['host','guest']){
   ctx.role=role
   assert.ok(run('ticket',from,to).ok)
   assert.ok(run('board').ok)
  }
  ctx.now=ride().depart+4
  const p=ride()
  traffic.frame(state,ctx.role,ctx.now,p)
  const vehicles=scene.children[0].children.filter(c=>c.visible&&c.userData.line)
  assert.equal(vehicles.length,1)
  assert.equal(p.marine,from==='junglePier')
  let triangles=0,calls=0
  vehicles[0].traverse(n=>{
   if(n.isMesh){
    calls++;const pos=n.geometry.attributes.position
    assert.ok([...pos.array].every(Number.isFinite))
    triangles+=pos.count/3
   }
  })
  assert.ok(triangles>=300&&triangles<10000,triangles)
  assert.ok(calls<=10)
  ctx.now=ride().arrive+1
  for(const role of ['host','guest']){
   ctx.role=role
   assert.ok(run('leave').ok)
  }
 }
 traffic.frame(state,ctx.role,ctx.now,{x:-500,z:-50})
 assert.ok(!scene.children[0].children.some(c=>c.visible))
 traffic.dispose()
 assert.equal(scene.children.length,0)
})
