import * as T from 'three';
import {prng} from './kit.js';

// Soft columns of scattered light in local water or humid forest air.
// One immutable, depth-tested draw. Wrap only outside the visible radius so
// the streaks stay rooted in the world while a camera moves or turns.
export function lightShafts(underwater){
 const n=underwater?34:18;
 const pos=[],uv=[],seed=[],rand=prng(underwater?9979:7581);
 for(let i=0;i<n;i++){
  const x=rand(),z=rand(),width=.38+1.54*rand(),age=rand()*6.28;
  for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
   pos.push(x,0,z);uv.push(u,v);seed.push(width,age);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setAttribute('beamSeed',new T.Float32BufferAttribute(seed,2));
 const sun={value:new T.Vector3()},air={value:new T.Vector4()};
 const mat=new T.ShaderMaterial({
  uniforms:{uRay:sun,uAir:air},defines:{SUBMERGED:Number(underwater)},
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:/* glsl */`
   uniform vec4 uAir;
   uniform vec3 uRay;
   attribute vec2 beamSeed;
   varying vec4 vScatter;
   void main(){
    float span=uAir.w;
    vec2 foot=mod(position.xz*span-cameraPosition.xz,span)-.5*span;
    float dist=length(foot);
    float phase=uAir.x*.54+beamSeed.y;
    float sway=sin(phase);
    float power=uAir.z*smoothstep(1.3,4.,dist)*(1.-smoothstep(.31,.49,dist/span));
    float v=uv.y;
    float width=beamSeed.x*(1.-v*.39+.074*sway);
    vec2 across=vec2(viewMatrix[0][0],viewMatrix[2][0]);
    vec2 p=cameraPosition.xz+foot+width*uv.x*across;
    #if SUBMERGED
      float y=-9.34+v*9.36;
      p+=uRay.xz*(v-.5)*5.3+vec2(.17*sway,.06*cos(phase));
    #else
      float y=uAir.y-2.+v*17.;
      p+=uRay.xz*(v-.5)*min(21.,14./max(.32,uRay.y));
      power*=.52+.48*max(.0,dot(foot/max(.001,dist),uRay.xz));
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p.x,y,p.y,1.);
    vScatter=vec4(uv,power*(.71+.28*sway),phase);
   }
  `,
  fragmentShader:/* glsl */`
   varying vec4 vScatter;
   void main(){
    float x=vScatter.x,v=vScatter.y;
    float line=1.-smoothstep(.0,.99,abs(x));
    float filament=.66+.24*sin(19.*x+vScatter.w)+.1*cos(37.*x-vScatter.w*.64);
    float fade=smoothstep(.04,.44,v)*(1.-smoothstep(.75,1.,v));
    float alpha=fade*line*filament*vScatter.z;
    #if SUBMERGED
      gl_FragColor=vec4(.35,.91,.85,alpha);
    #else
      gl_FragColor=vec4(1.,.823,.485,alpha);
    #endif
    #include <colorspace_fragment>
   }
  `
 });
 const mesh=new T.Mesh(geometry,mat);
 mesh.name=underwater?'Mare • sunbeams':'Canopy • sunbeams';
 mesh.renderOrder=3;mesh.frustumCulled=false;mesh.visible=false;
 function frame(time,elevation,light,strength){
  mesh.visible=strength>.001;
  if(!mesh.visible)return;
  sun.value.subVectors(light.position,light.target.position).normalize();
  air.value.set(time,elevation,strength,underwater?29:40);
 }
 return {mesh,frame};
}
