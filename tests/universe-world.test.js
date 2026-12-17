import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {buildJungle} from '../src/jungle.js';
import {createIslets} from '../src/marine/islets.js';
import {createOcean} from '../src/marine/ocean.js';
import {ISLANDS} from '../src/adventure-world.js';
import {buildDiscovery} from '../src/adventure-scenery.js';
import {createAdventureDiveView} from '../src/adventure-dive-view.js';
import {landSample,LAND} from '../src/world.js';
import {terrainFinish} from '../src/terrain-visual.js';
import {createSeasonField} from '../src/weather-garden.js';

// 2.9.0 c1d9671. Keep the two original graphics-dependent palm layouts;
// compare gameplay anchors rather than artistic geometry, text or meshes.
const anchors={
  low:'e4aa40fb18a9ed203e9335337fdcfbdac027655629313c7ed24e25962c49c1e9',
  medium:'9b7209677933cd35851389b886ff3ba46369a48dab9100b25c9727e043c18362'
};
test('Universe: jungle and eight islands keep 2.9 decks, triggers and collision footprints',()=>{
  for(const [quality,expected] of Object.entries(anchors)){
    const rows=[];
    const env={quality,height:landSample,
      collider(x,z,r,o={}){rows.push(['block',x,z,r,o.height,o.halfX,o.halfZ,o.y,!!o.climbable]);return {};},
      interact({id,x,z,radius}){rows.push(['point',id,x,z,radius]);},
      deck(...args){rows.push(['deck',...args]);}
    };
    const j=buildJungle(env);
    const islets=createIslets(env);
    const regions=ISLANDS.map(p=>buildDiscovery(env,p));
    const signature=JSON.stringify(rows,(k,v)=>typeof v==='number'?Math.round(v*100000)/100000:v);
    assert.equal(createHash('sha256').update(signature).digest('hex'),expected,quality);
    for(const root of [j,islets,...regions])root.group.traverse(o=>{
      if(!o.geometry)return;
      for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite),o.name);
      if(o.isInstancedMesh)assert.ok(o.count<=o.instanceMatrix.count,o.name);
      o.geometry.dispose();o.material?.dispose();
    });
  }
});
test('Universe: switching the water preset changes actual shader work and grid without losing wake uniforms',()=>{
  const sea=createOcean(landSample,'medium'),m=sea.mesh,mat=m.material;
  const u=mat.uniforms, depth=u.uDepth.value, wave=u.uMap.value, count=m.geometry.index.count;
  let disposed=0;
  m.geometry.addEventListener('dispose',()=>disposed++);
  u.uClimate.value.w=-.73;
  sea.setDetail(.36,.25,0);
  assert.equal(mat.defines.MARE_LITE,1);
  assert.ok(m.geometry.index.count<count*.46);
  assert.equal(disposed,1);
  assert.equal(mat.transparent,false);
  assert.equal(sea.spray.geometry.drawRange.count,0);
  const old=m.geometry;
  sea.setDetail(.32,.23,.5);
  assert.equal(m.geometry,old);
  sea.setDetail(.87,.86,.75);
  assert.equal(mat.defines.MARE_LITE,0);
  assert.equal(mat.transparent,true);
  assert.equal(u.uClimate.value.w,-.73);
  assert.equal(u.uDepth.value,depth);
  assert.equal(u.uMap.value,wave);
  assert.ok(m.geometry.index.count>count);
  sea.dispose();assert.equal(u.uDepth.value,null);assert.equal(u.uMap.value,null);
});
test('Universe: distinct littoral pigments share one shader, one atlas and the live wetness controls',()=>{
  const config={wetness:{value:.3},fidelity:{value:.64}};
  const beaches=new Set(),keys=new Set(),maps=new Set();
  for(const [id] of LAND.slice(2)){
    const m=terrainFinish(new T.MeshStandardMaterial(),id,config);
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
    m.onBeforeCompile(shader);
    assert.equal(shader.uniforms.rvWet,config.wetness);
    assert.equal(shader.uniforms.rvDetail,config.fidelity);
    beaches.add(shader.uniforms.rvBeach.value.getHex());
    keys.add(m.customProgramCacheKey());maps.add(shader.uniforms.rvGrain.value);
    m.dispose();
  }
  assert.equal(beaches.size,8);assert.equal(keys.size,1);assert.equal(maps.size,1);
});
test('Universe: camera depth grades the reef, waves stay overhead, low avoids a shaft pass',()=>{
  for(const quality of ['low','medium']){
    const scene=new T.Scene(),sky=new T.Group();
    sky.name='Mare incognitum • atmosphere';scene.add(sky);
    scene.background=new T.Color(0xacc9d4);scene.fog=new T.FogExp2(0xacc9d4,.003);
    const camera=new T.PerspectiveCamera(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
    sun.position.set(.4,.8,-.4);
    const dive=createAdventureDiveView(scene,quality);
    const floor=scene.getObjectByName('Island Adventures · fond marin');
    const tick=(y,diving=true,fx=true)=>{
      camera.position.set(-144,y,87);
      sun.intensity=2.5;
      dive.frame(camera,1,1,sun,hemi,{x:-145,y:y-.8,z:86},diving,fx);
      return scene.fog.density;
    };
    tick(-.07);assert.equal(floor.visible,false);
    const upper=tick(-.35),near=tick(-2),deep=tick(-7);
    assert.ok(upper<near&&near<deep);
    assert.ok(floor.visible&&!sky.visible);
    const rays=scene.getObjectByName('Mare • sunbeams');
    if(quality==='low')assert.ok(!rays||!rays.visible);
    else {
      assert.ok(rays?.visible);tick(-4,true,false);assert.equal(rays.visible,false);
      dive.frame(camera,1,1,sun,hemi,{x:-145,y:-5,z:86},true,true,'low');
      assert.equal(rays.visible,false);
      tick(-4);assert.ok(rays.visible);
    }
    tick(2,false);
    assert.ok(!floor.visible&&sky.visible);
    dive.dispose();
    assert.deepEqual(scene.children,[sky]);
  }
});

test('Universe: reef motion uses a static kelp-only weight mask and low needs none',()=>{
  for(const quality of ['low','medium']){
    const env={height:landSample,quality,collider(){return {};}};
    const lagoon=buildDiscovery(env,ISLANDS.find(p=>p.id==='lagoon'));
    const reef=lagoon.group.getObjectByName('Живой риф · lagoon');
    const {position,reefSway}=reef.geometry.attributes;
    if(quality==='low'){
      assert.ok(reef.material.isMeshLambertMaterial);
      assert.equal(reefSway,undefined);
    }else{
      assert.equal(reefSway.count,position.count);
      assert.ok(reefSway.array.some(v=>v>128)&&reefSway.array.some(v=>v===0));
    }
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
    reef.material.onBeforeCompile(shader);
    lagoon.update(.04,1.31,-100,128);
    assert.ok(reef.visible);
    assert.equal(shader.uniforms.reefClock.value,1.31);
    lagoon.update(.04,1.35,-450,128);
    assert.equal(reef.visible,false);
    assert.equal(position.version,0);
    lagoon.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  }
});

test('Universe: the southern reef shelf grades into deeper water without a false shoal',()=>{
  for(const tier of ['low','medium']){
    const sea=createOcean(landSample,tier);
    const {width:w,height:h,data}=sea.mesh.material.uniforms.uDepth.value.image;
    const i=Math.floor(w*(.5-100/1440));
    let prior=0;
    for(let j=Math.floor(h*(.5+115/500));j<=Math.floor(h*(.5+133/500));j++){
      const depth=data[j*w+i];
      assert.ok(depth>=prior,tier+' row '+j+': '+prior+' → '+depth);prior=depth;
    }
    sea.dispose();sea.mesh.geometry.dispose();sea.mesh.material.dispose();
    sea.spray.geometry.dispose();sea.spray.material.dispose();
  }
});

test('Universe: the seasonal pass becomes volcanic steam only in clear non-low outdoor views',()=>{
  const group=new T.Group(),update=createSeasonField(group),camera=new T.PerspectiveCamera();
  const field=group.children[0],uniforms=field.material.uniforms;
  const frame=(rain,high,amount=.56)=>update(camera,{height:landSample},null,1,.3,rain,1,0,0,amount,high);
  camera.position.set(44,23,-134);
  frame(0,true);
  assert.ok(field.visible);
  assert.equal(uniforms.uSeason.value.w,2);
  assert.ok(field.geometry.drawRange.count<32);
  frame(0,false);assert.ok(!field.visible);
  frame(.78,true);assert.ok(field.visible&&uniforms.uSeason.value.w===1);
  frame(0,true,0);assert.ok(!field.visible);
  camera.position.set(0,12,30);
  frame(0,true);assert.ok(!field.visible);
  assert.equal(group.children.length,1);
  field.geometry.dispose();field.material.dispose();
});
