import test from 'node:test';
import assert from 'node:assert/strict';
import {createSweetSync,fitSweetPacket} from '../src/sweet-sync.js';
import {createSave,createCoopSave,exportWorldFile,parseWorldFile,importWorldFile} from '../src/save.js';
import {createEconomy} from '../src/economy.js';
import {createRooms} from '../server/coop.mjs';

const campaign='a'.repeat(32),writer='1'.repeat(32);
const memory=()=>{
 const map=new Map();
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
};
const home=(n=2)=>({v:1,
 build:{owned:{jungle:{house:'villa',items:Array.from({length:n},(_,i)=>({id:i,kind:'lamp'+i%17,x:i%11,z:i%37,rot:i%4,color:'#'+((i*1069*3023)%0xffffff).toString(16).padStart(6,'0')}))}}},
 life:{purse:{host:25,guest:11},pets:{parrot:{name:'Крошка 🐒',plot:'jungle'}},stats:{cooked:3}}
});
const world=money=>({player:[-420,4,32],yaw:1,boat:{x:-156,z:0,yaw:0,aboard:false},flags:{dayOffset:780},treasures:['reef'],economy:createEconomy({money}).snapshot(),sweet:home(5)});
const wireBytes=o=>{const s=JSON.stringify(o);return Buffer.byteLength(s)+(s.match(/[,:]/g)||[]).length;};
function allFrames(host){
 const first=host.publishExtra();assert.ok(first.sweet);
 const frames=[first];for(let i=1;i<first.sweet.n;i++)frames.push(host.publishExtra());
 return frames;
}

test('Bounded atomic initial snapshot, out of order fragments, repeated delivery, ACK and tiny delta',()=>{
 const state=home(320),seen=[];
 const host=createSweetSync({host:true,getState:()=>state});
 const guest=createSweetSync({host:false,onState:s=>seen.push(s)});
 assert.equal(guest.ready,false);
 const packets=allFrames(host);assert.ok(packets.length>2);
 packets.reverse().forEach((p,i)=>{
  assert.ok(wireBytes(p)<=800);
  guest.receive(p);guest.receive(p);
  assert.equal(seen.length,i===packets.length-1?1:0);
 });
 assert.equal(guest.ready,true);assert.deepEqual(seen,[state]);
 host.receive(guest.publishExtra());assert.deepEqual(host.publishExtra(),{});
 host.markDirty();assert.deepEqual(host.publishExtra(),{});
 state.life.pets.parrot.name='Три 💗';host.markDirty();
 const diff=allFrames(host);assert.equal(diff.length,1);assert.ok(diff[0].sweet.b>0);
 guest.receive(diff[0]);guest.receive(packets[0]);assert.deepEqual(seen.at(-1),state);
 assert.equal(seen.length,2);
 host.receive(guest.publishExtra());assert.deepEqual(host.publishExtra(),{});
 host.receive(null);guest.receive(null);assert.equal(guest.ready,false);
 const again=allFrames(host);assert.equal(again[0].sweet.b,0);
 again.forEach(guest.receive);assert.deepEqual(seen.at(-1),state);assert.equal(seen.length,3);
});

test('Lost, corrupted or forged parts never partly commit; missing fragment requested and later updates converge',()=>{
 const state=home(150),seen=[];
 const host=createSweetSync({host:true,getState:()=>state});
 const guest=createSweetSync({host:false,onState:s=>seen.push(s)});
 const frames=allFrames(host),bad=structuredClone(frames[0]);
 bad.sweet.d=(bad.sweet.d[0]==='A'?'B':'A')+bad.sweet.d.slice(1);
 for(const p of [{sweet:null},{sweet:{...bad.sweet,n:1e6}},{sweet:{...bad.sweet,i:-1}},{sweet:{...bad.sweet,v:2}},bad,...frames.slice(1)])guest.receive(p);
 assert.equal(seen.length,0);
 for(const p of frames.filter((_,i)=>i!==1))guest.receive(p);
 assert.equal(seen.length,0);
 host.receive(guest.publishExtra());
 guest.receive(host.publishExtra());assert.deepEqual(seen.at(-1),state);
 state.life.stats.cooked++;host.markDirty();
 host.receive(guest.publishExtra());
 const changed=host.publishExtra();assert.ok(changed.sweet);
 state.life.stats.cooked++;host.markDirty();
 guest.receive(changed);host.receive(guest.publishExtra());
 guest.receive(host.publishExtra());assert.deepEqual(seen.at(-1),state);
 host.receive(guest.publishExtra());assert.deepEqual(host.publishExtra(),{});
});

test('Invalid schema, oversized homes and refused installs cannot be acknowledged as applied',()=>{
 let state={text:'x'.repeat(110000)};
 const host=createSweetSync({host:true,getState:()=>state}),seen=[];
 const guest=createSweetSync({host:false,validate:x=>!!x.build,onState:s=>seen.push(s)});
 assert.deepEqual(host.publishExtra(),{});
 state=JSON.parse('{"__proto__":{"bad":true}}');host.markDirty();assert.deepEqual(host.publishExtra(),{});
 state={nope:1};host.markDirty();guest.receive(host.publishExtra());
 assert.equal(guest.ready,false);assert.equal(seen.length,0);
 const refused=createSweetSync({host:false,onState:()=>false});
 refused.receive(host.publishExtra());assert.equal(refused.ready,false);
 const newGuest=createSweetSync({host:false,onState:s=>seen.push(s)});
 host.receive(null);state=home();host.markDirty();
 allFrames(host).forEach(newGuest.receive);
 host.receive(newGuest.publishExtra());assert.deepEqual(host.publishExtra(),{});
 host.receive(guest.publishExtra());assert.ok(host.publishExtra().sweet);
});

test('Relay budget includes jsonb padding, non-ASCII, a big economy and home chunks without mutating it',()=>{
 const state=home(222),host=createSweetSync({host:true,getState:()=>state});
 const frame=host.publishExtra(),economy=createEconomy({money:5200}).snapshot();
 for(let i=0;i<190;i++)economy.harvests['banana'+i]=83.312345678;
 const original={x:22,z:3,profile:{name:'Коричневый макaк'},sharedEconomy:economy,teamReply:{id:'b'.repeat(24),result:{message:'Д'.repeat(135),ok:true}},...frame};
 const fitted=fitSweetPacket(original);
 assert.ok(wireBytes(fitted)<=6000);
 assert.equal(fitted.sweet.d,frame.sweet.d);assert.equal(fitted.sharedEconomy.money,5200);
 assert.equal(Object.keys(original.sharedEconomy.harvests).length,190);
 const relay=createRooms();assert.equal(relay({op:'host',room:campaign,token:writer,state:fitted}).role,'host');
 assert.deepEqual(relay({op:'join',room:campaign,token:'2'.repeat(32)}).peer,fitted);
});

test('World file round-trip for host & solo, backup, lease, isolation, migration backup',()=>{
 const storage=memory(),solo=createSave(storage),coop=createCoopSave(storage);
 const old=world(100);delete old.sweet;
 assert.ok(coop.claim('host',campaign,writer));assert.ok(coop.save('host',campaign,old,writer));
 assert.ok(coop.save('host',campaign,world(150),writer));assert.ok(coop.save('host',campaign,world(200),writer));
 const key='banana-imperium/coop/host';
 assert.equal(JSON.parse(storage.getItem(key+'/pre-sweet')).data.economy.money,100);
 assert.ok(solo.save('normal',world(12)));
 const file=exportWorldFile({campaign,savedAt:456,data:world(888)});
 const parsed=parseWorldFile(file);
 assert.deepEqual(parsed,{campaign,savedAt:456,data:world(888)});
 const result=importWorldFile(storage,file);
 assert.deepEqual(result,parsed);assert.equal(coop.load('host').world.data.economy.money,888);
 assert.equal(JSON.parse(storage.getItem(key+'/pre-import')).data.economy.money,200);
 assert.equal(coop.canWrite('host',campaign,writer),false);assert.equal(solo.load('normal').economy.money,12);
 const single=exportWorldFile({data:world(80)});
 assert.equal(parseWorldFile(single).campaign,null);importWorldFile(storage,single);
 assert.equal(solo.load('normal').economy.money,80);assert.equal(coop.load('host').world.data.economy.money,888);
});

test('Rejected file or failed backup preserves the original and the current writer',()=>{
 const storage=memory(),coop=createCoopSave(storage),key='banana-imperium/coop/host';
 coop.claim('host',campaign,writer);coop.save('host',campaign,world(2),writer);
 const prev=storage.getItem(key);
 const file=exportWorldFile({campaign,data:world(25)}),parsed=JSON.parse(file);
 for(const bad of ['{','X'.repeat(301000),file.replace('"data":','"__proto__":{},"data":'),
 ...[{version:505},{version:-1},{kind:'coop-guest'},{campaign:'bad'},{data:{...parsed.data,player:[1,2,9999]}},{data:{...parsed.data,economy:{version:5,money:12}}},{data:{...parsed.data,economy:{money:-200}}}].map(m=>JSON.stringify({...parsed,...m}))]){
  assert.throws(()=>importWorldFile(storage,bad));
 }
 assert.throws(()=>importWorldFile(storage,file,()=>false));
 assert.throws(()=>importWorldFile({...storage,setItem(k,v){if(k.endsWith('/pre-import'))throw Error('quota');storage.setItem(k,v);}},file));
 assert.equal(storage.getItem(key),prev);assert.equal(coop.canWrite('host',campaign,writer),true);
});

test('Real team bridge + two home ledgers: simultaneous purchase, duplicate commands, cooking, balances and restored world',async()=>{
 const {createSweetHome,sweetPlots,validateWorldHome}=await import('../src/sweet-home.js');
 const {createTeamBridge}=await import('../src/team.js');
 const {HOUSE_KITS}=await import('../src/sweet-build.js');
 const {CATALOG}=await import('../src/sweet-assets/catalog.js');
 const hostMoney=createEconomy({money:1000}),guestMoney=createEconomy();
 const pos={x:sweetPlots.jungle.x,y:sweetPlots.jungle.y,z:sweetPlots.jungle.z};
 let stamp=400,opIndex=0;
 const props={coop:{homeVersion:1},clock:()=>hostMoney.state.time,wallet:()=>hostMoney.state,local:()=>pos,peer:()=>pos};
 const host=createSweetHome({...props,guest:false}),guest=createSweetHome({...props,guest:true});
 const shared={notify(){},now:()=>stamp,makeId:()=>String(++opIndex).padStart(24,'0')};
 const server=createTeamBridge({...shared,host:true,local:hostMoney,execute(op,[name,args],p){
  assert.equal(op,'home');return host.apply(name,args,'guest',p);
 }});
 const client=createTeamBridge({...shared,host:false,local:guestMoney});
 function roundTrip(){
  let reply;
  for(let i=0;i<50;i++){
   stamp+=250;
   const cmd=structuredClone({...pos,...client.packet,...guest.extra()});
   host.receive(cmd);server.receive(cmd);server.receive(cmd); // relay replay
   const frame=structuredClone(fitSweetPacket({...pos,...server.packet,...host.extra()}));
   guest.receive(frame);reply=client.receive(frame)??reply;
   if(!frame.sweet&&!client.packet.teamCommand)break;
  }
  assert.equal(client.api.state.money,hostMoney.state.money);
  assert.deepEqual(guest.state,host.state);
  return reply;
 }
 const perform=(name,args)=>{assert.ok(client.request('home',name,args).queued);assert.equal(roundTrip()?.ok,true,name);};
 roundTrip();assert.ok(guest.ready);assert.equal(guest.apply('plotBuy',['jungle']).ok,false);
 assert.ok(client.request('home','plotBuy',['jungle']).queued);
 assert.ok(host.apply('plotBuy',['jungle']).ok);
 assert.equal(roundTrip().ok,false);assert.equal(hostMoney.state.money,1000-sweetPlots.jungle.price);
 perform('kitBuy',['jungle','hut']);
 perform('place',['jungle','lamp',0,-2,1,'#aa8844']);
 const id=host.state.build.owned.jungle.objects.at(-1).id;
 assert.ok(host.apply('paint',['jungle',id,'#559933']).ok);roundTrip();
 assert.equal(guest.state.build.owned.jungle.objects.at(-1).color,'#559933');
 assert.ok(client.request('home','place',['jungle','lamp',0,-2,1]).queued);
 assert.equal(roundTrip().ok,false);
 assert.equal(hostMoney.state.money,1000-sweetPlots.jungle.price-HOUSE_KITS.find(h=>h.id==='hut').price-CATALOG.lamp.price);
 perform('plant',['jungle',0,'banana']);perform('water',['jungle',0]);
 hostMoney.tick(50);perform('harvest',['jungle',0]);
 assert.equal(guest.state.life.stock.banana,4);
 assert.ok(host.apply('prepare',['smoothie']).ok);roundTrip();perform('finish',['smoothie']);
 assert.equal(host.state.life.stock.smoothie,1);assert.equal(guest.state.life.stats.together,1);
 const startMoney=hostMoney.state.money;
 perform('withdraw',[45]);perform('give',[15]);
 assert.equal(host.state.life.purse.guest,30);assert.equal(guest.state.life.purse.host,15);
 assert.equal(startMoney,hostMoney.state.money+host.state.life.purse.host+host.state.life.purse.guest);
 perform('adopt',['capybara','jungle','Тиша']);
 const data={...world(1),sweet:host.state,economy:hostMoney.snapshot()};
 const storage=memory(),file=exportWorldFile({campaign,data});
 const imported=importWorldFile(storage,file,validateWorldHome);
 assert.deepEqual(imported.data.sweet,host.state);
 const recovered=createCoopSave(storage).load('host').world;
 const resumed=createSweetHome({...props,guest:false,raw:recovered.data});
 assert.deepEqual(resumed.state,host.state);
 assert.equal(recovered.data.economy.money,hostMoney.state.money);
});

test('All max-density plots converge through a lossy latest-value relay; big idle economy stays in budget',async t=>{
 const {PLOTS,MAX_PLOT_OBJECTS,emptyBuild,applyBuild}=await import('../src/sweet-build.js');
 const {emptyLife}=await import('../src/sweet-life.js');
 const {normalizeSweet}=await import('../src/sweet-home.js');
 const {getTeamState}=await import('../src/team.js');
 const ec=createEconomy({money:999999999});
 const state={v:1,build:emptyBuild(),life:emptyLife()},ctx={wallet:ec.state};
 let idx=0;
 for(const p of PLOTS){
  assert.ok(applyBuild(state.build,'plotBuy',[p.id],ctx).ok);
  for(let i=0;i<MAX_PLOT_OBJECTS;i++){
   const tint='#'+((++idx*2918231)%0xffffff).toString(16).padStart(6,'0');
   assert.ok(applyBuild(state.build,'place',[p.id,'lamp',i%8-3.5,Math.floor(i/8)-3.5,i%4,tint],ctx).ok);
  }
 }
 assert.equal(idx,PLOTS.length*MAX_PLOT_OBJECTS);assert.deepEqual(normalizeSweet(state),state);
 const economy=getTeamState(ec);
 const crowded='В ожидании рейса. '.repeat(8);
 economy.farm.reason=crowded;
 economy.route={active:true,reason:crowded,vessel:'large',merchant:'warehouse',phase:'selling',startedAt:23234.3423412,until:23235.0231543};
 for(let i=0;i<6;i++)economy.workers.push({id:'w'+i,role:'sailor',paid:12345});
 for(let i=0;i<100;i++){
  const id='banana-'+i;
  economy.harvests[id]=123456.123456789;
  if(JSON.stringify(economy).length>3500){delete economy.harvests[id];break;}
 }
 const common={
  x:376.9381276371974,y:350.123874821748,z:105.9812763999,yaw:3.1415926535897,speed:5.123456789012345,
  airborne:false,swimming:false,aboard:false,ride:'buggy',seat:{role:'driver',key:'5'.repeat(30),type:'buggy',pitch:.1245123443341,bank:-.12340001232145},
  profile:{name:'М'.repeat(16),wear:'satchel',hat:'captain',color:'pink'},action:null,actionId:777,
  duo:{bed:'sweet-home-something-300',request:{id:'b'.repeat(24),kind:'sleep'},reply:{id:'c'.repeat(24),ok:true}},
  campaign,homeVersion:1,teamVersion:1,teamRevision:3242,teamReserve:true,
  teamReply:{id:'a'.repeat(24),result:{ok:true,message:'к'.repeat(135)}},clock:{seconds:987656.8765543,run:true},
  boat:{x:-156.5624478463,z:445.23422225,yaw:1.1233333333333,speed:0,vessel:'fishing',cargo:55,sailing:false,helm:'guest',landing:{id:1234,x:156.34561234123,z:456.123456789}},
  farm:{level:4,planted:48,progress:.534512398731294,workers:6},sharedEconomy:economy
 };
 const relay=createRooms(),h=writer,g='f'.repeat(32),room=campaign;
 relay({op:'host',room,token:h});relay({op:'join',room,token:g});
 const host=createSweetSync({host:true,getState:()=>state}),seen=[];
 const guest=createSweetSync({host:false,onState:value=>seen.push(value)});
 let chunks=0,maxWire=0,sent=0;
 function step(i){
  if(i%3!==0)host.publishExtra(); // transport skipped an intermediate published pose
  const p=fitSweetPacket({...common,...host.publishExtra()});
  const wire=wireBytes(p);maxWire=Math.max(maxWire,wire);
  assert.ok(wire<=6000,'wire size: '+wire);
  if(p.sweet){chunks=p.sweet.n;sent++;}
  if(i%7!==0){
   const peer=relay({op:'sync',room,token:h,state:p});
   assert.equal(peer.role,'host');host.receive(peer.peer);
  }
  if(i%11!==0){
   const peer=relay({op:'sync',room,token:g,state:guest.publishExtra()});
   assert.equal(peer.role,'guest');guest.receive(peer.peer);
  }
  return !p.sweet&&guest.ready;
 }
 for(let i=1;i<360;i++)if(step(i))break;
 assert.equal(seen.length,1);assert.deepEqual(seen[0],state);assert.deepEqual(host.publishExtra(),{});
 t.diagnostic(idx+' objects: '+Buffer.byteLength(JSON.stringify(state))+' B → '+chunks+' fragments, '+sent+' transmissions including retries, peak '+maxWire+' B with jsonb spacing.');
 const last=state.build.owned.jungle.objects[30];
 last.color='#eeaa44';host.markDirty();
 for(let i=1;i<50;i++)if(step(i))break;
 assert.equal(chunks,1);assert.deepEqual(seen.at(-1),state);
});

test('Migration and repeat import preserve previous solo recovery even when the primary is corrupt',()=>{
 const s=memory(),solo=createSave(s),key='banana-imperium/normal';
 const old=world(75);delete old.sweet;
 assert.ok(solo.save('normal',old));assert.ok(solo.save('normal',world(88)));
 assert.equal(JSON.parse(s.getItem(key+'/pre-sweet')).data.economy.money,75);
 assert.ok(solo.save('normal',world(90)));
 s.setItem(key,'corrupt');
 const text=exportWorldFile({data:world(270)});
 importWorldFile(s,text);importWorldFile(s,text);
 assert.equal(JSON.parse(s.getItem(key+'/pre-import')).data.economy.money,88);
 assert.equal(JSON.parse(s.getItem(key+'/pre-sweet')).data.economy.money,75);
 assert.equal(solo.load('normal').economy.money,270);
 const bad=world(999);bad.sweet.v=2;
 assert.equal(solo.save('normal',bad),false);assert.equal(solo.load('normal').economy.money,270);
});

test('Bad metadata cannot turn a deletion into another change; valid retransmission still applies',()=>{
 const value={data:['a','b','c']},seen=[];
 const host=createSweetSync({host:true,getState:()=>value}),guest=createSweetSync({host:false,onState:s=>seen.push(s)});
 guest.receive(host.publishExtra());host.receive(guest.publishExtra());
 value.data.pop();host.markDirty();
 const packet=host.publishExtra(),wrong=structuredClone(packet);
 wrong.sweet.l-=4;wrong.sweet.t+=4;
 guest.receive(wrong);assert.equal(seen.length,1);
 guest.receive(packet);assert.deepEqual(seen.at(-1),value);
});
