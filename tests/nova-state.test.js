import test from 'node:test'
import assert from 'node:assert/strict'
import {interior} from '../src/nova/rooms.js'
import {newCity,validCity,change,circuit,canFit,roomDefault,jobs,shiftGoal} from '../src/nova/state.js'
import {citySync} from '../src/nova/sync.js'
import {pt,doors,gates,port,stops,sites,venues,ground,G,buses,lines,outside} from '../src/nova/atlas.js'
import {train,busAt,trip} from '../src/nova/transit.js'
import {createEconomy} from '../src/economy.js'
import {createSave,createWorldLibrary,exportWorldFile,parseWorldFile} from '../src/save.js'
import {validTeamCommand} from '../src/team.js'
import {kit} from '../src/nova/kit.js'
import {outdoors} from '../src/nova/city.js'
import * as T from 'three'
function fixture(){
 const bank=createEconomy()
 const p={host:{...port},guest:{...port}},bag=bank.forGuest()
 let now=2,good=true
 bank.state.money=100000
 const context=role=>({position:p[role],peer:p[role==='host'?'guest':'host'],now,wallet:role==='host'?bank.state:bag.state,boat:{x:port.shipX,z:port.shipZ}})
 const sync=citySync({coop:true,context,persist:()=>good})
 sync.receive({nvV:1})
 const at=(v,role='host')=>{p[role]=typeof v==='string'?doors[sites[v].i]:v}
 const run=(op,args=[],role='host',expect=true,id=undefined)=>{
  const before=JSON.stringify([bank.snapshot(),sync.state])
  const ans=sync.apply(op,args,role,id)
  assert.equal(ans.ok,expect,op+JSON.stringify(args)+' '+ans.message)
  if(!expect)assert.equal(JSON.stringify([bank.snapshot(),sync.state]),before)
  assert.ok(validCity(sync.state));return ans
 }
 return {get s(){return sync.state},at,run,bank,bag,clock:t=>now=t,save:v=>good=v}
}
test('Real transfer from jungle cargo, wholesale, factory wages, production, balance and replay protection',()=>{
 const f=fixture(),{bank,bag,run,at,clock}=f
 bank.harvest({id:'jungle-test',grade:'ordinary',amount:17,regrow:80})
 bank.transfer('bag','cargo','ordinary',12)
 bag.harvest({id:'guest-test',grade:'choice',amount:8,regrow:80})
 at('cargo')
 const opId='a'.repeat(24)
 f.save(false);run('cargo',[],'host',false,opId);assert.equal(bank.count('cargo'),12)
 f.save(true);run('cargo',[],'host',true,opId);run('cargo',[],'host',true,opId)
 assert.equal(bank.state.money,100108);assert.equal(bank.count('cargo'),0)
 at('mill');at('mill','guest')
 run('firm',['mill','both']);run('firm',['mill','both'],'guest',false)
 run('process',['mill']);assert.equal(bank.count('bag'),0);assert.equal(bag.count('bag'),8)
 run('staff',['mill'],'guest');run('profit',['mill'],'host',false);clock(65)
 run('profit',['mill'],'guest');run('profit',['mill'],'host',false)
 assert.equal(bank.state.money,100108-1350-65+39)
 assert.equal(f.s.firms.mill.stock,7);assert.equal(f.s.guest.skills.manage,1)
})
test('Joint deeds, compare-and-set furniture edits, consent, lease and resale',()=>{
 const f=fixture(),{run,at,clock}=f
 for(const role of ['host','guest'])at('condo',role)
 run('deed',['condo','both']);run('deed',['condo','guest'],'guest',false)
 for(const role of ['host','guest'])run('visit',['condo'],role)
 run('decor',[0,0,0,0,1,1]);run('decor',[0,1,1,4,0,0],'guest',false)
 run('decor',[1,1,1,0,0,1],'guest',false)
 run('decor',[1,1,3,4,1,0],'guest')
 run('paint',[2,1,3]);run('device',[3,'pet'])
 run('invite',['hug']);run('accept',[],'host',false)
 run('accept',[],'guest');assert.equal(f.s.guest.pairs,1)
 for(const role of ['host','guest'])run('out',[],role)
 run('let',['condo']);run('visit',['condo'],'guest',false)
 clock(122);run('collect',['condo']);run('let',['condo']);run('sell',['condo'])
 assert.equal(f.s.deeds.condo,undefined)
})
test('Both riders visit all 15 stations with actual doors, one interchange and terminal reversal',()=>{
 const f=fixture(),{run,at,clock}=f
 const both=(op,args=[],ok=true)=>{for(const r of ['host','guest'])run(op,args,r,ok)}
 for(const r of ['host','guest'])at(gates[0],r)
 both('platform',[0,0])
 for(let i=0;i<10;i++){
  clock(16*i+2);both('train',[0,1]);clock(16*i+10);both('out',[],false)
  clock(16*(i+1)+1);both('out')
 }
 both('platform',[4,1])
 for(let i=10;i<21;i++){
  clock(16*i+2);both('train',[0,1]);both('seat')
  clock(16*(i+1)+1);both('out')
 }
 for(const r of ['host','guest']){
  assert.equal(f.s[r].stations.length,15);assert.equal(f.s[r].mode.id,14)
 }
 both('out')
})
test('Restaurants, admission, timed rides, daily tasks, challenge, rental car race and bus dwell',()=>{
 const f=fixture(),{run,at,clock}=f
 run('arrival');at('deep');run('visit',['deep']);run('meal',[0]);run('out')
 for(const [i,id] of ['park','carousel','coaster','slide'].entries()){
  at(id);clock(5+i*30);run('visit',[id]);run('out',[],'host',false)
  clock(29+i*30);run('out')
 }
 at('football');run('visit',['football']);run('play');clock(125);run('play');run('out')
 run('daily');run('daily',[],'host',false)
 at(circuit[0]);run('auto',[2,'hire']);run('race')
 for(let i=1;i<circuit.length;i++){clock(125+i*12);at(circuit[i]);run('gate')}
 assert.equal(f.s.host.best[2],60);run('out')
 clock(1);at(buses[0][0]);run('bus',[0]);clock(10);run('out',[],'host',false)
 clock(32);run('out')
 run('taxi',[14]);clock(220);run('out')
 at('pool');run('visit',['pool']);run('use',['swim']);assert.equal(f.s.host.mode.action,'swim');run('out')
 for(const [i,k] of ['basket','bowl','tennis','gym','arcade'].entries()){
  const t=230+i*5
  clock(t);at(k);run('visit',[k]);run('play');clock(t+.4);run('play')
  assert.equal(f.s.host.shot.key,k);assert.equal(f.s.host.best[k],f.s.host.shot.score);run('out')
 }
 for(const role of ['host','guest'])at('park',role)
 clock(265);run('visit',['park']);run('join',[],'guest')
 assert.deepEqual(f.s.guest.mode,f.s.host.mode);clock(290);run('out',[],'guest');run('out')
})
test('Legacy save keeps unknown fields and recovers exact bytes before first NOVARIUS write',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}
 const key='banana-imperium/normal',save=createSave(storage)
 const old={player:[-420,2.4,32],boat:{x:-156,z:0,yaw:0},economy:createEconomy().snapshot(),custom:{thing:7}}
 assert.ok(save.save('normal',old));const raw=m.get(key)
 const state=newCity();state.deeds.condo={owner:'both',let:false,since:4};state.rooms.condo=roomDefault()
 const migrated={...old,player:[240,G,port.z],nova:state,boat:{x:240,z:port.shipZ,yaw:0}}
 assert.ok(save.save('normal',migrated));assert.equal(m.get(key+'/pre-novarius'),raw)
 assert.equal(save.load('normal').custom.thing,7)
 const text=exportWorldFile({data:migrated})
 assert.deepEqual(parseWorldFile(text).data.nova,state)
 const bad=structuredClone(migrated);bad.nova.host.mode={kind:'train',l:0,k:600,car:3}
 assert.equal(save.save('normal',bad),false)
 assert.ok(createWorldLibrary(storage).recover('normal','pre-novarius'))
 assert.deepEqual(createSave(storage).load('normal').player,old.player)
})
test('Every door, station portal and quay has a free 3D approach',()=>{
 const k=kit(),root=new T.Group(),city=outdoors(k,root,true)
 for(const p of [...doors,...gates,port]){
  assert.equal(ground(p.x,p.z),G)
  assert.equal(city.walls.some(b=>Math.abs(p.x-b.x)<=b.halfX+.35&&Math.abs(p.z-b.z)<=b.halfZ+.35),false,p.name)
 }
 k.free(root);k.dispose()
})
test('Every occupation requires the route and the train shift requires a real stop',()=>{
 for(let i=0;i<jobs.length;i++){
  const f=fixture(),{at,run,clock}=f
  if(i===6){
   run('job',[6],'host',false);at(gates[0]);run('platform',[0,0]);run('train',[0,0])
  }
  run('job',[i])
  if(i===6){
   run('finish',[],'host',false);clock(30);run('finish',[],'host',false);clock(34)
  }else{
   const first=shiftGoal(f.s.host.job)
   run('finish',[],'host',false)
   at(first.key)
   if(i===0){run('finish',[],'host',false);run('auto',[3,'hire'])}
   run('finish');run('finish',[],'host',false)
   const job=parseWorldFile(exportWorldFile({data:{player:[0,G,-1110],boat:{x:-156,z:0,yaw:0},economy:f.bank.snapshot(),nova:f.s}})).data.nova.host.job
   assert.equal(job.stage,1)
   const next=shiftGoal(job)
   clock(22)
   if(next.key!==first.key)run('finish',[],'host',false)
   at(next.key)
   if(i===3||i===5)run('visit',[next.key])
  }
  const old=f.bank.state.money
  run('finish');assert.equal(f.s.host.job,null);assert.equal(f.bank.state.money,old+32)
  run('finish',[],'host',false)
 }
})
test('Six enterprises each consume stock and keep the shared balance after export',()=>{
 const f=fixture(),{run,at,clock}=f
 let t=10
 for(const v of venues.filter(v=>v.type==='firm')){
  at(v.key);at(v.key,'guest');clock(t)
  run('firm',[v.key,'both']);run('stock',[v.key]);run('upgrade',[v.key]);run('staff',[v.key],'guest')
  t+=40;clock(t);const old=f.bank.state.money
  run('profit',[v.key],'guest');assert.equal(f.bank.state.money,old+32)
  assert.equal(f.s.firms[v.key].stock,8)
 }
 const out=parseWorldFile(exportWorldFile({data:{player:[0,G,-1110],boat:{x:-156,z:0,yaw:0},economy:f.bank.snapshot(),nova:f.s}}))
 assert.equal(Object.keys(out.data.nova.firms).length,6)
 assert.equal(out.data.economy.money,f.bank.state.money)
})
test('Render all public and residential rooms, both floors and restore a furnished balcony',()=>{
 const kit3=kit(true),root=new T.Group(),frame=interior(kit3,root),f=fixture(),{run,at}=f
 const p=new T.Vector3(),s=f.s
 let n=0
 for(const v of venues.filter(v=>!outside(v))){
  for(const floor of (v.key==='sky'||v.key==='loft'?[0,1]:[0])){
   p.set(v.x,3,v.z);frame(p,{kind:'room',key:v.key,floor},s,12,s.host)
   let batches=0
   root.traverse(o=>{if(o.isInstancedMesh){batches++;assert.ok(Number.isFinite(o.boundingSphere.radius))}})
   assert.ok(batches>0);n++
  }
 }
 assert.equal(n,46);frame(p,null,s,12,s.host);assert.equal(root.children.length,0);kit3.dispose()
 at('condo');run('deed',['condo','both']);run('visit',['condo']);run('use',['balcony'])
 assert.equal(f.s.host.mode.action,'balcony')
 const copy=citySync({raw:{nova:f.s}})
 assert.deepEqual(copy.state.rooms,f.s.rooms)
 assert.equal(copy.state.host.mode.action,'balcony')
})
test('Invalid controls never supply a client payout or force a paired action',()=>{
 const f=fixture()
 assert.equal(validTeamCommand({op:'nova',id:'a'.repeat(24),args:['cargo',[{money:1e6}]]}),false)
 for(const [op,args] of [['deed',['constructor','guest']],['taxi',[-1]],['accept',[]],['auto',[-1,'buy']],['visit',['villa']],['job',[-1]],['money',[100]],['cargo',[]]])f.run(op,args,'guest',false)
})
