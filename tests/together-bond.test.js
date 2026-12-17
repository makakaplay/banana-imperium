import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyBond,cleanBond,applyBond,cancelBond,WEDDING_PLACES,WEDDING_STYLES,BOND_OPS,BLOOMS,GROW_TIME,DATES} from '../src/together-bond.js';
import {validTogetherCommand} from '../src/team.js';
import {VENUES} from '../src/roman-venues.js';
const fixture=()=>{
 const s=emptyBond(),wallet={host:{money:200},guest:{money:80}},ctx={now:1,clock:.72,home:{build:{owned:{}},life:{stats:{},pets:{}}},roman:{venues:{rooms:{},activity:{}}},adventure:{fish:{},puzzles:{}}};
 const move=(x,z)=>{ctx.pose={x,z,y:2.4};ctx.peer={x:x+.7,z,y:2.4};};
 move(-412,34);
 function run(op,args,by='host',expect=true){
  const before=JSON.stringify({s,wallet});
  const result=applyBond(s,op,args,{...ctx,role:by,wallet:wallet[by]});
  assert.equal(result.ok,expect,op+' '+JSON.stringify(args)+': '+result.message);
  if(!expect)assert.equal(JSON.stringify({s,wallet}),before,'no partial mutation: '+op);
  else assert.ok(validTogetherCommand(op,args),'command allowed on wire '+op);
  assert.deepEqual(cleanBond(structuredClone(s)),s,'lossless canonical state after '+op);
  return result;
 }
 const fail=(op,a,by)=>run(op,a,by,false);
 const reply=(a='yes',by='guest')=>run('bond.reply',[s.request.id,a],by);
 const addTime=dt=>ctx.now+=dt;
 function proposal(){
  run('bond.ask',['couple']);reply();
  run('gift.buy',['ring','Луна']);
  run('bond.ask',['proposal',s.gifts.host[0].id]);reply();
 }
 function engagement(){proposal();reply();addTime(8);}
 return {s,ctx,wallet,run,fail,reply,proposal,engagement,move,addTime};
};
test('all authorized bond commands fit the transport allowlist',()=>{
 const actions=[['couple'],[3,'yes'],[2],['birthday','simple','pie','photo'],[1,'photo'],
  ['ring'],[3,'paper','gold','Привет',true],[2,true],[3],['walk'],[1,0],['dinner'],[1],
  ['palace','simple','any'],[1],[1,'vows'],[1],[1,0,'turn',1]];
 assert.equal(BOND_OPS.length,actions.length);
 BOND_OPS.forEach((op,i)=>assert.ok(validTogetherCommand(op,actions[i]),op));
});
test('status changes demand consent; declining does not transfer or burn a ring',()=>{
 const {s,ctx,run,fail,reply,wallet}=fixture();
 fail('bond.ask',['proposal',1]);run('bond.ask',['couple']);
 fail('bond.reply',[s.request.id,'yes']);reply('no');assert.equal(s.status,'partners');
 run('bond.ask',['couple']);reply();assert.equal(s.status,'couple');
 run('gift.buy',['ring'],'guest');assert.equal(wallet.guest.money,68);assert.equal(wallet.host.money,200);
 const id=s.gifts.guest[0].id;
 fail('bond.ask',['proposal',id]);run('bond.ask',['proposal',id],'guest');
 fail('gift.discard',[id,true],'guest');reply('yes','host');
 assert.equal(s.cue.kind,'proposal');assert.equal(s.cue.yaw,-Math.PI*.5);
 const request=s.request.id;reply('later','host');assert.equal(s.status,'couple');
 cancelBond(s);assert.equal(s.request.later,true);assert.equal(s.cue,null);
 ctx.peer=null;fail('bond.reply',[request,'yes']);reply('no','host');
 assert.equal(s.gifts.guest[0].id,id);assert.equal(s.gifts.host.length,0);
});
test('wedding requires fresh invitation, two vows at the arch, time-locked stages, unique certificate',()=>{
 const {s,run,fail,reply,engagement,move,addTime,wallet}=fixture();engagement();
 assert.equal(s.gifts.host.length,0);assert.equal(s.gifts.guest.length,1);assert.equal(s.worn.guest,s.gifts.guest[0].id);
 run('wedding.plan',['hearts','lantern','sunset']);const id=s.wedding.id;
 assert.equal(wallet.host.money,167);fail('wedding.start',[id]);move(14,178);
 run('wedding.move',[id,0,'turn',1]);fail('wedding.move',[id,0,'layout',1],'guest');
 run('wedding.move',[id,1,'decor',1000],'guest');run('wedding.start',[id]);reply();
 run('wedding.step',[id,'vows']);fail('wedding.step',[id,'vows']);fail('wedding.step',[id,'photo'],'guest');
 move(384,17);fail('wedding.step',[id,'vows'],'guest');move(14,178);
 run('wedding.step',[id,'vows'],'guest');assert.equal(s.status,'engaged');
 for(const stage of ['rings','hug','slow','photo']){
  assert.equal(s.wedding.stage,stage);assert.equal(s.cue.kind,stage);fail('wedding.step',[id,stage]);
  addTime(s.cue.secs+.1);run('wedding.step',[id,stage]);
 }
 assert.equal(s.status,'married');assert.equal(s.weddings,1);assert.ok(s.certificate.date);
 fail('wedding.step',[id,'photo']);assert.equal(s.weddings,1);
 run('wedding.end',[id]);run('bond.ask',['partners']);reply('no');assert.equal(s.status,'married');
 assert.deepEqual(s,cleanBond(JSON.parse(JSON.stringify(s))));
});
test('disconnect drops active votes, but preserves ceremony and previous purchases for free restart',()=>{
 const {s,run,reply,engagement,move,wallet}=fixture();engagement();
 move(384,17);run('wedding.plan',['palace','simple','any']);const id=s.wedding.id;
 run('wedding.start',[id]);reply();run('wedding.step',[id,'vows']);
 assert.equal(cancelBond(s),true);assert.equal(s.wedding.votes,0);assert.equal(s.wedding.stage,'plan');
 assert.equal(s.status,'engaged');assert.equal(wallet.host.money,188);assert.equal(cancelBond(s),false);
 run('wedding.start',[id]);reply();assert.equal(s.wedding.stage,'vows');
});
test('all six venues, six palettes and four time windows have validated plans',()=>{
 const {s,ctx,run,fail,engagement,move}=fixture();engagement();
 ctx.home.build.owned.jungle={objects:[]};let i=0;
 for(const place of Object.values(WEDDING_PLACES)){
  const style=Object.keys(WEDDING_STYLES)[i++];
  run('wedding.plan',[place.id,style,'morning',place.id==='home'?'jungle':'']);const w=s.wedding;
  move(w.x,w.z);fail('wedding.start',[w.id]);run('wedding.move',[w.id,0,'when','any']);
  run('wedding.start',[w.id]);run('bond.cancel',[s.request.id]);run('wedding.end',[w.id]);
 }
 fail('wedding.plan',['home','simple','any','rome']);
});
test('gifts: reject unsupported quantities and no funds, accept exactly once, preserve personal note',()=>{
 const {s,run,fail,reply,wallet,move}=fixture();
 fail('gift.buy',['gold',1]);fail('gift.buy',['__proto__']);move(0,0);fail('gift.buy',['ring']);
 move(-412,34);wallet.host.money=41;fail('gift.buy',['gold']);wallet.host.money=42;
 run('gift.buy',['gold','Два солнца']);const id=s.gifts.host[0].id;
 assert.equal(wallet.host.money,0);run('gift.wear',[id]);
 fail('gift.send',[id,'paper','gold','Нет',false]);
 fail('gift.send',[id,'paper','gold','Тест',true],'guest');
 run('gift.send',[id,'silk','jade','Привет!',true]);const invitation=s.request.id;
 fail('gift.send',[id,'silk','jade','Ещё раз',true]);reply();
 assert.equal(s.cue.yaw,-Math.PI*.5);assert.equal(s.worn.host,0);assert.equal(s.gifts.guest[0].note,'Привет!');assert.equal(s.gifts.guest[0].inscription,'Два солнца');
 fail('bond.reply',[invitation,'yes'],'guest');assert.equal(s.giftsGiven,1);
 assert.equal(s.gifts.host.length,0);assert.equal(s.gifts.guest.length,1);
});
test('one flower harvest supplies a bouquet, no extra crop or hidden debit',()=>{
 const {s,ctx,run,fail,move,wallet,addTime}=fixture();
 move(-441,38);fail('gift.buy',['plant','jungle','rose']);
 ctx.home.build.owned.jungle={objects:[{x:0,z:0,kind:'planter'}]};
 run('gift.buy',['plant','jungle','rose']);fail('gift.buy',['cut']);addTime(GROW_TIME);
 run('gift.buy',['cut']);fail('gift.buy',['cut']);assert.equal(s.stems.host.rose,3);
 move(-420,28);run('gift.buy',['bouquet','rose,rose,rose,daisy','linen','jade']);
 assert.equal(s.stems.host.rose,0);assert.equal(s.gifts.host[0].price,BLOOMS.daisy.price+2);assert.equal(wallet.host.money,196);
 fail('gift.buy',['bouquet','rose,rose,rose,daisy,orchid,sun','paper','gold']);
});
test('natural collectible can be engraved exactly once per world',()=>{
 const {s,ctx,run,fail}=fixture();fail('gift.buy',['conch']);
 ctx.adventure.found={conch:true};run('gift.buy',['conch'],'guest');fail('gift.buy',['conch']);
 assert.equal(s.gifts.guest.length,1);
});
test('date requires co-location and completed real meal service by both actors',()=>{
 const {s,ctx,run,reply,fail,move}=fixture();
 run('date.ask',['walk']);reply();const first=s.date.id;
 fail('date.step',[first,0]);move(-420,28);run('date.step',[first,0]);fail('date.step',[first,1]);
 run('date.route',['dinner']);reply('no');assert.equal(s.date.id,first);
 run('date.route',['dinner']);reply();const id=s.date.id;
 const v=VENUES.romeRestaurant;move(v.roomX,v.roomZ);
 fail('date.step',[id,0]);ctx.roman.venues.rooms={host:v.id,guest:v.id};run('date.step',[id,0]);
 fail('date.step',[id,1]);const meal={id:v.id,action:'meal',station:'west',at:10};
 ctx.roman.venues.activity={host:meal,guest:{...meal,station:'east'}};fail('date.step',[id,1]);
 ctx.roman.venues.activity.guest.station='west';run('date.step',[id,1],'guest');
 assert.equal(s.datesDone,1);fail('date.step',[id,1]);assert.equal(s.date,null);
});
test('two-stop route and party events cannot be finished remotely or twice',()=>{
 const {s,run,reply,fail,move,addTime}=fixture();
 for(const date of Object.values(DATES))assert.ok(date.steps.length>=2);
 run('date.ask',['walk']);reply();const id=s.date.id;
 move(-420,28);run('date.step',[id,0]);move(-412,34);run('date.step',[id,1]);assert.equal(s.datesDone,1);addTime(4);
 run('bond.party',['birthday','tropical','cake','slow']);reply();const party=s.party.id;
 move(12,178);fail('bond.finish',[party,'cake']);move(-412,34);run('bond.finish',[party,'cake']);
 addTime(13);run('bond.finish',[party,'music'],'guest');addTime(9);run('bond.finish',[party,'photo']);
 fail('bond.finish',[party,'photo']);assert.equal(s.celebrations,1);
});
test('malformed saves do not clone items or inject types',()=>{
 const {s,run}=fixture();run('gift.buy',['ring']);const copy=structuredClone(s.gifts.host[0]);
 s.gifts.guest.push(copy);s.sprouts.host={plot:'jungle',kind:'constructor',at:0};s.cue={kind:'toString'};
 const fixed=cleanBond(s);assert.equal(fixed.gifts.guest.length,0);assert.equal(fixed.sprouts.host,null);assert.equal(fixed.cue,null);
 assert.deepEqual(fixed,cleanBond(fixed));
});
