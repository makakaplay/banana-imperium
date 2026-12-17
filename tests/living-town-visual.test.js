import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createLivingTown} from '../src/living-town.js'
import {createPopulation} from '../src/npc.js'
import {eventsAt,applyLivingEvent,beatOpen} from '../src/living-events.js'
import {landSample} from '../src/world.js'

test('all stations selectable on Low, including zero decorative residents, after region changes, without leaked meshes',()=>{
 const scene=new T.Scene(),world={height:landSample}
 const state={time:0,seed:91,events:{},reputation:{},rewards:{}}
 const ctx={position:null,wallet:{money:42,containers:{bag:{ordinary:30,choice:0,gold:0}}},bagCapacity:30,role:'host'}
 const api={state,role:'host',ready:true,run:(op,args)=>applyLivingEvent(state,op,args,ctx)}
 const layer=createLivingTown({scene,world,api,quality:'low'}),done=new Set()
 layer.setQuality('low',0)
 let peak=0
 const root=scene.children[0]
 for(let t=0;t<42*780;t+=30){
  for(const event of eventsAt(t,state.seed)){
   if(done.has(event.kind)||t+36>event.end)continue
   state.time=t
   for(const [i,p] of event.stations.entries()){
    if(p.beat)for(let k=0;k<32&&!beatOpen(state.time,event,i);k++)state.time+=.125
    ctx.position={x:p.x,z:p.z,y:world.height(p.x,p.z)}
    layer.frame(.016,{time:state.time,position:ctx.position})
    const hit=layer.nearest(ctx.position)
    assert.equal(hit?.id,event.id,event.kind+': '+hit?.label)
    assert.equal(hit.station,i)
    assert.ok(root.children.some(q=>q.visible&&q.name==='Площадь • prop.signal'))
    assert.ok(root.children.some(q=>q.visible&&q.name==='Площадь • prop.'+(p.prop==='festival'?event.kind:p.prop)))
    const result=layer.interact(hit)
    assert.equal(result.ok,true,event.kind+' '+result.message)
    const active=root.children.filter(q=>q.visible)
    peak=Math.max(peak,active.length)
    for(const mesh of active){
     assert.ok(mesh.count<=mesh.instanceMatrix.count)
     assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius))
     assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    }
    state.time+=2
   }
   done.add(event.kind)
   layer.frame(10,{time:state.time,position:{x:-600,z:-240}})
   assert.equal(root.children.length,0)
  }
 }
 assert.equal(done.size,25)
 assert.ok(peak<35,'Low peak: '+peak)
 layer.dispose();assert.equal(scene.children.length,0)
})
test('real crowd returns at dawn, seeks cover in rain and disables duplicate fauna',()=>{
 const scene=new T.Scene()
 const pop=createPopulation({scene,height:()=>1,quality:'medium'})
 function sample(clock,weather,livingFauna=true){
  for(let i=0;i<30;i++)pop.update(.08,{x:239,z:1,clock,weather,livingFauna})
  const visible=pop.group.children.filter(b=>b.visible)
  return {count:visible.reduce((sum,o)=>sum+o.count,0),cover:visible.some(b=>b.name.includes('rainCowl')),gulls:visible.some(b=>b.name.includes('gull'))}
 }
 const night=sample(.02,'clear')
 const morning=sample(.39,'clear')
 const storm=sample(.50,'storm')
 const legacy=sample(.41,'clear',false)
 assert.ok(night.count<morning.count)
 assert.ok(!morning.cover&&storm.cover)
 assert.ok(!morning.gulls&&legacy.gulls)
 pop.dispose();assert.equal(scene.children.length,0)
})
test('a follow camera under a marquee never looks through the beam, and the station still works',()=>{
 const scene=new T.Scene(),world={height:landSample}
 const state={time:155,seed:57,events:{},reputation:{},rewards:{}}
 const e=eventsAt(state.time,state.seed).find(p=>p.kind==='bananaFest')
 const position={x:e.x,z:e.z},camera={position:{x:e.x,z:e.z,y:world.height(e.x,e.z)+2.23}}
 const layer=createLivingTown({scene,world,api:{state,role:'host'},quality:'low'})
 const frame=()=>layer.frame(.02,{time:state.time,position,camera})
 frame()
 assert.equal(layer.nearest(position).id,e.id)
 assert.ok(!scene.getObjectByName('Площадь • prop.bananaFest')?.visible)
 camera.position.z-=5
 frame()
 assert.ok(scene.getObjectByName('Площадь • prop.bananaFest')?.visible)
 layer.dispose()
})
