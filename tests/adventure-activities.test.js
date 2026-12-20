import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyActivities,cleanActivities,applyActivities,validActivityAction,ISLAND_ROUTES,ADVENTURE_POINTS,RACES,FISH,PUZZLES,ADVENTURE_QUESTS} from '../src/adventure-activities.js';
const to=id=>ADVENTURE_POINTS.find(p=>p.id===id);
function setup(){
 const s=emptyActivities(),ctx={author:'host',position:{x:-100,y:1,z:88},peer:null,cooperative:false,now:1,height:(x,z)=>ADVENTURE_POINTS.some(t=>t.wet&&t.x===x&&t.z===z)?-7:1,wallet:{money:100}};
 const run=(op,...args)=>applyActivities(s,op,args,ctx);
 const at=(p,more={})=>ctx.position={x:p.x,y:p.wet?-5:1,z:p.z,diving:!!p.wet,...more};
 return {s,ctx,run,at};
}
test('adventure registry and hostile state cleanup',()=>{
 assert.equal(ISLAND_ROUTES.length,5);assert.ok(FISH.length>=10);assert.ok(RACES.length>=6);
 assert.ok(ADVENTURE_QUESTS.length>=12);assert.ok(PUZZLES.length>=6);
 assert.equal(new Set(ADVENTURE_POINTS.map(p=>p.id)).size,ADVENTURE_POINTS.length);
 for(const p of ADVENTURE_POINTS)assert.ok(Number.isFinite(p.x+p.z));
 for(const k of ['__proto__','constructor','prototype'])assert.equal(validActivityAction('discover',[k]),false);
 assert.deepEqual(emptyActivities(),cleanActivities(null));
 assert.deepEqual(cleanActivities({v:1,visited:{hack:true},done:{bogus:1},found:{},fish:{},best:{},camps:{},puzzles:{},live:{}}),emptyActivities());
});
test('isolated rewards, position and dive required; no duplication after reload',()=>{
 const {s,ctx,at,run}=setup();
 assert.equal(run('visit','lagoon').ok,true);assert.equal(run('visit','volcano').ok,false);
 assert.equal(run('discover','shell').ok,false);at(to('shell'),{diving:false,y:0});
 assert.equal(run('discover','shell').ok,false);at(to('shell'));
 assert.ok(run('discover','shell').ok);const balance=ctx.wallet.money;
 assert.ok(balance>100);ctx.author='guest';
 assert.equal(run('discover','shell').ok,false);
 assert.equal(applyActivities(cleanActivities(s),'discover',['shell'],ctx).ok,false);
 assert.equal(ctx.wallet.money,balance);
});
test('loadout and marker bound to snapshots',()=>{
 const {s,ctx,run}=setup();
 assert.ok(run('gear').ok);assert.equal(ctx.wallet.money,55);assert.equal(run('gear').ok,false);
 assert.equal(run('marker',10000,0).ok,false);assert.equal(run('marker',10,12).ok,true);
 const restored=cleanActivities(s);assert.equal(restored.gear,true);assert.equal(restored.marker.x,10);
 assert.equal(run('marker').ok,true);assert.equal(s.marker,null);
});
test('timed fishing requires bite and current cast identifier, no replay after success',()=>{
 const {s,ctx,run}=setup();ctx.position={x:1,y:.3,z:1,aboard:true};
 assert.ok(run('cast','reed').ok);let cast=s.live.cast.host;
 assert.equal(run('reel',cast.id+1).ok,false);
 assert.equal(run('reel',cast.id).ok,false);
 ctx.now=cast.bite+.4;assert.ok(run('reel',cast.id).ok);
 assert.equal(run('reel',cast.id).ok,false);
 assert.equal(Object.keys(s.fish).length,1);
 assert.ok(run('cast','reed').ok);
 assert.ok(cleanActivities(s,{live:true}).live.cast.host);
 assert.ok(!cleanActivities(s).live.cast.host);
});
test('gates need different people in the same world; solo is a delayed alternative',()=>{
 const {s,ctx,at,run}=setup();const g=PUZZLES.find(p=>p.id==='gate'),a=to(g.a),b=to(g.b);
 ctx.cooperative=true;ctx.peer={...b,y:2};
 at(a);assert.ok(run('discover',a.id).ok);at(b);assert.equal(run('discover',b.id).ok,false);
 ctx.author='guest';ctx.peer={...a,y:2};assert.ok(run('discover',b.id).ok);assert.ok(s.puzzles.gate);
 const money=ctx.wallet.money;assert.equal(run('discover',a.id).ok,false);assert.equal(money,ctx.wallet.money);
 const solo=setup();solo.at(a);assert.ok(solo.run('discover',a.id).ok);solo.at(b);assert.ok(solo.run('discover',b.id).ok);
});
test('six competitive race modes require correct checkpoints and reward once',()=>{
 for(const r of RACES){
  const {s,ctx,at,run}=setup();const water=r.mode==='sea'||r.mode==='jetski',ride=water||r.mode==='parkour'?null:r.mode;
  const place=i=>at({x:r.points[i][0],z:r.points[i][1]},{aboard:water,ride,vessel:water?'jetski':null});
  place(0);assert.ok(run('race',r.id).ok);assert.equal(run('check',1).ok,false);
  for(let i=1;i<r.points.length;i++){ctx.now+=9;place(i);assert.ok(run('check',i).ok,r.name+' '+i);}
  assert.ok(s.best[r.id]?.host);const money=ctx.wallet.money;
  assert.equal(run('check',r.points.length-1).ok,false);assert.equal(ctx.wallet.money,money);
 }
});
