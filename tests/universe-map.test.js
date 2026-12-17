import test from 'node:test';
import assert from 'node:assert/strict';
import {projectMini,cellColour} from '../src/universe-map.js';
test('compass uses world north, clips remote teammates to map ring and preserves distances',()=>{
 assert.deepEqual(projectMini(0,0,20,-30),{x:20,z:-30,edge:false});
 assert.deepEqual(projectMini(20,-30,20,-30),{x:0,z:0,edge:false});
 assert.deepEqual(projectMini(0,0,0,-200),{x:0,z:-84,edge:true});
 assert.equal(projectMini(0,0,NaN,-200),null);
});
test('minimap terrain distinguishes shore, hills and depths',()=>{
 assert.notEqual(cellColour(-16),cellColour(-1.5));
 assert.notEqual(cellColour(-.2),cellColour(.2));
 assert.notEqual(cellColour(2),cellColour(9));
});
