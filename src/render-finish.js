import * as T from 'three';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';

export const PRESET_VISUALS=Object.freeze({
 low: Object.freeze({aa:'off',detail:.38,textures:.25,reflections:.25,post:'off',water:.36}),
 medium:Object.freeze({aa:'off',detail:.64,textures:.64,reflections:.52,post:'off',water:.64}),
 high:Object.freeze({aa:'fxaa',detail:.87,textures:.87,reflections:.85,post:'natural',water:.87}),
 ultra:Object.freeze({aa:'fxaa',detail:1,textures:1,reflections:1,post:'natural',water:1}),
 cinematic:Object.freeze({aa:'fxaa',detail:1,textures:1,reflections:1,post:'cinematic',water:1})
});
export function createRenderFinish(renderer){
 const viewport=new T.Vector2(), renderScene=new T.Scene(), camera=new T.Camera();
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 geom.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
 const tex={value:null},resolution={value:new T.Vector2()},amount={value:0},xs={value:0};
 // FXAA operates on the linear, untonemapped pass. Apply normal tone mapping
 // and output gamut once at the final canvas, never to the DOM interface.
 const frag=FXAAShader.fragmentShader.replace('void main()', `
 uniform float uFinish;
 uniform float uRegion;
 void main()`);
 const body=frag.slice(frag.lastIndexOf('}'));
 const insertion=`
   vec3 c=gl_FragColor.rgb;
   float luma=dot(c,vec3(.2126,.7152,.0722));
   vec3 regional=mix(vec3(.985,1.012,.975),vec3(1.034,1.002,.967),uRegion);
   vec3 graded=mix(vec3(luma),c,1.045)*regional;
   c=mix(c,graded,min(1.0,uFinish));
   // A gentle split tone in scene-linear space. Keep the HUD and black
   // level untouched. The vignette reuses the same FXAA/fullscreen draw.
   if(uFinish>1.0){
     vec2 offset=vUv-.5;
     float shoulder=smoothstep(.055,.91,luma);
     vec3 tint=mix(vec3(.949,1.013,1.059),vec3(1.043,1.014,.963),shoulder);
     c*=tint*(1.025-.122*smoothstep(.033,.48,dot(offset,offset)));
   }
   gl_FragColor.rgb=mix(gl_FragColor.rgb,max(c,vec3(0.0)),step(.001,uFinish));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 `;
 const common='varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 resolution;uniform float uFinish,uRegion;';
 const shaders=[`${common}
 void main(){gl_FragColor=texture2D(tDiffuse,vUv);${insertion}}`,frag.slice(0,-body.length)+insertion+body];
 const make=(s)=>new T.ShaderMaterial({
  uniforms:{tDiffuse:tex,resolution,uFinish:amount,uRegion:xs},depthTest:false,depthWrite:false,vertexShader:FXAAShader.vertexShader,fragmentShader:s
 });
 const mats=shaders.map(make);
 const mesh=new T.Mesh(geom,mats[0]);mesh.frustumCulled=false;renderScene.add(mesh);
 let rt=null,isFXAA=false,post='off',disposed=false;
 function configure(options){
  if(disposed)return;
  isFXAA=options.aa==='fxaa';post=options.post;
  if(!isFXAA&&post==='off'&&rt){rt.dispose();rt=null;tex.value=null;}
 }
 function render(scene,view,x){
  if(disposed)return;
  if(!isFXAA&&post==='off'){renderer.render(scene,view);return;}
  renderer.getDrawingBufferSize(viewport);
  if(viewport.x<1||viewport.y<1)return;
  if(!rt){
   const floats=renderer.extensions.has('EXT_color_buffer_float');
   rt=new T.WebGLRenderTarget(viewport.x,viewport.y,{type:floats?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true});
   tex.value=rt.texture;
  }else if(rt.width!==viewport.x||rt.height!==viewport.y)rt.setSize(viewport.x,viewport.y);
  resolution.value.set(1/viewport.x,1/viewport.y);
  xs.value=T.MathUtils.clamp((x+120)/220,0,1);amount.value=post==='cinematic'?2:post==='natural'?.78:0;
  mesh.material=mats[isFXAA?1:0];
  const info=renderer.info, auto=info.autoReset;
  const destination=renderer.getRenderTarget();
  info.autoReset=false;info.reset();
  try{
   renderer.setRenderTarget(rt);
   try{renderer.render(scene,view);}finally{renderer.setRenderTarget(destination);}
   renderer.render(renderScene,camera);
  }finally{info.autoReset=auto;}
 }
 return {configure,render,dispose(){if(disposed)return;disposed=true;rt?.dispose();rt=null;tex.value=null;geom.dispose();for(const m of mats)m.dispose();}};
}
