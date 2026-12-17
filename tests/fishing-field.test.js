import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyActivities,cleanActivities,applyActivities,validActivityAction,fishingWater,castLimit} from '../src/adventure-activities.js';
import {fishingTarget,streamPoint,streamAt} from '../src/fishing-aim.js';
import {landSample} from '../src/world.js';
const env=(x,z,extra={})=>({position:{x,y:1,z,yaw:0,...extra},author:'host',now:1,height:landSample,wallet:{money:0}});
test('casting from a dock, ocean or stream lands in real water and live target survives sync but not save',()=>{
 for(const ctx of [env(-166,2.4),env(151,-2.1),env(-441,-102),env(-20,-10,{aboard:true}),env(-171.5,35)]){
  const s=emptyActivities(),p=ctx.position;
  if(!fishingWater(p,landSample))continue;
  assert.equal(applyActivities(s,'cast',['reed'],ctx).ok,true);
  const c=s.live.cast.host;
  assert.equal(c.start,ctx.now);
  assert.ok(Math.hypot(c.x-c.tx,c.z-c.tz)<13);
  assert.ok(c.water==='fresh'?streamAt(c.tx,c.tz):landSample(c.tx,c.tz)<-.18);
  assert.deepEqual(cleanActivities(s,{live:true}).live.cast.host,c);
  assert.equal(cleanActivities(s).live.cast.host,undefined);
 }
});
test('both ends of the waterfall stream support direct fishing without a journal',()=>{
 for(const t of [.18,.51,.89]){
  const p=streamPoint(t),q=fishingTarget(p,'fresh',landSample,'host');
  assert.equal(fishingWater(p,landSample),'fresh');
  assert.ok(streamAt(q.x,q.z));
  assert.ok(Math.hypot(q.x-p.x,q.z-p.z)>3);
 }
});
test('cancellation and expiry grant no loot; a new cast can land once only',()=>{
 const s=emptyActivities(),ctx=env(-166,2.4),cmd=(op,arg)=>applyActivities(s,op,[arg],ctx);
 assert.ok(cmd('cast','line').ok);const old=s.live.cast.host;
 assert.ok(!cmd('uncast',old.id+1).ok);assert.ok(cmd('uncast',old.id).ok);
 assert.ok(!cmd('reel',old.id).ok);assert.equal(Object.keys(s.fish).length,0);
 assert.ok(cmd('cast','reed').ok);const late=s.live.cast.host;ctx.now=castLimit(late)+1;
 assert.ok(!cmd('reel',late.id).ok);assert.ok(cmd('cast','reed').ok);
 const good=s.live.cast.host;ctx.now=good.bite+.01;
 assert.ok(cmd('reel',good.id).ok);assert.ok(!cmd('reel',good.id).ok);
 assert.equal(Object.values(s.fish)[0].count,1);
 assert.ok(!validActivityAction('cast',['reed',90,0]));
});
import {Group,Scene} from 'three';
import {fishingRig} from '../src/fishing-rig.js';
test('the 3D rod follows the hand; bobber travels, fish approaches, catch leaves water and resources release',()=>{
 const scene=new Scene(),avatar={group:new Group()},hand=new Group();
 hand.name='Hand_R';hand.position.set(.4,1.3,.31);avatar.group.add(hand);
 const ctx=env(-166,2.4),s=emptyActivities();
 avatar.group.position.set(ctx.position.x,1.04,ctx.position.z);scene.add(avatar.group);
 applyActivities(s,'cast',['reed'],ctx);
 const rig=fishingRig(scene,{height:landSample},'host');
 const c=s.live.cast.host;
 rig.frame(avatar,c,s,c.start+.18);
 const rod=scene.getObjectByName('Удочка · бамбуковая'),bob=scene.getObjectByName('Поплавок · киноварь');
 const fish=scene.getObjectByName('Рыба · подход к наживке'),line=scene.getObjectByName('Леска');
 assert.ok(Math.abs(rod.position.x+165.6)<1e-5);
 assert.ok(Math.hypot(bob.position.x-c.tx,bob.position.z-c.tz)>2);
 assert.equal(fish.visible,false);
 rig.frame(avatar,c,s,c.start+1.05);
 const distance=()=>Math.hypot(fish.position.x-c.tx,fish.position.z-c.tz);
 assert.ok(distance()>2&&fish.visible);
 assert.equal(bob.position.x,c.tx);
 assert.equal(bob.position.z,c.tz);
 rig.frame(avatar,c,s,c.bite+.09);
 assert.ok(distance()<.5);
 assert.ok([...line.geometry.attributes.position.array].every(Number.isFinite));
 ctx.now=c.bite+.2;assert.ok(applyActivities(s,'reel',[c.id],ctx).ok);
 assert.equal(cleanActivities(s).lastCatch.host.castId,c.id);
 rig.frame(avatar,null,s,ctx.now);
 rig.frame(avatar,null,s,ctx.now+.4);
 assert.ok(fish.position.y>1.3&&distance()>1.5);
 rig.frame(avatar,null,s,ctx.now+1.3);
 assert.equal(rig.running,false);
 rig.dispose();
 assert.equal(scene.children.length,1);
});
