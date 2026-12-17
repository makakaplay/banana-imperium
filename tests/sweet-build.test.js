import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLOTS, HOUSE_KITS, emptyBuild, cleanBuild, applyBuild, checkPlacement,
  isPlotGround, smoothPlotLand, MAX_PLOT_OBJECTS
} from '../src/sweet-build.js';
import {CATALOG} from '../src/sweet-assets/catalog.js';
import {landSample} from '../src/world.js';

const color='#8fb1d3';
function setup(money=5000) {
  const b=emptyBuild(),wallet={money,stats:{spent:0}},ctx={wallet,catalog:CATALOG};
  const run=(op,...args)=>applyBuild(b,op,args,ctx);
  const ok=(op,...args)=>{ const r=run(op,...args); assert.equal(r.ok,true,op+' '+args.join(' ')+' : '+r.message); return r; };
  const reject=(op,...args)=>{
    const snapshot=structuredClone([b,wallet]);
    const r=run(op,...args);
    assert.equal(r.ok,false,op+' '+args.join(' '));
    assert.deepEqual([b,wallet],snapshot,'A rejected edit must preserve the layout and wallet');
    assert.ok(r.message);
  };
  return {b,wallet,ctx,run,ok,reject};
}
const lot='jungle';

test('Sweet Home • five legacy + nine Roman, uniquely priced, walkable and level plots; smooth feather to original terrain',()=>{
  assert.equal(PLOTS.length,14);
  for(const k of ['id','price']) assert.equal(new Set(PLOTS.map(p=>p[k])).size,PLOTS.length);
  for(const k of ['id','size','price']) assert.equal(new Set(PLOTS.slice(0,5).map(p=>p[k])).size,5);
  for(const p of PLOTS){
    const sample=(x,z)=>smoothPlotLand(x,z,landSample(x,z));
    const y=sample(p.x,p.z);
    assert.ok(y>.5 && isPlotGround(p.x,p.z));
    for(const a of [-1,0,1])for(const b of [-1,0,1])
      assert.equal(sample(p.x+p.size*a/2,p.z+p.size*b/2),y);
    assert.equal(isPlotGround(p.x+p.size,p.z),PLOTS.some(q=> q!==p && Math.abs(q.x-(p.x+p.size))<=q.size/2 && Math.abs(q.z-p.z)<=q.size/2));
  }
  assert.equal(smoothPlotLand(-420,32,8.52),8.52);
  assert.equal(smoothPlotLand(0,0,-2.5),-2.5);
});

test('Sweet Home • one debit for simultaneous purchases, balance protected on failure',()=>{
  const cost=PLOTS.find(p=>p.id===lot).price,{b,wallet,ok,reject}=setup(cost);
  reject('place',lot,'lamp',0,0,1,color);
  reject('plotBuy','__proto__'); reject('plotBuy','rome',-100);
  ok('plotBuy',lot); reject('plotBuy',lot);
  assert.equal(wallet.money,0); assert.equal(wallet.stats.spent,cost);
  reject('kitBuy',lot,'hut'); reject('place',lot,'stove',0,0,1,color);
  assert.deepEqual(Object.keys(b.owned),[lot]);
});

test('Sweet Home • each kit fits every plot with its accessible starter furniture and garden',()=>{
  assert.equal(HOUSE_KITS.length,5);
  for(const p of PLOTS)for(const kit of HOUSE_KITS){
    const {b,wallet,ok,reject}=setup(550);
    ok('plotBuy',p.id); ok('kitBuy',p.id,kit.id);
    assert.equal(wallet.money,550-p.price-kit.price);
    const home=b.owned[p.id]; assert.equal(home.kit,kit.id);
    for(const kind of ['bed','stove','bench','plot']) assert.ok(home.objects.some(o=>o.kind===kind));
    assert.deepEqual(cleanBuild(JSON.parse(JSON.stringify(b))),b);
    reject('kitBuy',p.id,kit.id);
    reject('place',p.id,'chair',0,3,0,color); // doorway
    reject('place',p.id,'chair',4,0,0,color); // side wall
    reject('place',p.id,'plot',0,0,0,color); // outdoors only
    reject('place',p.id,'roof',0,0,0,color);
    ok('place',p.id,'chair',0,0,0,color);
  }
});

test('Sweet Home • preview and authoritative edits share strict grid, colour and rotated footprints',()=>{
  const {b,ok,reject}=setup();
  ok('plotBuy',lot);
  const preview=(x,z,r,ignoreId)=>checkPlacement(b,lot,'hammock',x,z,r,CATALOG,ignoreId).ok;
  assert.equal(preview(6,0,0),false);
  assert.equal(preview(6,0,1),true);
  ok('place',lot,'hammock',6,0,1,color);
  const id=b.owned[lot].objects[0].id;
  assert.equal(preview(6,0,1),false);
  assert.equal(preview(6,0,1,id),true);
  reject('move',lot,id,6,0,2);
  ok('move',lot,id,-.5,1,2);
  reject('place',lot,'lamp',-.5,1,0,color);
  reject('place',lot,'lamp',0,NaN,0,color);
  reject('place',lot,'lamp',3,2.1,0,color);
  reject('place',lot,'lamp',3,2,4,color);
  reject('place',lot,'lamp',3,2,0,'#000;url()');
  reject('place',lot,'__proto__',3,2,0,color);
  reject('paint',lot,id,'">');
  ok('paint',lot,id,'#aaBC00');
  assert.equal(b.owned[lot].objects[0].color,'#aabc00');
  ok('surface',lot,'wall',color); assert.equal(b.owned[lot].wall,color);
  reject('surface',lot,'objects',color);
  ok('remove',lot,id); reject('remove',lot,id);
});

test('Sweet Home • plates, roofs and furniture layer correctly, including wall corners and open doors',()=>{
  const {b,ok,reject}=setup();
  ok('plotBuy',lot);
  ok('place',lot,'foundation',0,0,0,color);
  ok('place',lot,'roof',0,0,0,color);
  ok('place',lot,'wall',-1,0,1,color);
  ok('place',lot,'window',0,-1,0,color);
  ok('place',lot,'door',0,1,0,color);
  ok('place',lot,'chair',0,-.5,0,color);
  reject('place',lot,'wall',0,0,0,color);
  reject('place',lot,'chair',0,1,0,color);
  reject('place',lot,'roof',0,0,1,color);
  reject('place',lot,'terrace',0,0,0,color);
  reject('kitBuy',lot,'cottage');
  assert.deepEqual(cleanBuild(b),b);
});

test('Sweet Home • undo cannot duplicate currency or evade active garden and kitchen guards',()=>{
  const {b,wallet,ctx,ok,reject}=setup();
  ok('plotBuy',lot);
  const available=wallet.money;
  ok('kitBuy',lot,'hut');
  ctx.canEdit=owned=>owned[lot].objects.some(o=>o.kind==='plot');
  const garden=b.owned[lot].objects.find(o=>o.kind==='plot');
  reject('undo',lot); reject('remove',lot,garden.id);
  delete ctx.canEdit;
  ok('undo',lot); reject('undo',lot);
  assert.equal(wallet.money,available);
  assert.equal(b.owned[lot].kit,null);
  ok('place',lot,'lamp',1,1,0,color);
  const id=b.owned[lot].objects[0].id;
  ok('move',lot,id,2,1,1); ok('undo',lot);
  assert.equal(b.owned[lot].objects[0].x,1);
  ok('remove',lot,id); ok('undo',lot);
  assert.equal(b.owned[lot].objects.length,1);
  assert.equal(wallet.money,available-CATALOG.lamp.price);
  ok('place',lot,'fence',3,1,0,color); ok('undo',lot); reject('undo',lot);
  assert.equal(wallet.money,available-CATALOG.lamp.price);
  assert.equal(wallet.stats.spent,5000-wallet.money);
});

test('Sweet Home • import is bounded, rejects duplicate IDs, overlaps and malformed fields',()=>{
  const {b,ok}=setup();
  ok('plotBuy',lot); ok('plotBuy','island');
  ok('place',lot,'lamp',0,0,0,color);
  const item=b.owned[lot].objects[0];
  const poisoned=structuredClone(b);
  poisoned.owned[lot].objects.push({...item,id:'b2'},{...item,id:'b3',x:200},
    {...item,id:'b4',kind:'constructor'},{...item,id:'b5',x:3,rot:NaN});
  poisoned.owned.island.objects.push(item);
  poisoned.owned.extra={}; poisoned.nextId=-1;
  poisoned.undo={credit:1e9};
  const repaired=cleanBuild(poisoned);
  assert.deepEqual(repaired,b);
  assert.notEqual(repaired.owned[lot].objects[0],item);
  assert.deepEqual(cleanBuild(null),emptyBuild());
  for(let i=0;i<MAX_PLOT_OBJECTS;i++){
    const [x,z]=[i%8-4,Math.floor(i/8)-4];
    ok('place','island','lamp',x,z,0,color);
  }
  assert.equal(applyBuild(b,'place',['island','lamp',5,5,0,color],{wallet:{money:1000}}).ok,false);
  assert.deepEqual(cleanBuild(b),b);
});

test('Sweet Home • low-detail terrain vertices stay below the deck, including corners',async()=>{
  const {LAND}=await import('../src/world.js');
  for(const p of PLOTS){
    const [,cx,cz,rx,rz]=LAND.find(([key])=>key===(p.id==='island'?'southislet':p.x>150?'rome':'jungle'));
    const large=rx>80, nx=large?98:44,nz=large?85:40;
    const sx=2.18*rx/nx,sz=2.18*rz/nz,ox=cx-1.09*rx,oz=cz-1.09*rz;
    const sample=(i,j)=>landSample(ox+i*sx,oz+j*sz);
    for(let i=-p.size/2;i<=p.size/2;i+=.5)for(let j=-p.size/2;j<=p.size/2;j+=.5){
      const u=(p.x+i-ox)/sx,v=(p.z+j-oz)/sz,a=Math.floor(u),b=Math.floor(v),t=u-a,w=v-b;
      const h=t+w<=1?sample(a,b)*(1-t-w)+sample(a+1,b)*t+sample(a,b+1)*w:
        sample(a+1,b+1)*(t+w-1)+sample(a+1,b)*(1-w)+sample(a,b+1)*(1-t);
      assert.ok(h<p.y+.08&&h>p.y-.23,p.id+' terrain intersects deck or exposes hole at '+i+','+j);
    }
  }
});

test('Sweet Home • garden capacity matches the six functional crop slots, including moving a bed',()=>{
  const {b,ok,reject}=setup();
  ok('plotBuy',lot);
  for(const z of [-5,-2,1])ok('place',lot,'greenhouse',-4,z,0,color);
  reject('place',lot,'plot',4,1,0,color);
  reject('place',lot,'greenhouse',4,4,0,color);
  ok('move',lot,b.owned[lot].objects[0].id,4,4,1);
  ok('remove',lot,b.owned[lot].objects[0].id);
  ok('place',lot,'plot',4,1,0,color);
  reject('place',lot,'greenhouse',4,4,0,color);
  ok('place',lot,'plot',4,4,0,color);
  assert.deepEqual(cleanBuild(b),b);
});

test('Sweet Home • movement controller enters every house, collides at walls and reaches the installed bed',async()=>{
  const T=await import('three');
  const {createWorld}=await import('../src/world.js');
  const {createSweetScene}=await import('../src/sweet-scene.js');
  const {createController}=await import('../src/engine.js');
  const {emptyLife}=await import('../src/sweet-life.js');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),world=createWorld(scene,{quality:'low'});
  const visuals=createSweetScene({scene,world,quality:'low'}),{b,ok}=setup(30000);
  for(let i=0;i<PLOTS.length;i++){
    ok('plotBuy',PLOTS[i].id);ok('kitBuy',PLOTS[i].id,HOUSE_KITS[i%HOUSE_KITS.length].id);
  }
  for(const p of PLOTS){
    const pos=visuals.coord(p.id,0,p.size/2+1.15);
    visuals.frame(pos,camera,b,emptyLife(),7);
    const start=new T.Vector3(pos.x,world.height(pos.x,pos.z),pos.z);
    const controller=createController({camera,height:world.height,solid:world.solid,obstacles:world.obstacles,position:start,yaw:Math.PI});
    controller.input.forward=1;
    for(let i=0;i<250&&controller.position.z>=p.z+.55;i++)controller.update(1/60);
    assert.ok(controller.position.z<p.z+.56&&controller.position.z>p.z,p.id+' entry blocked');
    assert.ok(world.solid(p.x+4,p.z,.32,controller.position.y),p.id+' wall should block passage');
    assert.ok(visuals.nearest(controller.position,'sleep',3)?.id.startsWith(p.id+'/'),p.id+' bed out of reach');
    controller.dispose();
  }
  visuals.dispose();
});
