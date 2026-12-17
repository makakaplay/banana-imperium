import test from 'node:test';
import assert from 'node:assert/strict';
import {livingMarket, livingWater, livingSeaFactor, waterOutdoorBeds} from '../src/living-business.js';
test('Local heat favours cold goods only; festivals boost visitors and all benefits are bounded',()=>{
 const heat={heat:1,rain:0}, festival={festival:true};
 assert.equal(livingMarket({},null,'juice').price,1);
 assert.ok(livingMarket(heat,festival,'juice').price>livingMarket(heat,festival,'brew').price);
 assert.equal(livingMarket(heat,null,'brew').price,1);
 assert.ok(livingMarket(null,festival,'banana').visitors>1);
 assert.ok(livingMarket({heat:9e7},festival,'ice').price<=1.22);
});
test('Rain water is bounded and confined to exposed beds; a second pass does not reset progress',()=>{
 assert.equal(livingWater({rain:.48}),false);
 const life={beds:{here:[{crop:'banana',anchor:'p1:0',water:false,at:1,duration:5},{crop:'mango',anchor:'g1:0',water:false,at:1,duration:5}],there:[{crop:'banana',anchor:'p2:0',water:false,at:1,duration:5}]}};
 const p=(id,kind)=>({id,kind}); const owned={here:{objects:[p('p1','plot'),p('g1','greenhouse')]},there:{objects:[p('p2','plot')]}};
 const slots=lot=>lot.objects.map(object=>({object,index:0}));
 const wet=lot=>({rain:lot==='here'?1:0});
 assert.equal(waterOutdoorBeds(life,owned,99,wet,slots,()=>10),1);
 assert.deepEqual(life.beds.here[0],{crop:'banana',anchor:'p1:0',water:true,at:99,duration:10});
 assert.equal(life.beds.here[1].water,false);assert.equal(life.beds.there[0].water,false);
 assert.equal(waterOutdoorBeds(life,owned,150,wet,slots,()=>10),0);
 assert.equal(life.beds.here[0].at,99);
});
test('Sea factor cannot stop or speed up boats',()=>{
 assert.equal(livingSeaFactor(null),1);assert.equal(livingSeaFactor({storm:0}),1);
 assert.ok(livingSeaFactor({storm:1})<1 && livingSeaFactor({storm:1})>=.80);
 assert.equal(livingSeaFactor({storm:100}),livingSeaFactor({storm:1}));
});
import {emptyTycoon, applyTycoon, stepTycoon, marketQuote, bulkPrice} from '../src/tycoon-core.js';
import {SITES, CROPS} from '../src/tycoon-catalog.js';

test('Company rainfall waters the physical plot and changes the obtainable harvest',()=>{
 const state=emptyTycoon(),ctx={role:'host',position:SITES.farm,wallet:{money:800}};
 const run=(op,...args)=>applyTycoon(state,op,['shared',...args],ctx);
 for(const a of [['fund','wallet',800],['buy','farm'],['prepare','farm',0],['plant','farm',0,'banana']])assert.equal(run(...a).ok,true);
 stepTycoon(state,50,ctx);
 assert.equal(state.orgs.shared.sites.farm.plots[0].watered,false);
 assert.equal(run('harvest','farm',0).ok,false);
 stepTycoon(state,CROPS.banana.time,{...ctx,waterByRain:id=>id==='farm'});
 assert.equal(run('harvest','farm',0).ok,true);
 assert.equal(state.orgs.shared.sites.farm.stock.banana,CROPS.banana.yield);
});
test('Festival and heat affect charged prices, not a menu-only figure',()=>{
 const state=emptyTycoon(),ctx={role:'host',position:SITES.romeShop,wallet:{money:800}};
 const run=(op,...args)=>applyTycoon(state,op,['shared',...args],ctx);
 assert.equal(run('fund','wallet',800).ok,true);assert.equal(run('buy','romeShop').ok,true);
 const org=state.orgs.shared, shop=org.sites.romeShop;shop.stock.juice=6;
 const mod=livingMarket({heat:1},{festival:true},'juice');
 ctx.livingMarket=()=>mod;
 const before=org.cash,expected=bulkPrice(org,'romeShop','juice',2,mod);
 assert.ok(expected>bulkPrice(org,'romeShop','juice',2));
 assert.match(marketQuote(org,'romeShop','juice',mod).reason,/праздник/);
 assert.equal(run('sell','romeShop','juice',2).ok,true);assert.equal(org.cash-before,expected);
 assert.equal(shop.stock.juice,4);
});
