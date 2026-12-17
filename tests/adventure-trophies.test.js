import test from 'node:test';
import assert from 'node:assert/strict';
import { createSweetHome } from '../src/sweet-home.js';
import { PLOTS } from '../src/sweet-build.js';
import { TROPHIES,CATALOG } from '../src/sweet-assets/catalog.js';
import { makeSweetObject } from '../src/sweet-assets.js';
test('expedition trophy is gated by corresponding find and uses Sweet Home placement',()=>{
 const money={money:300}, found={}, p=PLOTS[0], location={x:p.x,y:p.y,z:p.z};
 const home=createSweetHome({guest:false,wallet:()=>money,clock:()=>0,local:()=>location,peer:()=>null,
 trophyUnlocked:id=>found[TROPHIES[id]]===true});
 assert.ok(home.apply('plotBuy',[p.id]).ok);
 assert.ok(home.apply('kitBuy',[p.id,'hut']).ok);
 const place=[p.id,'trophyIdol',2.5,0,0,'#2ea791'];
 assert.equal(home.apply('place',place).ok,false);
 found.reefIdol=true;
 {const r=home.apply('place',place);assert.equal(r.ok,true,r.message);}
 assert.ok(home.state.build.owned[p.id].objects.some(v=>v.kind==='trophyIdol'));
 for(const id of Object.keys(TROPHIES)){
  assert.equal(CATALOG[id].category,'decor');
  let n=0;makeSweetObject(id).traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count;});
  assert.ok(n>90);
 }
});
