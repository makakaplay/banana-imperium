import test from 'node:test'
import assert from 'node:assert/strict'
import {createSave,createCoopSave,exportWorldFile,parseWorldFile,importWorldFile,validTycoonData} from '../src/save.js'
import {validTeamCommand,createTeamBridge} from '../src/team.js'
import {createEconomy} from '../src/economy.js'
import {createSweetSync,fitSweetPacket} from '../src/sweet-sync.js'

const memory=()=>{
 const items=new Map()
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)}
}
const fixture=()=>({comfort:1,player:[-441,3,42],boat:{x:-156,z:0,yaw:1.55,aboard:false,vessel:'canoe'},
 flags:{},treasures:['reef'],economy:createEconomy({money:29000}).snapshot(),
 sweet:{v:1,build:{owned:{jungle:{kit:'hut',objects:[{id:'one',kind:'chair',x:2.5,z:0,rot:0}]}}},life:{pets:{capybara:{name:'Лея'}}}},
 adventure:{v:1,visited:{lagoon:true},found:{},done:{},fish:{},puzzles:{},best:{},camps:{},live:{},garage:{fleet:{quad:{owner:'host',paint:3}}}}})
const campaign='2'.repeat(32),writer='7'.repeat(32),id='c'.repeat(24)
function sample(){
 const org=()=>({cash:43,sites:{},staff:[],routes:[],loads:{},time:0,income:0,expenses:0,assets:0,rep:0,ledger:[],name:'Лавка',logo:'☀',color:'#123456'})
 return {v:1,time:34,savedAt:456,ops:[id],orgs:{host:org(),guest:org(),shared:org()}}
}

test('2.5.1 migration pins host and solo slots, round-trips via file, and aborts on backup failure',()=>{
 const storage=memory(),solo=createSave(storage),coop=createCoopSave(storage)
 const old=fixture(),newWorld={...old,tycoon:sample()}
 assert.ok(validTycoonData(newWorld.tycoon))
 assert.ok(solo.save('normal',old));assert.ok(coop.claim('host',campaign,writer));assert.ok(coop.save('host',campaign,old,writer))
 const keys=['banana-imperium/normal','banana-imperium/coop/host']
 const before=keys.map(k=>storage.getItem(k))
 const quota={...storage,setItem(k,v){if(k.endsWith('/pre-tycoon'))throw Error('quota');storage.setItem(k,v)}}
 assert.equal(createSave(quota).save('normal',newWorld),false)
 assert.equal(createCoopSave(quota).save('host',campaign,newWorld,writer),false)
 assert.deepEqual(keys.map(k=>storage.getItem(k)),before)
 for(const i of [1,2,3]){
  newWorld.tycoon.time+=i
  assert.ok(solo.save('normal',newWorld))
  assert.ok(coop.save('host',campaign,newWorld,writer))
 }
 assert.deepEqual(keys.map(k=>storage.getItem(k+'/pre-tycoon')),before)
 assert.deepEqual(solo.load('normal'),newWorld)
 assert.deepEqual(coop.load('host',campaign).world.data,newWorld)
 for(const room of [campaign,null]){
  const file=exportWorldFile({data:newWorld,campaign:room})
  assert.deepEqual(parseWorldFile(file).data,newWorld)
  assert.deepEqual(importWorldFile(storage,file).data,newWorld)
 }
 assert.deepEqual(keys.map(k=>storage.getItem(k+'/pre-tycoon')),before)
})

test('Malformed or oversized company data may not overwrite the old save',()=>{
 const storage=memory(),solo=createSave(storage),old=fixture()
 assert.ok(solo.save('normal',old))
 const valid=sample()
 for(const bad of [null,{},[],{...valid,v:2},{...valid,orgs:{shared:{}}},{...valid,savedAt:-1},
   {...valid,ops:['bad']},{...valid,ops:[id,id]},{...valid,time:-50},
   {...valid,orgs:{...valid.orgs,guest:{...valid.orgs.guest,cash:-1}}},
   {...valid,orgs:{...valid.orgs,guest:{...valid.orgs.guest,routes:[{cargo:-1}]}}},
   {...valid,orgs:{...valid.orgs,shared:{...valid.orgs.shared,loads:{guest:{amount:-3}}}}},
   {...valid,orgs:{...valid.orgs,guest:{...valid.orgs.guest,staff:[{id:7,site:'missing'}]}}},
   {...valid,orgs:{...valid.orgs,shared:{...valid.orgs.shared,sites:{farm:{level:1,stock:{banana:1.5}}}}}},
   {...valid,orgs:{...valid.orgs,shared:{...valid.orgs.shared,sites:{farm:{stock:{banana:-1}}}}}},
   {...valid,orgs:{...valid.orgs,shared:{...valid.orgs.shared,sites:{farm:{level:1,stock:{banana:999}}}}}},
   {...valid,orgs:{...valid.orgs,shared:{...valid.orgs.shared,sites:{farm:{level:1,stock:{phantom:3}}}}}},
   {...valid,orgs:{...valid.orgs,shared:{...valid.orgs.shared,sites:{shop:{level:1,stock:{banana:60},shelf:{juice:5}}}}}},
   {...valid,oversize:Array(80).fill('Я'.repeat(1024))}]){
  assert.equal(validTycoonData(bad),false)
  assert.equal(solo.save('normal',{...old,tycoon:bad}),false)
  assert.throws(()=>exportWorldFile({data:{...old,tycoon:bad}}))
 }
 assert.deepEqual(solo.load('normal'),old)
})

test('Serialized command shape, 96-bit transaction ID forwarding, replays and actor scopes',()=>{
 const valid=(...args)=>validTeamCommand({id,op:'tycoon',args})
 assert.ok(valid('route',['shared','farm','factory','banana','quad',7,15]))
 for(const bad of [['deposit',['shared',{}]],['deposit',['shared',NaN]],['deposit',['solo',500]],['apply',['host',[]]],
    ['__proto__',['shared']],['change',['shared','x'.repeat(81)]],['buy',['shared',1e12]],['x',['host','constructor']],['x',[]]])
  assert.equal(valid(...bad),false)
 const host=createEconomy(),delivered=[]
 const server=createTeamBridge({host:true,local:host,now:()=>400,execute:(op,args,p,tx)=>{delivered.push([op,args,tx]);return {ok:true}}})
 const client=createTeamBridge({host:false,local:createEconomy(),makeId:()=>id})
 client.receive(server.packet)
 assert.ok(client.request('tycoon','route',['shared','farm','factory','banana','quad',7,15]).queued)
 const request=client.packet
 server.receive(request);server.receive(request)
 assert.deepEqual(delivered,[['tycoon',['route',['shared','farm','factory','banana','quad',7,15]],id]])
 assert.equal(client.receive(server.packet).ok,true)
})

test('Three independently acknowledged streams fit the relay and converge after packet loss',t=>{
 const enc=o=>{const s=JSON.stringify(o);return Buffer.byteLength(s)+(s.match(/[,:]/g)||[]).length}
 const economy=createEconomy({money:8000}).snapshot()
 for(let i=0;i<200;i++)economy.harvests['banana'+i]=123456.987343729
 const common={x:-400,y:3,z:120,profile:{name:'Гость',color:'pink'},campaign,teamReply:{id,result:{ok:true,message:'д'.repeat(135)}},sharedEconomy:economy}
 const keys=['sweet','adv','ty'],seen={}
 const streams=keys.map((k,j)=>{
  const data={a:Array.from({length:450},(_,i)=>[i*i*Math.PI,(i+2)*j/13])}
  const host=createSweetSync({host:true,getState:()=>data}),guest=createSweetSync({host:false,onState:v=>{seen[k]=v}})
  return {host,guest,k,data}
 })
 let max=0,recv=0
 for(let i=0;i<200;i++){
  const p={...common}
  for(const {k,host,guest} of streams){
   host.receive(guest.publishExtra())
   const h=host.publishExtra(); if(h.sweet)p[k]=h.sweet
  }
  const fitted=fitSweetPacket(p)
  assert.equal(fitted.teamReply.id,id);assert.ok(enc(fitted)<=5950)
  max=Math.max(max,enc(fitted))
  if(i%5!==0)for(const {k,guest} of streams)if(fitted[k])guest.receive({sweet:fitted[k]})
  if(streams.every(s=>s.guest.ready)&&fitted.sharedEconomy){recv=i;break}
 }
 assert.ok(recv>0);for(const {k,data} of streams)assert.deepEqual(seen[k],data)
 assert.equal(Object.keys(economy.harvests).length,200)
 const one=fitSweetPacket({ty:streams[0].host.publishExtra().sweet??{d:'a'.repeat(644)},sharedEconomy:economy})
 assert.ok(enc(one)<=5950)
 t.diagnostic('Three ledgers: '+recv+' polls with loss; peak jsonb upper bound '+max+' bytes.')
})

test('An expired packet cannot debit money again after 100 other commands or a host restart; queued IDs remain ordered',()=>{
 let i=0,stamp=1000,accepted=0
 const local=createEconomy()
 const newHost=()=>createTeamBridge({local,host:true,now:()=>stamp,execute(){accepted++;return {ok:true}}})
 const client=createTeamBridge({local,host:false,now:()=>stamp,makeId:()=>String(++i).padStart(24,'0')})
 const server=newHost()
 client.receive(server.packet)
 assert.ok(client.request('tycoon','fund',['shared','wallet',1]).queued)
 const prior=structuredClone(client.packet)
 assert.ok(client.request('tycoon','fund',['shared','wallet',2]).queued)
 function send(req=client.packet){
  stamp+=150;server.receive(req);server.receive(req);assert.equal(client.receive(server.packet).ok,true)
 }
 send();send()
 for(let n=0;n<109;n++){
  assert.ok(client.request('tycoon','fund',['shared','wallet',3]).queued)
  send()
 }
 assert.equal(accepted,111)
 stamp+=200;server.receive(prior)
 assert.equal(accepted,111)
 newHost().receive(prior)
 assert.equal(accepted,111)
})
