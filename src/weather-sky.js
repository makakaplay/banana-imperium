import * as T from 'three';

/**
 * One periodic field for the entire atmosphere. R: eroded, billowy cloud
 * envelope. G: independent turbulence. BA: horizontal gradients of R.
 * Prebaking makes the lighting on a small cloud bank a pair of texture
 * lookups per slice, rather than a nested ray-march to the light.
 */
const size=256;
let atlasBytes;
function bakeField() {
  let seed=73408;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const mask=size-1, n=size*size;
  const envelope=new Float32Array(n), eddies=new Float32Array(n);
  const clip=x=>Math.min(1,Math.max(0,x));
  const s=x=>x*x*(3-2*x);
  function fbm(a, period, gain) {
    // Integer skew on alternate octaves avoids a square grid, even at seams.
    let skew=0;
    for(let stride=period, w=gain;stride<=128;stride*=2,w*=.55){
      const lat=new Float32Array(stride*stride);
      for(let i=0;i<lat.length;i++)lat[i]=random()-.5;
      const f=stride/size;
      for(let y=0;y<size;y++) {
        const v=f*y, iy=v|0, fy=s(v-iy), j=iy*stride, k=((iy+1)%stride)*stride;
        for(let x=0;x<size;x++) {
          const u=f*((x+y*skew)&mask), ix=u|0, fx=s(u-ix), r=(ix+1)%stride;
          const a0=lat[j+ix]+(lat[j+r]-lat[j+ix])*fx, a1=lat[k+ix]+(lat[k+r]-lat[k+ix])*fx;
          a[x+y*size]+=w*(a0+(a1-a0)*fy);
        }
      }
      skew=skew?0:1;
    }
  }
  fbm(envelope,4,.43);
  fbm(eddies,8,.50);
  // Overlapping seed discs provide rolling tops rather than cotton balls.
  // Toroidal stamping is O(texels) and all channels share the same mip chain.
  for(const period of [8,16,32]){
    const puffs=new Float32Array(n), d=size/period;
    for(let y=0;y<period;y++)for(let x=0;x<period;x++){
      const cx=d*(x+random()), cy=d*(y+random()), r=d*(.49+.43*random());
      const a=1/(r*r), intensity=.67+random()*.33;
      for(let j=Math.floor(cy-r);j<=cy+r;j++)for(let i=Math.floor(cx-r);i<=cx+r;i++){
        const t=1-a*((j-cy)*(j-cy)+(i-cx)*(i-cx));
        const at=(i&mask)+(j&mask)*size;
        if(t>0)puffs[at]=Math.max(puffs[at],t*intensity);
      }
    }
    const gain=1.8/period;
    for(let i=0;i<n;i++)envelope[i]+=gain*(puffs[i]-.42);
  }
  const bytes=new Uint8Array(4*n);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=y*size+x;
    const dx=envelope[y*size+((x+1)&mask)]-envelope[y*size+((x-1)&mask)];
    const dz=envelope[(i+size)&(n-1)]-envelope[(i-size)&(n-1)];
    bytes[4*i]=Math.round(255*clip(.5+envelope[i]));
    bytes[4*i+1]=Math.round(255*clip(.5+eddies[i]));
    bytes[4*i+2]=Math.round(255*clip(.5-dx*5.9));
    bytes[4*i+3]=Math.round(255*clip(.5-dz*5.9));
  }
  return bytes;
}

function cloudAtlas(){
  // Re-entering from the menu reuses 256 KiB of immutable CPU bytes; every
  // scene still owns and disposes its own GPU texture.
  atlasBytes??=bakeField();
  const map=new T.DataTexture(atlasBytes,size,size);
  map.name='Nubes • billows, turbulence, slope';
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const vertexShader=/* glsl */`
  varying vec3 vRay;
  void main(){
    // Infinite panorama, reconstructed from the real projection (including
    // asymmetric camera offsets). A single front-facing triangle cannot cross
    // the eye plane like the old clip-space cube did near island horizons.
    vec2 p=(position.xy+projectionMatrix[2].xy)/
           vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    vRay=vec3(p,-1.)*mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
  }
`;

const fragmentShader=/* glsl */`
  varying vec3 vRay;
  uniform vec3 uZenith, uHorizon, uSun, uTime;
  uniform vec4 uClimate, uWeather, uLiving;
  uniform vec2 uStrike;
  uniform sampler2D uClouds;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }

  // A stereographic chart of the upper hemisphere. Cell jitter prevents rows
  // of stars; pixel footprint keeps the faintest ones from aliasing on mobile.
  vec3 stars(vec2 p,float width){
    vec2 id=floor(p);
    float v=hash(id);
    vec2 off=vec2(hash(id+29.),hash(id-14.))-.5;
    vec2 r=fract(p)-.5-.55*off;
    float size=mix(.02,.105,smoothstep(.94,1.,v));
    float sigma=max(size,.39*width);
    float point=exp(-dot(r,r)/(sigma*sigma));
    float wink=.86+.14*sin(1.45*uTime.x+231.*off.x);
    vec3 tint=mix(vec3(.59,.77,1.),vec3(1.,.86,.68),off.y+.5);
    return tint*(point*wink*smoothstep(.915,.998,v)*size*size/(sigma*sigma));
  }

  vec3 nightSky(vec3 sky,vec3 d,float px){
    vec3 axis=-uSun;
    float align=max(0.,dot(d,axis));
    vec3 moonlight=vec3(.47,.722,1.);
    vec3 glow=moonlight*(.049*pow(align,18.)+.105*pow(align,148.)+.17*pow(align,760.));
    if(align<.998)return sky+glow;
    // The local tangent basis follows the moon rather than the view; maria
    // therefore stay put when the camera rolls or the player moves ashore.
    vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
    vec3 up=cross(right,axis);
    vec2 q=vec2(dot(right,d),dot(up,d))/.041;
    float r=length(q);
    float disc=1.-smoothstep(1.-px*16.,1.+px*16.,r);
    vec2 tex=q*.175+vec2(.73,.235);
    vec4 maria=textureLod(uClouds,tex,0.);
    float basalt=smoothstep(.40,.64,.65*maria.r+.35*maria.g);
    float detail=textureLod(uClouds,tex*3.65,0.).g;
    vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
    float phase=smoothstep(-.079,.079,dot(n,vec3(-.69,.16,.71)));
    vec3 face=mix(vec3(.012,.024,.052),vec3(.76,.863,1.)*(.948-.65*basalt+.246*detail),phase);
    // Occlude the star field with the whole disc, not a second additive halo.
    return mix(sky+glow,face,disc);
  }

  // Brief, localised fork and diffuse sheet lightning. The direction is fixed
  // for the whole pulse. No per-pixel animation on ordinary weather frames.
  vec3 lightning(vec3 d,float px){
    vec2 across=vec2(-uStrike.y,uStrike.x);
    vec2 delta=vec2(dot(across,d.xz),d.y-.215);
    float alignment=dot(d.xz,uStrike);
    float scatter=exp(-dot(delta,delta)*6.)*smoothstep(.0,.93,alignment)*smoothstep(-.013,.125,d.y);
    float fork=0.;
    if(alignment>.80&&d.y>.0&&d.y<.37&&abs(delta.x)<.24){
      float y=d.y*46.;
      vec2 rnd=vec2(floor(y),uStrike.x*71.);
      float offset=mix(hash(rnd),hash(rnd+vec2(1.,0.)),fract(y))-.5;
      float trunk=.115*d.y+.025*sin(y*.57)+.029*offset+.003*sin(y*5.2);
      float x=abs(delta.x-trunk);
      float width=max(.0009,px);
      fork=(1.-smoothstep(0.,width*1.35,x))*.83+exp(-x*79.)*.34;
      float twig=abs(delta.x-trunk-(.20-d.y)*.87-.008*sin(y*1.69));
      fork+=.57*(1.-smoothstep(0.,width,twig))*smoothstep(.064,.191,d.y)*step(d.y,.20);
      fork*=smoothstep(.005,.092,d.y)*(1.-smoothstep(.2,.37,d.y));
    }
    return vec3(.51,.685,1.)*(.128+scatter*.86+fork*1.95)*uClimate.z;
  }

  // Three spectral lobes centred on the anti-solar direction. The horizon
  // clips the lower circle, so the same arc remains in world space as the
  // camera turns. At low sun there is also a faint, reversed secondary bow.
  vec3 rainArc(vec3 d){
    float align=dot(d,-uSun);
    float radius=(.743-align)*38.;
    float strength=exp(-radius*radius*1.72);
    vec3 band=vec3(radius-.38,radius+.035,radius+.43);
    vec3 tint=exp(-band*band*5.3);
    vec3 faint=vec3(radius-3.85,radius-4.1,radius-4.43);
    float edge=smoothstep(.001,.074,d.y);
    return edge*(tint*.38+exp(-faint*faint*4.2)*.077+vec3(strength*.046));
  }

  vec3 shootingStar(vec3 d,float px){
    // A tangent frame changes only while the trail is fully dark.
    float epoch=floor(uTime.x/31.);
    float a=epoch*2.399963;
    vec3 centre=vec3(sin(a)*.8,.6,cos(a)*.8);
    vec3 sideways=vec3(cos(a),0.,-sin(a));
    vec3 vertical=cross(centre,sideways);
    float age=fract(uTime.x/31.)*31.;
    vec2 delta=vec2(dot(d,sideways),dot(d,vertical));
    float off=abs(delta.y+.38*delta.x);
    float trail=(age-.72)*.68-delta.x;
    float width=max(.00118,.84*px);
    float beam=(1.-smoothstep(.0,width,off))*smoothstep(-.004,.003,trail)*exp(-max(0.,trail)*14.);
    float glow=exp(-length(vec2(off,trail))*.62/width);
    return vec3(.71,.875,1.)*(beam*.57+glow*.92)*step(.69,dot(d,centre));
  }

  vec3 radiance(vec3 d,float px){
    // No clouds, discs or stars below the geometric horizon. This matters in
    // the ship camera: the translucent ocean still needs a backdrop.
    float h=d.y;
    if(h<=-.013)return uHorizon+vec3(.51,.685,1.)*.128*uClimate.z;
    h=max(h,0.);
    float day=uTime.z, cover=uClimate.x, mist=uClimate.y, dusk=uClimate.w;
    float wet=uWeather.y, squall=uWeather.z;
    float alignment=dot(d,uSun), sunCos=clamp(alignment,0.,1.);
    float clearAir=1.-mist*.965;
    float above=smoothstep(-.013,.028,d.y);
    float skyFade=smoothstep(.008,.113,h)*clearAir;
    float evening=smoothstep(-.19,.015,uSun.y)*(1.-smoothstep(.015,.39,uSun.y));
    float dawn=step(.0,uSun.x*.61-uSun.z*.7924);
    vec3 lastLight=mix(vec3(1.,.246,.049),vec3(1.,.482,.294),dawn);
    vec3 sunTint=mix(vec3(1.,.953,.773),lastLight,dusk);

    // Low-angle haze, anti-solar twilight belt, and the forward-scattering
    // aureole. Matching the sea's horizon and zenith is important in fog.
    float falloff=5.+day*(1.-cover)*7.52;
    vec3 c=mix(uHorizon,uZenith,1.-exp2(-h*falloff));
    float viewSun=pow(sunCos,5.);
    float thin=1.-smoothstep(.26,1.,cover)*.94;
    c+=vec3(.005,.041,.046)*day*h*(1.-h)*thin;
    if(mist>.975)return c;
    float band=1.-smoothstep(.0,.33,abs(h-.166));
    c=mix(c,mix(vec3(.363,.068,.168),vec3(.313,.156,.357),dawn),
       .69*skyFade*dusk*band*(1.-viewSun)*thin);
    float aureole=exp(-abs(h-.077)*7.3);
    c+=vec3(1.,.56,.16)*viewSun*dusk*thin*aureole*.33;
    c+=sunTint*exp(-abs(d.y)*5.6)*evening*above*thin*(.063+.91*viewSun);
    float halo=.069*viewSun+.211*pow(sunCos,53.)+.592*pow(sunCos,537.);
    float solarDisc=1.-smoothstep(.026-px*.72,.026+px*.72,length(d-uSun));
    float beam=smoothstep(-.135,.018,uSun.y)*(1.-cover*.77)*clearAir*above;
    c+=(halo*sunTint+vec3(1.,.87,.56)*3.25*solarDisc)*beam;
    if(day<.984 && h>.0){
      vec2 p=d.xz/(1.+h);
      vec3 st=stars(p*176.,px*176./(1.+h));
      float ribbon=dot(d,vec3(.601,.357,-.714));
      vec2 gal=textureLod(uClouds,p*1.64,0.).rg;
      float milk=exp(-ribbon*ribbon*39.)*gal.r*gal.g;
      st+=vec3(.053,.081,.148)*milk;
      if(uLiving.y>.0)st+=shootingStar(d,px)*uLiving.y;
      c=mix(c,nightSky(c+st*thin,d,px),skyFade*(1.-day));
    }

    // High cirrus recede above the nearer weather bank. Wind and the slight
    // camera offset differ by height, so looking up does not expose a static
    // skybox. No discontinuous azimuth, UV seam, or singularity at the zenith.
    vec2 wind=vec2(-1.,.36)*uTime.y;
    vec2 viewer=cameraPosition.xz*.000075;
    #if SKY_SINGLE_SHEET
    // Low preset: the packed world-space gradients light one finite sheet.
    // Avoid a dynamic loop, additional projection and trilinear texture
    // fetches without changing astronomical direction or the cloud field.
    vec2 uv=d.xz*(.139*inversesqrt(h*h+.017))+viewer+wind;
    vec4 mass=texture2D(uClouds,uv);
    vec4 detail=texture2D(uClouds,uv*3.46+.039*mass.gr-wind*.72+.0175);
    float body=.737*mass.r+.166*detail.r+.097*detail.g-(.692-cover*.478);
    float density=smoothstep(-.075,.068,body);
    vec3 n=vec3(mass.b-.5,.17,mass.a-.5);
    float key=clamp(.565+dot(uSun,n)*.51-.69*body+.11*(detail.g-.5),0.,1.);
    vec3 shade=mix(vec3(.006,.015,.037),vec3(.111,.209,.333),day);
    vec3 silver=mix(vec3(.041,.077,.136),vec3(1.,.992,.98),day);
    float back=smoothstep(.15,1.,viewSun);
    vec3 cloud=mix(shade,silver,key);
    cloud=mix(cloud,lastLight*(.63+.62*key),dusk*(.39+.55*back));
    cloud+=sunTint*(1.-smoothstep(-.012,.094,body))*.21*back*thin;
    cloud*=1.-(1.-thin)*.817;
    float alpha=density*skyFade*(.49+.46*smoothstep(.018,.19,h));
    c=mix(c,cloud,alpha);
    c+=beam*sunTint*solarDisc*thin*alpha*1.35;
    #else
    vec2 high=d.xz/(h+.125)*vec2(.101,.409)+viewer*.31+wind*.41;
    vec2 wisp=texture2D(uClouds,high).rg;
    float veil=smoothstep(.488,.789,.73*wisp.g+.27*wisp.r);
    vec3 pearl=mix(vec3(.052,.085,.145),vec3(.93,.985,1.02),day);
    pearl=mix(pearl,vec3(1.08,.525,.275),dusk*(.33+.67*viewSun)*thin);
    c=mix(c,pearl,skyFade*thin*veil*.29);

    // Small pseudo-volume: sample the weather field across a finite layer
    // with an irregular, flatter base and scalloped tops. Use the horizontal
    // gradient and eroded detail to light each lobe, then accumulate front to
    // back. The grazing projection bends away from the horizon before aliasing.
    vec2 plane=d.xz*(.139*inversesqrt(h*h+.017));
    vec2 uv=plane+viewer+wind;
    uv+=(wisp-.5)*.032;
    float cutoff=.717-cover*.496;
    float skyShadow=1.-smoothstep(.015,.187,h);
    vec3 litDir=uSun.y<-.058?-uSun:uSun;
    float back=pow(max(0.,dot(d,litDir)),9.);
    float shadowing=smoothstep(.33,1.,cover);
    vec3 shade=mix(vec3(.006,.015,.037),vec3(.117,.211,.342),day);
    vec3 silver=mix(vec3(.040,.075,.123),vec3(1.036,1.022,.991),day);
    shade=mix(shade,vec3(.035,.073,.116)*(.26+.79*day),shadowing);
    silver=mix(silver,vec3(.163,.221,.294)*(.26+.75*day),shadowing);
    shade=mix(shade,vec3(.145,.055,.116),dusk*thin*(.62+.23*viewSun));
    silver=mix(silver,lastLight*1.35,dusk*thin*(.48+.49*viewSun));
    float count=uWeather.w;
    float alpha=0.;
    vec3 bank=vec3(0.);
    for(int i=0;i<6;i++){
      if(float(i)>=count)break;
      float z=(float(i)+.5)/count;
      vec2 p=uv+plane*(z-.5)*(.221+.032*uWeather.x);
      vec4 mass=texture2D(uClouds,p);
      vec4 detail=texture2D(uClouds,p*3.46+.039*mass.gr-wind*.72+z*.035);
      float shape=.737*mass.r+.166*detail.r+.097*detail.g;
      float body=shape-cutoff-.124*z*z*z;
      float density=smoothstep(-.065,.068,body);
      float layer=(1.-alpha)*density*min(.985,3.8/count);
      vec2 grad=(mass.ba-.5)*2.65+(detail.ba-.5)*1.02;
      vec3 normal=normalize(vec3(grad.x,z*1.26-.54,grad.y));
      float key=.5+.5*dot(litDir,normal);
      float scatter=1.-smoothstep(-.037,.196,body);
      float diffuse=.043+.52*key+.23*scatter+.101*detail.g+.113*z;
      vec3 local=mix(shade,silver,clamp(diffuse,0.,1.));
      local+=sunTint*(.094+.67*day)*back*scatter*thin;
      local+=vec3(.035,.078,.164)*scatter*max(.0,1.-day-dusk)*back;
      bank+=layer*local;
      alpha+=layer;
    }
    float visibility=skyFade*(1.-.55*skyShadow)*(.94+.058*cover);
    c=c*(1.-alpha*visibility)+bank*visibility;
    // The solar disc is still visible through thinner sunlit veils.
    c+=beam*sunTint*solarDisc*thin*alpha*visibility*1.35;
    // A soft rim on thin lit edges. No additional noise lookup or ray march.
    c+=sunTint*back*thin*day*alpha*(1.-alpha)*1.13*visibility;
    // Rain shafts below dark banks; waterline blends into the fog colour.
    float showers=smoothstep(.42,.695,wisp.r);
    c=mix(c,uHorizon,wet*.46*showers*(1.-smoothstep(.02,.31,h)));
    #endif
    c*=1.-squall*.337*skyFade;
    if(uLiving.x>.006)c+=rainArc(d)*(uLiving.x*clearAir*day);
    if(uClimate.z>.001)c+=lightning(d,px);
    return c;
  }

  void main(){
    vec3 d=normalize(vRay);
    float px=max(length(dFdx(d)),length(dFdy(d)));
    gl_FragColor=vec4(max(radiance(d,px),vec3(0.)),1.);
    #include <tonemapping_fragment>
    #ifdef TONE_MAPPING
      // In the direct-to-canvas path Three applies mesh fog *after* ACES.
      // Let distant islands disappear into precisely the same lower sky in
      // dense mist. In the HDR path they already share one grading pass.
      float fogBand=max(1.-smoothstep(-.014,.042,d.y),smoothstep(.22,.95,uClimate.y)*(1.-smoothstep(.035,.36,d.y)));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,uHorizon,fogBand*(1.-.74*uClimate.z));
    #endif
    #include <colorspace_fragment>
  }
`;

export function createSky(){
  const uniforms={
    uZenith:{value:new T.Color()},uHorizon:{value:new T.Color()},
    uSun:{value:new T.Vector3()},uClouds:{value:cloudAtlas()},
    uClimate:{value:new T.Vector4()}, // overcast, mist, lightning, dusk
    uLiving:{value:new T.Vector4()},  // rainbow, shooting star envelope, heat, rain FX
    uTime:{value:new T.Vector3()},    // time, drift, daylight
    uWeather:{value:new T.Vector4()}, // wind, wetness, squall, cloud slices
    uStrike:{value:new T.Vector2(.61,-.7924)}
  };
  const shader=new T.ShaderMaterial({uniforms,defines:{SKY_SINGLE_SHEET:0},depthWrite:false,vertexShader,fragmentShader});
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const sky=new T.Mesh(triangle,shader);
  // Keep the existing name + uniforms, which also drive ocean reflections.
  sky.renderOrder=900;sky.frustumCulled=false;sky.name='Небо • Mare incognitum';
  return sky;
}
