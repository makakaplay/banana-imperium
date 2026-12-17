// Run separately: node tests/roman-quests-spots.audit.js. Test the final
// collision geometry, including independently streamed cities. Not an FPS test.
import assert from 'node:assert/strict'
import {buildRome} from '../src/rome.js'
import {buildDiscovery} from '../src/adventure-scenery.js'
import {landSample} from '../src/world.js'
import {arenaDeck} from '../src/rome/arena-deck.js'
import {createSpatialBins} from '../src/performance.js'
import {PLOTS} from '../src/sweet-build.js'
import {SITES} from '../src/tycoon-catalog.js'
import {siteGeometry} from '../src/tycoon-fixtures.js'
import {ROMAN_TASKS} from '../src/roman-quests.js'
import {RACES,hippodromeRival} from '../src/adventure-activities.js'
import {romanDoors} from '../src/roman-venues.js'
import {HOMES} from '../src/homes.js'
const region=await import('../src/roman-regions.js')
const rooms=await import('../src/roman-interiors.js').catch(e=>{if(e.code!=='ERR_MODULE_NOT_FOUND')throw e})
const dryRun=process.argv.includes('--preview')
for(const quality of ['low','medium']){
 const bins=createSpatialBins(10),scratch=[],decks=[],interactions=romanDoors()
 function height(x,z){
  let h=Math.max(landSample(x,z),arenaDeck(x,z))
  for(const d of decks)if(Math.abs(d.x-x)<=d.rx&&Math.abs(d.z-z)<=d.rz)h=Math.max(h,d.y)
  return h
 }
 function blocked(x,z,r=.45){
  const y=height(x,z)
  return bins.query(x,z,r,scratch).some(o=>{
   if(o.gateOpen||o.height!==undefined&&y>=o.y+o.height)return false
   const dx=Math.abs(o.x-x),dz=Math.abs(o.z-z)
   return o.halfX?Math.max(0,dx-o.halfX)**2+Math.max(0,dz-o.halfZ)**2<r*r:dx*dx+dz*dz<(r+o.r)**2
  })
 }
 const ctx={quality,height,enterableHomes:true,roman:()=>({quests:{chapter:8},venues:{rooms:{host:'palace'}}}),
  collider(x,z,r,opt){const obj={x,z,r,y:height(x,z),...opt};bins.put(obj);return obj},
  deck(x,z,y,rx,rz){decks.push({x,z,y,rx,rz})},interact(o){interactions.push(o)}}
 buildRome(ctx);buildDiscovery(ctx,{id:'rome'})
 if(region?.buildRomanRegion)for(const id of ['ostia','pompei','capua'])region.buildRomanRegion(ctx,id)
 if(rooms?.buildRomanInterior)rooms.buildRomanInterior(ctx,'palace')
 if(!dryRun){assert.ok(region?.buildRomanRegion);assert.ok(rooms?.buildRomanInterior)}
 for(const s of Object.values(SITES)){
  const g=siteGeometry(s,{})
  for(const b of g.boxes)bins.put(b)
  decks.push(...g.decks)
 }
 for(const p of PLOTS)bins.put({x:p.x,z:p.z,halfX:p.size/2,halfZ:p.size/2})
 for(const h of HOMES)bins.put({x:h.x,z:h.z,halfX:h.w,halfZ:h.d})
 let n=0
 const errors=new Map()
 function check(id,x,z,clearance){
  n++
  if((height(x,z)>.1&&!blocked(x,z,clearance))||errors.has(id))return
  const best=[]
  for(let d=0;d<=12;d+=.5)for(let k=0;k<8;k++){
   const a=x+Math.round(Math.cos(k*Math.PI/4)*d),b=z+Math.round(Math.sin(k*Math.PI/4)*d)
   if(!blocked(a,b,clearance)&&height(a,b)>.1&&best.length<6)best.push([a,b])
  }
  errors.set(id,{x,z,elevation:height(x,z),best})
 }
 for(const t of ROMAN_TASKS)for(const [i,p] of t.steps.entries()){
  if(p.room&&!rooms)continue
  check(t.id+'_'+i,p.x,p.z,.47)
  const conflict=interactions.find(pt=>Math.hypot(pt.x-p.x,pt.z-p.z)<.4)
  if(conflict)console.log('overlap',t.id,i,conflict.id)
 }
 for(const r of RACES.filter(r=>r.rival)){
  for(let j=1;j<r.points.length;j++)for(let i=0;i<30;i++){
   const [x,z]=r.points[j-1],[u,v]=r.points[j]
   check(r.id+'-'+j,x+(u-x)*i/30,z+(v-z)*i/30,.96)
  }
  for(let i=0;i<500;i++){
   const {x,z}=hippodromeRival(r,i*r.rival/500)
   check(r.id+'-rival',x,z,.88)
  }
 }
 console.log(quality,n,'positions checked · '+errors.size+' blocked · cities '+!!region?.buildRomanRegion+', palace '+!!rooms)
 if(errors.size)console.log(JSON.stringify(Object.fromEntries(errors)))
 if(!dryRun)assert.equal(errors.size,0)
}
