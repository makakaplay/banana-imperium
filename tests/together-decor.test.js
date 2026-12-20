import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {CATALOG,makeSweetObject} from '../src/sweet-assets.js';
import {BUNDLES} from '../src/sweet-build.js';
import {TOGETHER_HATS,TOGETHER_WEAR,TOGETHER_STYLES} from '../src/together-wardrobe.js';
import {normalizeProfile} from '../src/wardrobe.js';
test('wedding decorations are real bounded scene geometry and editor bundles contain real objects',()=>{
 const distinct=new Set();
 const all=Object.values(CATALOG).filter(d=>d.category==='festival');
 assert.equal(all.length,10);
 for(const d of all){
  const mesh=makeSweetObject(d.id,'#dca991'),box=new Box3().setFromObject(mesh);
  const size=box.getSize(new Vector3());
  assert.ok(size.x>0&&size.y>0&&size.z>0,d.id);
  assert.ok(size.x<=d.width+.12&&size.z<=d.depth+.12,[d.id,size.x,size.z]);
  const v=mesh.children.reduce((sum,m)=>sum+(m.geometry?.attributes.position.count??0),0);
  assert.ok(v>40&&v<14000,d.id);
  distinct.add(v+' '+size.y);
 }
 assert.equal(distinct.size,all.length);
 assert.equal(BUNDLES.filter(b=>b.id.endsWith('-vows')).length,5);
});
test('both colours can wear new clothes without remapping existing profile ids',()=>{
 for(const color of ['blue','pink']){
  for(const hat of Object.keys(TOGETHER_HATS))assert.equal(normalizeProfile({color,hat,wear:'tfLinen'}).hat,hat);
  for(const wear of Object.keys(TOGETHER_WEAR))assert.equal(normalizeProfile({color,hat:'laurel',wear}).wear,wear);
 }
 assert.equal(Object.keys(TOGETHER_STYLES).length,12);
 assert.equal(normalizeProfile({wear:'marketToga'}).wear,'marketToga');
});
