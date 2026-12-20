// Separate geometry audit: node tests/living-town-spots.audit.js
import {LIVING_EVENTS,RESIDENTS,residentAt} from '../src/living-events.js'
import assert from 'node:assert/strict'
import {buildRomanRegion} from '../src/roman-regions.js'
import {buildRome} from '../src/rome.js'
import {buildJungle} from '../src/jungle.js'
import {buildDiscovery} from '../src/adventure-scenery.js'
import {ISLANDS} from '../src/adventure-world.js'
import {landSample} from '../src/world.js'
import {HOMES} from '../src/homes.js'
import {PLOTS} from '../src/sweet-build.js'
import {createSpatialBins} from '../src/performance.js'
import {SITES} from '../src/tycoon-catalog.js'
import {siteGeometry} from '../src/tycoon-fixtures.js'


for(const quality of ['low','medium']){
  const decks=[],bins=createSpatialBins(10),scratch=[]
  function height(x,z){
    let h=landSample(x,z)
    for(const d of decks)if(Math.abs(d.x-x)<=d.rx&&Math.abs(d.z-z)<=d.rz)h=Math.max(h,d.y)
    return h
  }
  function collision(x,z,r=.84){
    return bins.query(x,z,r,scratch).some(o=>{
      const dx=Math.abs(x-o.x),dz=Math.abs(z-o.z)
      return o.halfX
        ? Math.max(0,dx-o.halfX)**2+Math.max(0,dz-o.halfZ)**2<r*r
        : dx*dx+dz*dz<(r+o.r)**2
    })
  }
  const scene={
    height,quality,enterableHomes:true,
    deck:(x,z,y,rx,rz)=>decks.push({x,z,y,rx,rz}),
    collider:(x,z,r,opt)=>bins.put({x,z,r,...opt}),
    interact:()=>{}
  }
  buildRome(scene);buildJungle(scene)
  for(const id of ['ostia','pompei','capua'])buildRomanRegion(scene,id)
  for(const island of ISLANDS)buildDiscovery(scene,island)
  for(const s of Object.values(SITES)){
    const g=siteGeometry(s,{})
    for(const b of g.boxes)bins.put(b)
    decks.push(...g.decks)
  }
  // Hull of every possible player plot + all guest houses, rather than one
  // conveniently empty save. Do not claim a visual or vehicle-physics test.
  for(const p of PLOTS)bins.put({x:p.x,z:p.z,halfX:p.size/2,halfZ:p.size/2})
  for(const h of HOMES)bins.put({x:h.x,z:h.z,halfX:h.w,halfZ:h.d})


 let samples=0
 const errors=new Map()
 function check(id,p,r=.4){
  const {x,z}=p
  if(height(x,z)<.18||collision(x,z,r)){
   if(!errors.has(id))errors.set(id,[x,z,height(x,z),collision(x,z,r)])
  }
  samples++
 }
 for(const ev of LIVING_EVENTS)for(const p of ev.stations)check(ev.kind+'-'+p.prop,p,p.prop==='festival'?1.5:.65)
 for(const npc of RESIDENTS){
  const [x,z]=npc.work
  if(npc.sells)check(npc.id+'-shop',{x:x+1.3,z},.67)
  for(const rain of [0,.45,.95])for(let t=0;t<780;t+=.33){
   const p=residentAt(npc,t,1,{rain,id:rain>.1?'rain':'clear'})
   if(!p.hidden)check(npc.id,p)
  }
 }
 assert.deepEqual(Object.fromEntries(errors),{})
 console.log(quality+': '+samples+' sampled positions; all stations and '+RESIDENTS.length+' routes clear and dry')
}
