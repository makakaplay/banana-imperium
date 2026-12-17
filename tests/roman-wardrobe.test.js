import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyRomanClothes,cleanRomanClothes,applyRomanGarment} from '../src/roman-wardrobe.js';
test('Roman clothes charge cash once, remain personal, equip verifies ownership and migration filters invalid states',()=>{
 const state={clothes:emptyRomanClothes()},wallet={money:90},ctx={role:'host',wallet,rank:3,nearWardrobe:true};
 const act=(op,id,extra={})=>applyRomanGarment(state,'wardrobe.'+op,[id],{...ctx,...extra});
 assert.equal(act('buy','goldenLaurel').ok,false);
 assert.equal(act('buy','marketToga',{nearWardrobe:false}).ok,false);
 assert.equal(act('equip','marketToga').ok,false);
 assert.equal(act('buy','marketToga').ok,true);assert.equal(wallet.money,46);
 assert.equal(act('buy','marketToga').ok,false);assert.equal(wallet.money,46);
 assert.equal(act('equip','marketToga',{role:'guest'}).ok,false);
 assert.equal(act('equip','marketToga').ok,true);
 assert.deepEqual(cleanRomanClothes(state.clothes),state.clothes);
 assert.equal(act('equip','base-wear').ok,true);
 assert.equal(state.clothes.host.wear,null);
});
