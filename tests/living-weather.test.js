import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {weatherAt,seasonAt,DAY_SECONDS,FRONT_SECONDS} from '../src/living-weather.js';
import {createAtmosphere} from '../src/atmosphere.js';
import {conditions,navigation} from '../src/marine/navigation.js';

const regimes=['jungle','rome','sea','island'];
const fields=['rain','wind','storm','wetness','fog','heat','rainbow','transition','overcast','squall'];
const sample=(kind,region='jungle')=>{
  for(let t=0;t<DAY_SECONDS*48;t+=2){
    const c=weatherAt(t,227,region);
    if(c.id===kind && c.transition===1 && c[kind]!==0)return c;
  }
  assert.fail('No sample '+kind+' / '+region);
};

test('Living climate: same authoritative seconds and seed replay without simulating skipped frames',()=>{
  assert.equal(DAY_SECONDS,780);
  for(const time of [0,.5,70,1337.54,3129.1,808080.134,NaN,Infinity,-5]){
    const a=weatherAt(time,300,'jungle');
    weatherAt(10101,123,'sea');
    const b=weatherAt(time,300,'jungle');
    assert.deepEqual(a,b);
    for(const k of fields)assert.ok(a[k]>=0&&a[k]<=1,k);
    assert.ok(a.label&&a.seasonLabel&&a.phaseLabel);
    assert.ok(['wind','clear','cloudy','storm','rain','fog'].includes(a.legacy));
  }
  assert.equal(weatherAt(0,1234,'jungle').id,'clear');
  assert.ok(Array.from({length:10},(_,i)=>weatherAt(i*111,4,'sea').id!==weatherAt(i*111,77,'sea').id).some(Boolean));
  assert.deepEqual([0,3,6,9,12].map(i=>seasonAt(i*780)),['bloom','dry','rain','harvest','bloom']);
});

test('All ten states occur in fitting habitats; morning fog, daytime heat, bows after rainfall, and wetter monsoons',()=>{
  const ids=new Set(),phases=new Set(),totals={jungle:0,rome:0,island:0,sea:0};
  let wet=0,dry=0;
  for(const region of regimes){
    for(let i=0;i<960;i++){
      const t=i*FRONT_SECONDS+FRONT_SECONDS*.45,c=weatherAt(t,1264,region);
      ids.add(c.id);phases.add(c.phase);totals[region]+=c.rain;
      if(c.season==='rain')wet+=c.rain;
      if(c.season==='dry')dry+=c.rain;
      if(c.id==='storm')assert.equal(region,'sea');
      if(c.id==='heat')assert.ok(c.clock>.33 && c.clock<.76);
      if(c.id==='fog')assert.ok(c.clock>.15 && c.clock<.4);
      if(c.id==='rainbow')assert.ok(weatherAt(t-FRONT_SECONDS,1264,region).rain>.1);
    }
  }
  for(const id of ['clear','partly','overcast','drizzle','downpour','thunder','fog','storm','heat','rainbow'])assert.ok(ids.has(id),id);
  assert.ok(totals.jungle>totals.rome*1.35 && totals.jungle>totals.island);
  assert.ok(wet>dry*1.55);
  for(let t=0;t<DAY_SECONDS;t+=3)phases.add(weatherAt(t,1264,'rome').phase);
  assert.equal(phases.size,8);
});

test('Physical intensities crossfade at every front and season; foliage retains wetness while skies clear',()=>{
  for(const region of regimes){
    for(let i=1;i<=160;i++){
      const t=i*FRONT_SECONDS;
      const left=weatherAt(t-.0001,141,region),right=weatherAt(t+.0001,141,region);
      for(const field of fields.filter(k=>k!=='transition'))assert.ok(Math.abs(left[field]-right[field])<.0001,region+' '+field+' '+i);
      assert.ok(right.wetness>=right.rain-1e-8);
    }
  }
  assert.ok(sample('rainbow').wetness>0);
});

test('A storm slows the actual piloting code smoothly, not only the calendar or open-world display',()=>{
  const c=sample('storm','sea'), d=sample('clear','sea'), nav=navigation(()=>-30);
  assert.ok(conditions(c)[0]>.8);
  assert.ok(conditions(c)[1]>=.8 && conditions(c)[1]<conditions(d)[1]);
  const start={x:-80,z:56,yaw:1.55,speed:0,aboard:true,vessel:'fishing',cargo:20,weather:'clear'};
  const storm={...start,climate:c},calm={...start,climate:d};
  for(let i=0;i<480;i++){
    nav.stepBoat(1/60,storm,{forward:1,sprint:true});
    nav.stepBoat(1/60,calm,{forward:1,sprint:true});
  }
  assert.ok(storm.speed<calm.speed*.95&&storm.speed>calm.speed*.79);
  assert.equal(storm.cargo,20);
});

test('Renderer consumes the sampled front, fades between regions, preserves physics with weather visuals off and suppresses indoor rain',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),renderer={shadowMap:{},domElement:{height:540}};
  const fx=createAtmosphere({scene,renderer,quality:'low'}),settings={particles:.75,clouds:.8};
  const frame={sun:new T.DirectionalLight(),hemi:new T.HemisphereLight(),camera,x:-320,z:-14,time:1,clock:.45,region:'jungle',weather:'clear',climate:sample('downpour'),world:{height:()=>.6},settings};
  const update=()=>{frame.time+=.1;return fx.update(.1,frame)};
  const rain=scene.getObjectByName('Дождь'),sky=scene.getObjectByName('Небо • Mare incognitum').material.uniforms;
  const wet=update().wet;
  assert.ok(rain.visible&&wet>.6);
  assert.equal(sky.uWeather.value.w,4);
  frame.sheltered=true;update();assert.ok(!rain.visible);
  frame.sheltered=false;settings.weatherFx=0;assert.equal(update().wet,wet);assert.ok(!rain.visible);
  settings.weatherFx=1;settings.reduceFlashes=true;frame.climate=sample('thunder');
  for(let i=0;i<250;i++){update();assert.equal(sky.uClimate.value.z,0)}
  frame.climate=sample('clear','rome');frame.region='rome';
  assert.ok(update().wet>.2);
  for(let i=0;i<105;i++)update();
  assert.ok(update().wet<.001);
  fx.dispose();assert.equal(scene.children.length,0);
});

test('Procedural calls have species-specific envelopes, panning, distance falloff and a per-source cooldown',async()=>{
  const {createNatureVoices}=await import('../src/weather-voices.js');
  const tones=[],textures=[];
  const voices=createNatureVoices({tone:(...a)=>tones.push(a),rustle:(...a)=>textures.push(a),
    ambient:'ambient',music:'music',random:()=>.5});
  const play=(t,species,distance=1,pan=-.75)=>voices.animal(t,{species,distance,pan},false);
  play(0,'frog');
  const n=tones.length;
  assert.ok(n>0&&n<=6);
  assert.equal(tones[0][0],'ambient');
  assert.equal(tones[0][7],-.75);
  play(.01,'frog');assert.equal(tones.length,n);
  play(2,'frog',14);assert.ok(tones[n][4]<tones[0][4]);
  const pitches=new Set();
  for(const [i,species] of ['macaque','parrot','gull','pigeon','quetzal','toucan','frog','flamingo','whale'].entries()){
    const k=tones.length;
    play(4+i*3,species);pitches.add(tones[k][2]);
  }
  assert.equal(pitches.size,9);
  play(47,'crab');assert.ok(textures.length>0);
  const old=tones.length;
  voices.festival(55,{festival:'banana',distance:55,pan:0});
  assert.equal(tones.length,old);
  voices.festival(56,{festival:'banana',distance:4,pan:.22});
  const count=tones.length;
  assert.ok(count>old&&tones.at(-1)[0]==='music');
  voices.festival(56.1,{festival:'banana',distance:4,pan:.22});
  assert.equal(tones.length,count);
  for(const [i,festival] of ['roman','ocean','lantern','harvest','bard'].entries()){
    const start=tones.length;
    voices.festival(60+i*4,{festival,distance:0,pan:7});
    assert.ok(tones.length>start&&tones.slice(start).every(t=>t[7]<=1&&Number.isFinite(t[2])));
  }
});

test('Vapour is driven by actual jobs and roof cutaway, not perpetual smoke over empty buildings',async()=>{
  const {atelier}=await import('../src/tycoon-atelier.js');
  const {SITES}=await import('../src/tycoon-catalog.js');
  for(const id of ['factory','bakery']){
    const material=new T.MeshLambertMaterial();
    const empty=atelier(SITES[id],null,{},material);
    assert.ok(!empty.root.getObjectByName('Пар работающего цеха'));
    const active=atelier(SITES[id],{level:1},{color:'#a12831'},material);
    const vapour=active.root.getObjectByName('Пар работающего цеха');
    assert.ok(vapour&&vapour.parent===active.roof&&!vapour.visible);
    active.animate({job:{duration:6,remaining:2}});
    assert.ok(vapour.visible&&vapour.material.uniforms.phase.value===4);
    active.animate({});assert.equal(vapour.visible,false);
    for(const entry of [active,empty])entry.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  }
});

test('Live bolts are infrequent, seed-aligned, dark when reduced and fade away after the same pulse',()=>{
  const clock=125,seed=57;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),renderer={shadowMap:{},domElement:{height:540}};
  const fx=createAtmosphere({scene,renderer,quality:'low'}),settings={particles:.3,clouds:.25};
  const u=scene.getObjectByName('Небо • Mare incognitum').material.uniforms;
  const frame={sun:new T.DirectionalLight(),hemi:new T.HemisphereLight(),camera,x:-68,z:0,time:clock,region:'sea',weather:'storm',settings};
  let peak=0,bursts=0,lastPositive=-Infinity;
  for(let i=0;i<720;i++){
    const t=clock+i*.125,c=weatherAt(t,seed,'sea');
    frame.time=t;frame.climate=c;frame.clock=c.clock;fx.update(.125,frame);
    peak=Math.max(peak,u.uClimate.value.z);
    if(u.uClimate.value.z>.1){
      if(t-lastPositive>2){assert.ok(t-lastPositive>13);bursts++}
      lastPositive=t;
    }
  }
  assert.ok(peak>.21&&bursts>0&&bursts<=5);
  settings.reduceFlashes=true;
  for(let i=0;i<720;i++){
    const t=clock+i*.125;
    frame.time=t;frame.climate=weatherAt(t,seed,'sea');
    fx.update(.125,frame);assert.equal(u.uClimate.value.z,0);
  }
  fx.dispose();
});
