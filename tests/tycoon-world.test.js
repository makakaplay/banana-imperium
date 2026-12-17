import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorld} from '../src/world.js';
import {SITES,atSite} from '../src/tycoon-catalog.js';
import {createTycoonWorld} from '../src/tycoon-world.js';
import {stations,siteFloor} from '../src/tycoon-fixtures.js';

function fixture(){
 const scene=new Scene(),world=createWorld(scene,{quality:'low'}),calls=[];
 const sites=Object.fromEntries(Object.keys(SITES).map(id=>[id,{level:1,stock:{banana:7},shelf:{},plots:[],equipment:{}}]));
 const api={position:{x:-373,z:32},scope:'shared',role:'host',ready:true,
  state:{orgs:{shared:{sites,name:'Ветер',color:'#196651',logo:'◆',staff:[],routes:[],loads:{}}}},
  run:(op,args)=>{calls.push([op,args]);return {ok:true};},open:(...args)=>{calls.push(['open-panel',args]);}};
 const field=createTycoonWorld({scene,world,api,quality:'low'});
 return {scene,world,calls,sites,api,field};
}

test('enterprise floors have a walkable central aisle and reachable workstations',()=>{
 const {world,field,api,sites}=fixture();
 for(const s of Object.values(SITES)){
  api.position={x:s.x,z:s.z};
  field.frame(.016,1);
  assert.equal(world.solid(s.x,s.z),false,s.name);
  assert.ok(Math.abs(siteFloor(s)-world.height(s.x,s.z))<.04,s.name);
  for(const p of stations(s,sites[s.id])){
   assert.ok(atSite(p,s.id),s.id+': '+p.action);
   assert.equal(world.solid(p.x,p.z,.28),false,s.id+': '+p.action);
   assert.equal(field.nearest(p)?.action,p.action,s.id+': '+p.action);
  }
 }
 field.dispose();
 assert.ok(!world.obstacles.some(c=>c.region==='tycoon'));
});

test('E at a physical field, press, shelf and till requests authoritative transactions, never edits stock',()=>{
 const {field,api,calls,sites}=fixture();
 function action(id,kind){
  const p=stations(SITES[id],sites[id]).find(s=>s.action===kind);
  api.position={x:p.x,z:p.z};
  field.frame(.04,1);
  field.interact(field.nearest(api.position));
  return calls.at(-1);
 }
 assert.deepEqual(action('farm','plot'),['prepare',['shared','farm',0]]);
 sites.farm.plots[0]={prepared:true};
 assert.deepEqual(action('farm','plot'),['plant',['shared','farm',0,'banana']]);
 sites.farm.plots[0]={prepared:true,crop:'banana',elapsed:0};
 assert.equal(action('farm','plot')[0],'water');
 sites.farm.plots[0].watered=true;sites.farm.plots[0].elapsed=100;
 assert.equal(action('farm','plot')[0],'harvest');
 assert.deepEqual(action('factory','machine'),['produce',['shared','factory','juice']]);
 assert.deepEqual(action('romeShop','shelf'),['shelf',['shared','romeShop','banana',7]]);
 sites.romeShop.customer={good:'banana',left:8,price:8};sites.romeShop.open=true;
 assert.deepEqual(action('romeShop','checkout'),['serve',['shared','romeShop']]);
 assert.deepEqual(sites.romeShop.stock,{banana:7});
 assert.equal(field.nearest({x:0,z:0}),null);
 field.dispose();
});
