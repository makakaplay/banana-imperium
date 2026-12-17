import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDuo,dawnAfter,DUO_GROUPS,DUO_LABELS,DUO_DANCES} from '../src/duo.js';
function setup({offset=0,floor}={}){
 let now=0,id=0,wake=0,zone='';
 const a={x:1,y:2,z:3,yaw:.5},b={x:1,y:2,z:4,yaw:1};
 const ready={id:'jungle',x:1,y:2,z:3,yaw:0};
 const getId=()=>String(++id).padStart(24,'0');
 let homeA=ready,homeB=ready,fixture={id:'jungle/b17',x:1,y:2.48,z:3.5,yaw:0};
 const done=[],messages=[];
 const opt={available:()=>true,id:getId,notify:t=>messages.push(t),floor,
  fixture:(kind,id)=>kind==='sit'&&(!id||id===fixture?.id)?fixture:null,
  onComplete:(kind,scope)=>done.push({kind,...scope})};
 const host=createDuo({...opt,role:'host',local:()=>a,peer:()=>b,bed:()=>homeA,now:()=>now,wake:()=>wake++});
 const guest=createDuo({...opt,role:'guest',local:()=>b,peer:()=>a,bed:()=>homeB,now:()=>now+offset,zone:()=>zone,wake:()=>assert.fail('Only host wakes')});
 function sync(n=1){while(n--){a.duo=host.snapshot();b.duo=guest.snapshot();host.update();guest.update();}}
 sync(2);return {host,guest,a,b,sync,done,messages,time:n=>{now=n;sync(3);},setBed:v=>{homeB=v;sync();},remove:()=>{fixture=null;sync();},leave:()=>{zone='rome';sync();},wake:()=>wake};
}
test('Both directions require explicit consent, stale acceptance does nothing, no replay',()=>{
 for (const kind of ['hug','kiss','forehead','cheek','backhug']){
  const x=setup();
  const [leads,follows]=kind==='kiss'?[x.host,x.guest]:[x.guest,x.host];
  assert(leads.request(kind));x.sync(3);
  assert(!leads.busy&&!follows.busy);assert.equal(follows.incoming.kind,kind);
  assert.equal(follows.respond(true,'fake'),false);assert.equal(follows.respond(true),true);x.sync(4);
  assert.equal(leads.action,kind);assert.equal(follows.action,kind);assert(leads.leads&&!follows.leads);
  x.time(6000);assert(!leads.busy&&!follows.busy);assert.equal(x.done.length,2);
  assert.equal(x.done[0].id,x.done[1].id);x.sync(5);assert(!leads.busy&&!follows.busy);
  x.b.x=100;assert.equal(x.host.request(kind),false);
 }
});
test('Both must press the same bed; host advances sunrise exactly once',()=>{
 const x=setup();
 assert.equal(x.guest.request('sleep'),true);x.sync();x.time(2000);assert.equal(x.host.busy,false);assert.equal(x.guest.busy,false);
 assert.equal(x.host.incoming,null);assert.equal(x.host.respond(true),false);
 assert.equal(x.host.request('sleep'),true);x.sync(5);
 assert.equal(x.host.action,'sleep');assert.equal(x.guest.action,'sleep');
 x.time(9000);assert.equal(x.wake(),1);x.sync();assert.equal(x.wake(),1);
});
test('Cannot choose a different bed, sleep after it disappears or use social actions while aboard',()=>{
 const x=setup();x.setBed({id:'other',x:1,y:2,z:3,yaw:0});
 assert(!x.host.possible('sleep'));x.host.request('sleep');x.guest.request('sleep');x.sync(4);assert(!x.host.busy);x.b.aboard=true;assert.equal(x.host.request('hug'),false);
 const y=setup();y.host.request('sleep');y.guest.request('sleep');y.sync(4);assert(y.host.busy);
 y.setBed(null);y.time(9000);assert.equal(y.wake(),0);
});
test('Wake selects the next 06:26 and does not advance trade time',()=>{
 for(const t of [0,20,129,620,740,780,1800]){
  const n=dawnAfter(t);assert.ok(n>t&&n<=t+780.001);assert.ok(Math.abs((.31+n/780)%1-.268)<1e-8);
 }
});
test('Both clients sit at one validated piece of furniture; removal cancels',()=>{
 const x=setup();assert(!x.host.request('sit','no-such'));assert(x.host.request('lean','jungle/b17'));x.sync();
 assert(x.guest.respond(true));x.sync(3);assert.equal(x.host.action,'lean');assert.equal(x.guest.action,'lean');
 x.remove();x.sync();assert(!x.host.busy&&!x.guest.busy);assert(!x.host.possible('sit'));assert(!x.host.possible('hammock'));
});
test('Decline, withdraw, timeout and abrupt disconnect never start or finish anything',()=>{
 const x=setup();assert(x.host.request('wave'));x.sync();assert(x.guest.respond(false));x.sync(3);assert(!x.host.pending);
 assert(x.guest.request('dance'));x.sync();assert(x.guest.cancel());x.sync();assert(!x.host.incoming);
 assert(x.host.request('hug'));x.sync();x.time(45000);assert(!x.guest.incoming&&!x.host.pending);
 assert(x.host.request('wave'));x.sync();x.guest.respond(true);x.sync(3);assert(x.host.busy);
 x.b.duo=null;x.host.update();assert(!x.host.busy);assert.equal(x.done.length,0);
});
test('Automatic acceptance is local to trusted harmless categories and never extends to affection or sleep',()=>{
 const x=setup();assert(!x.host.isAuto('rest'));x.host.setAuto('social',true);x.host.setAuto('affection',true);
 assert(!x.guest.isAuto('social'));assert(!x.host.isAuto('affection'));
 x.guest.request('highfive');x.sync(4);assert(x.guest.busy&&x.host.busy);x.host.cancel();x.sync(4);
 x.guest.request('hug');x.sync(4);assert(!x.host.busy&&x.host.incoming);x.guest.cancel();x.sync(3);
 x.host.setAuto('rest',true);x.guest.request('sleep');x.sync(4);assert(!x.host.busy&&!x.host.incoming);
});
test('Competing invitations are serialized. A stale or forged scene cannot bypass consent',()=>{
 const x=setup();assert(x.host.request('wave'));assert(x.guest.request('hug'));x.sync(4);
 assert(!x.host.busy&&!x.guest.busy);assert.equal(x.guest.incoming.kind,'wave');assert(x.guest.respond(true));x.sync(4);
 assert.equal(x.host.action,'wave');assert.equal(x.guest.action,'wave');const hostMessage=x.host.snapshot();
 x.guest.cancel();x.sync(4);x.a.duo=hostMessage;x.guest.update();assert(!x.guest.busy);
 x.a.duo={run:{id:'b'.repeat(24),kind:'kiss',by:'host',at:10,a:[1,2,3.5,0]}};x.guest.update();assert(!x.guest.busy);
});
test('Partner has separate monotonic time origin, receives same animation phase and anchor',()=>{
 const x=setup({offset:912432});x.time(500);x.host.request('waltz');x.sync(2);x.time(1050);
 x.guest.respond(true);x.sync(5);x.time(2810);
 assert.equal(x.host.action,'waltz');assert.equal(x.guest.action,'waltz');assert(Math.abs(x.host.elapsed-x.guest.elapsed)<2);
 assert.deepEqual(x.host.anchor,x.guest.anchor);assert(x.host.canInterrupt());assert(x.guest.cancel());x.sync(3);
 assert(!x.host.busy&&!x.guest.busy);assert(!x.done.length);
});
test('Transition to another room, abrupt distance change and invalid dance footprint cannot lock control',()=>{
 const x=setup();x.guest.request('hands');x.sync();x.host.respond(true);x.sync(4);
 assert(x.guest.mobile&&x.host.follow());x.leave();x.sync(3);assert(!x.host.busy&&!x.guest.busy);
 const y=setup();y.guest.request('carry');y.sync();y.host.respond(true);y.sync(4);y.b.x=134;y.sync(3);assert(!y.host.busy&&!y.guest.busy);
 const z=setup({floor:()=>false});assert(!z.host.possible('dance'));assert(!z.host.request('dance'));
});
test('Confirmed scripted gestures resume only from their trusted cue and do not replay',()=>{
 const x=setup();for(const kind of ['proposal','rings','gift'])assert(!x.host.request(kind));
 assert(x.host.play('gift','event-8','guest',2200));assert(!x.host.play('gift','event-8','guest',2500));
 assert(!x.host.leads);assert.equal(x.host.elapsed,2200);x.time(4000);assert(!x.host.busy);assert(!x.host.play('gift','event-8','guest'));
 assert(!x.guest.play('gift','old','host',5500));assert.equal(x.wake(),0);
});
test('All menu categories are distinct; movement is allowed for the leader of mobile actions',()=>{
 assert.equal(DUO_DANCES.length,9);const menu=Object.values(DUO_GROUPS).flat();assert.equal(new Set(menu).size,menu.length);
 for(const kind of menu)assert(DUO_LABELS[kind]);for(const kind of ['hands','carry','piggyback']){
  const x=setup();assert(x.host.request(kind));x.sync();x.guest.respond(true);x.sync(4);
  assert(x.host.mobile&&x.host.leads);assert(!x.guest.leads);const before=x.guest.follow();x.a.x+=1;x.sync(2);
  assert(Math.abs(x.guest.follow().x-before.x-1)<.00001);
 }
});
