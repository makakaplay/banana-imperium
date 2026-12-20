import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { createController } from '../src/engine.js';
import { assignBinding, keyboardAction, CUSTOM_BINDINGS } from '../src/universe-input.js';

test('default keyboard behavior remains and rebinding replaces the original code',()=>{
 const defaults={KeyE:'interact',KeyF:'special',KeyW:'forward'};
 assert.equal(keyboardAction(defaults,{},'KeyE'),'interact');
 const mapped=assignBinding({},'interact','KeyL');
 assert.equal(keyboardAction(defaults,mapped,'KeyL'),'interact');
 assert.equal(keyboardAction(defaults,mapped,'KeyE'),undefined);
 assert.equal(keyboardAction(defaults,mapped,'KeyW'),'forward');
 assert.equal(CUSTOM_BINDINGS.find(x=>x.action==='interact').code,'KeyE');
});
test('remapping refuses live, reserved, repeated and non-keyboard codes',()=>{
 for(const code of ['KeyW','KeyH','KeyG','Space','CapsLock','Unidentified','Escape','KeyF'])assert.equal(assignBinding({},'interact',code),null,code);
 assert.deepEqual(assignBinding({},'interact','KeyL'),{interact:'KeyL'});
 assert.equal(assignBinding({interact:'KeyL'},'map','KeyL'),null);
 assert.deepEqual(assignBinding({interact:'KeyL'},'interact','KeyE'),{});
 assert.equal(keyboardAction({KeyF:'special'},{interact:'KeyF'},'KeyF'),'special');
});
test('vertical camera inversion is immediate and does not invert yaw',()=>{
 const height=()=>0;
 const a=createController({height,position:new Vector3(0,0,0)});
 const b=createController({height,position:new Vector3(0,0,0)});
 b.invertCamera=true;
 a.rotate(16,16);b.rotate(16,16);
 assert.equal(a.cameraYaw,b.cameraYaw);
 assert.ok(a.cameraPitch>.22);
 assert.ok(b.cameraPitch<.22);
});
test('foot controller keeps last clear land pose when corrupt coordinates arrive',()=>{
 const p=new Vector3(3,0,4);
 const c=createController({camera:new PerspectiveCamera(55,1,.1,900),height:()=>.1,position:p});
 c.update(.02);
 p.set(NaN,-1000,Infinity);
 c.update(.02);
 assert.deepEqual(p.toArray(),[3,.1,4]);
});
test('surface-to-dive camera blends elevation across the waterline',()=>{
 const camera=new PerspectiveCamera(55,1,.1,900),p=new Vector3(3,-.9,4);
 const c=createController({camera,height:()=>-8,position:p});
 c.input.descend=true;c.update(.1);
 const first=camera.position.y;
 for(let i=0;i<60;i++){
  const before=camera.position.y;
  c.update(1/60);
  assert.ok(Math.abs(camera.position.y-before)<.55);
 }
 assert.ok(camera.position.y<first-1);
});
test('manual recovery refuses healthy positions and finds nearby clear terrain',()=>{
 const p=new Vector3(3,.1,4);let blocked=false;
 const c=createController({camera:new PerspectiveCamera(55,1,.1,900),height:()=>.1,position:p,solid:(x,z)=>blocked&&Math.hypot(x-3,z-4)<.8});
 assert.equal(c.recoverPosition(),false);
 blocked=true;assert.equal(c.recoverPosition(),true);
 assert.ok(Math.hypot(p.x-3,p.z-4)>=.8&&Math.hypot(p.x-3,p.z-4)<1.5);
 assert.equal(p.y,.1);
});
test('movement keys can be reassigned without disabling the arrow-key alternative',()=>{
 const keys={KeyW:'forward',ArrowUp:'forward',Space:'jump'};
 const next=assignBinding({},'forward','Digit1');
 assert.deepEqual(next,{forward:'Digit1'});
 assert.equal(keyboardAction(keys,next,'KeyW'),undefined);
 assert.equal(keyboardAction(keys,next,'ArrowUp'),'forward');
 assert.equal(keyboardAction(keys,next,'Digit1'),'forward');
 assert.deepEqual(assignBinding(next,'forward','KeyW'),{});
 assert.deepEqual(assignBinding({jump:'Digit2'},'jump','Space'),{});
});
