import * as T from 'three';
import {createSky} from './weather-sky.js';
import {lightShafts} from './marine/light-shafts.js';
import {createSeasonField} from './weather-garden.js';
import {createNatureVoices} from './weather-voices.js';
import {scoreBpm,scheduleDuoScore} from './duo-dances.js';

/**
 * Banana Imperium — sky, local atmosphere and original synthesised score.
 * All coordinates are metres; clock wraps at midnight, time is in game seconds.
 * Effects never advance the game simulation or write to the save.
 */
const tau = 2 * Math.PI;
const saturate = v => Math.min(1, Math.max(0, v));
const ease = (lo, hi, x) => {
  const t = saturate((x-lo)/(hi-lo));
  return t*t*(3-2*t);
};
const lerp = (a,b,t) => a+(b-a)*t;
const rand = seed => () => ((seed = (Math.imul(1664525, seed)+1013904223)>>>0)/4294967296);
const ranks = {off:0, low:1, medium:2, high:3, ultra:4, cinematic:4};
function level(key, quality) {
  if(key === false) return 0;
  if(typeof key === 'number') return key <= 1 ? Math.ceil(saturate(key)*4) : Math.min(4,Math.round(key));
  return ranks[key] ?? ranks[quality] ?? 2;
}
// Cloud cover, wind, rain, haze, storm. Values are blended, never stepped.
const climates = {
  clear:[.15,.12,0,0,0], wind:[.30,.76,0,.03,0],
  cloudy:[.72,.38,0,.12,0], fog:[.59,.07,0,1,0],
  rain:[.82,.54,.67,.30,0], storm:[1,1,1,.46,1]
};

function particles(rain) {
  // Static seeds; a wrapped world-space lattice keeps the drops stationary
  // relative to the terrain while the player walks through the shower.
  const count=rain?2400:280,random=rand(rain?3011:911);
  const verts=new Float32Array(count*(rain?6:3));
  for(let i=0;i<verts.length;){
    const x=random(),y=random(),z=random();
    verts[i++]=x;verts[i++]=y;verts[i++]=z;
    if(rain){verts[i++]=x;verts[i++]=y+1;verts[i++]=z;}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(verts,3));
  const mat=new T.ShaderMaterial({
    defines:rain?{DROPS:1}:{},
    uniforms:{uState:{value:new T.Vector4()},uAmount:{value:0}},
    transparent:true,depthWrite:false,toneMapped:false,
    blending:rain?T.NormalBlending:T.AdditiveBlending,
    vertexShader:/* glsl */`
      uniform vec4 uState; // time, wind-travel, light, breeze
      uniform float uAmount;
      varying float vAlpha;
      void main(){
        float t=uState.x;
        vec3 p=fract(position);
        #ifdef DROPS
          float end=step(1.,position.y);
          float seed=fract(p.x*97.+p.z*20.);
          vec3 cell=vec3(32.,18.,32.);
          float gust=.46*sin(p.z*6.28+.93*t)+.21*cos(t*.81+p.x*12.);
          vec3 vel=vec3((4.4+gust)*uState.w,-13.-9.*seed,-1.7*uState.w);
          vec3 motion=vec3(4.4*uState.y,t*vel.y,-1.7*uState.y);
          p=mod(p*cell+motion-cameraPosition,cell)-.5*cell;
          p.x+=gust*uState.w;
          p+=vel*(end*(.010+.018*seed));
          float fade=(1.-smoothstep(10.,16.,length(p.xz)))*(.053+.37*end)*(.59+.53*seed);
        #else
          vec3 cell=vec3(23.,10.,23.);
          float phase=p.x*54.+p.z*115.;
          vec3 shift=vec3(.55*sin(.73*t+phase)+.44*uState.y,.58*sin(.64*t+phase)+t*.15,.49*cos(.83*t-phase));
          p=mod(p*cell+shift-cameraPosition,cell)-.5*cell;
          float fade=(1.-smoothstep(7.,11.,length(p.xz)))*(.6+.4*sin(phase+t*2.7));
        #endif
        vec4 view=vec4(mat3(viewMatrix)*p,1.);
        vAlpha=fade*uAmount*smoothstep(.6,2.4,-view.z);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(34./max(1.,-view.z),2.,12.);
      }
    `,
    fragmentShader:/* glsl */`
      varying float vAlpha;
      uniform vec4 uState;
      void main(){
        #ifdef DROPS
          gl_FragColor=vec4(mix(vec3(.32,.54,.79),vec3(.72,.91,.98),uState.z),vAlpha);
        #else
          float dist=length(gl_PointCoord-.5);
          gl_FragColor=vec4(vec3(1.,.806,.264),vAlpha*(1.-smoothstep(.035,.49,dist)));
        #endif
        #include <colorspace_fragment>
      }
    `
  });
  const obj=rain?new T.LineSegments(g,mat):new T.Points(g,mat);
  obj.frustumCulled=false;obj.renderOrder=5;
  obj.name=rain?'Дождь':'Пыльца и светляки';
  return obj;
}

// The Roman districts are streamed. Derive flame locations from the actual
// visible-model transforms rather than keeping a second map of streets.
function torchGlow(group) {
  const geo=new T.BufferGeometry(), positions=new Float32Array(128*3);
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  geo.setDrawRange(0,0);
  const mat=new T.ShaderMaterial({
    uniforms:{uTime:{value:0},uPower:{value:0},uResolution:{value:720}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
    vertexShader:/* glsl */`
      uniform float uTime,uPower,uResolution; varying float opacity;
      void main(){
        vec4 p=viewMatrix*vec4(position,1.);
        float z=max(.1,-p.z);
        opacity=(.89+.068*sin(uTime*6.41+position.x)+.041*sin(uTime*11.+position.z))*uPower*(1.-smoothstep(75.,142.,z));
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(uResolution*1.93/z,4.,259.);
      }
    `,
    fragmentShader:/* glsl */`
      varying float opacity;
      void main(){
        vec2 s=gl_PointCoord-.5;
        float r=dot(s,s);
        gl_FragColor=vec4(1.,.416,.079,opacity*max(0.,exp(-r*22.)-.005));
        #include <colorspace_fragment>
      }
    `
  });
  const dots=new T.Points(geo,mat);dots.frustumCulled=false;dots.visible=false;dots.name='Roma • aureolae';group.add(dots);
  // One batch of additive pools under low braziers: no shadow-casting point
  // light per flame, and no new shader permutation for the rest of the city.
  const pavement=new T.InstancedMesh(
    new T.PlaneGeometry(10.5,10.5).rotateX(-Math.PI/2),
    new T.ShaderMaterial({
      uniforms:mat.uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
      vertexShader:/* glsl */`
        varying vec2 offset; varying float opacity;
        uniform float uPower, uTime;
        void main(){
          vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
          offset=uv-.5;
          opacity=(.88+.06*sin(uTime*6.4+instanceMatrix[3].x))*uPower*(1.-smoothstep(41.,93.,-p.z));
          gl_Position=projectionMatrix*p;
        }
      `,
      fragmentShader:/* glsl */`
        varying vec2 offset; varying float opacity;
        void main(){
          float r=dot(offset,offset);
          gl_FragColor=vec4(1.,.345,.047,opacity*.429*max(0.,exp(-r*19.)-.009));
          #include <colorspace_fragment>
        }
      `
    }),128);
  pavement.name='Roma • pools of firelight';pavement.count=0;
  pavement.frustumCulled=false;pavement.visible=false;group.add(pavement);
  let region=null;
  const m=new T.Matrix4(),v=new T.Vector3();
  return function update(scene,renderer,time,power,isRome) {
    dots.visible=pavement.visible=false;
    if(!isRome){region=null;return;}
    if(power<.01)return;
    const root=region?.parent===scene?region:scene.children.find(o=>o.name==='Roma • portus, fora et ager');
    if(!root || !root.visible)return;
    if(root!==region){
      region=root;let count=0;pavement.count=0;
      root.updateWorldMatrix(true,true);
      root.traverse(o=>{
        if(!o.isInstancedMesh||!o.name.endsWith('leaf:0:glow'))return;
        for(let i=0;i<o.count && count<positions.length/3;i++){
          if(o.instanceColor?o.instanceColor.getY(i)>.52:i%2)continue;
          o.getMatrixAt(i,m);
          v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
          v.toArray(positions,count*3);count++;
          const scale=m.elements[5]/.451;
          if(scale>.65 && scale<1.6){
            m.makeTranslation(v.x,v.y-2.191*scale+.129,v.z);
            pavement.setMatrixAt(pavement.count++,m);
          }
        }
      });
      geo.attributes.position.needsUpdate=true;geo.setDrawRange(0,count);
      pavement.instanceMatrix.needsUpdate=true;
    }
    dots.visible=geo.drawRange.count>0;pavement.visible=pavement.count>0;
    mat.uniforms.uPower.value=power*.73;
    mat.uniforms.uTime.value=time;
    mat.uniforms.uResolution.value=renderer.domElement?.height||720;
  };
}

function shadowBudget(renderer) {
  let prev=-1,elapsed=0,lastX=Infinity,lastZ=Infinity,lastClock=Infinity,stress=0;
  return (sun,quality,shadows,dt,x,z,clock,adaptive)=>{
    const rank=(shadows==null && quality==='low')?0:level(shadows,quality);
    const size=[0,512,1024,1536,2048][rank];
    const sh=sun.shadow;
    if(!sh||!renderer?.shadowMap)return;
    if(prev!==rank){
      prev=rank;
      renderer.shadowMap.enabled=sun.castShadow=size>0;
      if(sh.map && sh.map.width!==size){
        sh.map.dispose();sh.map=null;
      }
      if(size){
        sh.mapSize.set(size,size);
        const camera=sh.camera,halfWidth=[0,17,32,41,50][rank];
        camera.left=camera.bottom=-halfWidth;camera.top=camera.right=halfWidth;
        camera.near=1;camera.far=214;camera.updateProjectionMatrix();
        sh.bias=-.0002;sh.normalBias=.036;sh.autoUpdate=false;
        sh.needsUpdate=true;
      }
    }
    if(!size)return;
    elapsed+=dt;
    if(dt>0)stress=lerp(stress,ease(.032,.077,dt),.2);
    // On slow devices, do not pay for repeated shadow maps of a stationary
    // landscape. A teleport or a change to the survey clock is immediate.
    const interval=[0,.088,.050,.029,.015][rank]+(adaptive?.23*stress:0);
    // Updates include animated local characters, but paused views retain the map.
    if(elapsed>=interval || Math.abs(lastClock-clock)>.002 || Math.abs(lastX-x)+Math.abs(lastZ-z)>.36){
      sh.needsUpdate=true;elapsed=0;lastX=x;lastZ=z;lastClock=clock;
    }
  };
}

const palette={
  dark:0x06102f,nightHaze:0x223861,
  jungleSky:0x016d95,romanSky:0x165ca5,seaSky:0x005398,
  jungleHaze:0x88c8bd,romanHaze:0xf2cfb4,seaHaze:0x8dcadd,
  violet:0x512973,iris:0x59568f,pink:0xffada2,apricot:0xff803f,ash:0x778fad,squall:0x283952,
  soil:0x998365,grass:0x819869,sand:0xc2a079,
  sun:0xfff3d9,rose:0xff9a47,coral:0xffbb8f,moon:0xabceff,cloud:0xd6e8fe,
  skylight:0xd9edff,early:0xf8d5c2,silver:0xa8c6f5
};
for(const name in palette)palette[name]=new T.Color(palette[name]);

export function createAtmosphere({scene,renderer,quality='medium'}) {
  const group=new T.Group();group.name='Mare incognitum • atmosphere';
  const sky=createSky(),rain=particles(true),dust=particles(false),u=sky.material.uniforms;
  group.add(sky,rain,dust);scene.add(group);
  const lamps=torchGlow(group),budget=shadowBudget(renderer),sound=createSoundscape();
  const garden=createSeasonField(group);
  let shafts;
  const temp=new T.Color(),solar=u.uSun.value;
  const oldFog=scene.fog,oldBg=scene.background,oldColor=oldBg?.isColor?oldBg.clone():null;
  scene.fog=new T.FogExp2(0xacc9d4,.0031);
  if(!oldBg?.isColor)scene.background=new T.Color(0xacc9d4);
  const climate=new Float32Array(9),sample=new Float32Array(climate.length);
  let lastStrike=-1,physicalFlash=0;
  let first=true,drift=0,windTravel=0,humid=0,warm=0,lastTime=-1,paused=false,dead=false;
  let thunderIn=7.1,flashAge=10,thunderPending=false,lastSun,lastX=0,lastZ=0;
  const random=rand(810);
  const result={daylight:1,overcast:0,wet:0,wind:0,mist:0,bloom:0};
  function update(dt,frame){
    if(dead)return result;
    const {camera,sun,hemi,x=0,z=0,region='jungle',clock=.33,time=0,
           settings={},weather='clear'}=frame;
    const q=settings.quality??quality;
    const observerX=frame.free?camera.position.x:x,observerZ=frame.free?camera.position.z:z;
    const area=frame.free?(observerX>112?'rome':observerX< -130?'jungle':'sea'):region;
    const simDt=first||lastTime===time||paused||frame.paused?0:Math.min(.25,Math.max(0,dt));
    lastTime=time;
    const climateDt=Math.max(0,Math.min(dt,.25));
    const k=first?1:1-Math.exp(-climateDt*(settings.dayTime!=null && frame.survey?2.1:1.04));
    // Survey teleports can move hundreds of metres in a single frame.
    // Avoid jungle fireflies and a stale sky tint on the first frame in Rome.
    const warp=Math.abs(observerX-lastX)+Math.abs(observerZ-lastZ)>80;
    lastX=observerX;lastZ=observerZ;
    const j=first||warp?1:1-Math.exp(-climateDt*1.65);
    // Front intensities are continuous in world time. A second, short filter
    // removes the seam between regions while sailing or travelling by land.
    const live=frame.climate;
    if(live){
      sample[0]=live.overcast;sample[1]=live.wind;sample[2]=live.rain;
      sample[3]=live.fog;sample[4]=live.storm;sample[5]=live.wetness;
      sample[6]=live.heat;sample[7]=live.rainbow;sample[8]=live.season==='bloom'?1:0;
    }else{
      sample.set(climates[weather]??climates.clear);
      sample[5]=sample[2];sample[6]=sample[7]=sample[8]=0;
    }
    for(let i=0;i<climate.length;i++)climate[i]=lerp(climate[i],sample[i],k);
    humid=lerp(humid,area==='jungle'?1:0,j);warm=lerp(warm,area==='rome'?1:0,j);
    const [overcast,breeze,wet,mist,storm,damp,heat,bow,bloom]=climate;
    const weatherFx=Number.isFinite(settings.weatherFx)?saturate(settings.weatherFx):1;
    const dynamic=settings.animateLights!==false&&!settings.reduceMotion;
    const outdoors=!frame.sheltered&&!frame.motion?.diving;
    if(first)drift=time*.0015;
    drift+=simDt*(.00068+.0043*breeze)*(settings.reduceMotion ? .26 : 1);windTravel+=simDt*breeze;
    first=false;
    const hour=(clock-.25)*tau,altitude=.91*Math.sin(hour);
    // Let the rising sun skim the side of the main village path, not shine
    // straight into the player's camera throughout the first expedition.
    const east=Math.cos(hour),north=-.416*Math.sin(hour);
    solar.set(.61*east+.7924*north,altitude,.61*north-.7924*east).normalize();
    const day=ease(-.15,.31,altitude),dusk=ease(-.23,-.025,altitude)*(1-ease(.03,.46,altitude));
    result.daylight=day;result.overcast=overcast;result.wet=damp;result.wind=breeze;result.mist=mist;result.bloom=bloom;
    // The survey preset retains its hand-set weather. In play, skip missed
    // strikes after sleep or reconnect rather than replaying a thunder queue.
    if(live){
      u.uStrike.value.set(Math.sin(live.bearing),Math.cos(live.bearing));
      physicalFlash=lerp(physicalFlash,live.flash,1-Math.exp(-climateDt*10));
      if(storm>.58&&simDt>0&&live.strike!==lastStrike&&live.strikeAge>=1.15&&live.strikeAge<1.6){
        sound.cue('thunder',{sheltered:frame.sheltered});lastStrike=live.strike;
      }
    }else{
      if(storm>.58)thunderIn-=simDt;
      if(thunderIn<0){
        flashAge=0;thunderIn=9+random()*17;thunderPending=true;
        const bearing=thunderIn*1.92;
        u.uStrike.value.set(Math.sin(bearing),Math.cos(bearing));
      }
      flashAge+=simDt;
      if(thunderPending&&flashAge>1.17){sound.cue('thunder',{sheltered:frame.sheltered});thunderPending=false;}
      physicalFlash=storm*ease(0,.15,flashAge)*(1-ease(.15,.83,flashAge));
    }
    const flash=!dynamic||settings.reduceFlashes?0:weatherFx*physicalFlash*(outdoors?1:.21);

    const p=palette,top=u.uZenith.value,haze=u.uHorizon.value;
    const rising=east>0;
    top.copy(p.seaSky).lerp(p.jungleSky,humid).lerp(p.romanSky,warm)
      .lerp(p.ash,overcast*overcast*.65).lerp(p.squall,wet*.84).lerp(p.dark,1-day)
      .lerp(rising?p.iris:p.violet,dusk*dusk*.72);
    haze.copy(p.seaHaze).lerp(p.jungleHaze,humid).lerp(p.romanHaze,warm)
      .lerp(p.ash,overcast*.66).lerp(p.squall,wet*.68).lerp(p.nightHaze,1-day)
      .lerp(rising?p.pink:p.apricot,dusk*(1-.73*overcast)*.94);
    haze.lerp(p.apricot,.19*heat*day);
    top.lerp(haze,mist*.91);
    const meteortime=time%31;
    const meteor=dynamic&&day<.27?ease(.02,.23,meteortime)*(1-ease(.93,1.42,meteortime)):0;
    u.uLiving.value.set(bow,meteor,heat,wet*weatherFx);
    u.uClimate.value.set(overcast,mist,flash,dusk);
    u.uTime.value.set(time,drift,day);
    const cloudLevel=Number.isFinite(settings.clouds)?saturate(settings.clouds):
      ({low:.25,medium:.5,high:.8,ultra:1,cinematic:1}[q]??.5);
    const singleSheet=cloudLevel<.35?1:0;
    if(sky.material.defines.SKY_SINGLE_SHEET!==singleSheet){
      sky.material.defines.SKY_SINGLE_SHEET=singleSheet;
      sky.material.needsUpdate=true;
    }
    u.uWeather.value.set(breeze,wet,storm,cloudLevel>=.92?6:cloudLevel>=.67?4:singleSheet?1:2);
    scene.fog.color.copy(haze);scene.background.copy(haze);
    // Atmospheric perspective masks the far canopy without hazing nearby paths.
    scene.fog.density=.00214+(.00249+(q==='low'?.00092:0))*humid+.00024*warm
      +.0104*mist+.0016*wet+.00072*dusk;

    // Twilight key switches to moonlight. A small elevation floor avoids
    // infinite grazing shadows near sunrise, preserving playable dark scenes.
    const moon=altitude<-.058;
    const source=moon?-1:1;
    const step=1.5;
    sun.target.position.set(Math.round(observerX/step)*step,Math.max(1,camera.position.y-2.7),Math.round(observerZ/step)*step);
    sun.target.updateMatrixWorld();
    sun.position.copy(solar).multiplyScalar(source);
    sun.position.y=Math.max(.205,sun.position.y);
    sun.position.normalize().multiplyScalar(103).add(sun.target.position);
    sun.color.copy(p.sun).lerp(rising?p.coral:p.rose,dusk*.92).lerp(p.cloud,overcast*.84).lerp(p.moon,1-day);
    const direct=(2.98-.24*humid-.09*warm)*(1-.82*overcast);
    sun.intensity=lerp(.53*(1-.58*wet),direct,day)+flash*.82;
    hemi.color.copy(p.skylight).lerp(p.early,dusk*.66).lerp(p.silver,1-day);
    temp.copy(p.soil).lerp(p.grass,humid).lerp(p.sand,warm);
    hemi.groundColor.copy(temp).lerp(p.squall,(1-day)*.64);
    hemi.intensity=(.87+1.19*day+.231*humid+.04*warm)*(1-.29*wet)+flash*.34;
    lastSun=sun;
    budget(sun,q,settings.shadows,simDt,observerX,observerZ,clock,settings.adaptive!==false);

    const effects=level(settings.particles,q);
    const factor=Number.isFinite(settings.particles)?saturate(settings.particles):effects*.25;
    const columns=outdoors&&q!=='low'&&!settings.reduceMotion&&settings.animateLights!==false
      ?humid*day*(1-ease(.16,.71,overcast))*(1-wet)*weatherFx*Math.sqrt(factor):0;
    if(columns>.01){
      if(!shafts){shafts=lightShafts(false);group.add(shafts.mesh);}
      shafts.frame(time,camera.position.y-2.1,sun,.132*columns);
    }else if(shafts)shafts.mesh.visible=false;
    rain.visible=outdoors&&wet>.012&&factor*weatherFx>0;
    dust.visible=outdoors&&wet<.56&&factor>0&&humid>.12;
    garden(camera,frame.world,renderer,time,breeze,wet,day,bloom,humid,
      outdoors&&!settings.reduceMotion?factor*weatherFx:0,q!=='low');
    const rainDensity=weatherFx*factor*(settings.reduceMotion?.46:1);
    rain.geometry.setDrawRange(0,2*Math.floor(2400*rainDensity*(.47+wet*.53)));
    dust.geometry.setDrawRange(0,Math.floor(280*factor));
    rain.material.uniforms.uState.value.set(time,windTravel,day,breeze);
    rain.material.uniforms.uAmount.value=wet*(.75+.25*day)*Math.sqrt(weatherFx);
    dust.material.uniforms.uState.value.set(time,windTravel,day,breeze);
    dust.material.uniforms.uAmount.value=humid*(1-ease(.05,.56,wet))*(.87-.59*day);
    lamps(scene,renderer,dynamic?time:0,1-day,area==='rome'&&settings.animateLights!==false);
    sound.update(simDt,frame,day,humid,warm,wet,breeze,storm,observerX,observerZ);
    return result;
  }
  function dispose() {
    if(dead)return;dead=true;
    sound.dispose();
    group.removeFromParent();
    group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose();});
    u.uClouds.value.dispose();
    scene.fog=oldFog;scene.background=oldBg;
    if(oldColor)oldBg.copy(oldColor);
    if(lastSun?.shadow){lastSun.shadow.autoUpdate=true;lastSun.shadow.dispose();}
  }
  return {update,dispose,setVolume:sound.setVolume,cue:sound.cue,unlock:sound.unlock,duoScore:sound.duoScore,
          setPaused(value){paused=!!value;sound.setPaused(paused);}};
}

// Music uses three newly written modal phrases on a common 6/8 pulse, plus
// a slow night answer. Everything is Web Audio synthesis, no remote samples.
// Numbers are semitones relative to D4. Null denotes a rest, not unison.
const phrases={
  jungle:[0,7,9,null,12,9,7,null,4,2,null,null, 0,4,7,9,null,14,12,7,null,4,2,null],
  sea:   [7,null,12,14,16,null,9,7,null,4,null,2, 0,null,7,9,null,14,12,null,9,7,null,null],
  rome:  [12,7,5,4,null,2,4,5,null,7,9,null, 12,14,16,14,null,12,7,null,4,2,0,null],
  night: [0,null,null,7,null,9,12,null,null,9,null,null, 5,null,4,null,null,2,-3,null,0,null,null,null]
};
const roots=[-12,-15,-19,-17,-12,-15,-17,-12];
const pitch=n=>293.66477*Math.pow(2,n/12);

function createSoundscape(){
  let ctx,bus,music,effects,ambient,nature,noise,reverb,closed=false,paused=false,sheltered=false;
  const random=rand(1597),voices=[];
  let volume=.55,song=.37,fx=.72,atmo=.75,muted=false,awake=false,nextDrop=.31;
  let previousX,previousZ,footDistance=0,air=false,swimming=false,submerged=false;
  let nextNote=-1,step=0,nextBird=.49,nextCall=1.08,nextCreak=1.32,acc=1;
  let lastSetPaused=false;
  const host=typeof window==='undefined'?null:window;
  const document=host?.document;
  function gain(dest,val=1){
    const g=ctx.createGain();g.gain.value=val;g.connect(dest);return g;
  }
  function pan(dest,amt){
    if(!ctx.createStereoPanner||amt===0)return dest;
    const p=ctx.createStereoPanner();p.pan.value=amt;p.connect(dest);return p;
  }
  function ramp(node,value,s=.045){
    if(!node||closed)return;
    const now=ctx.currentTime;
    node.gain.setTargetAtTime(value,now,s);
  }
  function applyLevels(){
    if(!ctx||closed)return;
    const silent=muted||document?.hidden;
    ramp(bus,silent?0:volume,silent||volume===0?.012:.027);
    ramp(effects,fx,fx===0?.012:.045);
    ramp(ambient,atmo*(paused?.13:1),atmo===0?.012:.16);
    ramp(music,paused?song*.24:song,song===0?.012:.18);
  }
  function setVolume(s={}){
    const lastVolume=volume,lastSong=song,lastFx=fx,lastAtmo=atmo,lastMute=muted;
    if(Number.isFinite(s.volume))volume=saturate(s.volume);
    if(Number.isFinite(s.music))song=saturate(s.music);
    if(Number.isFinite(s.effects))fx=saturate(s.effects);
    if(Number.isFinite(s.ambient))atmo=saturate(s.ambient);
    muted=!!(s.muted||s.mute);
    if(volume!==lastVolume||song!==lastSong||fx!==lastFx||atmo!==lastAtmo||muted!==lastMute)applyLevels();
  }
  function setPaused(p){
    paused=!!p;
    if(lastSetPaused!==paused){lastSetPaused=paused;applyLevels();nextNote=-1;}
  }
  // Shared seamless white noise. Stagger loop offsets so filtered layers
  // don't all carry the same transients or pulse together at the seam.
  function bed(freq,q,stereo,type='bandpass',dest=ambient){
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=gain(pan(dest,stereo),0);
    s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;
    s.connect(f);f.connect(v);s.start(0,random()*2);
    voices.push({s,f,v});
  }
  function unlock(){
    if(closed)return;
    try{
      if(!ctx){
        const AC=host?.AudioContext||host?.webkitAudioContext;
        if(!AC)return;
        ctx=new AC();
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-12;limiter.knee.value=9;limiter.ratio.value=5;
        limiter.attack.value=.004;limiter.release.value=.24;limiter.connect(ctx.destination);
        bus=gain(limiter,0);music=gain(bus,0);effects=gain(bus,0);ambient=gain(bus,0);
        nature=createNatureVoices({tone,rustle,ambient,music,random});
        const delay=ctx.createDelay(1);delay.delayTime.value=.36;
        reverb=gain(delay,.17);delay.connect(music);delay.connect(gain(delay,.18));
        noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*3.1),ctx.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=random()*2-1;
        bed(285,.54,-.22,'lowpass'); // swell
        bed(1180,.84,.38);           // leaves, coast and surf
        bed(3670,.85,-.13);          // rain on palm fronds
        bed(255,.76,.17);            // air through trees and rigging
        bed(4590,10.6,-.46);         // evening crickets
        bed(576,.66,.23);            // waterfalls, city fountains
        bed(406,2.4,-.14);           // far market voices
        bed(151,3.8,0,'bandpass',effects);             // small motor and off-road engine
        bed(192,.72,.10,'lowpass');  // muffled underwater swell
        applyLevels();
        document?.addEventListener('visibilitychange',visibility);
      }
      if(ctx.state!=='running')ctx.resume()?.catch?.(()=>{});
      awake=true;
    } catch { /* iOS may forbid Web Audio until a later direct gesture. */ }
  }
  function visibility(){
    if(!ctx||closed)return;
    applyLevels();
    if(document?.hidden){ctx.suspend()?.catch?.(()=>{});nextNote=-1;}
    else if(awake)ctx.resume()?.catch?.(()=>{});
  }
  function gesture(){
    if(!ctx||ctx.state!=='running')unlock();
  }
  for(const name of ['pointerdown','keydown','touchend'])host?.addEventListener(name,gesture,{capture:true,passive:true});

  // Count future scheduled notes as well as running ones. A burst of calls
  // from a flock or a festival does not create unbounded transients.
  const playing=[];
  function reserve(t,length,dest){
    const now=ctx.currentTime;
    for(let i=playing.length-1;i>=0;i--)if(playing[i]<=now)playing.splice(i,1);
    if(playing.length>=(dest===effects?36:30))return false;
    playing.push(t+length+.025);return true;
  }
  // Schedule finite voices only. Closing the context also ends pending notes.
  function tone(dest,t,hz,length,peak,finish=hz,wave='sine',stereo=0,attack=.011){
    if(!reserve(t,length,dest))return;
    const o=ctx.createOscillator(),g=gain(pan(dest,stereo),0);
    if(dest===music)g.connect(reverb);
    o.type=wave;o.frequency.setValueAtTime(hz,t);
    if(hz!==finish)o.frequency.exponentialRampToValueAtTime(finish,t+length*.87);
    g.gain.setValueAtTime(.00001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(.00002,peak),t+Math.min(length*.4,attack));
    g.gain.exponentialRampToValueAtTime(.00001,t+length);
    o.connect(g);o.start(t);o.stop(t+length+.024);
  }
  function rustle(t,hz,length,peak,stereo=0,type='bandpass',q=.66,dest=effects){
    if(!reserve(t,length,dest))return;
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=gain(pan(dest,stereo),0);
    s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(peak,t+Math.min(.07,length*.17));
    g.gain.exponentialRampToValueAtTime(.00002,t+length);
    s.connect(f);f.connect(g);s.start(t,random()*2);s.stop(t+length+.012);
  }
  function cue(name,options={}){
    if(!ctx||!awake||closed||muted||volume===0||document?.hidden)return;
    const t=ctx.currentTime+.006;
    if(name==='animal'){
      if(atmo>0&&!paused)nature?.animal(t,options,sheltered);
      return;
    }
    if(name==='festival'){
      if(song>0&&!paused)nature?.festival(t,options);
      return;
    }
    if(name==='thunder'){
      if(atmo===0||paused)return;
      const gain=options.sheltered?.32:1;
      rustle(t,146,3.8,.59*gain,.26,'lowpass',1.8,ambient);
      rustle(t+.29,79,4.4,.73*gain,-.22,'lowpass',1.57,ambient);
      tone(ambient,t+.08,65,2.8,.031*gain,27,'triangle',-.13,.11);
      return;
    }
    if(fx===0)return;
    switch(name){
      case 'trade':
        for(const [offset,hz] of [[0,1244],[.078,1568],[.168,1975]]){
          tone(effects,t+offset,hz,.46,.085,hz*1.003);
          tone(effects,t+offset,hz*2.35,.17,.026);
        }
        rustle(t,4260,.17,.085);break;
      case 'harvest':
        rustle(t,2470,.26,.23);rustle(t+.09,1120,.35,.15,.25);
        tone(effects,t+.055,491,.20,.094,695);
        tone(effects,t+.135,825,.30,.083,891);break;
      case 'board':
        tone(effects,t,155,.16,.13,71,'triangle');
        rustle(t+.04,740,.74,.43,-.14);
        tone(effects,t+.088,378,.47,.045,215,'triangle',.24,.058);break;
      case 'inventory':
        rustle(t,1460,.32,.19);tone(effects,t+.037,718,.096,.065,386,'triangle');break;
      case 'quest':
        [0,4,7,12].forEach((n,i)=>tone(effects,t+i*.116,pitch(n+12),.6,.089));
        break;
      case 'dive':
        rustle(t,238,.55,.29,.12,'lowpass',1.8);
        for(let i=0;i<4;i++)tone(effects,t+i*.062,350+i*74,.15,.035,540+i*86,'sine',i%2?.28:-.24);
        break;
      case 'cast':
        rustle(t,1520,.23,.22,.21);tone(effects,t+.22,609,.24,.046,332);break;
      case 'race':
        [0,.16,.32].forEach((dt,i)=>tone(effects,t+dt,i===2?1011:573,.19,.075));break;
      case 'reel':
        rustle(t,2320,.22,.21,.23,'bandpass',2.4);tone(effects,t+.08,415,.24,.055,638);break;
      case 'find':
      case 'cache':
        [0,5,9,12].forEach((n,i)=>tone(effects,t+i*.104,pitch(n+14),.45,.075));
        rustle(t,405,.27,.15);break;
      case 'splash':
        rustle(t,735,.58,.35,.19);rustle(t+.113,2650,.49,.108,-.14);break;
      case 'jump':
        rustle(t,437,.18,.15);tone(effects,t,131,.106,.045,235);break;
      case 'land':
        rustle(t,529,.19,.3);tone(effects,t,119,.18,.09,47);break;
      case 'click':
      default:
        tone(effects,t,649,.087,.071,434,'triangle');break;
    }
  }
  // The pairing clock supplies an absolute beat cursor. It is never tied to a
  // second AudioContext or setInterval, so background throttling drops missed
  // notes instead of playing them in a burst when a browser becomes visible.
  let pairTrack=null,pairCursor=0,pairAccent=false;
  function duoScore(frame){
    if(!frame||!scoreBpm(frame.kind)){pairTrack=null;return;}
    if(pairTrack!==frame.id){pairTrack=frame.id;pairCursor=0;pairAccent=false;}
    if(!ctx||!awake||closed||muted||volume===0||document?.hidden||ctx.state!=='running')return;
    if(song>0)pairCursor=scheduleDuoScore(frame,pairCursor,ctx.currentTime,(part,t,n,len,peak)=>{
      const hz=pitch(n);
      if(part==='tap')tone(music,t,147,.105,.061,72,'triangle');
      else if(part==='bass')tone(music,t,hz,len,peak,hz,'sine',-.15,.025);
      else if(part==='chime')tone(music,t,hz*4,.51,.036,hz*4.01,'sine',.22,.02);
      else tone(music,t,hz,len,peak,hz*1.001,part==='chord'?'sine':'triangle',.13);
    });
    if(!pairAccent&&fx>0){
      const gift=frame.kind==='gift';
      if(gift?frame.elapsed>1.82:frame.remaining<.62){
        pairAccent=true;
        const t=ctx.currentTime+.006;
        if(gift){
          rustle(t,1500,.3,.12);tone(effects,t+.07,647,.23,.069,792,'triangle',-.13);
          tone(effects,t+.22,982,.21,.057,1036,'sine',.15);
        }else if(frame.kind!=='proposal'){
          for(let k=0;k<6;k++)rustle(t+k*.062,940+(k%3)*510,.09,.087,k%2?.28:-.24);
        }
      }
    }
  }
  function melody(day,humid,warm){
    const now=ctx.currentTime;
    if(nextNote<now-.06)nextNote=now+.04;
    const phrase=day<.27?phrases.night:warm>.57?phrases.rome:humid>.47?phrases.jungle:phrases.sea;
    while(nextNote<now+.38) {
      const n=phrase[step%24],root=roots[Math.floor(step/6)%8];
      const soft=1-.39*(1-day);
      const t=nextNote,panorama=Math.sin(step*2.1)*.27;
      if(step%6===0){
        tone(music,t,pitch(root-12),2.72,.10,pitch(root-12),'sine',-.15,.118);
        tone(music,t+.015,pitch(root+7),1.85,.055,pitch(root+7),'triangle',.25,.12);
      }
      // Rest one phrase in four to let the environment breathe.
      if(n!=null && step%96<72) {
        const f=pitch(n+(step%48>=24 && n>7?-12:0));
        tone(music,t,f,1.44,.093*soft,f*.998,'triangle',panorama,.019);
        tone(music,t+.001,f*2.003,.46,.026*soft,f*2,'sine',panorama);
        if(step%3===0)tone(music,t+.055,f*1.5,.87,.019,f*1.497,'sine',-panorama);
      }
      if(step%6===3&&warm>.31)tone(music,t+.03,124,.146,.043,88,'sine');
      nextNote+=.327+.024*(1-day);step=(step+1)%96;
    }
  }
  function footstep(water,stone,wood){
    if(water){cue('splash');return;}
    const t=ctx.currentTime+.009;
    tone(effects,t,(wood?142:stone?191:114)+random()*23,.132,.066,wood?86:56,'triangle');
    rustle(t,stone?1387:wood?762:843,stone?.125:.228,stone?.194:.146);
    if(!stone&&!wood)rustle(t+.024,2800,.208,.073,-.2);
  }
  function update(dt,frame,day,humid,warm,wet,breeze,storm,x,z){
    setVolume(frame.settings);
    if(frame.paused!=null)setPaused(frame.paused);
    const run=ctx&&awake&&ctx.state==='running'&&!paused&&!muted&&volume>0&&!document?.hidden;
    if(run&&song>0&&!pairTrack)melody(day,humid,warm);
    const travel=Math.hypot(x-(previousX??x),z-(previousZ??z));
    previousX=x;previousZ=z;
    sheltered=!!frame.sheltered;
    if(!run||!dt||fx===0&&atmo===0)return;
    const state=frame.motion??{};
    if(!!state.diving!==submerged){submerged=!!state.diving;cue(submerged?'dive':'splash');}
    if(fx>0&&!frame.aboard&&!frame.free){
      if(state.airborne&&!air)cue('jump');
      if(state.landed&&air)cue('land');
      if(state.swimming&&!swimming)cue('splash');
      air=!!state.airborne;swimming=!!state.swimming;
      if(!air&&travel>0&&travel<3.25){
        footDistance+=travel;
        const stride=swimming?1.95:state.sprint?2.16:1.55;
        if(footDistance>=stride){
          footDistance%=stride;
          if(!submerged)footstep(swimming,warm>.52,Math.abs(z)<7&&(Math.abs(x+162)<15||Math.abs(x-147)<19));
        }
      }
    }
    acc+=dt;
    if(acc<.12)return;
    const elapsed=acc;acc=0;
    const near=(a,b,r)=>1-ease(0,r,Math.hypot(x-a,z-b));
    const coast=Math.max(1-humid-warm,near(-162,0,86),near(150,0,73));
    const falls=near(-440,-105,68),fountain=Math.max(near(290,12.45,22),near(375.44,6.64,17),near(375.44,27.36,17));
    const port=Math.max(near(-176,0,43),near(158,0,44));
    const crowds=Math.max(near(245,-6,57),near(290,7,49),port*.74)*(.14+.86*day);
    const groundSpeed=Number.isFinite(state.speed)?saturate(state.speed/12):0;
    const monsoon=frame.climate?.season==='rain';
    const now=ctx.currentTime,wave=.61+.23*Math.sin(now*1.06)+.16*Math.sin(now*1.86);
    const speed=frame.aboard?saturate(Math.abs(frame.speed??0)/10):0;
    const levels=[
      coast*(.13+.16*wave+.104*speed)+.19*storm,
      coast*(.049*wave+.037*speed)+humid*(.018+.021*breeze)*(.48+.52*wave),
      wet*(.075+.041*storm+.026*humid), .015+.152*breeze,
      humid*(1-wet)*(monsoon?.78:1)*(.013+.091*(1-day))*(.31+.69*Math.pow(Math.sin(now*8.6),2)),
      .33*falls+.13*fountain, crowds*(.087+.051*day),
      (['jetski','speedboat'].includes(frame.vessel)&&frame.aboard?speed:frame.ride&&!['bike','chariot'].includes(frame.ride)?groundSpeed:0)*.20,
      submerged?.27+.07*Math.sin(now*1.23):0
    ];
    voices.forEach(({v,f},i)=>{
      if(i===7)f.frequency.setTargetAtTime(115+Math.max(speed,groundSpeed*.8)*95,now,.26);
      // A low roof attenuates and filters the whole exterior, especially
      // the high frequencies of rain falling directly on broad palm leaves.
      if(i===2)f.frequency.setTargetAtTime(sheltered?743:coast>.67?2240:humid>.47?3700:2890,now,.22);
      const room=sheltered&&i!==7?(i===2?.37:.23):1;
      ramp(v,Math.max(0,levels[i])*room*(submerged&&i!==8?.07:1),i===4?.054:.28);
    });
    if(submerged||atmo===0)return;
    nextDrop-=elapsed;
    if(wet>.12&&nextDrop<0){
      nextDrop=.19+random()*(1.3-wet*.84);
      const stereo=random()*1.62-.81;
      if(sheltered){
        rustle(now,550,.13,.082*wet,stereo,'lowpass',2.71,ambient);
        tone(ambient,now,241,.145,.007*wet,149,'triangle',stereo);
      }else if(coast>.68){
        const freq=460+random()*260;
        tone(ambient,now,freq,.084,.013*wet,freq*1.83,'sine',stereo);
      }else{
        const freq=humid>.5?1820+random()*1860:952+random()*643;
        rustle(now,freq,.097,.088*wet,stereo,'bandpass',1.53,ambient);
      }
    }
    if(sheltered)return;
    nextBird-=elapsed;nextCall-=elapsed;nextCreak-=elapsed;
    if(nextBird<0){
      nextBird=(1.7+random()*5.6)*(frame.climate?.season==='bloom'?.78:1);
      if(humid>.35&&day>.24&&wet<.4){
        const base=1150+random()*845,stereo=random()*1.58-.79,len=.11+.12*random();
        for(let i=0;i<3;i++){
          const f=base*(1+.14*i);
          tone(ambient,now+i*len,f,len*.87,.033,f*(i===2?.77:1.32),'sine',stereo,.038);
        }
      } else if(coast>.47&&wet<.4&&day>.37){
        tone(ambient,now,1024,.59,.017,579,'triangle',.43,.166);
      }
    }
    if(nextCall<0){
      nextCall=.68+random()*1.71;
      if(crowds>.09){
        // Vocal formants with varied pitches suggest an unintelligible market.
        const voice=108+random()*118,stereo=random()*1.24-.62;
        for(let i=0;i<3;i++){
          const t=now+i*.194,f=voice*(.82+random()*.37);
          tone(ambient,t,f,.255,.029*crowds,f*(i===2?.84:1.1),'triangle',stereo,.068);
          tone(ambient,t,f*3,.229,.009*crowds,f*2.92,'sine',stereo,.062);
        }
      }
    }
    if(nextCreak<0){
      nextCreak=2.8+random()*5.54;
      if(frame.aboard){
        tone(ambient,now,238+random()*78,.72,.041,148,'triangle',.33,.16);
        rustle(now+.04,489,.94,.198,-.19,'bandpass',3.3,ambient);
      }else if(port>.22&&day>.24){
        // A crate on the pier, located in the camera's listener basis.
        const pier=x<0?-176:158;
        const basis=frame.camera?.matrixWorld?.elements;
        const stereo=Math.max(-.8,Math.min(.8,((pier-x)*(basis?.[0]??1)-z*(basis?.[2]??0))/17));
        rustle(now,360,.22,.21*port,stereo,'bandpass',1.3,ambient);
        tone(ambient,now,158,.18,.043*port,72,'triangle',stereo);
        rustle(now+.15,863,.16,.13*port,stereo,'bandpass',1.3,ambient);
      }
    }
  }
  function dispose(){
    if(closed)return;closed=true;
    for(const name of ['pointerdown','keydown','touchend'])host?.removeEventListener(name,gesture,true);
    document?.removeEventListener('visibilitychange',visibility);
    for(const {s} of voices){s.stop();s.disconnect();}
    voices.length=0;
    if(ctx&&ctx.state!=='closed')ctx.close()?.catch?.(()=>{});
  }
  return {unlock,setPaused,setVolume,cue,update,dispose,duoScore};
}
