import * as T from 'three';
import {prng,clamp} from './kit.js';
import {conditions} from './navigation.js';
import {mainRig} from './vessels.js';
import {LAND} from '../world.js';

// Visual bathymetry. Actual collision heights are sampled only on the littoral
// belt. Keep the visual shelf continuous with the existing deep-sea floor.
// This is an R8 texture, not a second render target or a second scene pass.
function bathymetry(height,low){
  const w=low?704:1120,h=low?240:384,pixels=new Uint8Array(w*h).fill(255);
  const sx=w/1440,sz=h/500;
  for(const [,cx,cz,rx,rz] of LAND){
    const small=rx<100;
    const edge=small?1.39:1.144;
    const a=Math.max(0,Math.floor(w*.5+(cx-rx*edge)*sx)),b=Math.min(w,Math.ceil(w*.5+(cx+rx*edge)*sx));
    const c=Math.max(0,Math.floor(h*.5+(cz-rz*edge)*sz)),d=Math.min(h,Math.ceil(h*.5+(cz+rz*edge)*sz));
    for(let j=c;j<d;j++){
      const z=(j+.5-h*.5)/sz, dz2=((z-cz)/rz)**2;
      for(let i=a;i<b;i++){
        const x=(i+.5-w*.5)/sx,r2=((x-cx)/rx)**2+dz2;
        if(r2>=edge*edge)continue;
        if(r2<(small?.305:.763)){pixels[j*w+i]=0;continue;}
        const r=Math.sqrt(r2);
        // Attenuate only after the wet shelf. Keep this continuous where
        // landSample itself stops evaluating a continent and returns deep sea.
        const shelf=small?1.09:1.051;
        const f=clamp((r-shelf)/(edge-shelf));
        // Feather the actual bed into open water. Replacing the slope by
        // a fixed depth here would draw a false shallow ring off the reef.
        const bed=-height(x,z);
        const depth=bed+(11-bed)*f*f*(3-2*f);
        pixels[j*w+i]=Math.min(pixels[j*w+i],Math.round(255*clamp((depth+1)/12)));
      }
    }
  }
  const map=new T.DataTexture(pixels,w,h,T.RedFormat);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.name='Hydrography • sandbanks';map.needsUpdate=true;
  return map;
}

// Periodic normal perturbation, foam density and bright capillary ridges.
// Cache the harmonic tables for rows/columns instead of evaluating a trig
// function for each octave at every texel on startup.
function waveTexture(size){
  const rgb=new Uint8Array(size*size*4), rand=prng(731);
  const F=new Float32Array(size*size),S=new Float32Array(size),C=new Float32Array(size);
  const k=Math.PI*2/size;
  for(let j=0;j<25;j++){
    const u=Math.round(Math.cos(j*2.39996)*(2+j*.71)),v=Math.round(Math.sin(j*2.39996)*(2+j*.67));
    const amp=1/(1+j*.14),start=rand()*6.28;
    for(let x=0;x<size;x++){S[x]=Math.sin(k*x*u+start)*amp;C[x]=Math.cos(k*x*u+start)*amp;}
    for(let y=0;y<size;y++){
      const cs=Math.cos(k*y*v),sn=Math.sin(k*y*v);
      for(let x=0;x<size;x++)F[y*size+x]+=S[x]*cs+C[x]*sn;
    }
  }
  const slope=51*size/128;
  for(let i=0;i<size*size;i++) {
    const x=i%size;
    const A=F[i+(x===size-1?1-size:1)],B=F[i+(x===0?size-1:-1)];
    const C=F[(i+size)%F.length],D=F[(i+F.length-size)%F.length];
    rgb[i*4]=clamp(128+slope*(A-B),0,255);
    rgb[i*4+1]=clamp(128+slope*(C-D),0,255);
    rgb[i*4+2]=clamp(127+38*F[i],0,255);
    rgb[i*4+3]=255*Math.exp(-Math.abs(F[i])*1.14);
  }
  const texture=new T.DataTexture(rgb,size,size,T.RGBAFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;
  texture.name='Mare • wave spectrum';texture.needsUpdate=true;
  return texture;
}

// Camera-local grid, world-space waves. Continuous nonuniform spacing keeps the
// hull and shore well sampled, while the shipping horizon uses very few vertices.
function grid(quality) {
  const N=({low:27,medium:44,high:55,ultra:68})[quality]??44;
  const axis=[];
  for(let i=-N;i<=N;i++){
    const v=Math.abs(i)/N;
    axis.push(Math.sign(i)*(38*v+79*v*v*v+1880*Math.pow(v,12)));
  }
  const g=new T.PlaneGeometry(1,1,2*N,2*N).rotateX(-Math.PI*.5);
  const p=g.attributes.position;
  for(let j=0;j<axis.length;j++)for(let i=0;i<axis.length;i++)p.setXYZ(j*axis.length+i,axis[i],0,axis[j]);
  g.deleteAttribute('normal');g.deleteAttribute('uv');
  return g;
}

const vertexShader=/* glsl */`
#include <fog_pars_vertex>
uniform vec4 uClimate, uBoat;
uniform vec2 uDims;
uniform sampler2D uDepth;
varying vec3 vWorld;
varying vec3 vSlope;
varying vec3 vChart;
void main(){
  float t=uClimate.x;
  vec3 p=position;
  p.xz+=cameraPosition.xz;
  vChart.xy=p.xz*vec2(1./1440.,1./500.)+.5;
  float bed=texture2D(uDepth,vChart.xy).r*12.-1.;
  vChart.z=bed;
  float shore=.20+.80*smoothstep(-.1,2.0,bed);
  float near=1.-smoothstep(41.,112.,length(position.xz));
  // Four non-harmonic directions; no unbounded change to the boat's physics.
  vec4 a=vec4(dot(p.xz,vec2(.49,.14)),dot(p.xz,vec2(-.26,.63)),
              dot(p.xz,vec2(-.18,.18)),dot(p.xz,vec2(.077,.116)))
         +t*vec4(-1.52,1.87,1.03,-.795);
  vec4 A=(vec4(.078,.055,.119,.063)+uClimate.y*vec4(.136,.108,.214,.177))*shore;
  A.xy*=near; A.zw*=1.-smoothstep(110.,305.,length(position.xz));
  // Locally attenuate wave clipping on low rafts.
  vec2 rel=p.xz-uBoat.xy;
  vec2 uv=vec2(dot(rel,vec2(uBoat.w,-uBoat.z)),dot(rel,uBoat.zw))/uDims.yx;
  float support=1.-smoothstep(.38,1.27,length(uv));
  float atten=1.-support*(.12+.25*uClimate.y);
  vec4 dx=A*cos(a)*atten;
  p.y=dot(A,sin(a))*atten;
  vSlope=vec3(-dot(dx,vec4(.49,-.26,-.18,.077)),1.,-dot(dx,vec4(.14,.63,.18,.116)));
  vWorld=p;
  vec4 mvPosition=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;

const fragmentShader=/* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform vec4 uClimate; // time, sea state, daylight, signed wake
uniform vec4 uBoat;    // position and unit heading
uniform vec2 uDims;    // hull length and beam
uniform vec3 uSun, uZenith, uHorizon;
uniform vec3 uCanvas, uTrim;
uniform vec4 uRig; // main sail plane, height, width, taper
uniform vec2 uDeck; // deck height, instantaneous bob
uniform sampler2D uMap, uDepth;
uniform float uWaterDetail, uReflect, uFlash, uRain;
varying vec3 vWorld;
varying vec3 vSlope;
varying vec3 vChart;

void main(){
  float t=uClimate.x, squall=uClimate.y, light=uClimate.z;
  vec2 p=vWorld.xz;
  vec3 eye=normalize(cameraPosition-vWorld);
  float dist=length(cameraPosition-vWorld);
  float detail=(1.-smoothstep(34.,185.,dist))*uWaterDetail;
  vec4 broad=texture2D(uMap,p.yx*vec2(.024,.031)+vec2(-.012,.006)*t);
  vec4 fine=texture2D(uMap,p*vec2(.068,.103)+vec2(.026,-.013)*t+.038*broad.rg);
  vec4 flecks=fine;
  #if !MARE_LITE
  if(dist<185.){
    vec2 crossUV=vec2(.76*p.x+.65*p.y,-.65*p.x+.76*p.y);
    flecks=texture2D(uMap,crossUV*vec2(.27,.44)+vec2(.11,-.043)*t+.03*fine.gr);
  }
  #endif
  // Keep the glassy inter-crest hollows and roughen the exposed caps.
  float cap=.69+.47*broad.b+.18*vWorld.y;
  vec2 ripples=((fine.rg-.5)*.56+(broad.gr-.5)*.64+(flecks.rg-.5)*.28)*(.56+.77*squall)*cap;
  #if !MARE_LITE
  // One moving raindrop per jittered cell. A radial normal produces real
  // moving glints and a ring on nearby water, not a screen-aligned overlay.
  if(uRain>.04&&dist<31.){
    vec2 grid=p*2.35;
    vec3 hash=fract(floor(grid).xyx*vec3(.1031,.11369,.13787));
    hash+=dot(hash,hash.yzx+19.19);
    vec3 seed=fract((hash.xyx+hash.yzz)*hash.zyx);
    vec2 delta=fract(grid)-.5-(seed.xy-.5)*.37;
    float radius=length(delta);
    float cycle=fract(seed.z+1.79*t);
    float spread=radius-.28*cycle;
    float wavelet=exp(-418.*spread*spread)*(1.-cycle)*smoothstep(.0,.11,cycle);
    ripples+=delta/max(.035,radius)*wavelet*(1.-smoothstep(10.,31.,dist))*.61*uRain;
  }
  #endif
  vec3 n=normalize(vSlope+vec3(ripples.x,.0,ripples.y)*(.28+.69*detail));
  float viewDot=max(0.,dot(eye,n));
  float fres=pow(max(0.,1.-viewDot),4.);
  float depth=vChart.z+vWorld.y;
  #if !MARE_LITE
  if(vChart.z<10.99)depth=texture2D(uDepth,vChart.xy).r*12.-1.+vWorld.y;
  #endif
  float lagoon=1.-smoothstep(.76,7.92,depth+.56*(broad.b-.5));
  float shoal=1.-smoothstep(.01,2.45,depth);
  float waveNoise=.36*fine.b+.40*broad.b+.24*flecks.b;
  float foamLace=.42*flecks.a+.36*flecks.b+.33*fine.b;
  float fleck=smoothstep(.21,.76,foamLace);
  // Three absorption lengths rather than a single blue-to-white blend.
  // Sheltered shoals tint jade; the sunward face of a crest transmits cyan.
  float shelf=1.-smoothstep(2.51,11.38,depth);
  float radiance=clamp(.36+.72*waveNoise+.34*vWorld.y,0.,1.24);
  vec3 sea=mix(vec3(.006,.028,.123),vec3(.002,.114,.218),radiance);
  sea=mix(sea,vec3(.001,.236,.319),shelf*.88);
  sea=mix(sea,vec3(.002,.457,.396),lagoon);
  sea=mix(sea,vec3(.162,.697,.483),shoal);
  sea*=.62+.54*waveNoise+.19*vWorld.y;
  sea+=shoal*vec3(.111,.212,.133)*fine.a*broad.a;
  sea=mix(sea,vec3(.013,.057,.085),squall*.55);
  sea*=mix(vec3(.063,.153,.327),vec3(1.),light);
  // Environment reflected at the perturbed Fresnel angle. Use the same
  // horizon and zenith as the sky, including weather, lightning and twilight.
  vec3 R=reflect(-eye,n);
  float h=max(.0,R.y);
  vec3 reflected=mix(uHorizon,uZenith,1.-exp2(-h*4.3));
  vec3 sun=normalize(uSun);
  #if !MARE_LITE
  float cloudMask=smoothstep(.39,.92,broad.b*.67+fine.b*.33);
  reflected=mix(reflected,uHorizon,cloudMask*.12);
  #endif
  float align=clamp(dot(R,sun),0.,1.);
  float dusk=(1.-smoothstep(.02,.56,sun.y))*light;
  vec3 halo=mix(vec3(.42,.73,1.)*.37,mix(vec3(1.,.948,.732),vec3(1.,.447,.163),dusk),light);
  reflected*=.31+.46*h+.155*broad.b;
  reflected+=halo*pow(align,16.)*(.04+dusk*.47);
  vec3 sky=mix(sea,reflected,(.047+.73*fres)*(.13+.87*uReflect));
  float rim=clamp(.65-dot(n,sun),0.,1.);
  float tops=smoothstep(-.05,.37,vWorld.y+.163*(fine.b-.47));
  sky+=vec3(.009,.186,.143)*(.27+.89*rim)*(.083+.93*light)*detail*tops;
  sky+=vec3(.006,.027,.02)*tops*light*(1.-squall);
  sky+=vec3(.052,.073,.105)*detail*(.54*fine.a+.31*flecks.a)*broad.b*(.09+.91*light);
  float shear=clamp(dot(n.xz,vec2(.58,-.82))*3.6+.5,.0,1.);
  sky*=1.+(shear-.5)*(.08+.27*detail);
  sky*=1.-squall*.30;
  // Broad lobe, fine glints and a very short moonlit reflection.
  float sparkle=pow(align,226.)*1.83+pow(align,30.)*.116;
  #if !MARE_LITE
  if(uReflect>.59) sparkle+=pow(align,710.)*1.45*flecks.b;
  // The moon throws a narrower ribbon than the warm, low solar path.
  float silverPath=pow(align,84.)*(1.-light)*(.21+.83*flecks.b);
  sparkle+=silverPath+smoothstep(.88,.996,align)*dusk*(.17+.28*waveNoise);
  #endif
  sky+=halo*sparkle*(1.-squall*.94)*uReflect;
  #if !MARE_LITE
  if(uReflect>.55&&light<.29&&squall<.48&&R.y>.0){
    // Use the sky's stereographic star chart. Keep small stars diffuse on
    // rough water so they wink on crests rather than aliasing into pixels.
    vec2 chart=R.xz/(1.+R.y)*176.;
    vec3 cell=fract(floor(chart).xyx*vec3(.1031,.11369,.13787));
    cell+=dot(cell,cell.yzx+19.19);
    float magnitude=fract((cell.x+cell.y)*cell.z);
    vec2 delta=fract(chart)-.5;
    float sparkleStar=smoothstep(.958,1.,magnitude)*exp(-dot(delta,delta)*13.);
    sky+=vec3(.087,.132,.206)*sparkleStar*uReflect*(1.-smoothstep(.0,.29,light))
      *(1.-smoothstep(.0,.48,squall))*smoothstep(.0,.18,R.y)*detail;
  }

  #endif

  // Shore break travels in depth space. A scattering threshold prevents the
  // uniform white trim look of a single unbroken ring around each island.
  float foam=0.;
  if(shoal>.0){
    float rolling=sin(depth*10.4+t*2.29+broad.b*4.9);
    float crest=1.-smoothstep(.017,.52,abs(depth-.155+.39*(waveNoise-.47)));
    foam=crest*(.15+.34*fine.b+.65*fleck)
      +smoothstep(.43,1.,rolling)*shoal*(.14+.59*fine.a);
  }
  foam+=smoothstep(.635,.97,waveNoise)*squall*detail;
  #if !MARE_LITE
  // Small patches of foam only where a crest rolls into a trough.
  float seam=smoothstep(.63,.94,foamLace+.069*waveNoise);
  float edge=smoothstep(.56,.91,fine.a*.64+broad.a*.73);
  foam+=shoal*seam*edge*.49;
  foam+=squall*seam*tops*(.28+edge)*smoothstep(.21,.76,broad.b);
  #endif
  float breaking=smoothstep(.12,.58,vWorld.y+waveNoise*.19);
  foam+=breaking*fleck*(.04+squall*.62)*detail;
  // Signed local coordinates preserve the wake while backing out of a berth.
  vec2 offset=p-uBoat.xy;
  float wake=abs(uClimate.w);
  if(dot(offset,offset)<2809.) {
    float x=abs(dot(offset,vec2(uBoat.w,-uBoat.z)));
    float z=-dot(offset,uBoat.zw);
    float hull=length(vec2(x/uDims.y,z/uDims.x));
    sky*=.47+.53*smoothstep(.395,.99,hull+.07*(waveNoise-.5));
    // A soft projected reflection of the active hull and main sail.
    // Transform the reflection ray into the vessel's local XZ once. Masks
    // are intentionally rough: the true silhouette is broken by short chop.
    #if !MARE_LITE
    if(uReflect>.32 && dot(offset,offset)<1156. && R.y>.015){
      vec2 axis=vec2(uBoat.w,-uBoat.z);
      vec2 origin=vec2(dot(offset,axis),-z);
      vec2 ray=vec2(dot(R.xz,axis),dot(R.xz,uBoat.zw));
      float dy=uDeck.y-vWorld.y;
      vec2 hullHit=origin+ray*max(.0,(dy+uDeck.x*.74)/R.y);
      float body=1.-smoothstep(.413,.548,length(hullHit/uDims.yx));
      float power=uReflect*detail*(.93-.54*squall);
      float cut=smoothstep(.015,.083,R.y);
      vec3 timber=mix(vec3(.016,.006,.003),vec3(.113,.041,.013),light);
      sky=mix(sky,timber,body*power*.78*cut);
      if(abs(ray.y)>.054){
        float tHit=(uRig.x-origin.y)/ray.y;
        float v=(R.y*tHit-dy-uDeck.x-.294*uRig.y)/(.578*uRig.y);
        float edge=uRig.z*(1.-uRig.w*v);
        float stripe=abs(origin.x+ray.x*tHit)/max(.01,edge);
        float canvas=(1.-smoothstep(.287,.61,stripe))*smoothstep(-.18,.18,v)*(1.-smoothstep(.81,1.16,v));
        vec3 tint=mix(uCanvas,uTrim,smoothstep(.356,.433,stripe));
        sky=mix(sky,tint*(.029+.339*light),power*cut*canvas*(.33+.36*fres)*smoothstep(.0,1.3,tHit)*(1.-body)*(.61+.55*waveNoise));
      }
      vec2 lanternHit=origin+ray*max(0.,(dy+uDeck.x+.77)/R.y);
      vec2 delta=vec2(abs(lanternHit.x)-.437*uDims.y,lanternHit.y+.296*uDims.x)*vec2(1.,.55);
      sky+=vec3(.71,.225,.053)*exp(-12.2*dot(delta,delta))*power*cut*(1.-light)*step(.4,uDeck.x);
    }
    #endif
    float lapping=1.-smoothstep(.013,.072,abs(hull-.455+.067*(waveNoise-.5)));
    foam+=lapping*(.19+.57*squall+.41*wake)*fleck;
    if(wake>.005){
      z=z*sign(uClimate.w)+uDims.x*.40;
      float trail=max(0.,z-uDims.x*.65);
      float len=mix(4.,39.,wake);
      float radius=uDims.y*mix(.14,.49,smoothstep(-.2,uDims.x*.31,z))+.203*trail;
      float fade=(1.-smoothstep(0.,len,trail))*smoothstep(-.5,uDims.x*.24,z);
      float arc=x-radius+(.74+.12*trail)*(waveNoise-.5)+.086*sin(z*1.83-t*4.2);
      float bow=1.-smoothstep(.042,.29+.053*trail,abs(arc));
      float wash=(1.-smoothstep(.05,radius+.18,x))*smoothstep(0.,uDims.x*.2,trail);
      float breaker=bow*(.19+fine.a*.34+.33*waveNoise+.39*fleck);
      #if MARE_LITE
      float ridges=0.;
      #else
      float bowWave=.5+.5*cos(arc*6.-t*1.56-.55*trail);
      float ridges=bowWave*bowWave*(1.-smoothstep(.0,.32*trail+.38,abs(arc)))*.21;
      // Kelvin wakes have a fine outer wakelet as well as disturbed water
      // astern. The signed trail follows reverse manoeuvres without particles.
      float wakelet=1.-smoothstep(.03,.24+.023*trail,abs(arc-.31-.095*trail));
      ridges+=wakelet*fleck*.48*smoothstep(.2,2.4,trail);
      #endif
      foam+=wake*fade*(breaker+ridges+wash*(.088+.38*broad.a+fine.a*.19+.35*fleck))*(.51+fleck*.69);
    }
  }
  vec3 white=mix(vec3(.037,.095,.173),vec3(.82,.99,.906),light)*(1.-squall*.26);
  vec3 col=mix(sky,white,clamp(foam*(.8+fine.a*.18),0.,.98));
  col+=uFlash*(vec3(.07,.106,.165)+.38*reflected);
  // Let the real underlying shore mesh show through at oblique angles.
  float alpha=1.;
  #if !MARE_LITE
  float clearWater=1.-smoothstep(.32,4.92,depth);
  alpha-=clearWater*(.173+.54*viewDot)*(1.-clamp(foam,0.,1.))*(1.-smoothstep(38.,102.,dist))*(1.-.49*squall);
  #endif
  if(cameraPosition.y<-.12){
    // Snell's window on the underside of the actual wave surface. Outside
    // the critical angle it darkens instead of showing the sky upside down.
    float cosine=clamp(dot(-eye,n),0.,1.);
    float windowMask=smoothstep(.61,.74,cosine);
    vec3 shaft=normalize(vec3(sun.x*.68,.95,sun.z*.68));
    float glow=pow(max(0.,dot(-eye,shaft)),41.);
    vec3 ceiling=mix(vec3(.008,.113,.148),vec3(.108,.648,.553),windowMask);
    ceiling*=.67+.55*waveNoise;
    ceiling+=vec3(.73,.995,.82)*glow*(.71+.29*fine.b);
    col=ceiling*mix(.093,.95,light)*(1.-.57*squall);
    alpha=1.;
  }
  gl_FragColor=vec4(col,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
// Keep the captain's feet directly on the deck; never feed bobbing into
// authoritative physics, save positions or the camera integrator.
function waterline(x,z,time,squall) {
  const a=Math.sin(x*.49+z*.14-time*1.52);
  const b=Math.sin(z*.63-x*.26+time*1.87);
  const c=Math.sin(z*.18-x*.18+time*1.03);
  const d=Math.sin(x*.077+z*.116-time*.795);
  return .078*a+.055*b+.119*c+.063*d+squall*(.136*a+.108*b+.214*c+.177*d);
}

function bowSpray(n) {
  const v=new Float32Array(n*3);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(v,3).setUsage(T.DynamicDrawUsage));
  const mask=new Uint8Array(8*8*4);
  for(let i=0;i<64;i++){
    const d=Math.hypot((i%8)-3.5,Math.floor(i/8)-3.5);
    mask[i*4]=mask[i*4+1]=mask[i*4+2]=255;mask[i*4+3]=255*clamp(3.83-d);
  }
  const dot=new T.DataTexture(mask,8,8,T.RGBAFormat);
  dot.magFilter=T.LinearFilter;dot.needsUpdate=true;
  const mat=new T.PointsMaterial({map:dot,color:0xe1f6ef,size:.072,opacity:.76,transparent:true,depthWrite:false});
  const m=new T.Points(geometry,mat);
  m.frustumCulled=false; m.name='Spindrift';
  function update(time,state,boat,h,amount,day){
    m.visible=amount>.055 && geometry.drawRange.count>0;
    if(!m.visible)return;
    const phase=time*1.68;
    const emitted=Math.min(n,geometry.drawRange.count);
    for(let i=0;i<emitted;i++){
      const side=i%2?1:-1,t=(phase+i*.6180339887)%1;
      const spread=.56+.132*Math.cos(i*13.85);
      v[3*i]=side*(spread*h.beam+amount*t*1.05);
      v[3*i+1]=Math.sin(Math.PI*t)*(.31+.55*amount)*(.67+.31*Math.cos(i*1.056))-.032;
      v[3*i+2]=Math.sign(state.speed)*(.39*h.length-.31*Math.sin(i*.62)-(2.4+amount*1.32)*t);
    }
    geometry.attributes.position.needsUpdate=true;
    mat.color.setRGB(.86*day+.073,.98*day+.07,day+.08);
    mat.opacity=Math.min(.85,amount*1.13);
    m.position.copy(boat.position); m.rotation.y=state.yaw;
  }
  return {mesh:m,update};
}

function level(value,fallback){
  if(typeof value==='number'&&Number.isFinite(value))return clamp(value);
  if(value===false)return 0;
  if(value===true)return 1;
  return ({off:0,low:.36,medium:.62,high:.84,ultra:1})[value]??fallback;
}

export function createOcean(height,quality) {
  const uniforms=T.UniformsUtils.clone(T.UniformsLib.fog);
  const low=quality==='low',fidelity=level(quality,.62);
  const climate=new T.Vector4(0,0,1,0),nav=new T.Vector4(0,0,0,1),dims=new T.Vector2(6.4,2.18),sun=new T.Vector3(-.6,.64,-.42);
  uniforms.uClimate={value:climate}; uniforms.uBoat={value:nav}; uniforms.uDims={value:dims};
  uniforms.uRig={value:new T.Vector4()};uniforms.uDeck={value:new T.Vector2()};
  uniforms.uCanvas={value:new T.Color()};uniforms.uTrim={value:new T.Color()};
  uniforms.uWaterDetail={value:fidelity};uniforms.uSun={value:sun}; uniforms.uMap={value:waveTexture(low?64:128)};
  uniforms.uDepth={value:bathymetry(height,low)};
  uniforms.uReflect={value:fidelity};uniforms.uFlash={value:0};uniforms.uRain={value:0};
  uniforms.uZenith={value:new T.Color('#1a7da6')};uniforms.uHorizon={value:new T.Color('#bbdeee')};
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,defines:{MARE_LITE:Number(low)},fog:true,side:T.DoubleSide,transparent:!low,forceSinglePass:true});
  const m=new T.Mesh(grid(quality),mat);
  m.name='Mare • shelf and open sea';
  m.frustumCulled=false; m.renderOrder=low?8:-10;
  let atmos=null,probe=0,first=true,meshTier=quality,lastHull;
  m.onBeforeRender=(renderer,scene)=>{
    if(!atmos&&probe++%50===0){
      const group=scene.children.find(el=>el.name==='Mare incognitum • atmosphere');
      atmos=group?.children?.find(ch=>ch.material?.uniforms?.uZenith)?.material?.uniforms;
      if(!atmos)scene.traverse(o=>{
        const u=o!==m&&o.material?.uniforms;
        if(u?.uZenith&&u?.uHorizon&&u?.uClimate&&u?.uSun)atmos=u;
      });
    }
    const zenith=uniforms.uZenith.value,horizon=uniforms.uHorizon.value;
    if(atmos?.uHorizon && atmos?.uZenith){
      zenith.copy(atmos.uZenith.value);horizon.copy(atmos.uHorizon.value);
      uniforms.uFlash.value=atmos.uClimate?.value?.z||0;
      uniforms.uRain.value=atmos.uLiving?.value?.w??0;
      const sol=atmos.uSun?.value;
      if(sol?.isVector3)sun.copy(sol).multiplyScalar(sol.y<-.058?-1:1);
    }else{
      if(scene.fog?.color)horizon.copy(scene.fog.color);
      zenith.setRGB(.009+.014*climate.z,.016+.16*climate.z,.05+.34*climate.z);
    }
  };
  const n=low?36:116,spray=bowSpray(n);
  function setDetail(v,reflect,particles){
    const q=level(v,fidelity);
    const tier=q<.43?'low':q<.74?'medium':q<.95?'high':'ultra';
    if(tier!==meshTier){
      m.geometry.dispose();m.geometry=grid(tier);
      const lite=tier==='low';
      if(mat.defines.MARE_LITE!==Number(lite)){
        mat.defines.MARE_LITE=Number(lite);
        mat.transparent=!lite;m.renderOrder=lite?8:-10;
        mat.needsUpdate=true;
      }
      meshTier=tier;
    }
    uniforms.uWaterDetail.value=Math.max(.12,q);
    uniforms.uReflect.value=level(reflect,fidelity);
    spray.mesh.geometry.setDrawRange(0,Math.round(n*level(particles,fidelity)));
  }
  setDetail();
  function update(dt,time,state,boat,h) {
    const {x,z,yaw}=state;
    const squall=conditions(state.climate??state.weather)[0];
    const amount=state.aboard?clamp((state.speed||0)/h.speed,-1,1):0;
    const k=first?1:1-Math.exp(-dt*1.7);
    first=false;
    climate.x=time;
    climate.y+=(squall-climate.y)*k;
    climate.z=state.daylight??1;
    climate.w+=(amount-climate.w)*(1-Math.exp(-dt*3.4));
    nav.set(x,z,Math.sin(yaw),Math.cos(yaw));
    dims.set(h.length,h.beam);
    if(lastHull!==h.id){
      const [station,H,W,lateen]=mainRig(h.id);
      uniforms.uRig.value.set(station*h.length,H,W,lateen?.97:.095);
      uniforms.uCanvas.value.setHex(h.cloth);uniforms.uTrim.value.setHex(h.hue);
      lastHull=h.id;
    }
    if(state.sunDirection?.isVector3)sun.copy(state.sunDirection);
    const y=waterline(x,z,time,climate.y);
    // A long hull bridges short chop; a two-seat skiff feels more of it.
    // These are purely deck angles: no stochastic steering or lost cargo.
    const shortHull=clamp((12-h.length)/8,0,1);
    const tilt=(.019+(.028+.027*shortHull)*climate.y)*(state.reduceMotion?.26:1);
    boat.position.set(x,y*(.81-.13*climate.y),z);
    boat.rotation.set(Math.sin(1.71*time+.4)*tilt,yaw,Math.sin(1.173*time)*tilt*1.38,'YXZ');
    uniforms.uDeck.value.set(h.deckY,boat.position.y);
    spray.update(time,state,boat,h,Math.abs(amount),climate.z);
  }
  function dispose(){
    uniforms.uDepth.value?.dispose();uniforms.uMap.value?.dispose();
    spray.mesh.material.map?.dispose();
    uniforms.uDepth.value=null;uniforms.uMap.value=null;
    spray.mesh.material.map=null;atmos=null;
  }
  return {mesh:m,spray:spray.mesh,update,setDetail,dispose};
}
