import test from 'node:test';
import assert from 'node:assert/strict';
import {BALANCE} from '../src/economy-config.js';
import {CROPS,RECIPES,PETS,applyLife,validLifeAction,validLifeLayout,emptyLife,
  cleanLife,gardenSlots,growth,recordSavings} from '../src/sweet-life.js';

function setup(money=500){
  const life=emptyLife();
  const objects=['plot','greenhouse','greenhouse','plot','stove'].map((kind,i)=>({id:'b'+i,kind}));
  const ctx={wallet:{money},owned:{jungle:{objects}},now:0,role:'host',coop:true};
  const go=(op,...args)=>applyLife(life,op,args,ctx);
  const success=(op,...args)=>{const res=go(op,...args);assert.ok(res.ok,op+' '+res.message);};
  const deny=(op,...args)=>{
    const was=JSON.stringify([life,ctx]);assert.equal(go(op,...args).ok,false,op);
    assert.equal(JSON.stringify([life,ctx]),was,op+' must not mutate on failure');
  };
  return {life,ctx,objects,go,success,deny};
}

test('Both players plant, water and harvest all six crops against one simulation clock',()=>{
  const {life,ctx,objects,success,deny}=setup(100);
  assert.equal(gardenSlots(ctx.owned.jungle).length,6);
  assert.equal(gardenSlots({objects:[...objects,...objects]}).length,6);
  assert.equal(gardenSlots({}).length,0);
  deny('plant','rome',0,'banana');
  let cost=0, proceeds=0;
  for(const [i,[key,item]] of Object.entries(CROPS).entries()){
    ctx.role='host';
    success('plant','jungle',i,key);
    ctx.role='guest';
    deny('plant','jungle',i,key);
    cost+=item.cost;
    const bed=life.beds.jungle[i];
    assert.equal(growth(bed,ctx.now+100000),0);
    deny('harvest','jungle',i);
    success('water','jungle',i);deny('water','jungle',i);
    assert.ok(Math.abs(growth(bed,ctx.now+bed.duration/2)-.5)<1e-10);
    ctx.now+=bed.duration-.01;
    deny('harvest','jungle',i);
    ctx.now+=.02;
    success('harvest','jungle',i);deny('harvest','jungle',i);
    assert.equal(life.stock[key],item.yield);
    proceeds+=item.price*item.yield;
    success('sell',key,item.yield);deny('sell',key,1);
  }
  assert.equal(ctx.wallet.money,100-cost+proceeds);
  assert.deepEqual(life.stock,{});
  assert.deepEqual(life.beds,{});
  assert.equal(life.stats.harvest,6);
});

test('Plot, watering can and greenhouse are functional; occupied beds stay attached across edits and saves',()=>{
  const {life,ctx,objects,success,deny}=setup(0);
  deny('plant','jungle',0,'coconut');
  success('plant','jungle',0,'banana');success('water','jungle',0);
  const first=life.beds.jungle[0];assert.equal(first.at,0);
  objects.push({id:'b9',kind:'wateringCan'});
  success('plant','jungle',1,'banana');success('water','jungle',1);
  const second=life.beds.jungle[1];
  assert.ok(second.duration<first.duration*.75);
  assert.equal(validLifeLayout(life,ctx.owned),true);
  assert.equal(validLifeLayout(life,{jungle:{objects:objects.slice(1)}}),false);
  assert.equal(validLifeLayout(life,{jungle:{objects:[objects[0]]}}),false);
  const saved=cleanLife(JSON.parse(JSON.stringify(life)),ctx.owned);
  assert.deepEqual(saved,life);assert.deepEqual(saved,cleanLife(life));
  assert.equal(growth(saved.beds.jungle[0],0),0);
  assert.equal(growth(saved.beds.jungle[0],first.duration),1);
  saved.beds.jungle[0].water=false;assert.equal(life.beds.jungle[0].water,true);
});

test('Seven recipes reserve ingredients once; only the other cook finishes in co-op; no double serve',()=>{
  const {life,ctx,objects,success,deny}=setup();
  assert.equal(Object.keys(RECIPES).length,7);
  for(const [id,dish] of Object.entries(RECIPES)){
    ctx.role='host';
    deny('prepare',id);
    life.stock={...dish.needs};
    success('prepare',id);
    assert.deepEqual(life.stock,{});deny('prepare',id);deny('finish',id);
    assert.equal(validLifeLayout(life,{jungle:{objects:objects.slice(0,4)}}),false);
    assert.deepEqual(cleanLife(life,ctx.owned),life);
    ctx.role='guest';success('finish',id);
    assert.equal(life.stock[id],1);
    deny('finish',id);deny('cancel',id);
    success('picnic',id);deny('eat',id);
  }
  assert.deepEqual([life.stats.cooked,life.stats.together,life.stats.picnics],[7,7,7]);
  ctx.role='solo';ctx.coop=false;life.stock={banana:2};
  success('prepare','smoothie');success('cancel','smoothie');deny('cancel','smoothie');
  assert.equal(life.stock.banana,2);
  success('prepare','smoothie');success('finish','smoothie');
  deny('picnic','smoothie');success('eat','smoothie');deny('eat','smoothie');
  objects.pop();life.stock.banana=2;deny('prepare','smoothie');
});

test('Reserving ingredients does not create storage overflow or block cancellation',()=>{
  const {life,ctx,success,deny}=setup();
  life.stock={banana:99999};life.bags.guest.banana=2;
  success('prepare','smoothie');ctx.role='guest';deny('store','banana',2);
  success('cancel','smoothie');assert.equal(life.stock.banana,99999);
  assert.equal(life.bags.guest.banana,2);
});

test('Mirrored wallets and baskets conserve stock and currency; gifts are personal',()=>{
  const {life,ctx,success,deny}=setup(45);
  life.stock={pineapple:4,pie:1};
  const sum=()=>ctx.wallet.money+life.purse.host+life.purse.guest;
  success('withdraw',35);success('give',10);
  assert.deepEqual(life.received.guest,{item:'coins',qty:10});
  success('take','pineapple',4);success('gift','pineapple',3);
  success('take','pie',1);success('gift','pie',1);
  deny('gift','pie',1);deny('withdraw',11);
  ctx.role='guest';
  assert.equal(life.purse.guest,10);assert.equal(sum(),45);
  assert.deepEqual(life.bags.guest,{pineapple:3,pie:1});
  assert.deepEqual(life.received.guest,{item:'pie',qty:1});
  deny('take','pineapple',1);deny('store','pineapple',4);
  success('store','pineapple',3);success('deposit',10);deny('deposit',1);
  assert.equal(sum(),45);assert.equal(life.stock.pineapple,3);assert.equal(life.bags.host.pineapple,1);
  assert.equal(life.stats.gifts,3);assert.deepEqual(cleanLife(life),life);
  ctx.role='solo';ctx.coop=false;deny('give',1);deny('gift','pineapple',1);
  ctx.wallet.money=BALANCE.maxBalance;deny('deposit',1);deny('sell','pineapple',1);
});

test('Shared savings goals have durable, non-repeatable milestones',()=>{
  const {life,ctx,success,deny}=setup(97);
  deny('goal',97);success('goal',100);life.stock={coconut:1};success('sell','coconut',1);
  assert.equal(life.stats.goals,1);assert.equal(life.record,100);
  success('withdraw',4);deny('goal',98);success('deposit',4);
  assert.equal(life.stats.goals,1);
  success('goal',250);ctx.wallet.money=251;
  assert.equal(recordSavings(life,ctx.wallet.money),true);
  assert.equal(recordSavings(life,ctx.wallet.money),false);
  assert.equal(cleanLife(life).stats.goals,2);
});

test('All seven named pets persist with care timestamps, without penalties or passive decay',()=>{
  const {life,ctx,success,deny}=setup(200);
  let cost=0;life.stock={banana:Object.keys(PETS).length};
  for(const [id,pet] of Object.entries(PETS)){
    deny('adopt',id,'rome',pet.alias);
    deny('adopt',id,'jungle','<img>');
    success('adopt',id,'jungle',pet.alias);cost+=pet.cost;
    ctx.role='guest';deny('adopt',id,'jungle','Дубль');
    success('pet',id);success('rename',id,'  Мо  Мо ');success('feed',id,'banana');
    assert.deepEqual(life.pets[id],{name:'Мо Мо',plot:'jungle',fed:0,petted:0,played:null,walker:null,bond:pet.favorite==='banana'?6:3});
    ctx.role='host';
  }
  assert.equal(ctx.wallet.money,200-cost);assert.deepEqual(life.stock,{});
  ctx.now=999999;assert.deepEqual(cleanLife(life,ctx.owned),life);
  deny('feed','parrot','banana');assert.equal(validLifeLayout(life,{}),false);
});

test('Untrusted operations, malformed names, overflows and prototype keys do not mutate balances or storage',()=>{
  const {ctx,life,deny}=setup();
  for(const [op,...args] of [
    ['__proto__'],['constructor'],['plant','__proto__',0,'banana'],['plant','jungle',0,'toString'],
    ['harvest','jungle',-1],['water','jungle',6],['gift','banana',0],['gift','banana',.5],
    ['give',NaN],['withdraw',Infinity],['goal',-1],['withdraw','5'],['sell','banana',-5],
    ['finish','toString'],['adopt','constructor','jungle','Тиша'],['feed','macaque','pie'],
    ['rename','macaque','тя\u202e'],['pet','capybara','other'],['store','mango',{}]
  ]){
    assert.equal(validLifeAction(op,args),false);deny(op,...args);
  }
  ctx.role='constructor';deny('withdraw',5);
  ctx.role='host';ctx.now=Infinity;deny('plant','jungle',0,'banana');
  assert.deepEqual(cleanLife(JSON.parse('{"stock":{"__proto__":{"bad":1},"pie":-1},"beds":{"constructor":[{}]},"prep":{"recipe":"constructor","by":"host"},"purse":{"guest":1.1}}')),emptyLife());
  assert.deepEqual(life,emptyLife());
});
