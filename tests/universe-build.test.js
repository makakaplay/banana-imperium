import test from 'node:test';
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import config from '../vite.config.js';

// Shape of the CSS-only Promise in the pinned Vite preload helper.
const id='\0vite/preload-helper.js';
const source=[
 'return new Promise((res, rej) => {',
 '    link.addEventListener("load", res);',
 '    link.addEventListener("error", () => rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`)));',
 '});'
].join('\n');
test('Build-time CSS links settle normally and release both handlers on success or error',async()=>{
 const plugin=config.plugins.find(p=>p.name==='universe-css-lifetime');
 assert.ok(plugin);assert.equal(plugin.apply,'build');
 const code=plugin.transform.call({warn:assert.fail},source,id);
 const preload=new Function('link','dep',code);
 for(const type of ['load','error']){
  const link=new EventTarget();
  const result=preload(link,'atlas.css');
  for(const name of ['load','error'])assert.equal(getEventListeners(link,name).length,1);
  const event=new Event(type);link.dispatchEvent(event);
  if(type==='error')await assert.rejects(result,/Unable to preload CSS for atlas\.css/);
  else assert.equal(await result,event);
  for(const name of ['load','error'])assert.equal(getEventListeners(link,name).length,0);
 }
});
test('Unknown preload implementations are left untouched with a build warning',()=>{
 const plugin=config.plugins.find(p=>p.name==='universe-css-lifetime');
 assert.ok(plugin);
 let count=0;
 const host={warn:()=>count++};
 assert.equal(plugin.transform.call(host,source,'/src/main.js'),null);assert.equal(count,0);
 assert.equal(plugin.transform.call(host,source.replace('rej(','updated('),id),null);
 assert.equal(count,1);
});
