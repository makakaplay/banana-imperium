import test from 'node:test';
import assert from 'node:assert/strict';
import {createTeamBridge} from '../src/team.js';
import {createEconomy} from '../src/economy.js';
import {createAdventureSync} from '../src/adventure-sync.js';
import {createSweetHome} from '../src/sweet-home.js';
import {createSweetSync} from '../src/sweet-sync.js';
import {connectCoop,newRoomCode} from '../src/coop-net.js';

test('Universe inventory / trade turn survives duplication, eviction and restart; legacy peers still play',()=>{
 let changes=0,stamp=1000;
 const host=()=>createTeamBridge({host:true,local:createEconomy(),now:()=>stamp,execute:()=>{changes++;return {ok:true};}});
 const first=host(),guest=createTeamBridge({host:false,local:createEconomy(),now:()=>stamp});
 guest.receive(first.packet);
 const send=()=>{
  stamp+=150;assert.ok(guest.request('buy','bag').queued);
  const packet=structuredClone(guest.packet);
  first.receive(packet);first.receive(packet);assert.equal(guest.receive(first.packet).ok,true);
  return packet;
 };
 const original=send();
 for(let i=0;i<105;i++)send();
 stamp+=150;first.receive(original);host().receive(original);
 assert.equal(changes,106);
 assert.ok(guest.request('home','plotBuy',['jungle']).queued);
 const pending=guest.packet;
 first.disconnect();guest.disconnect();
 assert.equal(guest.ready,false);assert.equal(guest.packet.teamCommand,undefined);
 assert.equal(guest.request('buy','land').ok,false);
 stamp+=150;first.receive(pending);assert.equal(changes,106);
 guest.receive(first.packet);send();assert.equal(changes,107);
 const legacy=host();
 stamp+=150;
 assert.equal(legacy.receive({teamCommand:{id:'b'.repeat(24),op:'buy',args:['bag']}}).ok,true);
 const oldClient=createTeamBridge({host:false,local:createEconomy(),now:()=>stamp});
 oldClient.receive({sharedEconomy:createEconomy().snapshot(),tyTurn:'c'.repeat(24)});
 assert.ok(oldClient.request('buy','bag').queued);assert.equal(oldClient.packet.teamCommand.turn,undefined);
});
test('A failed save rolls back home, common and personal money, receipts and the workshop together',()=>{
 const ec=createEconomy({money:5000}),position={x:-441,y:2.52,z:38};
 let success=false,fx=0;
 const props={peer:()=>null,local:()=>position,wallet:()=>ec.state,clock:()=>100,dirty:()=>success,result:()=>fx++};
 const home=createSweetHome(props);
 const old=structuredClone(home.state),funds=ec.snapshot();
 assert.equal(home.apply('plotBuy',['jungle']).ok,false);
 assert.deepEqual(home.state,old);assert.deepEqual(ec.snapshot(),funds);assert.equal(fx,0);
 assert.equal(home.apply('withdraw',[155]).ok,false);
 assert.deepEqual(home.state,old);assert.deepEqual(ec.snapshot(),funds);assert.equal(fx,0);
 success=true;assert.ok(home.apply('plotBuy',['jungle']).ok);assert.ok(home.apply('withdraw',[155]).ok);
 const owned=structuredClone(home.state),after=ec.snapshot();success=false;
 assert.equal(home.apply('kitBuy',['jungle','hut','personal']).ok,false);
 assert.deepEqual(home.state,owned);assert.deepEqual(ec.snapshot(),after);assert.equal(fx,2);
});
test('A rejected garage write restores the title, helm, visibility and price in both wallet views',()=>{
 const ec=createEconomy({money:5000}),position={x:-169,y:2,z:0};
 assert.ok(ec.buy('canoe').ok);assert.ok(ec.selectShip('canoe').ok);
 const guest=ec.forGuest();
 const ship={x:-158,yaw:1.55,z:0,speed:.3,vessel:'canoe'};
 let accepted=false,events=0;
 const a=createAdventureSync({local:()=>position,wallet:()=>ec.state,boat:()=>ship,dirty:()=>accepted,result:()=>events++});
 const initial=structuredClone(a.state),funds=ec.snapshot(),hull={...ship};
 for(const [op,args] of [['garage.acquire',['quad']],['garage.sell',['canoe']],['garage.recall',['canoe']],['garage.share',['canoe',false]],['gear',[]]]){
  assert.equal(a.run(op,args).ok,false,op);
  assert.deepEqual(a.state,initial);assert.deepEqual(ec.snapshot(),funds);assert.deepEqual(ship,hull);
  assert.equal(events,0);assert.equal(guest.state.money,ec.state.money);
 }
 accepted=true;assert.ok(a.run('garage.acquire',['quad']).ok);assert.equal(events,1);
});
test('Replacing a host without a null frame cannot wedge a ledger or admit a late retired snapshot',()=>{
 const a=createSweetSync({host:true,getState:()=>({version:'old'})});
 const b=createSweetSync({host:true,getState:()=>({version:'current'})});
 const applied=[];
 const g=createSweetSync({host:false,onState:data=>applied.push(data.version)});
 const prior=a.publishExtra();g.receive(prior);a.receive(g.publishExtra());
 const active=b.publishExtra();g.receive(active);b.receive(g.publishExtra());
 assert.deepEqual(applied,['old','current']);
 g.receive(prior);g.receive(prior);
 assert.deepEqual(applied,['old','current']);assert.deepEqual(b.publishExtra(),{});
});
test('Relay drops stale peer on loss, retries the same seat, resumes on fresh state, then requests reinvite',async t=>{
 let n=0,token;
 const poses=[],events=[];
 t.mock.method(globalThis,'fetch',async(url,{body})=>{
  const {payload:p}=JSON.parse(body);
  token??=p.token;assert.equal(p.token,token);
  if(p.op==='leave')return Response.json({ok:true});
  n++;
  if(n===2)throw new TypeError('network');
  if(n===4)return Response.json({error:'missing'});
  return Response.json({role:'guest',peer:{x:n,y:2,z:3}});
 });
 const connection=await connectCoop({role:'guest',endpoint:'http://local.invalid/api/coop',room:newRoomCode(),
  onState:p=>poses.push(p?.x??null),onStatus:(type,detail)=>events.push({type,detail})});
 try{
  for(let i=0;i<100&&connection.status!=='error';i++)await new Promise(r=>setTimeout(r,20));
  assert.deepEqual(poses,[1,null,3,null]);
  assert.deepEqual(events.map(e=>e.type),['connecting','connected','reconnecting','connected','error']);
  assert.match(events.at(-1).detail,/новое приглашение/i);
 }finally{await connection.close();}
});
test('A short unilateral disconnect retires the transient Together address but not either durable participant',async()=>{
 const {createTogetherSync}=await import('../src/together-sync.js');
 const campaign='d'.repeat(32),shared={coop:{campaign},team:{ready:true},dirty:()=>true};
 const h=createTogetherSync(shared),g=createTogetherSync({...shared,guest:true});
 function poll(){h.receive(g.extra());g.receive(h.extra());}
 for(let i=0;i<15;i++)poll();
 const oldSession=g.extra().tfSession,people=structuredClone(h.state.participants);
 assert.equal(g.ready,true);assert.ok(h.run('chat.send',['Старая сцена']).ok);
 for(let i=0;i<15;i++)poll();assert.equal(g.state.chat.length,1);
 g.receive(null);assert.equal(g.ready,false);
 assert.notEqual(g.extra().tfSession,oldSession);
 for(let i=0;i<15;i++)poll();
 assert.equal(g.ready,true);assert.equal(g.state.chat.length,0);assert.equal(h.state.chat.length,0);
 assert.deepEqual(g.state.participants,people);assert.deepEqual(h.state.participants,people);
});
test('Reject a malformed campaign before a guest can start an unsaveable game',async t=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json({role:'guest',peer:{campaign:'bad',teamVersion:1}}));
 await assert.rejects(connectCoop({role:'guest',room:newRoomCode(),endpoint:'http://local.invalid/coop'}),{code:'changed'});
});
