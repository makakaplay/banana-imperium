import {bindSceneBudget} from './scene-budget.js';
// Frame budgets in milliseconds, world distances in metres. Only visual budgets
// are adaptive: mission targets, economy, collision and time never depend on FPS.
export const QUALITY = Object.freeze({
  low:    Object.freeze({ target:30, maxDPR:1,   maxPixels:1920*1080, drawDistance:650,  particles:.25, npcDensity:.42, vegetation:.70, shadowSize:0 }),
  medium: Object.freeze({ target:45, maxDPR:1.35,maxPixels:2560*1440, drawDistance:950,  particles:.50, npcDensity:.65, vegetation:.82, shadowSize:1024 }),
  high:   Object.freeze({ target:60, maxDPR:1.55,maxPixels:2560*1600, drawDistance:1300, particles:.75, npcDensity:.85, vegetation:.93, shadowSize:1536 }),
  ultra:  Object.freeze({ target:60, maxDPR:2,   maxPixels:3840*2160, drawDistance:1800, particles:1,   npcDensity:1,   vegetation:1,   shadowSize:2048 }),
  cinematic:Object.freeze({target:60,maxDPR:2.25,maxPixels:4096*2304,drawDistance:1800,particles:1,npcDensity:1,vegetation:1,shadowSize:2048 })
});
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const finite=(v,min,max,fallback)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,min,max):fallback;
const tier=(key,def='medium')=>typeof key==='string'&&Object.hasOwn(QUALITY,key)?key:def;
const fraction=(value,prop,def)=>value===false||value==='off'?0:
  typeof value==='string'?QUALITY[tier(value,def)][prop]:finite(value,0,1,QUALITY[def][prop]);
const steps=[1,.90,.80,.71,.64];
const shadows=['off','low','medium','high','ultra'],shadowMap=[0,512,1024,1536,2048];
// Distance never goes below the near region (or a shorter user choice).
// Keep the lowest active shadow cascade, cameras and quest actors intact.
const scenery=[
  {range:1,detail:1,particles:1,crowd:1},
  {range:.91,detail:.89,particles:.84,crowd:.90},
  {range:.82,detail:.76,particles:.66,crowd:.77},
  {range:.73,detail:.62,particles:.5,crowd:.63}
];
const round=n=>Math.round(n*100)/100;

export function createPerformance({renderer,camera,quality='medium',resize=()=>{}}={}){
  let sceneBudget;
  function bindScene(scene){sceneBudget?.dispose();sceneBudget=bindSceneBudget(scene);}
  function dispose(){sceneBudget?.dispose();sceneBudget=null;}
  const samples=new Float32Array(180);
  let count=0,cursor=0,previous=null,skip=3;
  let step=0,lastAdjustment=-Infinity,probe=0,blockedUntil=0,adaptive=true;
  let q=tier(quality),resolution=1,budget=1000/QUALITY[q].target,limits;
  let pressure=0,overTime=0,spareTime=0,source,environment;
  let elapsed=0,n=0,slow=0,fast=0,reason='initial';
  const resetWindow=()=>{elapsed=0;n=0;slow=0;fast=0;};
  function applyBudget(){
    const spec=QUALITY[q],level=scenery[pressure],settings=source;
    const distance=finite(settings.drawDistance,120,1800,spec.drawDistance);
    const dist=Math.min(distance,Math.max(420,Math.round(distance*level.range)));
    const shadow=settings.shadows;
    const requested=shadow===false||shadow==='off'?0:shadow==='low'?1:
      shadowMap.indexOf(QUALITY[tier(shadow,q)].shadowSize);
    const rank=requested?Math.max(1,requested-pressure):0;
    limits=Object.freeze({...spec,quality:q,drawDistance:dist,shadowSize:shadowMap[rank],
      detailScale:level.detail,
      particles:fraction(settings.particles,'particles',q)*level.particles,
      npcDensity:fraction(settings.npcDensity,'npcDensity',q)*level.crowd,
      vegetation:fraction(settings.vegetation,'vegetation',q)});
    // The atmosphere also reads audio, clock and accessibility preferences.
    // Share those live, overriding just two ephemeral visual controls.
    environment=Object.create(settings,{
      particles:{value:limits.particles,enumerable:true},
      shadows:{value:shadows[rank],enumerable:true}
    });
    if(camera&&camera.far!==dist){camera.far=dist;camera.updateProjectionMatrix();}
  }
  function configure(settings={}){
    const next=tier(settings.quality,q),r=finite(settings.resolution,.5,1.4,1),
          enabled=settings.adaptive!==false;
    if(next!==q||resolution!==r||enabled!==adaptive){
      q=next;resolution=r;adaptive=enabled;
      pressure=overTime=spareTime=0;
      step=0;count=0;cursor=0;probe=0;skip=3;previous=null;blockedUntil=0;
      lastAdjustment=-Infinity;budget=1000/QUALITY[q].target;reason='settings';resetWindow();
    }
    source=settings;applyBudget();
    // The host calls resize once after an explicit settings change.
    return limits;
  }
  function pixelRatio(dpr=globalThis.devicePixelRatio || 1){
    const base=finite(dpr,.5,limits.maxDPR,1)*resolution;
    // Cap the actual render target, not CSS. A 4K monitor or high-DPR
    // device must not request an unsupported framebuffer or an enormous
    // half-float post-process texture, even with adaptation disabled.
    const element=renderer?.domElement;
    const w=element?.clientWidth||globalThis.innerWidth,h=element?.clientHeight||globalThis.innerHeight;
    const edge=renderer?.capabilities?.maxTextureSize||8192;
    const ceiling=w>0&&h>0?Math.min(edge/w,edge/h,Math.sqrt(limits.maxPixels/(w*h))):Infinity;
    const start=Math.min(base,ceiling);
    return Math.max(Math.min(.5,start),start*steps[step]);
  }
  function change(next,now,why){
    const from=pixelRatio();step=next;
    lastAdjustment=now;skip=2;reason=why;
    if(Math.abs(from-pixelRatio())>.001)resize();
  }
  function frame(now,paused=false){
    if(paused||globalThis.document?.hidden||!Number.isFinite(now)){
      previous=null;skip=2;probe=overTime=spareTime=0;resetWindow();return;
    }
    const delta=previous===null?0:now-previous;previous=now;
    // Ignore tab suspension, asset warm-up and render-buffer reallocations.
    if(delta>2000||delta<=0){probe=overTime=spareTime=0;resetWindow();return;}
    if(skip>0){skip--;return;}
    samples[cursor]=delta;cursor=(cursor+1)%samples.length;
    count=Math.min(samples.length,count+1);
    if(!adaptive)return;
    n++;elapsed+=delta;
    if(delta>budget*1.12)slow++;
    if(delta<budget*1.04)fast++;
    // Do not punish a single region-load hitch or chase individual frames.
    // Time AND sample gates matter on a slow software/browser compositor.
    if(n<12||elapsed<2200)return;
    const mean=elapsed/n,overload=slow/n>.48&&mean>budget*1.17,
          recovered=fast/n>.92&&mean<budget*1.04;
    overTime=overload?overTime+elapsed:0;
    spareTime=recovered?spareTime+elapsed:0;
    resetWindow();
    // A lower DPR that buys no measurable throughput is not a useful fallback:
    // restore image clarity and wait before probing again on a different scene.
    if(probe){
      if(mean>=probe*.96 && overload){
        probe=0;blockedUntil=now+26000;change(Math.max(0,step-1),now,'resolution-insensitive');return;
      }
      probe=0;
    }
    // Change at most one tier after sustained pressure. Recover more
    // slowly. Notify the host only when a visual budget actually changed.
    // Do not sample DPR and scenery changes in the same probe.
    if(overTime>=6600&&pressure<scenery.length-1||spareTime>=14000&&pressure>0){
      pressure+=overload?1:-1;
      overTime=spareTime=0;skip=2;
      applyBudget();
      return true;
    }
    if(overload&&step<steps.length-1&&now>=blockedUntil&&now-lastAdjustment>=4000&&pixelRatio()>.501){
      probe=mean;
      change(step+1,now,'over-budget');
    }else if(recovered&&step>0&&now-lastAdjustment>=12000){
      change(step-1,now,'recovered');
    }
  }
  function snapshot(){
    const a=Array.from(samples.subarray(0,count)).sort((x,y)=>x-y);
    const mean=count?a.reduce((s,x)=>s+x,0)/count:0;
    const percentile=p=>count?round(a[Math.ceil(p*count)-1]):null;
    const {render,memory}=renderer?.info??{};
    return {culled:sceneBudget?{...sceneBudget.report}:null,quality:q,adaptive,targetMs:round(budget),scale:steps[step],reason,pressure,
      drawDistance:limits.drawDistance,detailScale:limits.detailScale,shadowSize:limits.shadowSize,
      particles:limits.particles,npcDensity:limits.npcDensity,
      pixelRatio:renderer?.getPixelRatio?.()??pixelRatio(),frames:count,
      fps:mean?round(1000/mean):null,meanMs:mean?round(mean):null,medianMs:percentile(.5),p95Ms:percentile(.95),
      longFrames:a.reduce((n,ms)=>n+Number(ms>50),0),worstMs:percentile(1),
      calls:render?.calls,triangles:render?.triangles,geometries:memory?.geometries,textures:memory?.textures};
  }
  configure({quality});
  return {frame,configure,pixelRatio,snapshot,bindScene,dispose,setCulling(on){sceneBudget?.setEnabled(on);},get limits(){return limits;},get environment(){return environment;},get scale(){return steps[step];}};
}

// Static broad phase: insert once per collider at region build. One query
// returns a conservative candidate set; keep the exact world.solid test.
// Queries reuse their caller-supplied array. No flags are placed on colliders.
export function createSpatialBins(size=10){
  if(!(size>0&&Number.isFinite(size)))throw new RangeError('Cell size must be positive.');
  let generation=0;
  const cells=new Map();
  const cell=x=>Math.floor(x/size);
  // Supported world is [-940,940] × [-550,550]. Pair signed cell coordinates
  // with a broad stride; collisions further afield only add false positives.
  const key=(i,j)=>i*1048576+j;
  function put(item){
    const {x,z}=item,r=Math.max(0,item.r??item.radius??0),box=item.halfX&&item.halfZ;
    const rx=box?Math.abs(item.halfX):r,rz=box?Math.abs(item.halfZ):r;
    if(![x,z,rx,rz].every(Number.isFinite))throw new TypeError('Invalid collider bounds.');
    const entry={item,stamp:0};
    for(let i=cell(x-rx),ie=cell(x+rx);i<=ie;i++){
      for(let j=cell(z-rz),je=cell(z+rz);j<=je;j++){
        const k=key(i,j);let list=cells.get(k);
        if(!list){list=[];cells.set(k,list);}
        list.push(entry);
      }
    }
    return item;
  }
  function query(x,z,r=0,out=[]){
    out.length=0;
    if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0)return out;
    generation++;
    for(let i=cell(x-r),ie=cell(x+r);i<=ie;i++){
      for(let j=cell(z-r),je=cell(z+r);j<=je;j++){
        const entries=cells.get(key(i,j));
        if(entries)for(let k=0;k<entries.length;k++){
          const e=entries[k];
          if(e.stamp===generation)continue;
          e.stamp=generation;out.push(e.item);
        }
      }
    }
    return out;
  }
  function clear(){cells.clear();generation=0;}
  function rebuild(items){clear();for(const o of items)put(o);}
  return {put,query,clear,rebuild};
}
