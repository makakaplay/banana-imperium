import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, PerspectiveCamera } from 'three';
import { createController } from '../src/engine.js';
import { landSample } from '../src/world.js';

const advance=(c,n=60,dt=1/60)=>{for(let i=0;i<n;++i)c.update(dt)};
function fixture({height=()=>0,obstacles=[],...args}={}){
 const camera=new PerspectiveCamera(55,1.5,.1,300);
 const solid=(x,z,r,y=height(x,z))=>obstacles.some(o=>o.active!==false&&(o.halfX
  ?Math.max(0,Math.abs(x-o.x)-o.halfX)**2+Math.max(0,Math.abs(z-o.z)-o.halfZ)**2<r*r
  :(x-o.x)**2+(z-o.z)**2<(o.r+r)**2)&&(o.height===undefined||y<(o.y??0)+o.height));
 const c=createController({camera,position:new Vector3(0,0,0),height,solid,obstacles:()=>obstacles,...args});
 c.snapCamera(Math.PI/2,.22,5.1);return {c,camera};
}
test('orientation, sprint, stop, jump cooldown and smooth dt-independent walking',()=>{
 const {c}=fixture(),{c:b}=fixture();
 c.input.forward=b.input.forward=1;advance(c);advance(b,30,1/30);
 assert.ok(Math.abs(c.position.x-b.position.x)<.035);
 assert.ok(c.position.x>3.9&&c.position.x<4.6&&Math.abs(c.position.z)<1e-5);
 c.input.sprint=true;advance(c);assert.ok(c.state.speed>8);
 c.clear();advance(c,30);assert.equal(c.state.moving,false);
 c.press('jump');advance(c,10);assert.ok(c.state.airborne&&c.position.y>.5);
 const y0=c.position.y;c.press('jump');advance(c,16);
 assert.ok(c.position.y>y0&&c.position.y<1.2);
 advance(c,30);assert.equal(c.position.y,0);assert.equal(c.state.airborne,false);
 c.input.right=1;advance(c);assert.ok(c.position.z>3.9);
});
test('capsule blocks walls at high speed, pushes past low step and recovers out of bounds',()=>{
 const wall={x:3,z:0,r:.15,y:0,height:4};const {c}=fixture({obstacles:[wall]});
 c.input.forward=1;c.input.sprint=true;advance(c,20,.14);
 assert.ok(c.position.x<=2.56&&c.position.x>2.32);
 assert.equal(c.state.moving,false);
 wall.active=false;advance(c);assert.ok(c.position.x>8);
 c.position.x=NaN;c.position.y=-500;c.update(1/60);
 assert.ok(Number.isFinite(c.position.x)&&c.position.y>=0);
 const d=fixture({height:x=>x>1&&x<2?.36:0}).c;d.input.forward=1;advance(d);assert.ok(d.position.x>3.9);
});
test('jump onto low collision platform and leave it, do not pass through solid',()=>{
 const {c}=fixture({obstacles:[{x:2,z:0,r:1,y:0,height:.85}]});
 c.input.forward=1;advance(c,20);assert.ok(c.position.x<.71);
 c.press('jump');c.release('jump');advance(c,32);
 assert.ok(c.position.x>1.3&&c.position.y>=.85);
 advance(c);assert.equal(c.position.y,0);assert.ok(c.position.x>5);
});
test('waterline, swimming, boarding camera and disembark state',()=>{
 const {c,camera}=fixture({height:x=>x>3?1.04:x>1?-8:0});c.input.forward=1;
 advance(c,38);assert.equal(c.state.swimming,true);assert.ok(Math.abs(c.position.y+.9)<.001);
 advance(c,38);assert.ok(c.position.x>3&&c.position.y>=1.04&&!c.state.swimming);
 c.mode='boat';c.position.set(1.6,1,0);c.yaw=Math.PI/2;c.boatLength=12;
 advance(c);assert.equal(c.position.x,1.6);assert.ok(camera.position.distanceTo(c.position)>10);
 c.mode='foot';c.setPosition(5,0);advance(c);assert.equal(c.state.mode,'foot');assert.ok(c.position.x>=5);
});
test('tree: hold forward and tap jump, latch, climb, hold, jump off and land',()=>{
 const {c}=fixture({obstacles:[{x:1.2,z:0,r:.42,y:0,height:4,climbable:true}]});
 c.input.forward=1;advance(c,15);c.press('jump');c.release('jump');advance(c,50);
 assert.ok(c.state.climbing&&c.position.y>1.9);const y=c.position.y;
 c.input.forward=0;advance(c);assert.equal(c.position.y,y);
 c.press('jump');advance(c,6);assert.ok(c.state.airborne&&!c.state.climbing);
 advance(c,70);assert.ok(c.position.x<-.2&&c.position.y===0);
});
test('camera collision retracts immediately, extends smoothly; survey is isolated',()=>{
 const obs=[];const {c,camera}=fixture({obstacles:obs});advance(c);
 assert.ok(camera.position.x < -4);
 obs.push({x:-2,z:0,r:.45,y:0,height:5});c.update(.016);assert.ok(camera.position.x> -1.6);
 obs.length=0;c.update(.016);assert.ok(camera.position.x< -1.6&&camera.position.x> -4);
 advance(c);assert.ok(camera.position.x < -4);
 c.setFreeCamera(true);c.input.forward=1;c.press('jump');advance(c);
 assert.ok(camera.position.x>2&&camera.position.y>3&&c.position.length()===0);
 c.setFreeCamera(false);advance(c);assert.ok(camera.position.x< -4);
});
test('long Roman wall blocks a camera near its end, not the parallel street; diagonal input slides',()=>{
 const obs=[{x:-2,z:5,r:.2,halfX:.28,halfZ:6,y:0,height:4}];
 const {c,camera}=fixture({obstacles:obs});advance(c);
 assert.ok(camera.position.x>-1.6);
 c.snapCamera(0);assert.ok(camera.position.z< -4);
 c.input.right=.75;c.input.forward=1;advance(c,55);
 assert.ok(c.position.x> -1.41&&c.position.x< -1.25&&c.position.z>2.7);
});
test('real terrain from home to pier is navigable on foot',()=>{
 const {c}=fixture({height:(x,z)=>Math.abs(x+177)<13&&Math.abs(z)<4.7?1.04:landSample(x,z)});
 c.setPosition(-420,32);c.snapCamera(Math.atan2(251,-32));
 c.input.forward=1;c.input.sprint=true;
 for(let i=0;i<2200&&c.position.x< -169;i++) c.update(1/60);
 assert.ok(c.position.x>= -169&&Math.abs(c.position.z)<.2&&c.position.y===1.04);
});
