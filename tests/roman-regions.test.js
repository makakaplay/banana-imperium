import test from 'node:test';
import assert from 'node:assert/strict';
import {ROMAN_CITIES,ROMAN_PATHS} from '../src/roman-places.js';
import {buildRomanRegion} from '../src/roman-regions.js';
import {smoothRomanLand} from '../src/roman-land.js';
import {scenicRoads} from '../src/roman-regions-roads.js';
import {buildRome} from '../src/rome.js';
import {landSample} from '../src/world.js';
import {createSpatialBins} from '../src/performance.js';
import {disposeRenderResources} from '../src/render-resources.js';

const towns={
  ostia:{y:2.35,doors:[[226,118],[241,118],[227,105]],lots:[[212,98,6],[246,98,6],[258,116,7]],quest:[213,116]},
  pompei:{y:5.8,doors:[[523,99],[540,99],[546,111],[516,111]],lots:[[503,95,6],[532,124,9],[559,93,7]],quest:[551,107]},
  capua:{y:7.95,doors:[[532,-110],[547,-110]],lots:[[517,-114,6],[555,-93,6],[563,-110,8],[539,-132,7]],quest:[536,-100]}
};
function fixture(id,quality){
  const obstacles=[],decks=[],interactions=[];
  const height=(x,z)=>decks.reduce((h,d)=>Math.abs(x-d.x)<=d.rx&&Math.abs(z-d.z)<=d.rz?Math.max(h,d.y):h,
    smoothRomanLand(x,z,2.35));
  const region=buildRomanRegion({quality,height,
    deck(x,z,y,rx,rz){decks.push({x,z,y,rx,rz});},
    collider(x,z,r,opts){obstacles.push({x,z,r,...opts});},
    interact(p){interactions.push(p);}},id);
  function clear(x,z,r=.38){
    const c=obstacles.find(c=>c.halfX?
      Math.hypot(Math.max(0,Math.abs(c.x-x)-c.halfX),Math.max(0,Math.abs(c.z-z)-c.halfZ))<r:
      Math.hypot(c.x-x,c.z-z)<c.r+r);
    assert.ok(!c,JSON.stringify({id,quality,x,z,blocked:c}));
  }
  function line(a,b,r){
    const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*5));
    let y=height(...a);
    for(let i=0;i<=n;i++){
      const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;
      clear(x,z,r);const y1=height(x,z);
      assert.ok(Math.abs(y1-y)<.3&&y1>.3,'discontinuity '+[id,x,z,y1]);y=y1;
    }
  }
  return {region,obstacles,decks,interactions,clear,line,height};
}
for(const [id,town] of Object.entries(towns)){
  test('Roman province: '+id+' · passable doors, land, transport, LOD parity and disposal',()=>{
    const {x,z}=ROMAN_CITIES[id];
    let first;
    for(const quality of ['low','high']){
      const {region,obstacles,decks,interactions,clear,line,height}=fixture(id,quality);
      const path=ROMAN_PATHS[id];
      for(let j=1;j<path.length;j++)line(path[j-1],path[j],1.62);
      if(id==='ostia'){
        // The pier and the arched causeway must not sink into the inlet
        // or end one step before land.
        line([186.5,111],[218,111],.83);
        line([204,111],[204,129.49],.63);
        line([204,129.49],[223,129.49],.63);
      }
      for(const [u,v] of town.doors){
        assert.equal(height(u,v),town.y);line([u,z],[u,v],.44);
      }
      for(const [u,v,r] of town.lots){
        for(let i=-r;i<=r;i+=.75)for(let j=-r;j<=r;j+=.75){
          clear(u+i,v+j,.39);assert.equal(height(u+i,v+j),town.y);
        }
        line([u,z],[u,v],.48);
      }
      clear(...town.quest,.62);clear(x,z,2);
      assert.ok(obstacles.length>15);assert.ok(interactions.length>0);
      for(const p of interactions)clear(p.x,p.z,.37);
      for(const t of [0,5,700])region.update?.(.016,t,x,z);
      let batches=0,instances=0;
      region.group.traverse(o=>{
        if(!o.isInstancedMesh)return;
        batches++;instances+=o.count;
        assert.ok(o.instanceMatrix.array.every(Number.isFinite),o.name);
        if(o.instanceColor)assert.ok(o.instanceColor.array.every(Number.isFinite),o.name);
      });
      assert.ok(batches>0&&batches<180&&instances>300&&instances<13500,[id,batches,instances]);
      region.dispose?.();disposeRenderResources(region.group);
      const spatial={obstacles,decks,interactions};
      if(first)assert.deepEqual(spatial,first,'visual quality should not alter collision or trigger locations');
      first=spatial;
    }
  });
}
test('Viae · real terrain and capital colliders stay passable across all provincial road junctions',()=>{
  for(const quality of ['low','high']){
    const bins=createSpatialBins(10),scratch=[],decks=[];
    function height(x,z){
      let h=landSample(x,z);
      for(const d of decks)if(Math.abs(d.x-x)<=d.rx&&Math.abs(d.z-z)<=d.rz)h=Math.max(h,d.y);
      return h;
    }
    const ctx={quality,height,interact(){},
      deck(x,z,y,rx,rz){decks.push({x,z,y,rx,rz});},
      collider(x,z,r,opts){const c={x,z,r,y:height(x,z),...opts};bins.put(c);return c;}};
    const regions=[buildRome(ctx),...Object.keys(towns).map(id=>buildRomanRegion(ctx,id))];
    for(const [id,path] of [...Object.entries(ROMAN_PATHS),...Object.entries(scenicRoads)]){
      const clearance=path===scenicRoads[id]?1.43:1.62;
      for(let j=1;j<path.length;j++){
        const [u,v]=path[j-1],[a,b]=path[j];
        const n=Math.ceil(Math.hypot(a-u,b-v)*3);
        let last=height(u,v);
        for(let i=0;i<=n;i++){
          const x=u+(a-u)*i/n,z=v+(b-v)*i/n,y=height(x,z);
          assert.ok(y>.35&&Math.abs(y-last)<.266,[quality,id,x,z,y,last]);last=y;
          for(const c of bins.query(x,z,clearance,scratch)){
            if(c.gateOpen||c.height!==undefined&&y>=c.y+c.height)continue;
            const dx=Math.abs(x-c.x),dz=Math.abs(z-c.z);
            const d=c.halfX?Math.hypot(Math.max(0,dx-c.halfX),Math.max(0,dz-c.halfZ)):Math.hypot(dx,dz)-c.r;
            assert.ok(d>=clearance,[quality,id,x,z,c.x,c.z,d]);
          }
        }
      }
    }
    for(const r of regions){r.dispose?.();disposeRenderResources(r.group);}
  }
});
