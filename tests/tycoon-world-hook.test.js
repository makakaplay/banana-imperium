import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createWorld} from '../src/world.js';

test('business layout collision/decks do not replace Sweet Home and can be removed',()=>{
 const w=createWorld(new T.Scene(),{quality:'low'}),x=-385,z=42;
 const oldH=w.height(x,z);
 w.setSweetGeometry([{x:x-10,z,y:0,height:16,halfX:1,halfZ:1}],[]);
 w.addTycoonGeometry([{x,z,y:oldH,height:6,halfX:2,halfZ:1}], [{x,z,rx:4,rz:4,y:oldH+2}]);
 assert.equal(w.solid(x,z),true);
 assert.equal(w.height(x,z),oldH+2);
 assert.equal(w.solid(x-10,z,.32,4),true);
 w.addTycoonGeometry([],[]);
 assert.equal(w.height(x,z),oldH);
 assert.equal(w.solid(x,z),false);
 assert.equal(w.solid(x-10,z,.32,4),true);
});
