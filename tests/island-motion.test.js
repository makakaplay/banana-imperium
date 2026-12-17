import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3,PerspectiveCamera } from 'three';
import {createController} from '../src/engine.js';
const rider=(y=2)=>createController({camera:new PerspectiveCamera(),position:new Vector3(0,y,0),height:()=>2,yaw:0});
function simulate(c,n){for(let i=0;i<n;i++)c.update(1/90);}
test('timed bunnyhops chain with a bounded boost that decays',()=>{
 const c=rider();c.input.forward=1;c.input.sprint=true;simulate(c,75);
 const flat=c.state.speed;
 for(let j=0;j<5;j++){
  c.press('jump');simulate(c,1);c.release('jump');
  assert.equal(c.state.airborne,true);
  for(let i=0;i<110&&c.state.airborne;i++)simulate(c,1);
 }
 assert.ok(c.state.speed>flat*1.35);
 assert.ok(c.state.speed<flat*1.76);
 simulate(c,100);assert.ok(Math.abs(c.state.speed-flat)<.25);
 c.dispose();
});
test('transport speed has a cap and does not chain jumps',()=>{
 const c=rider();c.rideSpeed=15;c.input.forward=1;simulate(c,180);
 assert.ok(c.state.speed>14&&c.state.speed<=15.1);
 c.press('jump');simulate(c,9);assert.equal(c.state.airborne,false);assert.equal(c.state.hopBoost,0);c.dispose();
});
