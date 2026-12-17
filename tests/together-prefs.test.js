import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cleanTogetherPrefs, validTogetherKey, TOGETHER_DEFAULT_KEY} from '../src/together-prefs.js';
test('pair accessibility prefs are private, defensive and avoid conflicting game bindings',()=>{
 assert.equal(TOGETHER_DEFAULT_KEY,'KeyH');
 assert.equal(validTogetherKey('KeyW'),false);
 assert.equal(validTogetherKey('Backquote'),true);
 assert.deepEqual(cleanTogetherPrefs({key:'Escape',auto:{social:true,rest:'yes',affection:true}}),{key:'KeyH',auto:{social:true,rest:false,dance:false}});
});
