import test from 'node:test'
import assert from 'node:assert/strict'
import {port,marina,bed,ground,doors,gates,blocks,G,outside,stops,venues,roads,pt,roadDistance,lines,distance} from '../src/nova/atlas.js'
import {Group,Matrix4,Vector3} from 'three'
import {metro} from '../src/nova/rail.js'
import {kit} from '../src/nova/kit.js'
import {train,track,departures,period,trip,taxiPath,pickup} from '../src/nova/transit.js'
test('Shores, entries, bridge decks and foundations',()=>{
 for(const item of [port,marina,...doors,...gates,...blocks])assert.equal(ground(item.x,item.z),G,item.name)
 for(const p of [port,marina])assert.ok(bed(p.shipX,p.shipZ)<-2)
 for(const p of [...blocks,...venues])assert.ok(roadDistance(p.x,p.z)>=15)
 for(const [i,p] of blocks.entries())for(const other of blocks.slice(i+1))assert.ok(distance(p,other)>25)
 assert.ok(venues.filter(v=>!outside(v)).length+blocks.length>=300)
 for(const p of gates)assert.ok(roadDistance(p.x,p.z)>=14,p.name)
 for(const p of blocks)for(const v of gates)assert.ok(distance(p,v)>15,v.name)
 for(const z of roads)assert.equal(ground(160,pt(160,z).z),G)
})
test('Timetable, direction, dwell, geometry and reversal at both termini',()=>{
 const seen=new Set()
 for(const l of [0,1])for(let i=0;i<28;i++){
  const t=i*period+2,v=train(l,0,t),s=stops[v.id]
  assert.equal(v.open,true);assert.ok(distance(s,v)<5)
  assert.equal(departures(l,v.id,t)[0].k,0)
  assert.ok(departures(l,v.id,t)[0].ready)
  assert.equal(v.cars.length,4)
  assert.equal(train(l,0,t+6).open,false)
  assert.equal(train(l,0,t+period).id,v.next)
  seen.add(v.id)
 }
 assert.equal(seen.size,15);assert.deepEqual(lines.map(a=>a[4]),[4,4])
 for(const level of [-1,0,1])assert.equal(stops.filter(s=>s.level===level).length,level===-1?7:4)
})
test('Surface tracks keep a clear corridor past towers and all venue lots',()=>{
 for(const l of [0,1])for(let n=0;n<=700;n++)for(const d of [-1,1]){
  const p=track(l,n/100,d)
  if(p.y<1.6)continue
  for(const v of [...blocks,...venues])assert.ok(distance(p,v)>14,[v.name||v.n,p.x,p.z].join(' '))
 }
})
test('Rendered rail bed supports every carriage through tunnel transitions and terminal reversals',()=>{
 const root=new Group(),materials=kit(true),frame=metro(materials,root,true)
 const rails=root.getObjectByName('NOVARIUS guideway')
 const bed=[]
 const matrix=new Matrix4()
 for(const batch of rails.children){
  for(let i=0;i<batch.count;i++){
   batch.getMatrixAt(i,matrix)
   const size=new Vector3().setFromMatrixScale(matrix)
   if(Math.abs(size.x-3.7)<.001)bed.push(matrix.clone().invert())
  }
 }
 assert.ok(bed.length>1000)
 const v=new Vector3()
 for(const l of [0,1])for(let tick=0;tick<2240;tick++){
  const t=tick/10,trainNow=train(l,0,t)
  if(tick%40===0){
   frame(trainNow,t,{kind:'train',l,k:0},trainNow.y<2.66)
   assert.ok(rails.visible)
  }
  for(const [i,p] of trainNow.cars.entries()){
   if(i){
    const prev=trainNow.cars[i-1]
    assert.ok(Math.abs(Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z)-7.6)<.02)
   }
   assert.ok(bed.some(inverse=>{
    v.set(p.x,p.y-.83,p.z).applyMatrix4(inverse)
    return Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<.51
   }),[l,t,i].join('/'))
  }
 }
 materials.free(root);materials.dispose()
})
test('Taxi across two island bridges follows a continuous road',()=>{
 const route=taxiPath(pickup(pt(-676,-165)),pickup(pt(676,96)))
 for(let i=0;i<130;i+=.3){const p=trip(route,i);assert.equal(roadDistance(p.x,p.z),0)}
})
