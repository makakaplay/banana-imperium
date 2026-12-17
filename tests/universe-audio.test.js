import test from 'node:test';
import assert from 'node:assert/strict';
import {createNatureVoices} from '../src/weather-voices.js';

function recordVoice(distance,inside=false) {
 const calls=[];
 const v=createNatureVoices({tone:(...a)=>calls.push(a),rustle:(...a)=>calls.push(a),ambient:'air',music:'song',random:()=>.5});
 v.animal(1,{species:'parrot',distance,pan:.84},inside);
 return calls;
}
test('Universe audio: shelter and distance damp upper harmonics without detuning voices',()=>{
 const near=recordVoice(2),far=recordVoice(22),shelter=recordVoice(2,true);
 assert.equal(near[0][2],far[0][2]);
 assert.equal(near[0][7],.84);
 assert.equal(near[0][0],'air');
 const brightness=a=>a[1][4]/a[0][4];
 assert.ok(brightness(far)<brightness(near)*.7);
 assert.ok(brightness(shelter)<brightness(near)*.7);
 assert.ok(Math.abs(far[0][7])<.84);
 assert.ok(Math.abs(shelter[0][7])<.84);
 assert.equal(recordVoice(80).length,0);
});
test('Universe audio: festivals fade before the 34 m cutoff and cannot consume the next nearby phrase',()=>{
 const notes=[];
 const v=createNatureVoices({tone:(...a)=>notes.push(a),rustle:()=>{},ambient:'air',music:'song',random:()=>.5});
 v.festival(0,{festival:'roman',distance:33.9,pan:-.66});
 assert.ok(notes.every(n=>n[4]<.0001));
 notes.length=0;
 v.festival(.1,{festival:'roman',distance:1,pan:-.66});
 assert.ok(notes.length>0&&notes.length<=16&&notes.every(n=>n[0]==='song'&&Number.isFinite(n[4])));
 assert.equal(notes[0][7],-.66);
});
