import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createAvatar} from '../src/avatar.js';
import {COLORS,normalizeProfile,createWardrobe} from '../src/wardrobe.js';

test('Profiles migrate to blue; pink is the only alternate and wardrobe IDs remain fenced',()=>{
 assert.deepEqual(normalizeProfile({name:'  Маринус ',hat:'straw',wear:'satchel'}),{name:'Маринус',hat:'straw',wear:'satchel',color:'blue'});
 assert.deepEqual(normalizeProfile({name:' A‮<script> — 1234567890123456789 ',hat:'__proto__',wear:'constructor',color:'pink'}),
  {name:'Ascript 12345678',hat:'none',wear:'none',color:'pink'});
 assert.deepEqual(Object.keys(COLORS),['blue','pink']);
 for(const color of ['constructor','red','Pink',[],{},null])assert.equal(normalizeProfile({color}).color,'blue');
});

test('Avatar instances can differ, pink paint keeps skin/morphs, and hue changes are reversible',async()=>{
 const b=await readFile(new URL('../public/assets/macaque-universe.glb',import.meta.url));
 const asset=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const blue=await createAvatar(asset),pink=await createAvatar(asset),remote=await createAvatar(asset);
 const a=createWardrobe(blue),q=createWardrobe(pink),o=createWardrobe(remote);
 try {
  const match=av=>av.group.getObjectByName('Fur_•_painted_ultramarine_and_cobalt');
  const get=av=>av.group.getObjectByName('MarinusLids');
  const initial=match(blue).geometry, lid=get(blue).geometry;
  const colors=initial.attributes.color.array.slice();
  assert.equal(match(pink).geometry,initial);
  a.apply({name:'Синяя',hat:'captain',wear:'scarf'});
  q.apply({name:'Розовая',hat:'laurel',wear:'cape',color:'pink'});
  o.apply({name:'Напарник',hat:'straw',wear:'satchel',color:'pink'});
  assert.equal(match(blue).geometry,initial);
  assert.notEqual(match(pink).geometry,initial);
  assert.equal(match(pink).geometry,match(remote).geometry,'variants share immutable geometry');
  const dest=match(pink).geometry;
  assert.notDeepEqual(dest.attributes.color.array,colors);
  assert.deepEqual(initial.attributes.color.array,colors,'no blue tint leakage');
  for(const key of ['position','skinIndex','skinWeight','normal'])assert.deepEqual(dest.attributes[key].array,initial.attributes[key].array);
  assert.notEqual(get(pink).geometry,lid);
  assert.deepEqual(get(pink).geometry.morphAttributes,lid.morphAttributes);
  assert.equal(pink.group.getObjectByName('Marinus • laurel').parent.name,'Head');
  assert.equal(pink.group.getObjectByName('Marinus • cape').parent.name,'Chest');
  pink.setQuality('low');assert.equal(match(pink).geometry,dest);
  pink.setQuality('medium');assert.equal(match(pink).geometry,dest);
  q.apply({name:'Розовая',hat:'laurel',wear:'cape',color:'blue'});
  assert.equal(match(pink).geometry,initial);
  q.apply({name:'Розовая',color:'pink'});assert.equal(match(pink).geometry,dest);
  q.dispose();assert.equal(match(pink).geometry,initial);
 } finally {
  a.dispose();q.dispose();o.dispose();blue.dispose();pink.dispose();remote.dispose();
 }
});
