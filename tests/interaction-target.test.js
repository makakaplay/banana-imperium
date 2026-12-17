import test from 'node:test';
import assert from 'node:assert/strict';
import {closestInteraction} from '../src/interaction-target.js';
const pos={x:0,z:0};
const at=(kind,x,z=0)=>({kind,x,z});
test('nearest wins across world, home and both transport types',()=>{
 const boat=at('boat',5),car=at('land',2),bed=at('bed',3),merchant=at('world',1);
 assert.equal(closestInteraction(pos,boat,bed,car),car);
 assert.equal(closestInteraction(pos,boat,car,bed,merchant),merchant);
 assert.equal(closestInteraction(pos,null,at('boat',1),car).kind,'boat');
 assert.equal(closestInteraction(pos,null),null);
});
