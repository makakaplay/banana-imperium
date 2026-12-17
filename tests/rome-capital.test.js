import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera, Vector3} from 'three';
import {buildRome} from '../src/rome.js';
import {arenaDeck,CAVEA} from '../src/rome/arena-deck.js';
import {buildDiscovery} from '../src/adventure-scenery.js';
import {RACES,hippodromeRival} from '../src/adventure-activities.js';
import {createController} from '../src/engine.js';
import {landSample} from '../src/world.js';

function setup(quality){
 const decks=[],obstacles=[],points=[];
 function height(x,z){
   let y=Math.max(landSample(x,z),arenaDeck(x,z));
   for(const d of decks)if(Math.abs(d.x-x)<=d.rx&&Math.abs(d.z-z)<=d.rz)y=Math.max(y,d.y);
   return y;
 }
 const ctx={quality,height,interact:p=>points.push(p),
  deck:(x,z,y,rx,rz)=>decks.push({x,z,y,rx,rz}),
  collider:(x,z,r,opt)=>{const c={x,z,r,y:height(x,z),...opt};obstacles.push(c);return c;}};
 const capital=buildRome(ctx);
 buildDiscovery(ctx,{id:'rome'});
 const solid=(x,z,r=.32,y=height(x,z))=>obstacles.some(o=>{
  const dx=Math.abs(o.x-x),dz=Math.abs(o.z-z);
  if(dx>=o.r+r||dz>=o.r+r||o.active===false||y>=o.y+o.height)return false;
  return o.halfX? Math.max(0,dx-o.halfX)**2+Math.max(0,dz-o.halfZ)**2<r*r : dx*dx+dz*dz<(r+o.r)**2;
 });
 const controller=createController({camera:new PerspectiveCamera(55,1.5,.1,420),
  position:new Vector3(335,2.35,-57),height,solid,obstacles});
 function path(coords,r=.34){
  let [x,z]=coords[0],last=height(x,z);
  for(const [x2,z2] of coords.slice(1)){
   const n=Math.ceil(Math.hypot(x2-x,z2-z)*10);
   for(let j=0;j<=n;j++){
    const u=x+(x2-x)*j/n,v=z+(z2-z)*j/n,y=height(u,v);
    assert.ok(y>.8&&Math.abs(last-y)<=.43&&!solid(u,v,r,y),'Blocked '+[u,v]+' '+[last,y]);last=y;
   }
   x=x2;z=z2;
  }
 }
 return {capital,points,height,solid,controller,path};
}
for(const quality of ['low','medium']){
 const {capital,points,height,solid,controller:c,path}=setup(quality);
 test(quality+': four imperial staircases climbable with real movement and no jumping',()=>{
  const {x,z,rx,rz}=CAVEA;
  for(const signX of [-1,1])for(const signZ of [-1,1]){
   c.setPosition(x,z);c.snapCamera(Math.atan2(signX*rx,signZ*rz));
   c.input.forward=1;c.input.sprint=signX===1;
   for(let f=0;f<185;f++)c.update(1/30);
   assert.ok(Math.abs(c.position.y-13.878)<.01,'stairs '+c.position.toArray());
   c.clear();
  }
 });
 test(quality+': capital venue doors, ring, walk-through pantheon, residents and vault',()=>{
  for(const [x,z] of [[255,40],[240,-40],[227,45],[345,21],[258,46],[275,-39],[245,-46],[389,17],[322,-7],[335,-28],[380,-70],[416,-14],[416,-18],[348,-27],[343,19],[387,87]]){
   assert.ok(!solid(x,z),'Blocked door '+[x,z]);
  }
  path([[335,0],[335,-57],[335,-86]]);
  path([[290,-57],[390,-57]]);
  path([[381,-55],[381,-26]]);
  path([[368,86],[368,93]]);
  path(Array.from({length:161},(_,i)=>[335+29.4*.905*Math.sin(i*Math.PI/80),-57+23.2*.905*Math.cos(i*Math.PI/80)]));
  for(const [x,z] of [[267,91],[290,91],[404,55],[426,55]]){
    for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)assert.ok(!solid(x+i,z+j),'Overlaps homestead '+[x+i,z+j]);
  }
  for(const key of ['r-pantheon','r-circus','r-augustus','r-arena'])assert.ok(points.some(p=>p.id===key),key);
  capital.update(.016,32,381,-39);
  assert.ok(capital.group.getObjectByName('Pantheon • oculus et lacunaria'));
  const shells=capital.group.getObjectByName('Pantheon • templum omnium');
  assert.equal(shells.visible,true);
  capital.update(.016,33,12,30);assert.equal(shells.visible,false);
  capital.update(.016,34,381,-39);assert.equal(shells.visible,true);
 });
 test(quality+': clear race lap, entrances & solid central spina',()=>{
  for(const id of ['hippodrome','slalom']){
   const course=RACES.find(r=>r.id===id);
   path(course.points,1.18);
   for(let i=0;i<=300;i++){
    const {x,z}=hippodromeRival(course,course.rival*i/300);
    assert.ok(!solid(x,z,.94),'Blocked rival '+[id,x,z]);
   }
  }
  path([[355,44],[355,70],[358.6,76],[358.6,100],[375,100]]);
  path([[454,100],[446,100]]);
  path([[386,73],[386,90]]);
  assert.ok(solid(409,100));
 });
}
