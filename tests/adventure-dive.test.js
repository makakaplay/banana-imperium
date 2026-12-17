import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera, Vector3} from 'three';
import {createController} from '../src/engine.js';
function make(height=()=>-9){
 const camera=new PerspectiveCamera(60,1,.1,100);
 return {camera, c:createController({camera,height,position:new Vector3(0,0,0)})};
}
function tick(c,s){for(let i=0;i<Math.floor(60*s);i++)c.update(1/60);}
test('held descent, suspended level, camera and seabed; jump resurfaces',()=>{
 const {camera,c}=make(); c.press('descend');tick(c,5);
 assert.equal(c.state.diving,true);assert.ok(c.position.y< -6&&c.position.y> -9);
 assert.ok(camera.position.y<0);const depth=c.position.y;
 c.release('descend');tick(c,.7);assert.ok(Math.abs(c.position.y-depth)<.37);
 c.press('jump');tick(c,5);assert.equal(c.state.diving,false);
 assert.equal(c.state.swimming,true);assert.ok(Math.abs(c.position.y+.9)<.02);
});
test('empty air forces a safe return even with descend held; gear improves reserve',()=>{
 const {c}=make();c.maxAir=4;c.press('descend');tick(c,14);
 assert.equal(c.state.diving,false);assert.equal(c.state.swimming,true);
 assert.ok(c.state.air>3);
 c.release('descend');tick(c,.1);c.maxAir=43;tick(c,4);assert.ok(c.state.air>20);
 c.press('descend');tick(c,1);assert.equal(c.state.diving,true);
});
test('shallow ground and vehicles cannot start a dive',()=>{
 const {c}=make(()=>-1.08);c.press('descend');tick(c,2);assert.equal(c.state.diving,false);
 const {c:b}=make();b.mode='boat';b.press('descend');tick(b,2);assert.equal(b.state.diving,false);
});
