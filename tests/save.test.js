import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave} from '../src/save.js';
function memory(){const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};}
const game=n=>({player:[-420,2.4,32],boat:{x:-156,z:0,yaw:1.57},economy:{money:n}});
test('normal and survey slots remain isolated',()=>{
 const s=createSave(memory());assert.equal(s.exists('normal'),false);
 s.save('normal',game(35));s.save('survey',game(125));
 assert.equal(s.load('normal').economy.money,35);assert.equal(s.load('survey').economy.money,125);
});
test('corrupted primary recovers previous validated state',()=>{
 const m=memory(), s=createSave(m);
 s.save('normal',game(30));s.save('normal',game(50));m.setItem('banana-imperium/normal','{');
 assert.equal(s.load('normal').economy.money,30);assert.match(s.warning,/резерв/i);
});
test('unsupported newer schema and invalid coordinates are not loaded',()=>{
 const m=memory(), s=createSave(m);
 m.setItem('banana-imperium/normal',JSON.stringify({version:200,data:game(55)}));
 assert.equal(s.load('normal'),null);assert.match(s.warning,/новой/i);
});
test('structural corruption chooses backup before runtime initialization',()=>{
 for(const bad of [{flags:3},{treasures:{}},{player:[100000,2,100000]},{yaw:'?'}]){
  const m=memory(), s=createSave(m);
  s.save('normal',game(10));s.save('normal',game(20));
  m.setItem('banana-imperium/normal',JSON.stringify({version:1,data:{...game(66),...bad}}));
  assert.equal(s.load('normal').economy.money,10);
 }
});
