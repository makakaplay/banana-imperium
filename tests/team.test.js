import test from 'node:test';
import assert from 'node:assert/strict';
import {createEconomy} from '../src/economy.js';
import {createTeamBridge,validTeamCommand,stashLegacy,legacyGoods} from '../src/team.js';
test('Shared commands execute only once and a client mirrors real currency and property',()=>{
 const ec=createEconomy({money:1200});
 let t=400,id=0,n=0;
 const host=createTeamBridge({host:true,local:ec,now:()=>t,notify(){},execute(op,a){n++;return ec[op](...a);}});
 const guest=createTeamBridge({host:false,local:createEconomy(),notify(){},now:()=>t,makeId:()=>String(++id).padStart(24,'0')});
 guest.receive(host.packet);
 assert(guest.request('buy','land').queued);
 const command=guest.packet;
 host.receive(command);host.receive(command);assert.equal(n,1);
 assert.equal(guest.receive(host.packet).ok,true);
 assert.equal(guest.api.state.farm.level,1);assert.equal(guest.api.state.money,ec.state.money);
 assert(guest.api.plant().queued);t+=100;host.receive(guest.packet);guest.receive(host.packet);
 assert.equal(guest.api.state.farm.planted,ec.state.farm.planted);
 assert(!validTeamCommand({id:'c'.repeat(24),op:'__proto__',args:[]}));
 assert(!validTeamCommand({id:'c'.repeat(24),op:'buy',args:['__proto__']}));
 assert(!validTeamCommand({id:'c'.repeat(24),op:'harvest',args:[{amount:999999}]}));
});
test('Money and fruit from a 2.3 save are conserved across migration, not duplicated',()=>{
 const e=createEconomy({money:11}),flags={};
 const legacy=legacyGoods({money:17,containers:{bag:{ordinary:100},warehouse:{choice:40}}});
 stashLegacy(e,flags,legacy);stashLegacy(e,flags,legacy);
 const total=Object.values(e.state.containers).reduce((a,c)=>a+c.ordinary+c.choice+c.gold,0);
 const overflow=Object.values(flags.coopReserve?.stock??{}).reduce((a,c)=>a+c,0);
 assert.equal(e.state.money,28);assert.equal(total+overflow,140);
});
