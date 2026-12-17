import test from 'node:test';
import assert from 'node:assert/strict';
import {findSwimExit} from '../src/adventure-water-exit.js';
const boat={x:14,z:22,yaw:0,speed:.3};
test('slow hull finds a side in swimmable water, ignoring blocked/deck locations',()=>{
 const hit=findSwimExit(boat,{beam:2},()=>-5,(x,z)=>x>14);
 assert.ok(hit.x<12.5&&hit.z===22);
 assert.equal(findSwimExit(boat,{beam:2},()=>0,()=>false),null);
 assert.equal(findSwimExit({...boat,speed:5},{beam:2},()=>-9,()=>false),null);
});
