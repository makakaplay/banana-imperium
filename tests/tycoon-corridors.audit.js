// Separate from npm test so that fast ledger tests do not depend on rendering
// the full procedural districts. Run: node tests/tycoon-corridors.audit.js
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
import {ROMAN_STOPS,applyRomanTransit,transportAt,transitOptions} from '../src/roman-transit.js'
import {routePosition} from '../src/tycoon-freight.js'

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
  let rides=0,samples=0
  for(const [from,stop] of Object.entries(ROMAN_STOPS))for(const {to} of transitOptions({},'host',0,from)){
    const state={},ctx={position:stop,wallet:{money:100},role:'host',now:0}
    assert.ok(applyRomanTransit(state,'transit.ticket',[from,to],ctx).ok)
    assert.ok(applyRomanTransit(state,'transit.board',[],ctx).ok)
    const {depart,arrive}=state.transit.tickets.host
    for(let i=0;i<800;i++){
      const {coachX:x,coachZ:z,marine}=transportAt(state,'host',depart+(arrive-depart)*i/800)
      const msg=from+' → '+to+' obstructed near '+x+' / '+z
      assert.ok(!collision(x,z,.83),msg)
      assert.ok(marine?landSample(x,z)<.14:height(x,z)>.2,msg+' (terrain)')
      ++samples
    }
    const a=transportAt(state,'host',arrive)
    assert.ok(!collision(a.x,a.z,.35)&&height(a.x,a.z)>.2,from+' → '+to+' blocked landing')
    rides++
  }
  console.log(quality+': '+rides+' paid routes, '+samples+' passenger path samples, all landings safe')
  let checked=0,routes=0
  for(const [from,a] of Object.entries(SITES))for(const [to,b] of Object.entries(SITES)){
    if(from===to)continue
    routes++
    const land=a.region===b.region
    const route={phase:'transit',duration:500,from,to,speed:land?10:15}
    for(let i=0;i<=500;++i){
      const {x,z}=routePosition({...route,remaining:i})
      assert.ok(Number.isFinite(x+z))
      assert.ok(!collision(x,z),from+' → '+to+' obstructed near '+x+' / '+z)
      if(land)assert.ok(height(x,z)>.2,from+' → '+to+' submerged near '+x+' / '+z)
      ++checked
    }
  }
  console.log(quality+': '+routes+' routes, '+checked+' projected positions; no collider overlap, dry land corridors')
}
