import * as T from 'three';
import {littoral,causticField} from './marine/littoral.js';

// Shared original tileable grit. No per-region texture allocations.
let atlas;
const repeat=(x,n)=>((x%n)+n)%n;
const hash=(x,y)=>(Math.sin(x*92.73+y*183.17)*43158.912%1+1)%1;
const mix=(a,b,t)=>a+(b-a)*t;
const ss=x=>x*x*(3-2*x);
function octave(x,y,k,n){
 x*=k/n;y*=k/n;const a=Math.floor(x),b=Math.floor(y),u=ss(x-a),v=ss(y-b);
 const h=(dx,dy)=>hash(repeat(a+dx,k),repeat(b+dy,k));
 return mix(mix(h(0,0),h(1,0),u),mix(h(0,1),h(1,1),u),v);
}
function getAtlas(){
 if(atlas)return atlas;
 const n=128,a=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4;
  a[i]=Math.round(255*octave(x,y,7,n));
  a[i+1]=Math.round(255*octave(x,y,25,n));
  a[i+2]=Math.round(255*octave(x,y,62,n));
  // Uniformly repeated sand ripples, warped by coarse grain.
  a[i+3]=Math.round(127+126*Math.cos((2*x+11*y)*Math.PI*2/n+2.7*a[i]/255));
 }
 const t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
 t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
 return atlas=t;
}

// All variation is in metre-aligned pigment. The terrain vertices, sampled
// routes and thresholds remain shared with the ship and swimming controller.
export function terrainFinish(mat,region,settings){
 const coast=littoral[region],jungle=region==='jungle';
 const finish=coast?'island':jungle?'jungle':'mineral';
 const u={rvGrain:{value:getAtlas()},rvWet:settings.wetness,rvDetail:settings.fidelity};
 // Make the uniform-only atlas discoverable during scene teardown.
 mat.userData.renderTextures=[u.rvGrain.value];
 if(coast){
  u.rvBeach={value:new T.Color(coast[0])};u.rvGrove={value:new T.Color(coast[1])};
  u.rvCliff={value:new T.Color(coast[2])};u.rvTime=settings.time??{value:0};
  u.rvCinder={value:Number(region==='volcano')};
 }
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u);
  s.vertexShader='varying vec3 rvGround; varying vec3 rvSlope;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrvGround=position;rvSlope=normal;');
  const extra=coast?'uniform vec3 rvBeach,rvGrove,rvCliff;uniform float rvTime,rvCinder;\n'+causticField:'';
  s.fragmentShader=extra+'varying vec3 rvGround; varying vec3 rvSlope; uniform sampler2D rvGrain; uniform float rvWet,rvDetail;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 ws=rvGround.xz;
   vec2 ur=vec2(dot(ws,vec2(.65,.76)),dot(ws,vec2(-.76,.65)));
   vec4 layer=texture2D(rvGrain,ws*.129);
   vec3 gr=layer.rgb;
   vec3 gt=texture2D(rvGrain,ur*.041).rgb;
   float nature=smoothstep(.33,.71,gt.r*.59+gr.r*.30+gt.g*.11);
   float shelter=smoothstep(.20,.80,gt.g*.61+gr.r*.39);
   float baseY=rvGround.y;
   float wet=(1.-smoothstep(.20,.95+gt.g*.42,baseY))*.68;
   float slope=1.-normalize(rvSlope).y;
   float rock=smoothstep(.20,.55,slope+gt.g*.09)*smoothstep(1.0,5.7,baseY);
   ${coast?islandPigment:jungle?forestPigment:mineralPigment}
   float detail=mix(.92+.16*gr.g,.83+.27*gr.g+.09*(gr.b-.5),rvDetail);
   diffuseColor.rgb=substrate*detail*(1.-wet*.17-rvWet*.15);
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(.96-wet*.28-rvWet*(.16+gr.r*.19)+gr.b*.06,.48,1.);
  `);
 };
 mat.customProgramCacheKey=()=> 'universe-shore-'+finish;
 return mat;
}

const mineralPigment=/* glsl */`
  float coast=1.-smoothstep(-.40,2.0+gt.r*.52,baseY);
  vec3 sediment=mix(vec3(.42,.32,.184),vec3(.28,.35,.175),shelter);
  vec3 stone=mix(vec3(.188,.178,.137),vec3(.27,.29,.26),gt.r);
  vec3 sand=mix(vec3(.51,.369,.194),vec3(.72,.58,.326),gr.g);
  vec3 substrate=mix(diffuseColor.rgb,sediment,.25+nature*.37);
  substrate=mix(substrate,stone,rock*.85);
  substrate=mix(substrate,sand,coast*.86);
`;
const forestPigment=/* glsl */`
  float drift=gt.r*.64+gr.r*.36;
  float coast=1.-smoothstep(.16,1.48+drift*.88,baseY);
  float patches=smoothstep(.28,.66,gr.g*.25+gt.r*.36+.39*gt.g);
  vec3 moss=mix(vec3(.035,.151,.078),vec3(.253,.403,.073),patches);
  vec3 soil=mix(vec3(.145,.076,.031),vec3(.36,.222,.073),shelter);
  vec3 stone=mix(vec3(.061,.101,.091),vec3(.239,.239,.174),gt.r);
  vec3 sand=mix(vec3(.57,.348,.151),vec3(.97,.731,.351),gr.g);
  vec3 substrate=mix(diffuseColor.rgb,mix(soil,moss,smoothstep(.09,.55,nature+.12*gr.g)),.52);
  substrate=mix(substrate,stone,rock*.87);
  substrate=mix(substrate,sand,coast*.91);
  substrate*=1.+(.32-.21*coast)*(gr.r-.5)+.12*(gr.b-.5);
`;
const islandPigment=/* glsl */`
  float tide=baseY+(gt.r-.5)*.81+(gr.g-.5)*.27;
  float dune=1.-smoothstep(.43,1.75,tide);
  float marl=smoothstep(.1,.55,slope+.14*gt.g)*smoothstep(.15,1.12,baseY);
  float ridge=layer.a-.5;
  float damp=1.-smoothstep(.00,.54,tide);
  vec3 meadow=rvGrove*mix(.59,1.25,nature);
  vec3 shore=rvBeach*(.92+.19*ridge+.08*gr.b);
  vec3 stone=rvCliff*(.59+.69*gt.g+.17*gr.g);
  vec3 substrate=mix(diffuseColor.rgb,mix(meadow,shore,dune),.73);
  substrate=mix(substrate,stone,.83*marl);
  substrate*=vec3(1.)-damp*vec3(.33,.20,.10);
  if(rvCinder>.5&&baseY>.0){
    // Weathered red tuff lies in bands under the darker lava cap.
    float bench=fract(baseY*.36+gt.r*.73+gr.r*.37+gr.g*.17);
    float scoria=smoothstep(.66,.93,bench)*smoothstep(.1,2.4,baseY);
    substrate=mix(substrate,vec3(.17,.067,.046)*(.69+gr.r*.49),scoria*.24);
    substrate*=.85+.36*gr.g+.17*(gr.b-.5);
  }
  if(baseY<.13){
    float depth=max(.0,-baseY);
    float sink=smoothstep(.0,7.8,depth);
    vec3 seabed=mix(vec3(.081,.395,.273),vec3(.026,.106,.157),sink);
    substrate=mix(substrate,seabed*(.81+.4*gt.g),smoothstep(.0,3.8,depth)*.91);
    float reach=(1.-smoothstep(13.,47.,length(vViewPosition)))*(1.-sink*.59);
    if(reach>.004){
      float lace=refractedLace(ws+depth*vec2(.045,-.13),rvTime,rvDetail)*reach;
      substrate+=vec3(.245,.39,.27)*lace*smoothstep(-.13,.37,depth);
    }
  }
`;
