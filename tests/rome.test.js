import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRome} from '../src/rome.js';
import {landSample} from '../src/world.js';
import {MERCHANTS} from '../src/economy-config.js';

// Exercise the real procedural district without a WebGL context. The fixture
// implements both collider shapes and deck semantics used by createWorld.
const decks=[], cols=[], points=[];
function height(x,z){
  let y=landSample(x,z);
  for(const d of decks)if(Math.abs(d.x-x)<=d.rx&&Math.abs(d.z-z)<=d.rz)y=Math.max(y,d.y);
  return y;
}
function solid(x,z,r=.34){
  return cols.some(o=>{
    const dx=Math.abs(x-o.x),dz=Math.abs(z-o.z);
    if(dx>o.r+r||dz>o.r+r)return false;
    return o.halfX
      ? Math.max(0,dx-o.halfX)**2+Math.max(0,dz-o.halfZ)**2<r*r
      : dx*dx+dz*dz<(r+o.r)**2;
  });
}
const api=buildRome({
  height, quality:'medium',
  deck:(x,z,y,rx,rz)=>decks.push({x,z,y,rx,rz}),
  collider:(x,z,r,opt)=>cols.push({x,z,r,...opt}),
  interact:p=>points.push(p)
});
test('Rome: all registered destinations have a safe standing position',()=>{
  assert.equal(new Set(points.map(p=>p.id)).size,points.length);
  assert.deepEqual(points.filter(p=>p.type==='merchant').map(p=>p.data.merchant).sort(),Object.keys(MERCHANTS).sort());
  for(const type of ['dockR','warehouse','palace'])assert.ok(points.some(p=>p.type===type),type);
  for(const p of points){
    assert.ok(p.id.startsWith('r-')&&p.radius>0);
    assert.ok(height(p.x,p.z)>.4&&!solid(p.x,p.z),p.id);
  }
  assert.equal(height(150,0),1.04);
});
test('Rome: traverse the harbour, buyers, forum, both arena axes, palace steps and camp',()=>{
  for(const [x,z,X,Z] of [
    [147,0,410,0],[245,0,245,-6],[226,0,226,9],[181,0,181,-5],
    [189,0,189,6],[290,0,290,7],[335,0,335,-89],[290,-57,390,-57],
    [361,0,361,17],[361,17,404,17],[420,0,420,-54]
  ]){
    const steps=Math.ceil(Math.hypot(X-x,Z-z)*5);
    let floor=height(x,z);
    for(let i=0;i<=steps;i++){
      const u=x+(X-x)*i/steps,v=z+(Z-z)*i/steps,y=height(u,v);
      assert.ok(y>.4&&Math.abs(y-floor)<.31&&!solid(u,v),'blocked or steep at '+u+','+v);
      floor=y;
    }
  }
  // Also reject accidentally deleting collisions just to pass the route.
  assert.ok(solid(168.75,-23.65));assert.ok(solid(204,6.45));assert.ok(solid(290,12.449));
});
test('Rome: the city is instanced, LODs are populated and animation stays finite',()=>{
  api.update(.016,22);
  let count=0,levels=0;
  api.group.traverse(o=>{
    if(o.isLOD&&o.levels.length>2)levels++;
    if(o.isInstancedMesh){
      assert.ok(o.instanceMatrix.array.every(Number.isFinite),o.name);
      count+=o.count;
    }
  });
  assert.ok(count>1000&&levels>=4);
});
