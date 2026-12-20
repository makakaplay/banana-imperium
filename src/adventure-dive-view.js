import * as T from 'three';
import {causticField} from './marine/littoral.js';
import {lightShafts} from './marine/light-shafts.js';

// Only the uncharted water beyond streamed tiles needs a floor. The patch
// and actual reef use exactly the same world-space caustic phase.
const oceanColor=new T.Color('#118d98'),abyss=new T.Color('#08294d');
const diffuse=new T.Color('#a8f3e7'),bounce=new T.Color('#31786f');
export function createAdventureDiveView(scene,quality){
 const ground=new T.PlaneGeometry(112,112);
 ground.rotateX(-Math.PI/2);
 const time={value:0},shade={value:1},detail={value:1};
 const bedMat=new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),uTime:time,uShade:shade,uDetail:detail},
  vertexShader:/* glsl */`
   varying vec3 vSand;
   #include <fog_pars_vertex>
   void main(){
    vSand=(modelMatrix*vec4(position,1.)).xyz;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:/* glsl */`
   varying vec3 vSand;
   uniform float uTime,uShade,uDetail;
   #include <fog_pars_fragment>
   ${causticField}
   void main(){
    vec2 p=vSand.xz;
    float c=refractedLace(p-vSand.y*vec2(.045,-.13),uTime,uDetail);
    float sand=sin(p.x*.62+sin(p.y*.91));
    float dune=sin(dot(p,vec2(1.88,5.1))+sand*1.67);
    vec3 col=mix(vec3(.023,.11,.128),vec3(.11,.255,.211),.5+.49*sand);
    col*=.94+.08*dune;
    col+=vec3(.123,.292,.203)*c;
    gl_FragColor=vec4(col*uShade,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`});
 const floor=new T.Mesh(ground,bedMat);floor.frustumCulled=false;floor.name='Island Adventures · fond marin';
 // A single points buffer: exhaled bubbles follow the mouth, drifting plankton
 // stay at fixed world coordinates. Neither needs a per-frame CPU upload.
 const points=new T.BufferGeometry(),seeds=new Float32Array(64*3);
 for(let i=0;i<seeds.length;i++)seeds[i]=((Math.imul(i+37,2654435761)>>>0)%10007)/10007;
 points.setAttribute('position',new T.BufferAttribute(seeds,3));
 const actor={value:new T.Vector3()};
 const bubbleMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uActor:actor,uTime:time,uDetail:detail,uShade:shade},
  vertexShader:/* glsl */`
   uniform vec3 uActor;
   uniform float uTime,uDetail,uShade;
   varying vec2 vBubble;
   void main(){
    float closeBubble=1.-step(8.,float(gl_VertexID));
    float phase=fract(position.z+uTime*mix(.031,.37,closeBubble));
    vec2 offset=mod(position.xy*24.-cameraPosition.xz,24.)-12.;
    vec2 pos=mix(cameraPosition.xz+offset,uActor.xz+(position.xy-.5)*.81,closeBubble);
    pos+=vec2(.19*sin(position.y*51.+uTime),.13*cos(position.x*38.+uTime));
    float y=mix(-8.6+phase*8.46,uActor.y+1.2+phase*2.15,closeBubble);
    vec4 mv=viewMatrix*vec4(pos.x,y,pos.y,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp((12.+27.*closeBubble)*(.71+.31*uDetail)/max(1.,-mv.z),1.,10.);
    float fade=smoothstep(.0,.16,phase)*(1.-smoothstep(.72,1.,phase))*smoothstep(.08,.51,-y);
    vBubble=vec2(closeBubble,fade*uShade*smoothstep(.35,1.3,-mv.z));
   }`,
  fragmentShader:/* glsl */`
   varying vec2 vBubble;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float r=length(p);
    float glint=1.-smoothstep(.04,.17,length(p+vec2(.187,.219)));
    float halo=smoothstep(.23,.36,r)-smoothstep(.37,.5,r);
    float alpha=mix((1.-smoothstep(.02,.49,r))*.62,.5*halo+.71*glint,vBubble.x);
    gl_FragColor=vec4(.66,.98,.957,alpha*vBubble.y);
   }`});
 const bubbles=new T.Points(points,bubbleMat);bubbles.frustumCulled=false;bubbles.renderOrder=5;
 floor.visible=bubbles.visible=false;scene.add(floor,bubbles);
 let atmosphere,shafts;
 function frame(camera,seconds,daylight,sun,hemi,pos,diving,sprayAllowed=true,tier=quality){
  const wet=diving&&camera.position.y<-.12;
  floor.visible=wet;bubbles.visible=wet&&sprayAllowed;
  atmosphere??=scene.getObjectByName('Mare incognitum • atmosphere');
  if(atmosphere)atmosphere.visible=!wet;
  if(shafts)shafts.mesh.visible=false;
  if(!wet)return;
  const depth=T.MathUtils.smoothstep(-camera.position.y,.1,8.35);
  const entry=T.MathUtils.smoothstep(-camera.position.y,.12,.92);
  const low=tier==='low',light=T.MathUtils.clamp(sun.intensity*.37,.05,1);
  scene.background.copy(oceanColor).lerp(abyss,depth).multiplyScalar(.34+daylight*.66);
  scene.fog.color.copy(scene.background);scene.fog.density=.021+entry*.017+depth*.045;
  hemi.color.copy(diffuse);hemi.groundColor.copy(bounce);hemi.intensity=.93+daylight*(1.18-.38*depth);
  sun.intensity*=.68-depth*.29;sun.color.copy(diffuse);
  time.value=seconds;shade.value=.33+daylight*(.47+.28*light);detail.value=low?.32:1;
  floor.position.set(Math.round(camera.position.x/16)*16,-9.24,Math.round(camera.position.z/16)*16);
  if(!bubbles.visible)return;
  points.setDrawRange(0,low?24:64);
  actor.value.copy(pos);
  if(!low&&daylight>.03){
   if(!shafts){shafts=lightShafts(true);scene.add(shafts.mesh);}
   shafts.frame(seconds,0,sun,daylight*entry*(.043+.19*light));
  }
 }
 function dispose(){
  if(atmosphere)atmosphere.visible=true;
  for(const mesh of [floor,bubbles,shafts?.mesh]){
   if(!mesh)continue;
   mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
  }
 }
 return {frame,dispose};
}
