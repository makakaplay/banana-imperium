import test from 'node:test';
import assert from 'node:assert/strict';
import { controlStyle, bindContextRecovery, frameStep, recommendedQuality } from '../src/universe-viewport.js';
test('HUD controls use bounded, independent settings',()=>{
 assert.deepEqual(controlStyle({touchScale:9,touchOpacity:0,minimalHud:1,reduceMotion:true}),
   {scale:1.25,opacity:.45,minimal:false,motion:true});
 assert.deepEqual(controlStyle({touchScale:'2',touchOpacity:NaN}),{scale:1,opacity:1,minimal:false,motion:false});
});
test('WebGL loss is cancelable, one per outage; restoration and disposal clean up',()=>{
 const canvas=new EventTarget(),events=[];
 const close=bindContextRecovery(canvas,()=>events.push('lost'),()=>events.push('restored'));
 const loss=new Event('webglcontextlost',{cancelable:true});
 canvas.dispatchEvent(loss);canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
 assert.equal(loss.defaultPrevented,true);
 assert.deepEqual(events,['lost']);
 canvas.dispatchEvent(new Event('webglcontextrestored'));
 canvas.dispatchEvent(new Event('webglcontextrestored'));close();
 canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
 assert.deepEqual(events,['lost','restored']);
});

test('logical rhythm time is not capped to physics under sustained slow rendering',()=>{
 assert.deepEqual(frameStep(16.7),{motion:.0167,logical:.0167});
 assert.deepEqual(frameStep(420),{motion:.1,logical:.42});
 assert.deepEqual(frameStep(3200),{motion:0,logical:0});
 assert.deepEqual(frameStep(16.7,true),{motion:0,logical:0});
});
test('auto quality falls back conservatively when mobile hardware facts are missing',()=>{
 assert.equal(recommendedQuality({coarse:true}),'low');
 assert.equal(recommendedQuality({coarse:true,threads:8,ram:8}),'medium');
 assert.equal(recommendedQuality({coarse:false,threads:2,ram:2}),'low');
 assert.equal(recommendedQuality({coarse:false}),'medium');
});
