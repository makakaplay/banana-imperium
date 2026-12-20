/**
 * Instanced pose rig. Four floats per gait/behaviour/face, no animation mixers
 * or per-character materials. A smooth hinge distributes the elbow and knee
 * turn over the two loft stations straddling each joint. Daylight, fog,
 * shadows, tone mapping and output colour stay in Three's material pipeline.
 */
import * as T from 'three';
const declarations=`
attribute vec2 npcPart;
attribute vec4 npcPose;
attribute vec4 npcLife;
attribute vec4 npcFace;
mat2 swivel(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void inhabitant(inout vec3 p,inout vec3 n){
  float j=abs(npcPart.x),side=sign(npcPart.x),t=npcLife.x;
  bool ape=npcFace.w<0.;
  float hip=ape?.466:.779;
  float stride=npcPose.x*side;
  if(j==6.){
    float lift=max(0.,npcPose.y*side);
    float thigh=-(ape?.271:.234)*stride*(1.+.21*stride*stride)-.30*lift;
    float shin=.56*lift*(1.-smoothstep(.42*hip,.56*hip,p.y));
    p.y-=.50*hip;
    p.yz=swivel(shin)*p.yz;
    p.y-=.50*hip;
    p.yz=swivel(thigh)*p.yz;
    p.y+=hip-.024*stride*stride+.034*lift;
    n.yz=swivel(shin+thigh)*n.yz;
    return;
  }
  if(j==5.){
    float h=ape?.816:1.352,l=ape?.493:.586;
    float wave=side>0.?npcPose.w:0.,carry=npcLife.y;
    float reach=side>0.?npcLife.z:0.,work=npcLife.w;
    float forearm=1.-smoothstep(h-l*.625,h-l*.43,p.y);
    float elbow=(-.18-.49*carry-.56*reach-.55*work-.27*wave)*forearm;
    float shoulder=(.06+stride*.25-.014*sin(3.2*t))*(1.-carry)
         -.55*carry-(.44+.146*sin(t*2.7))*reach-(.39+.32*sin(t*3.23+side*.29))*work;
    float abduction=side*(.10-.182*carry+.06*work+1.132*wave);
    float salute=wave*(1.34+.243*sin(t*9.5))*forearm;
    p.xy-=vec2(side*(ape?.21:.246),h-l*.51);
    p.yz=swivel(elbow)*p.yz;
    p.xy=swivel(salute)*p.xy;
    p.y-=l*.51;
    p.yz=swivel(shoulder)*p.yz;
    p.xy=swivel(abduction)*p.xy;
    p.xy+=vec2(side*(ape?.21:.246),h);
    n.yz=swivel(elbow)*n.yz;
    n.xy=swivel(salute)*n.xy;
    n.yz=swivel(shoulder)*n.yz;
    n.xy=swivel(abduction)*n.xy;
  }
  if(j==1.||j==2.){
    if(j==2.)p.y=mix(p.y,ape?1.068:1.599,npcFace.z*.97);
    if(npcFace.w>=2.){
      // Individual jawline, temple slope and nose bridge. All face
      // layers use the same deformation so the lids and gems stay attached.
      float cut=fract(npcFace.w),jaw=fract(cut*5.31);
      p.x*=.93+.14*cut+(.19*jaw-.095)*(1.-smoothstep(1.49,1.59,p.y));
      p.y+=smoothstep(1.48,1.73,p.y)*(.023-.046*cut);
      p.z+=(.012*jaw-.006)*smoothstep(.115,.145,p.z);
      if(j==1.&&npcPart.y==3.&&p.y>1.591&&p.y<1.645&&abs(p.x)<.093)
        p.y+=.004*npcPose.w+.003*(jaw-.5);
    }
    float cant=(.029*npcPose.w+.019*npcLife.z)*side;
    p.y-=ape?.9:1.46;
    p.xy=swivel(cant)*p.xy;n.xy=swivel(cant)*n.xy;
    p.xz=swivel(-npcFace.x)*p.xz;
    p.yz=swivel(npcFace.y)*p.yz;
    n.xz=swivel(-npcFace.x)*n.xz;
    n.yz=swivel(npcFace.y)*n.yz;
    p.y+=ape?.9:1.46;
  }
  if(j==3.){
    float f=smoothstep(.15,.55,-p.z);
    p.x+=f*(.084*sin(2.5*t-p.z*3.)+.055*npcPose.x);
    p.y+=f*(.032*sin(t*3.75)+.038*npcPose.y);
  }
  // Release the folds below the belt so a work bow bends the chest, not
  // the entire dress. The long hem follows the advancing shin.
  float bend=npcPose.z;
  if(j==4.){
    bend*=smoothstep(.70,1.19,p.y);
    p.z+=(1.-smoothstep(.11,.87,p.y))*(.165*npcPose.x*clamp(7.*p.x,-1.,1.)+.008*cos(t*3.7));
  }
  p.y-=hip;
  p.yz=swivel(bend)*p.yz;
  n.yz=swivel(bend)*n.yz;
  p.y+=hip;
}
`;
const dyeVertex=`
  // Clothes and pelts vary independently of complexion, including a few
  // faded, sun-bleached mantles. No random calls in the update loop.
  float dye=fract(abs(npcFace.w));
  // The cut of a tunic, bronze and skin stay intact while city dyers
  // exchange indigo, rust and myrtle. Named traders keep their signature.
  if(npcPart.y==1.&&abs(npcFace.w)>=2.&&abs(npcFace.w)<3.){
    if(dye<.33)vColor.rgb=vColor.bgr*vec3(1.,.84,.77);
    else if(dye>.66)vColor.rgb=vColor.rbg*vec3(.86,.95,.79);
  }
  if(npcPart.y==1.&&npcFace.w>=3.)vColor.rgb*=mix(vec3(.82,.88,.79),vec3(1.,1.43,1.26),dye);
  if(npcFace.w>=2.){
    float age=smoothstep(.74,.97,dye);
    if(npcPart.y==3.&&npcPart.x==1.){
      // Grey begins at temples and chin; swept locks catch a little light.
      float edge=smoothstep(.064,.132,abs(position.x));
      vColor.rgb=mix(vColor.rgb,vec3(.265,.225,.2),age*(.57+.40*edge));
      vColor.rgb*=.79+.41*smoothstep(1.564,1.793,position.y);
    }
    if(npcPart.y==0.){
      vColor.rgb*=mix(vec3(.69,.61,.59),vec3(1.14,1.10,1.06),fract(dye*3.13));
      if(npcPart.x==1.)vColor.rgb*=mix(vec3(1.),vec3(1.035,.856,.82),
        smoothstep(.032,.086,abs(position.x))*smoothstep(.05,.088,position.z));
    }
  }

  if (npcPart.y==1.) vColor.rgb*=mix(vec3(.77,.91,1.06),vec3(1.11,.90,.72),dye);
  if (npcPart.y==3.) vColor.rgb*=.72+.57*dye;
`;
const weaveVertex=`
  vPigment=vec3(position.x*1.76+position.z*1.29,position.y*1.57+position.z*.45,npcPart.y);
`;
const weaveFragment=`
  vec3 fiber=texture2D(npcAtlas,vPigment.xy).rgb-.5;
  float grain=0.;
  if(vPigment.z>.5&&vPigment.z<1.5)grain=fiber.r*.57+fiber.b*.34;
  if(vPigment.z>2.5&&vPigment.z<3.5)grain=fiber.g*.72+fiber.b*.27;
  if(vPigment.z>3.5&&vPigment.z<4.5)grain=fiber.r*.22+fiber.b*.38;
  diffuseColor.rgb*=1.+grain;
`;
// One deterministic 128² atlas: warp and weft, combed fibres and broad
// fluctuations in the dye. Mipmaps remove moiré as the rider backs away.
function dyeAtlas(){
  const n=128,bytes=new Uint8Array(n*n*4);
  let seed=9397;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5);
  const yarn=Array.from({length:n},rand);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+n*y)*4,a=x*Math.PI/64,b=y*Math.PI/64;
    bytes[i]=128+29*(x%2?1:-1)+25*(y%2?1:-1)+70*rand();
    bytes[i+1]=128+153*yarn[(x+Math.round(2*Math.sin(b*2+a)))&127]+39*rand();
    bytes[i+2]=128+38*Math.sin(5*a+3*b)+26*Math.cos(9*b-a)+32*Math.sin(13*a+11*b)+27*rand();
    bytes[i+3]=255;
  }
  const t=new T.DataTexture(bytes,n,n);
  t.name='Красильня · лён, ворс, пигмент';
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
  return t;
}
export function residentMaterials(){
  const atlas=dyeAtlas();
  function material(near){
    const C=near?T.MeshStandardMaterial:T.MeshLambertMaterial;
    const m=new C({vertexColors:true,side:T.DoubleSide});
    m.name=near?'Портреты · крашеный лён':'Горожане · силуэты';
    m.customProgramCacheKey=()=>near?'resident-portrait-3':'resident-street-3';
    m.onBeforeCompile=shader=>{
      shader.vertexShader=declarations+shader.vertexShader
        .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
          vec3 residentPosition=position;
          inhabitant(residentPosition,objectNormal);`)
        .replace('#include <begin_vertex>','vec3 transformed = residentPosition;')
        .replace('#include <color_vertex>','#include <color_vertex>\n'+dyeVertex+(near?weaveVertex:''));
      if(near){
        shader.uniforms.npcAtlas={value:atlas};
        shader.vertexShader='varying vec3 vPigment;\n'+shader.vertexShader;
        shader.fragmentShader='varying vec3 vPigment; uniform sampler2D npcAtlas;\n'+shader.fragmentShader
          .replace('#include <color_fragment>','#include <color_fragment>\n'+weaveFragment)
          .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
            roughnessFactor=vPigment.z>4.5?.24:vPigment.z>1.5&&vPigment.z<2.5?.395:.84+grain*.19;`)
          .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
            metalnessFactor=vPigment.z>1.5&&vPigment.z<2.5?.38:.0;`);
      }
    };
    return m;
  }
  const street=material(false),portrait=material(true);
  return {street,portrait,dispose(){street.dispose();portrait.dispose();atlas.dispose();}};
}
export const poseNames=['npcPose','npcLife','npcFace'];
export function rig(g,n){
  for(const name of poseNames)g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(4*n),4).setUsage(T.DynamicDrawUsage));
  return g;
}
