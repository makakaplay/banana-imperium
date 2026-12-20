import test from 'node:test';
import assert from 'node:assert/strict';
import {createTogetherSync,emptyTogether,validateWorldTogether} from '../src/together-sync.js';
import {createTeamBridge,validTogetherCommand} from '../src/team.js';

import {createEconomy} from '../src/economy.js';
import {createSave,exportWorldFile,parseWorldFile} from '../src/save.js';
const campaign='e'.repeat(32);
const closePos={host:{x:-412,y:2,z:34},guest:{x:-411,y:2,z:34}};
function setup(previous){
 const points=structuredClone(closePos),purses={host:{money:155},guest:{money:15}};
 const legacy={build:{owned:{}},life:{pets:{},stats:{}}},events=[];
 const local=createEconomy({money:32000,containers:{bag:{ordinary:5}},guestBag:{choice:7}});
 let seconds=40,write=true,saved=null,writes=0,server,guest,gt;
 const context=role=>({role,home:legacy,pose:points[role],peer:points[role==='host'?'guest':'host'],wallet:purses[role],economy:local.state});
 const now=()=>seconds*1000;
 const hostTeam=createTeamBridge({host:true,local,now,execute:(op,[name,args],p,id)=>server.apply(name,args,'guest',id)});
 server=createTogetherSync({coop:{campaign},raw:previous,team:hostTeam,now:()=>seconds,context,dirty:()=>{
  if(write){saved=server.snapshot();writes++;return true;}
  return false;
 },result:(...args)=>events.push(args)});
 server.resume();
 function newGuest(){
  gt=createTeamBridge({host:false,local:createEconomy(),now,notify:()=>{}});
  guest=createTogetherSync({coop:{campaign},guest:true,raw:{together:emptyTogether(campaign)},team:gt});
 }
 function poll(){
  seconds+=.15;
  const toHost={...guest.extra(),...gt.packet};
  server.receive(toHost);
  const event=hostTeam.receive(toHost);
  const toGuest={...server.extra(),...hostTeam.packet};
  guest.receive(toGuest);gt.receive(toGuest);
  return event;
 }
 function settle(){
  for(let n=0;n<100;n++){
   poll();
   if(guest.ready&&!gt.packet.teamCommand&&JSON.stringify(guest.state)===JSON.stringify({...server.state,ops:[]}))return;
  }
  assert.deepEqual(guest.state,{...server.state,ops:[]},guest.error||server.error);
 }
 function run(role,op,args=[],expected=true){
  let r;
  if(role==='host')r=server.run(op,args);
  else{
   const q=guest.run(op,args);
   assert.ok(q.queued,op+': '+JSON.stringify(q));r=poll();
  }
  assert.equal(r?.ok,expected,role+' '+op+': '+JSON.stringify(r));
  settle();
 }
 newGuest();settle();
 return {server,purses,points,events,local,run,poll,settle,newGuest,hostTeam,
  get guest(){return guest;},get saved(){return saved;},get writes(){return writes;},get clientPacket(){return gt.packet;},
  tick(dt){seconds+=dt;server.step(dt);settle();},allow(v){write=v;}};
}
test('world identity, confirmation, personal gifts, atomic quota rollback and stale save replay',()=>{
 const pair=setup(),{server,run,purses,events,local}=pair;
 assert.equal(server.state.world,campaign);
 assert.notEqual(server.state.participants.host,server.state.participants.guest);
 assert.deepEqual(pair.guest.state.participants,server.state.participants);
 const actor='guest',id='a'.repeat(24);
 const before=server.snapshot();pair.allow(false);
 assert.equal(server.apply('gift.buy',['ring'],actor,id).ok,false);
 assert.equal(purses.guest.money,15);assert.deepEqual(server.snapshot(),before);assert.equal(events.length,0);
 pair.allow(true);
 assert.ok(server.apply('gift.buy',['ring'],actor,id).ok);
 assert.equal(events.at(-1)[3].walletChanged,true);
 assert.ok(server.apply('gift.buy',['ring'],actor,id).repeated);
 assert.equal(purses.guest.money,3);assert.equal(purses.host.money,155);assert.equal(local.state.money,32000);
 const after=setup({together:pair.saved});
 assert.ok(after.server.apply('gift.buy',['ring'],actor,id).repeated);
 assert.equal(after.purses.guest.money,15);
 pair.settle();run('guest','gift.buy',['ring'],false);
 const ring=server.state.bond.gifts.guest[0].id;
 run('guest','gift.send',[ring,'paper','gold','Наш подарок',true]);
 const req=server.state.bond.request.id;assert.equal(pair.saved.bond.request,null);
 run('guest','bond.reply',[req,'yes'],false);
 run('host','bond.reply',[req,'yes']);
 run('host','bond.reply',[req,'yes'],false);
 assert.equal(server.state.bond.gifts.guest.length,0);
 assert.equal(server.state.bond.gifts.host.length,1);
 assert.equal(server.state.bond.gifts.host[0].note,'Наш подарок');
 assert.equal(server.state.bond.giftsGiven,1);
 assert.equal(pair.saved.bond.cue,null);
 assert.equal(local.count(),5);assert.equal(local.forGuest().count(),7);
 const invalid=server.snapshot();invalid.bond.gifts.guest.push(invalid.bond.gifts.host[0]);
 assert.equal(validateWorldTogether({together:invalid}),false);
 assert.equal(validateWorldTogether({}),true);
 assert.ok(validTogetherCommand('home.gesture',['hug']));
 assert.equal(server.apply('home.gesture',['hug'],'guest','f'.repeat(24)).ok,false);
 assert.equal(server.run('home.gesture',['hug']).ok,true);
 assert.ok(server.state.home.badges.embrace);
});
test('ephemeral chat and route are bounded, never saved and cleared even if replacement skipped the null packet',()=>{
 const pair=setup(),{run,server}=pair;
 const writes=pair.writes;
 for(let i=0;i<14;i++)run(i%2?'guest':'host','chat.send',['Смотрим закат '+i]);
 run('guest','chat.mark',[-435,27,'Наша беседка']);
 assert.equal(pair.writes,writes);
 assert.equal(server.state.chat.length,10);assert.equal(pair.guest.state.chat.at(-1).text,'Смотрим закат 13');
 assert.equal(server.state.marker.label,'Наша беседка');
 assert.ok(!JSON.stringify(server.snapshot()).includes('Смотрим закат'));
 run('host','bond.ask',['couple']);
 const req=server.state.bond.request.id;
 assert.ok(pair.guest.run('bond.reply',[req,'yes']).queued);
 const oldPacket=structuredClone(pair.clientPacket);
 const previousTag=pair.guest.extra().tfSession;
 pair.newGuest();
 server.receive({tfV:1,tfSession:previousTag,tfAck:''});
 for(let i=0;i<30;i++)pair.guest.receive(server.extra());
 assert.equal(pair.guest.state.chat.length,0);
 assert.equal(pair.guest.state.bond.request,null);
 assert.equal(pair.guest.ready,false);
 pair.settle();
 assert.equal(server.state.chat.length,0);assert.equal(server.state.marker,null);assert.equal(server.state.bond.request,null);
 pair.hostTeam.receive(oldPacket);
 assert.equal(server.state.bond.status,'partners');
 run('guest','bond.reply',[req,'yes'],false);
 run('host','game.invite',['tic']);
 const game=server.state.home.game.id;
 run('guest','game.join',[game]);
 server.receive(null);pair.guest.receive(null);
 assert.equal(server.state.home.game,null);
 assert.equal(server.run('chat.send',['Никого']).ok,false);
 assert.equal(pair.guest.ready,false);
 pair.settle();assert.equal(pair.guest.state.home.game,null);
});
test('Two asks and independent votes before ceremony status; preserved vows cannot be replayed after reconnect',()=>{
 const pair=setup(),{server,run,tick,points}=pair;
 const reply=(choice='yes')=>run('guest','bond.reply',[server.state.bond.request.id,choice]);
 run('host','bond.ask',['couple']);reply('no');assert.equal(server.state.bond.status,'partners');
 run('host','bond.ask',['couple']);reply();
 run('host','gift.buy',['ring']);
 const ring=server.state.bond.gifts.host[0].id;
 run('host','bond.ask',['proposal',ring]);reply();reply('later');
 assert.equal(server.state.bond.status,'couple');
 assert.equal(pair.saved.bond.request.later,true);
 assert.ok(setup({together:pair.saved}).server.state.bond.request.later);
 reply();assert.equal(server.state.bond.status,'engaged');
 tick(9);
 run('host','wedding.plan',['waterfall','simple','any']);
 const id=server.state.bond.wedding.id;
 run('host','wedding.start',[id],false);
 Object.assign(points.host,{x:-467,z:-94});Object.assign(points.guest,{x:-466,z:-94});
 run('host','wedding.start',[id]);reply();
 run('host','wedding.step',[id,'vows']);
 assert.equal(server.state.bond.wedding.votes,1);
 assert.equal(setup({together:pair.saved}).server.state.bond.wedding.stage,'plan');
 run('host','wedding.step',[id,'vows'],false);
 run('guest','wedding.step',[id,'vows']);
 run('guest','wedding.step',[id,'rings'],false);
 for(const stage of ['rings','hug','slow','photo']){
  assert.equal(server.state.bond.wedding.stage,stage);
  tick(13);run('guest','wedding.step',[id,stage]);
 }
 assert.equal(server.state.bond.status,'married');assert.equal(server.state.bond.weddings,1);
 run('host','wedding.step',[id,'photo'],false);
 tick(2);
 const renewed=setup({together:pair.saved});
 assert.deepEqual(renewed.guest.state.bond.certificate,server.state.bond.certificate);
 assert.equal(renewed.server.state.bond.status,'married');
 assert.deepEqual(renewed.server.state.participants,server.state.participants);
});
test('calendar, goals, mini-game moves and local notes survive export/import without live chat or unfinished game',()=>{
 const pair=setup(),{server,run}=pair;
 run('guest','chat.send',['Не в файле']);
 run('guest','calendar.add',['День прогулки','real','2024-02-29']);
 run('host','goal.add',['Маяк']);
 run('guest','goal.set',[server.state.home.goals[0].id,true]);
 run('guest','memory.add',['Дошли до маяка']);
 run('host','game.invite',['tic']);
 const id=server.state.home.game.id;
 run('guest','game.join',[id]);
 run('host','game.play',[id,0,0]);run('guest','game.play',[id,1,1]);
 assert.equal(pair.saved.home.game,null);
 const data={player:[0,1,0],boat:{x:0,z:0,yaw:0},economy:pair.local.snapshot(),together:server.snapshot()};
 const file=exportWorldFile({data,campaign});
 assert.equal(file.includes('Не в файле'),false);assert.equal(file.includes('Дошли до маяка'),true);
 const loaded=parseWorldFile(file,validateWorldTogether).data;
 assert.deepEqual(loaded.together,pair.saved);
 const renewed=setup(loaded);
 assert.equal(renewed.server.state.home.goals[0].done,true);
 assert.equal(renewed.guest.state.home.calendar[0].id,pair.saved.home.calendar[0].id);
 const storage=new Map();
 const solo=createSave({getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)});
 assert.ok(solo.save('normal',data));assert.deepEqual(solo.load('normal').together,data.together);
});
test('A pending action cannot silently force the other player into a different scene',()=>{
 const pair=setup(),{server,run}=pair;
 run('host','bond.ask',['couple']);
 run('guest','game.invite',['rhythm','waltz','easy'],false);
 run('guest','bond.reply',[server.state.bond.request.id,'no']);
 run('guest','game.invite',['rhythm','waltz','easy']);
 const id=server.state.home.game.id;
 run('host','bond.ask',['couple'],false);
 run('host','game.join',[id]);
 run('guest','date.ask',['walk'],false);
 run('host','game.cancel',[id]);
 run('guest','date.ask',['walk']);
 run('guest','bond.cancel',[server.state.bond.request.id]);
});
