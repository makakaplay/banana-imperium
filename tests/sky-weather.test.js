import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createAtmosphere} from '../src/atmosphere.js';

function setup(weather='clear'){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,16/9,.1,2200);
  const oldFog=scene.fog=new T.FogExp2(0x719cb0,.003);
  const oldBackground=scene.background=new T.Color(0x222737);
  const renderer={shadowMap:{enabled:false},domElement:{height:540}};
  const fx=createAtmosphere({scene,renderer,quality:'low'});
  const sky=scene.getObjectByName('Небо • Mare incognitum');
  const u=sky.material.uniforms;
  const frame={camera,sun:new T.DirectionalLight(),hemi:new T.HemisphereLight(),
    weather,time:0,clock:.31,x:-65,z:-52,region:'sea',survey:true,
    settings:{quality:'low',dayTime:.31,particles:.5,shadows:false}};
  const tick=(dt=.1)=>{frame.time+=dt;return fx.update(dt,frame)};
  return {scene,oldFog,oldBackground,fx,sky,u,frame,tick};
}

test('Sky: a single unclipped triangle, stable solar cycle and ocean sampling interface',()=>{
  const {sky,u,frame,tick,fx}=setup();
  assert.equal(sky.geometry.attributes.position.count,3);
  assert.equal(sky.frustumCulled,false);
  assert.equal(sky.material.depthWrite,false);
  assert.equal(u.uClouds.value.wrapS,T.RepeatWrapping);
  assert.equal(u.uClouds.value.wrapT,T.RepeatWrapping);
  const ref=u.uSun.value;
  for(let i=0;i<=96;i++){
    frame.clock=i/96;
    const {daylight}=tick();
    assert.ok(daylight>=0&&daylight<=1);
    if(i===48)assert.equal(daylight,1);
    if(i===0||i===96)assert.equal(daylight,0);
    assert.equal(u.uSun.value,ref);
    assert.ok(Math.abs(ref.length()-1)<1e-6);
    assert.ok([...u.uZenith.value.toArray(),...u.uHorizon.value.toArray(),...u.uClimate.value.toArray()].every(Number.isFinite));
  }
  fx.dispose();
});

test('Weather: six blended climates, shared wetness and wind, particles, reduced motion',()=>{
  const {scene,u,frame,fx,tick}=setup();
  const rain=scene.getObjectByName('Дождь');
  const climates={
    clear:[.15,.12,0,0],wind:[.30,.76,0,.03],cloudy:[.72,.38,0,.12],
    fog:[.59,.07,0,1],rain:[.82,.54,.67,.30],storm:[1,1,1,.46]
  };
  for(const [name,target] of Object.entries(climates)){
    frame.weather=name;
    const start=tick();
    if(name==='storm')assert.ok(start.wet>.67&&start.wet<1);
    for(let i=0;i<42;i++)tick();
    const env=tick();
    for(const [n,key] of ['overcast','wind','wet','mist'].entries())
      assert.ok(Math.abs(env[key]-target[n])<.001,name+' '+key);
    assert.equal(env.wind,u.uWeather.value.x);
    assert.equal(env.wet,u.uWeather.value.y);
    assert.equal(env.overcast,u.uClimate.value.x);
    assert.equal(rain.visible,target[2]>0);
    assert.ok(rain.geometry.drawRange.count<=2400);
  }
  let flash=0;
  for(let i=0;i<76;i++){tick();flash=Math.max(flash,u.uClimate.value.z)}
  assert.ok(flash>.7);
  frame.settings.reduceMotion=true;
  frame.settings.particles=0;
  for(let i=0;i<290;i++){tick();assert.equal(u.uClimate.value.z,0)}
  assert.equal(rain.visible,false);
  fx.dispose();
});

test('Sky: pause, quality changes, and unload restore scene state and release the GPU texture',()=>{
  const {fx,sky,u,scene,frame,tick,oldFog,oldBackground}=setup();
  tick();tick();
  const drift=u.uTime.value.y;
  fx.setPaused(true);tick();
  assert.equal(drift,u.uTime.value.y);
  fx.setPaused(false);tick();
  assert.ok(u.uTime.value.y>drift);
  for(const [quality,slices] of [['low',1],['medium',2],['high',4],['ultra',6],['low',1]]){
    frame.settings.quality=quality;tick();
    assert.equal(u.uWeather.value.w,slices);
    assert.equal(sky.material.defines.SKY_SINGLE_SHEET,Number(quality==='low'));
  }
  const pollen=scene.getObjectByName('Пыльца и светляки');
  frame.x=-420;frame.region='jungle';tick();
  assert.equal(pollen.visible,true);
  frame.x=310;frame.region='rome';tick();
  assert.equal(pollen.visible,false);
  let disposed=0;
  u.uClouds.value.addEventListener('dispose',()=>disposed++);
  fx.dispose();fx.dispose();
  assert.equal(disposed,1);
  assert.equal(scene.children.length,0);
  assert.equal(scene.fog,oldFog);
  assert.equal(scene.background,oldBackground);
  assert.equal(scene.background.getHex(),0x222737);
});
