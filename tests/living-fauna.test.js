import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {landSample} from '../src/world.js';
import {WILDLIFE,HABITATS,wildlifeAt,applyWildlife,cleanWildlife,cleanDiscoveries} from '../src/living-fauna-data.js';
import {createLivingFauna} from '../src/living-fauna.js';
import {applyLife,emptyLife,cleanLife,PETS,petStatus} from '../src/sweet-life.js';
import {makeSweetObject} from '../src/sweet-assets.js';

const day={seed:221,clock:.37,time:52,weather:'clear',height:landSample,position:{x:-420,z:32}};
const sceneAt=(species,c=day)=>wildlifeAt(Object.values(HABITATS).find(a=>a.species===species).id,c);
test('Living habitats have camera-readable profiles and safe routes across the actual land field',()=>{
 const seen=new Set();
 for(const h of Object.values(HABITATS)){
  const s=WILDLIFE[h.species];
  assert.ok(s?.name&&s.icon&&s.description&&s.habitat&&s.rarity);
  for(let t=0;t<920;t+=21.25){
   const ctx={...day,time:t,clock:(.31+t/780)%1,weather:t%2?'rain':'clear'};
   const p=wildlifeAt(h.id,ctx);
   if(!p)continue;
   seen.add(h.species);
   assert.deepEqual(p,wildlifeAt(h.id,ctx));
   assert.ok([p.x,p.y,p.z,p.yaw].every(Number.isFinite));
   const ground=landSample(p.x,p.z);
   if(s.group==='marine')assert.ok(ground<-.5&&p.y>ground,h.id);
   else if(!['bird','insect'].includes(s.group))assert.ok(ground>=0&&p.y>=ground-.08,h.id+' '+ground);
  }
 }
 assert.equal(seen.size,Object.keys(WILDLIFE).length);
 assert.ok(seen.size>=29);
});
test('Authoritative animal actions: distance, known species, finite food, cooldown, save and co-op credit',()=>{
 const s={time:day.time,seed:day.seed,wildlife:{},discoveries:{}},p=sceneAt('macaque'),id=p.id;
 const ctx={...day,role:'host',position:{x:p.x,z:p.z,y:p.y},wallet:{containers:{bag:{ordinary:2,choice:1,gold:1}}}};
 const use=(op,name=id,extra={})=>applyWildlife(s,'wild.'+op,[name],{...ctx,...extra,now:s.time});
 assert.equal(use('observe').ok,true);assert.equal(s.discoveries.macaque.by,'host');
 assert.equal(use('pet',id,{position:{x:10,z:30}}).ok,false);
 assert.equal(use('feed','constructor').ok,false);
 assert.equal(use('feed').ok,true);
 assert.equal(use('feed',id,{role:'guest'}).ok,false);
 assert.equal(ctx.wallet.containers.bag.ordinary,1);
 assert.equal(use('pet',id,{role:'guest'}).ok,true);
 assert.equal(s.wildlife[id].pet,1);assert.equal(s.discoveries.macaque.by,'host');
 assert.equal(use('pick').ok,false);
 const f=sceneAt('hibiscus'),flower={position:f};
 assert.equal(use('pick',f.id,flower).ok,true);assert.equal(use('pick',f.id,flower).ok,false);
 assert.equal(s.wildlife[f.id].picked,1);
 assert.deepEqual(cleanWildlife(JSON.parse(JSON.stringify(s.wildlife))),s.wildlife);
 assert.deepEqual(cleanDiscoveries(JSON.parse(JSON.stringify(s.discoveries))),s.discoveries);
 assert.deepEqual(cleanWildlife({bad:{},constructor:[],[id]:{fed:-5}}),{});
 assert.deepEqual(cleanDiscoveries({macaque:{id:'evil'},constructor:[]}),{});
});
test('Pet care, one companion per player, preferences, no long absence penalty, legacy save',()=>{
 const life=emptyLife(),ctx={wallet:{money:240},role:'host',coop:true,owned:{jungle:{objects:[]}},now:7};
 const act=(op,...args)=>applyLife(life,op,args,ctx).ok;
 for(const [id,p] of Object.entries(PETS)){
  assert.ok(act('adopt',id,'jungle',p.alias));assert.ok(act('play',id));
  life.stock[p.favorite]=1;assert.ok(act('feed',id,p.favorite));
  assert.ok(act('walk',id));assert.equal(life.pets[id].walker,'host');
  assert.equal(Object.values(life.pets).filter(a=>a.walker==='host').length,1);
  assert.ok(petStatus(life.pets[id],ctx.now).bond>=4);
  const model=makeSweetObject(id);assert.ok(model.children.length||model.geometry);
 }
 assert.equal(Object.keys(PETS).length,7);
 for(const id of [...Object.keys(PETS),'pet-ball','pet-nest']){
  makeSweetObject(id).traverse(obj=>{
   if(obj.isMesh)assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite),id);
  });
 }
 ctx.role='guest';assert.equal(act('walk','rabbit'),false);
 assert.ok(act('walk','cat'));assert.equal(life.pets.cat.walker,'guest');
 assert.deepEqual(cleanLife(life,ctx.owned),life);
 assert.equal(cleanLife({pets:{capybara:{name:'Тиша',plot:'jungle'}}}).pets.capybara.bond,0);
});
test('Quality scales decoration, never loses stations, telemetry remains bounded, scene resources released',()=>{
 const scene=new T.Scene(),world={height:landSample,solid:()=>false};
 const ops=[],api={state:{seed:day.seed,time:day.time,wildlife:{},discoveries:{}},run:(op,args)=>ops.push([op,args])};
 const fauna=createLivingFauna({scene,world,api,quality:'low'}),station=sceneAt('macaque');
 const frame=position=>fauna.frame(1/30,{...day,position,role:'host'});
 frame(station);
 const hit=fauna.nearest(station);assert.equal(hit?.species,'macaque');
 fauna.interact(hit);assert.equal(ops[0][0],'wild.observe');
 for(const q of ['low','medium','high','ultra']){
  fauna.setQuality(q,q==='low'?0:1);
  for(const a of Object.values(HABITATS)){
   const p=wildlifeAt(a.id,day);if(!p)continue;
   frame(p);const stats=fauna.stats();
   assert.ok(stats.batches<=20,JSON.stringify(stats));
   assert.ok(stats.instances<=100,JSON.stringify(stats));
   scene.traverse(o=>{if(o.isInstancedMesh&&o.visible){
    assert.ok(o.geometry.getAttribute('position').array.every(Number.isFinite),o.name);
    assert.ok(o.instanceMatrix.array.every(Number.isFinite),o.name);
   }});
  }
 }
 fauna.dispose();assert.equal(scene.children.length,0);
});
