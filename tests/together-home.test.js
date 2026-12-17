import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyHome,cleanHome,applyHome,tickHome,cancelHome,calendarToday,dayNo,ACHIEVEMENTS} from '../src/together-home.js';
import {TABLES,tableView} from '../src/together-games.js';
function room(){
 const state=emptyHome(),ctx={now:1,clock:.31,role:'host',peer:{x:1,y:0,z:0},pose:{x:0,y:0,z:0},opId:'abc',home:{build:{owned:{}},life:{}},bond:{}};
 const run=(op,args=[],role='host')=>applyHome(state,op,args,{...ctx,role});
 const no=(op,args=[],role)=>{const copy=structuredClone(state);assert.equal(run(op,args,role).ok,false,op);assert.deepEqual(state,copy);};
 const yes=(op,args=[],role)=>assert.equal(run(op,args,role).ok,true,op);
 return {state,ctx,run,no,yes};
}
test('world ledger: valid dates and custom goals, no silent overwrite or loss',()=>{
 const {state,ctx,no,yes}=room();
 no('calendar.add',['День','real','2025-02-29']);
 yes('calendar.add',['Годовщина','real','2024-02-29']);
 yes('calendar.add',['Пикник','day','2'],'guest');
 no('calendar.remove',[state.calendar[1].id],'host');
 assert.equal(calendarToday(state,dayNo(780),'2028-02-29').length,2);
 yes('goal.add',['Построить беседку']);
 yes('goal.set',[state.goals[0].id,true],'guest');
 no('goal.set',[state.goals[0].id,true]);
 assert.ok(state.goals[0].done);assert.ok(state.memories.length);
 yes('memory.add',['Закат у маяка'],'guest');
 no('memory.remove',[state.memories.at(-1).id],'host');
 const again=cleanHome(JSON.parse(JSON.stringify(state)));
 assert.deepEqual(again,state);
 ctx.home.life.pets={rabbit:{}};ctx.bond.status='engaged';
 tickHome(state,ctx);const old=JSON.stringify(state);
 assert.equal(tickHome(state,ctx),false);assert.equal(JSON.stringify(state),old);
 assert.ok(state.badges.pet&&state.badges.engaged);
 assert.ok(Object.keys(ACHIEVEMENTS).length>=20);
});
test('atomic invitations; stale clicks and exits must not commit',()=>{
 const {yes,no,ctx,state}=room();yes('game.invite',['tic']);
 let id=state.game.id;no('game.join',[id]);no('game.invite',['boxes'],'guest');
 yes('game.join',[id],'guest');no('game.play',[id,0,1],'guest');
 yes('game.play',[id,0,0]);no('game.play',[id,0,0]);no('game.play',[id,1,0],'guest');
 yes('game.play',[id,1,3],'guest');yes('game.play',[id,2,1]);yes('game.play',[id,3,4],'guest');yes('game.play',[id,4,2]);
 assert.equal(state.game.phase,'done');assert.equal(tableView(state.game).result,'host');
 no('game.play',[id,5,5],'guest');yes('game.invite',['tic'],'guest');assert.notEqual(state.game.id,id);
 no('game.join',[id]);cancelHome(state);assert.equal(state.game,null);
 ctx.peer=null;no('game.invite',['tic']);
});
test('every table game has legal termination, can restart, and survives clean state',()=>{
 assert.ok(Object.keys(TABLES).length>=10);
 const {state,yes}=room();
 for(const kind of Object.keys(TABLES)){
  yes('game.invite',[kind]);const id=state.game.id;yes('game.join',[id],'guest');
  for(let turn=0;turn<150&&state.game.phase==='play';turn++){
   const v=tableView(state.game);assert.ok(v.legal.length,kind+' dead end');
   const i=v.legal[(turn*7+3)%v.legal.length];
   yes('game.play',[id,turn,i],v.turn);if(turn%8===0)assert.deepEqual(cleanHome(state).game,state.game,kind);
  }
  assert.equal(state.game.phase,'done',kind);assert.ok(tableView(state.game).result);
 }
});
test('shared dance clock rejects replay, forged points, missing actors, and only rewards both dancers',async()=>{
 const {rhythmTime,rhythmArrow,BEATS}=await import('../src/together-games.js');
 const {state,yes,no,ctx}=room();
 ctx.peer.x=8;no('game.invite',['rhythm','waltz','easy']);ctx.peer.x=1;
 no('game.invite',['rhythm','waltz','impossible']);
 yes('game.invite',['rhythm','waltz','easy']);
 const g=state.game;yes('game.join',[g.id],'guest');
 no('game.play',[g.id,0,1]);
 for(let i=0;i<BEATS;i++){
  const arrow=rhythmArrow(g,i);
  ctx.now=rhythmTime(g,i);no('game.play',[g.id,i,255]);
  yes('game.play',[g.id,i,arrow]);no('game.play',[g.id,i,arrow]);
  ctx.now+=.12;yes('game.play',[g.id,i,arrow],'guest');
 }
 ctx.now=g.start+g.duration;assert.ok(tickHome(state,ctx));
 assert.equal(state.record.percent,100);assert.equal(state.record.both,BEATS);
 assert.deepEqual(cleanHome(state),state);assert.equal(state.stats.tournaments,1);
 assert.equal(tickHome(state,ctx),false);
 yes('game.invite',['rhythm','salsa','normal']);
 yes('game.join',[state.game.id],'guest');ctx.peer=null;
 assert.ok(tickHome(state,ctx));assert.equal(state.game,null);
 assert.equal(state.stats.tournaments,1);
});
test('split expeditions require distinct roles, not two visits by the same character',()=>{
 const {state,ctx}=room();
 ctx.pose.x=-169;tickHome(state,ctx);
 ctx.pose.x=150;tickHome(state,ctx);
 assert.equal(state.badges.ports,undefined);
 ctx.peer.x=-169;tickHome(state,ctx);assert.ok(state.badges.ports);
 const count=state.memories.length;
 tickHome(state,ctx);assert.equal(count,state.memories.length);
 ctx.pose=ctx.peer={x:16,z:-181,y:7,aboard:true};tickHome(state,ctx);
 assert.equal(state.badges.summit,undefined);
 ctx.pose=ctx.peer={x:16,z:-181,y:15};tickHome(state,ctx);
 assert.ok(state.badges.summit);
 assert.deepEqual(cleanHome(state),state);
});
test('all record limits hold with multibyte text; no image bytes or unknown fields can enter sync',()=>{
 const {state,yes,no}=room();
 for(let i=0;i<20;i++)yes('memory.add',['猫'.repeat(120)]);
 no('memory.add',['забито']);
 for(let i=0;i<12;i++)yes('goal.add',[String(i)+'茶'.repeat(50)]);
 no('goal.add',['забито']);
 for(let i=0;i<18;i++)yes('calendar.add',[String(i)+'猫'.repeat(40),'real','2026-03-19']);
 no('calendar.add',['забито','day','1']);
 const raw=JSON.stringify(state);assert.ok(Buffer.byteLength(raw)<21000);
 assert.deepEqual(cleanHome({...state,photos:[{image:'data:image/tiff;base64,abc'}]}),state);
 no('memory.add',['a\n']);no('home.gesture',['__proto__']);no('calendar.add',['a','real','2025-11-31']);
});
test('bad board entries fail safely; no repeated achievements on replay',()=>{
 const {state,yes,ctx}=room();
 yes('game.invite',['tic']);
 let id=state.game.id;yes('game.join',[id],'guest');yes('game.play',[id,0,4]);
 assert.equal(cleanHome({...state,game:{...state.game,moves:[4,4]}}).game,null);
 assert.equal(cleanHome({...state,game:{...state.game,kind:'constructor'}}).game,null);
 ctx.now+=605;assert.ok(tickHome(state,ctx));
 yes('home.gesture',['hug']);const count=state.memories.length;
 yes('home.gesture',['hug']);assert.equal(count,state.memories.length);
});
