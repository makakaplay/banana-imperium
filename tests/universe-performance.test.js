import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createPerformance} from '../src/performance.js';
import {PRESET_VISUALS} from '../src/render-finish.js';

test('Cinematic opts into its own pass while legacy quality names keep their presets',()=>{
 const camera=new T.PerspectiveCamera();
 const p=createPerformance({camera});
 for(const name of ['low','medium','high','ultra','cinematic']){
  const limits=p.configure({quality:name});
  assert.equal(p.snapshot().quality,name);
  assert.equal(camera.far,limits.drawDistance);
 }
 assert.equal(PRESET_VISUALS.cinematic?.post,'cinematic');
 assert.ok(p.pixelRatio(4)>2);
 assert.equal(p.limits.shadowSize,2048);
 assert.equal(p.configure({quality:'medium'}).shadowSize,1024);
 assert.equal(p.configure({quality:'low'}).shadowSize,0);
 assert.equal(p.configure({quality:'old-unknown'}).quality,'low');
});
test('Backbuffer respects screen area and hardware limits, even with manual supersampling',()=>{
 const renderer={domElement:{clientWidth:7680,clientHeight:4320},capabilities:{maxTextureSize:4096}};
 const p=createPerformance({renderer,quality:'low'});
 p.configure({quality:'low',resolution:1.4,adaptive:false});
 const small=p.pixelRatio(3);
 assert.ok(small**2*7680*4320<=1920*1080+1);
 p.configure({quality:'cinematic',resolution:1.4,adaptive:false});
 assert.ok(p.pixelRatio(3)>small);
 assert.ok(p.pixelRatio(3)*7680<=4096);
 Object.assign(renderer.domElement,{clientWidth:400,clientHeight:240});
 assert.equal(p.pixelRatio(1),1.4);
 Object.assign(renderer.domElement,{clientWidth:0,clientHeight:0});
 assert.equal(p.pixelRatio(1),1.4);
});
test('Frame telemetry counts real long frames but not tab suspension, warmup or explicit pause',()=>{
 const p=createPerformance();p.configure({adaptive:false});
 let t=0;const frames=(n,dt)=>{for(let i=0;i<n;i++)p.frame(t+=dt)};
 frames(18,16);frames(1,63);frames(1,117);frames(1,2460);
 p.frame(t+=680,true);frames(8,16);
 const s=p.snapshot();
 assert.equal(s.longFrames,2);assert.equal(s.worstMs,117);
 assert.ok(s.p95Ms>=63);assert.equal(s.scale,1);
 p.configure({quality:'low'});assert.equal(p.snapshot().longFrames,0);
});
test('Adaptive DPR waits for sustained pressure, steps down and recovers slowly without changing gameplay settings',()=>{
 let t=0,changes=0;
 const p=createPerformance({resize:()=>changes++});
 const frames=(n,dt)=>{for(let i=0;i<n;i++)p.frame(t+=dt)};
 frames(37,44);assert.equal(changes,0,'ignore transient pressure while entering a district');
 frames(44,44);assert.equal(changes,1);
 const first=p.scale;assert.ok(first<1);
 frames(360,16.67);assert.equal(p.scale,first,'no premature upshift');
 frames(480,16.67);assert.equal(p.scale,1);
 assert.equal(p.limits.quality,'medium');
 p.configure({adaptive:false});frames(1000,77);assert.equal(p.scale,1);assert.equal(changes,2);
});
test('Adaptive DPR restores clarity and backs off on resolution-insensitive frames',()=>{
 let t=0;const p=createPerformance({quality:'low'});
 for(let i=0;i<180;i++)p.frame(t+=50);
 assert.equal(p.scale,1);
 assert.equal(p.snapshot().reason,'resolution-insensitive');
});
test('Persistent pressure adjusts scenery gradually without overwriting user choices or interaction ranges',()=>{
 const camera=new T.PerspectiveCamera(),p=createPerformance({camera});
 const settings=Object.freeze({quality:'high',drawDistance:960,particles:.88,npcDensity:.82,shadows:'high',dayTime:.45});
 const initial=p.configure(settings),steps=[];
 let now=0;
 const run=(n,dt)=>{for(let i=0;i<n;i++)if(p.frame(now+=dt))steps.push({at:now,limits:p.limits});};
 run(88,50);
 assert.equal(steps.length,0);
 run(512,50);
 assert.ok(steps.length>=2&&steps.length<=3);
 assert.ok(steps.every((s,i)=>s.at-(i?steps[i-1].at:0)>=6000));
 assert.ok(p.limits.drawDistance<960&&p.limits.drawDistance>=500);
 assert.equal(camera.far,p.limits.drawDistance);
 assert.ok(p.limits.detailScale<1&&p.limits.detailScale>.4);
 assert.ok(p.limits.particles>0&&p.limits.particles<initial.particles);
 assert.ok(p.limits.npcDensity>0&&p.limits.npcDensity<initial.npcDensity);
 assert.ok(p.limits.shadowSize>0&&p.limits.shadowSize<initial.shadowSize);
 assert.equal(p.environment.dayTime,settings.dayTime);
 assert.equal(p.environment.particles,p.limits.particles);
 assert.equal(p.environment.shadows,'low');
 // Saving audio/HUD settings must not reset visual pressure history.
 p.configure({...settings,muted:true});
 assert.equal(p.environment.muted,true);assert.ok(p.limits.detailScale<1);
 const slowed=steps.length;
 run(400,16.67);assert.equal(steps.length,slowed);
 run(3200,16.67);
 assert.equal(steps.length,slowed*2);
 assert.deepEqual(p.limits,initial);
 assert.equal(camera.far,960);
 run(340,50);assert.ok(p.limits.detailScale<1);
 p.configure({...settings,adaptive:false});assert.deepEqual(p.limits,initial);
 const before=steps.length;
 run(1000,50);assert.equal(steps.length,before);
 assert.equal(p.environment.shadows,'high');
});
test('Auto adjustment never raises a manual limit and pausing discards incomplete overload windows',()=>{
 const camera=new T.PerspectiveCamera(),p=createPerformance({camera});
 const settings={quality:'low',drawDistance:180,particles:0,npcDensity:0,shadows:'off'};
 p.configure(settings);
 let t=0;
 for(let i=0;i<5;i++){
  for(let n=0;n<70;n++)p.frame(t+=60);
  p.frame(t+=1000,true);
 }
 assert.equal(p.limits.detailScale,1);
 for(let i=0;i<500;i++)p.frame(t+=70);
 assert.ok(p.limits.detailScale<1);
 assert.equal(p.limits.npcDensity,0);assert.equal(p.limits.particles,0);
 assert.equal(p.environment.shadows,'off');assert.equal(p.limits.shadowSize,0);
 assert.equal(camera.far,180);
 p.configure({quality:'low',shadows:'low',adaptive:false});
 assert.equal(p.limits.shadowSize,512);
});
