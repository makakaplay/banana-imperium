import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join,sep} from 'node:path';
import {version as viteVersion} from 'vite';

// In Vite 7.2.2 the preload helper leaves both listeners on a stylesheet
// after it settles. A permanent <link> can then retain the entire lexical
// scope of the first world that opened a lazy panel. Change only that exact
// helper, not the browser's event API or the order/preloading of styles.
const listen='link.addEventListener("load", res);';
const fail='link.addEventListener("error", () => rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`)));';
const settle=`
 const done=event=>{
  link.removeEventListener('load',done);
  link.removeEventListener('error',done);
  if(event.type==='load')res(event);
  else rej(new Error('Unable to preload CSS for '+dep));
 };
 link.addEventListener('load',done);
 link.addEventListener('error',done);
`;

// Keep the 2.9 binaries in the source tree for rollback, not in every
// release. Unversioned licenses and future public assets still ship as-is.
const legacy=new Set(['assets/macaque.glb','assets/menu.webp']);
let publicDir;
export default {
 plugins:[{
  name:'universe-css-lifetime',apply:'build',enforce:'pre',
  transform(code,id){
   if(id!=='\0vite/preload-helper.js')return null;
   const a=code.indexOf(listen),b=code.indexOf(fail);
   if(viteVersion!=='7.2.2'||a<0||b<a||code.slice(a+listen.length,b).trim()||
      code.lastIndexOf(listen)!==a||code.lastIndexOf(fail)!==b){
    this.warn('Unrecognized Vite CSS preloader. Left intact; rerun the lifecycle audit.');
    return null;
   }
   return code.slice(0,a)+settle+code.slice(b+fail.length);
  }
 },{
  name:'universe-public-assets',apply:'build',
  configResolved(config){publicDir=config.publicDir;},
  generateBundle(){
   if(!publicDir)return;
   for(const name of readdirSync(publicDir,{recursive:true})){
    const fileName=name.split(sep).join('/');
    const path=join(publicDir,name);
    if(legacy.has(fileName)||!statSync(path).isFile())continue;
    this.addWatchFile(path);
    this.emitFile({type:'asset',fileName,source:readFileSync(path)});
   }
  }
 }],
 base:'./',
 server:{watch:{ignored:['**/qa/**']}},
 build:{
  target:'es2022',copyPublicDir:false,
  rollupOptions:{output:{manualChunks(id){
   // Share the two Three builds between dynamically loaded regions while
   // keeping both out of the title screen's import graph.
   if(id.endsWith('/three/build/three.core.js'))return 'three-core';
   if(id.endsWith('/three/build/three.module.js'))return 'three-webgl';
  }}}
 }
};
