import { BufferAttribute, BufferGeometry, MeshStandardMaterial, FrontSide, DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, AnimationClip, AnimationMixer, Group, LoopOnce, LoopRepeat, MathUtils, Sphere, Vector3 } from 'three';
import { createDuoRig } from './duo-rig.js';
import {prepareGrip,setGrip} from './duo-grip.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// Original Blue Macaque Soft sculpt. One immutable source, one skeleton & mixer
// per instance (menu / game). The world owns group.position and group.rotation.
let loaded;
const source = () => loaded ??= new GLTFLoader().loadAsync(
  (import.meta.env?.BASE_URL ?? './') + 'assets/macaque-universe.glb'
).catch(err => { loaded = null; throw err; });

const gaitSpeed = { walk: 1.4, run: 4.4, sprint: 8.3, carry: 2.4 };
const clamp = MathUtils.clamp;
const support = /^(Arm|Elbow|Hand)_[LR]\./;
const gait = name => name.replace(/Load$/, '');

// Blend the authored grip onto the appropriate lower-body cycle so that
// carrying the first fruit doesn't make the feet keep walking in place.
function loadedWalks(animations) {
  const grip = animations.find(a=>a.name==='carry');
  if (!grip) return [];
  const holds = new Map(grip.tracks.filter(t=>support.test(t.name)).map(t=>[t.name,t]));
  return animations.filter(c=>['idle','walk','run','sprint'].includes(c.name)).map(clip=>{
    const tracks = clip.tracks.map(t=>holds.get(t.name) || t);
    return new AnimationClip(clip.name+'Load',clip.duration,tracks);
  });
}

// A Low silhouette reuses the full bind buffers and weights. Only the index
// changes: keep a nearby original sample per skin joint and 3D cell. Fingers,
// nails, face, eyelids and eyes retain the authored detail at playing distance.
// Geometry is shared for each source palette; changing one outfit never changes
// another avatar's DrawRange or its high quality index.
const lightGeometry=new WeakMap(),lowFinishes=new WeakMap();
function lightSkin(base,scale){
  let g=lightGeometry.get(base);
  if(g)return g;
  const {position:p,skinIndex:skin}=base.attributes;
  const cells=new Map(),index=base.index.array;
  const keys=new Float64Array(p.count),score=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*scale,y=p.getY(i)*scale,z=p.getZ(i)*scale;
    const a=Math.round(x),b=Math.round(y),c=Math.round(z);
    const k=keys[i]=a+512*b+262144*c+134217728*skin.getX(i);
    score[i]=(x-a)**2+(y-b)**2+(z-c)**2;
    const old=cells.get(k);
    if(old===undefined||score[i]<score[old])cells.set(k,i);
  }
  const compact=new Uint16Array(index.length);
  let length=0;
  for(let i=0;i<index.length;i+=3){
    const a=cells.get(keys[index[i]]),b=cells.get(keys[index[i+1]]),c=cells.get(keys[index[i+2]]);
    if(a===b||b===c||a===c)continue;
    compact[length++]=a;compact[length++]=b;compact[length++]=c;
  }
  g=new BufferGeometry();
  for(const [key,value] of Object.entries(base.attributes))g.setAttribute(key,value);
  g.setIndex(new BufferAttribute(compact.slice(0,length),1));
  g.morphAttributes=base.morphAttributes;g.morphTargetsRelative=base.morphTargetsRelative;
  g.boundingBox=base.boundingBox;g.boundingSphere=base.boundingSphere;
  lightGeometry.set(base,g);
  return g;
}
function matte(base){
  if(!lowFinishes.has(base)){
    // Closed body and hand shells: do not light the backs of tiny folds.
    const m=new MeshStandardMaterial().copy(base);m.side=FrontSide;
    lowFinishes.set(base,m);lowFinishes.set(m,m);
  }
  return lowFinishes.get(base);
}

// A planar two-link lift applied to the authored gait only. Sample the floor
// at the two projected soles, never at the camera or a network-supplied point.
// Suspended when climbing, riding, swimming or above a ledge. No root motion.
function makeSteps(model){
  const legs=[];
  const pitch=b=>Math.atan2(b.position.z,-b.position.y);
  const yz=b=>Math.hypot(b.position.y,b.position.z);
  for(const side of ['L','R']){
    const thigh=model.getObjectByName('Thigh_'+side),knee=model.getObjectByName('Knee_'+side),ankle=model.getObjectByName('Foot_'+side);
    if(thigh&&knee&&ankle)legs.push({thigh,knee,ankle,l1:yz(knee),l2:yz(ankle),
      rest:pitch(knee),shin:pitch(ankle),x:thigh.position.x+knee.position.x+ankle.position.x,rise:0});
  }
  function fit(group,dt,floor) {
    const scale=model.scale.x,sy=Math.sin(group.rotation.y),cy=Math.cos(group.rotation.y);
    for(const leg of legs){
      if(!floor){leg.rise=0;continue;}
      const {thigh,knee,ankle,l1,l2,rest,shin,x}=leg;
      const a=rest-thigh.rotation.x,b=shin-thigh.rotation.x-knee.rotation.x;
      const reach=l1*Math.sin(a)+l2*Math.sin(b),drop=l1*Math.cos(a)+l2*Math.cos(b);
      if(dt>0){
        const z=reach+.026;
        const h=floor(group.position.x+scale*(x*cy+z*sy),group.position.z+scale*(z*cy-x*sy));
        const diff=h-group.position.y;
        const target=Number.isFinite(h)&&diff>.009&&diff<=.43?Math.min(.231,diff/scale):0;
        leg.rise+=(target-leg.rise)*(1-Math.exp(-dt*(target>leg.rise?26:19)));
      }
      if(leg.rise<.0005)continue;
      const newDrop=drop-leg.rise;
      const c=clamp((newDrop**2+reach**2-l1**2-l2**2)/(2*l1*l2),-1,1);
      const flex=Math.acos(c);
      const f=Math.atan2(reach,newDrop)+Math.atan2(l2*Math.sin(flex),l1+l2*c);
      thigh.rotation.x+=a-f;
      knee.rotation.x+=flex-a+b;
      ankle.rotation.x+=f-flex-b;
    }
  }
  return {fit,bones:legs.flatMap(l=>[l.thigh,l.knee,l.ankle])};
}

// Comb a deterministic, seamless microfiber height field once per avatar.
// The three bind-space projections follow deformation instead of sliding across
// the moving body. One mipmapped R8 texture (~86 KiB), no runtime image loads.
function napField() {
  const size=256,mask=size-1;
  let seed=13063;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const source=new Float32Array(size*size);
  for (let k=0;k<2600;k++) {
    const x=rand()*size,y=rand()*size;
    const wind=(rand()-.5)*8, length=13+rand()*67;
    const shade=(rand()-.50)*127;
    const width=k<175?4:k<860?2:1, bend=(rand()-.5)*4;
    for(let i=0;i<length;i++){
      const t=i/length, v=t*(1-t)*4, h=shade*v;
      const col=x+t*wind+v*bend, row=(((i+y)|0)&mask)*size;
      for(let j=-(width-1);j<=width;j++){
        source[row+(((col|0)+j)&mask)]+=h*(1-Math.abs(j+(col|0)-col)/width);
      }
    }
  }
  const pixels=new Uint8Array(source.length);
  for(let i=0;i<pixels.length;i++) pixels[i]=clamp(128+source[i]*.72,7,248);
  const field=new DataTexture(pixels,size,size,RedFormat);
  field.name='Marinus • combed underfur';
  field.minFilter=LinearMipmapLinearFilter;field.magFilter=LinearFilter;
  field.generateMipmaps=true;
  field.wrapS=field.wrapT=RepeatWrapping;
  field.needsUpdate=true;
  return field;
}

function coatMaterial(base, field) {
  const mat=base.clone();
  mat.customProgramCacheKey=()=> 'marinus-nap-2';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uFleece={value:field};
    const io='varying vec3 vNap;\nvarying vec3 vLobe;\n';
    shader.vertexShader=io+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 pNap=position.xyz;
      vec3 lobes=abs(normal);
      lobes*=lobes;lobes*=lobes;
      vLobe=lobes/max(.001,dot(lobes,vec3(1.0)));
      float back=smoothstep(.71,.95,pNap.y)*(1.-smoothstep(1.28,1.51,pNap.y));
      float cap=smoothstep(1.37,1.86,pNap.y);
      float shoulder=smoothstep(.17,.37,abs(pNap.x));
      pNap.x += .014*sin(17.*pNap.y + 9.*pNap.x) + .040*cap - .063*(2.*smoothstep(-.075,.075,pNap.x)-1.)*back;
      pNap.z += .039*shoulder*sin(6.6*pNap.y+1.) + .043*cap;
      vNap=pNap*vec3(3.50,2.52,3.55);
    `);
    shader.fragmentShader=io+'uniform sampler2D uFleece;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float filaments=dot(vLobe,vec3(
          texture2D(uFleece,vNap.zy).r,texture2D(uFleece,vNap.xz).r,
          texture2D(uFleece,vNap.xy).r))-.5;
        diffuseColor.rgb *= 1.+filaments*.68;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Screen-space height gradient: equivalent to a micro-bump layer,
        // filtered by the same mip chain as the colour variation.
        vec3 dxNap=dFdx(-vViewPosition);
        vec3 dyNap=dFdy(-vViewPosition);
        vec3 rightNap=cross(dyNap,normal);
        vec3 upNap=cross(normal,dxNap);
        float detNap=dot(dxNap,rightNap);
        vec3 bumpNap=(dFdx(filaments)*rightNap+dFdy(filaments)*upNap);
        normal=normalize(normal-sign(detNap)*.00042*bumpNap/max(abs(detNap),.0000001));
        roughnessFactor=clamp(roughnessFactor-.10*filaments,.77,.96);
      `);
  };
  return mat;
}

export async function createAvatar(asset) {
  const {scene, animations} = await (asset || source());
  const model = clone(scene);
  model.scale.setScalar(1.75 / 2.0137);
  model.position.y = .0025;
  const coats=[],distants=[];
  let field=null;
  let skeleton;
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (/painted_ultramarine|Indigo_tail_nap/.test(o.name)) {
      coats.push({mesh:o,plain:o.material,combed:null});
    }
    // No cast from hair cards or tiny face details: the underlying closed
    // body already casts their volume and doing both caused stippled shadows.
    if (/guard_hairs|Eye_highlights|MarinusLids|glossy_dark/.test(o.name)) o.castShadow=false;
    if (o.isSkinnedMesh) {
      if(/painted_ultramarine|stone_blue_dermis/.test(o.name)){
        distants.push({source:o,scale:o.name.includes('dermis')?91:34,proxy:null});
      }
      // SkeletonUtils clones once per primitive. The complete model is
      // bound to one armature, so share its bone texture within this avatar.
      skeleton ??= o.skeleton;
      if (skeleton.bones.length === o.skeleton.bones.length &&
          skeleton.bones.every((b,i)=>o.skeleton.bones[i]===b)) o.skeleton=skeleton;
      // Culling based on a single rest pose would clip a swinging limb.
      o.boundingSphere = new Sphere(new Vector3(0,1,0), 1.85);
    }
  });
  const hair = model.getObjectByProperty('name','Pelt_|_Cobalt_guard_hairs');
  // The paint is part of the underlying body. This removes only individual
  // surface strands, not the fur colour, curling tail, or facial silhouette.
  let low=false;
  function syncDetail(){
    for(const entry of distants){
      const o=entry.source;
      if(low){
        if(!entry.proxy){
          const proxy=entry.proxy=o.clone(false);
          proxy.userData.performanceProxy=true;
          if(o.morphTargetInfluences)proxy.morphTargetInfluences=o.morphTargetInfluences;
          proxy.name='Low • '+o.name;
          o.parent.add(proxy);
        }
        entry.proxy.geometry=lightSkin(o.geometry,entry.scale);
        entry.proxy.material=matte(o.material);
      }
      o.visible=!low;
      if(entry.proxy)entry.proxy.visible=low;
    }
  }
  function setQuality(tier) {
    low=tier==='low';
    if (hair) hair.visible = tier !== 'low';
    for(const entry of coats) {
      if(low) entry.mesh.material=matte(entry.plain);
      else entry.mesh.material=entry.combed??=coatMaterial(entry.plain,field??=napField());
    }
    syncDetail();
  }
  const basket = model.getObjectByName('BananaBasket');
  if (basket) basket.visible = false;
  const group = new Group();
  group.name = 'Marinus';
  group.add(model);
  prepareGrip(group,model);
  const mixer = new AnimationMixer(model);
  const actions = Object.fromEntries([...animations,...loadedWalks(animations)]
    .map(clip=>[clip.name,mixer.clipAction(clip)]));
  let current = null, remaining = 0, previousAir = false, previousCargo;
  // A turn leads with the gaze while the tail lags behind the body. Rotations
  // are layered *after* the mixer, never on the controller or world root.
  const head=model.getObjectByName('Head'),spine=model.getObjectByName('Spine');
  const tail=Array.from({length:5},(_,i)=>model.getObjectByName('Tail'+i));
  const eyes=['Eye_L','Eye_R'].map(key=>model.getObjectByName(key)).filter(Boolean).map(b=>[b,b.position.clone()]);
  const steps=makeSteps(model);
  const overlays=[head,spine,...tail,...steps.bones].filter(Boolean).map(b=>[b,b.quaternion.clone()]);
  let lastYaw,turn=0,lastSpeed=0,inertia=0,glance=0;
  function play(name, once = false, fade = .12) {
    const next = actions[name];
    if (!next || (next === current && !once)) return;
    const prev = current;
    const prevName = prev?.getClip().name || '';
    // Match the planted foot when switching between moving cycles.
    const sync = !!(gaitSpeed[gait(prevName)] && gaitSpeed[gait(name)]);
    const ends = once || name === 'jump';
    next.reset().setLoop(ends ? LoopOnce : LoopRepeat, ends ? 1 : Infinity);
    next.clampWhenFinished = ends;
    if (sync) next.time = (prev.time / prev.getClip().duration) * next.getClip().duration;
    next.setEffectiveWeight(1).setEffectiveTimeScale(1).play();
    if (prev && prev !== next) next.crossFadeFrom(prev,fade,false);
    current = next;
    remaining = once ? Math.max(.04,next.getClip().duration - fade / 2) : 0;
  }
  function act(name) { play(name, true, .085); }
  const pair=createDuoRig(model,group,basket);
  function update(dt, state = {}) {
    pair.reset();
    remaining -= dt;
    const { sprint, airborne, climbing, swimming, mode, carrying } = state;
    const speed = Number.isFinite(state.speed)?Math.abs(state.speed):0;
    const moving = state.moving ?? (speed > .1);
    const grounded = mode !== 'boat' && !climbing && !swimming && !airborne;
    const currentName = current?.getClip().name;
    if (previousAir && grounded) act('land');
    if (grounded && previousCargo===false && carrying && !moving &&
        (currentName==='interact' || currentName==='idle')) act('lift');
    previousAir = !!airborne;
    previousCargo = carrying;
    const ground = !moving ? 'idle' : sprint && speed>5.3 ? 'sprint' : speed>2.7 ? 'run' : 'walk';
    let name = mode === 'boat' ? 'steer' : climbing ? 'climb' : swimming ? 'swim'
      : airborne ? 'jump' : ground;
    if (carrying && grounded) {
      name = moving && speed>1.92 && speed<=2.7 ? 'carry' : ground+'Load';
    }
    // A landing, climbing or water entry supersedes the tail of a gesture.
    // A resumed walk should never slide through the rest of a long stationary
    // pickup/celebration. Keep a short anticipation beat, then give feet back.
    const resumed=grounded&&moving&&speed>.65&&current?.time>.14&&
      (currentName==='happy'||currentName==='harvest'||currentName==='interact'||currentName==='lift');
    if (remaining <= 0 || resumed || airborne || climbing || swimming ||
        (mode === 'boat' && currentName!=='board')){
      const fade=name==='swim'||currentName==='swim'?.19:name==='jump'||name==='climb'?.086:gait(name)==='idle'?.153:.12;
      play(name,false,fade);
    }
    if (!current) return;
    const active = current.getClip().name;
    const targetSpeed = gaitSpeed[gait(active)];
    if (targetSpeed) current.timeScale=clamp(speed / targetSpeed, .05, 2.0);
    if (active==='swim') current.timeScale=clamp(speed / 3.2, .37, 1.45);
    if (active==='climb') current.timeScale=clamp((state.verticalSpeed ?? 2.5) / 2.5,-1,1);
    // A mixer may legitimately skip writing an unchanged key, e.g. while
    // paused. Restore the previous unlayered pose to prevent drift.
    for(const [bone,base] of overlays) bone.quaternion.copy(base);
    for(const [eye,rest] of eyes)eye.position.copy(rest);
    mixer.update(dt);
    for(const [bone,base] of overlays) base.copy(bone.quaternion);
    if(dt>0){
      const delta=group.rotation.y-(lastYaw??group.rotation.y);
      lastYaw=group.rotation.y;
      const yawRate=Math.atan2(Math.sin(delta),Math.cos(delta))/dt;
      const target=grounded?clamp(yawRate/5,-1,1):0;
      turn+=(target-turn)*(1-Math.exp(-dt*8.6));
      const accel=grounded?clamp((speed-lastSpeed)/Math.max(.001,dt*18),-1,1):0;
      lastSpeed=grounded?speed:0;
      inertia+=(accel-inertia)*(1-Math.exp(-dt*11));
      // The glance settles ahead of the head; no random drift while paused.
      const scan=Math.tanh(2.4*Math.sin(mixer.time*1.63+.26*Math.cos(mixer.time*3.1)));
      glance+=(clamp(target+scan*(moving?.31:.63),-1,1)-glance)*(1-Math.exp(-dt*19));
    }
    head?.rotateY(turn*.16+glance*.035);
    head?.rotateX(-inertia*.052);
    spine?.rotateZ(-turn*.065);
    spine?.rotateX(inertia*.069);
    for(let i=0;i<tail.length;i++){
      tail[i]?.rotateY(-turn*(.097-i*.011));
      tail[i]?.rotateX(-inertia*(.046-i*.005)+.017*Math.sin(mixer.time*2.15-i*.49));
    }
    for(const [eye] of eyes){
      eye.position.x+=glance*.024;
      eye.position.y+=climbing?.015:carrying?-.012:.006*Math.sin(mixer.time*1.4);
    }
    // Long movement clips have no baked lid keys. Alternate a quick blink
    // and a slower one, leaving the authored idle/gesture timing untouched.
    const phase=mixer.time%7.91;
    const blink=targetSpeed||active==='swim'||active==='climb'?
      Math.max(0,1-Math.abs(phase-2.31)/.089,1-Math.abs(phase-6.57)/.124):0;
    const progress=current.time/current.getClip().duration;
    const smile=active==='happy'?.92:active==='harvest'?.41:active==='lift'?.27:0;
    pair.express(blink,smile*Math.sin(Math.PI*progress),active==='jump'?.36*Math.sin(Math.PI*progress):0);
    steps.fit(group,dt,grounded&&targetSpeed&&typeof state.floor==='function'?state.floor:null);
    setGrip(group,carrying&&grounded?.47:climbing?.49:active==='sprint'?.38:active==='run'?.22:0);
    if (basket) {
      basket.visible = !!carrying && (active.endsWith('Load') || active==='carry' ||
        (active==='lift' && current.time>=.38));
    }
  }
  function dispose() {
    pair.dispose();
    mixer.stopAllAction();
    mixer.uncacheRoot(model);
    for (const entry of coats) entry.combed?.dispose();
    field?.dispose();
    skeleton?.dispose();
  }
  play('idle');
  return {group, update, act, setQuality, syncDetail, poseDuo:pair.poseDuo, dispose};
}
