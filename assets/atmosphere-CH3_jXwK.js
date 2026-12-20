import{h as dt,a as je,V as Ke,C as Ie,ar as Ne,as as Xe,df as ft,t as pt,cX as ht,a9 as mt,L as vt,ab as gt,at as Ze,d7 as yt,eB as Je,dq as xt,dh as wt,bv as bt,bz as Qe,e2 as kt,dC as Mt,aB as St,M as zt}from"./three-core-N3QHc8-h.js";import{s as At,b as Tt}from"./duo-dances-XYcwYU-C.js";const Z=256;let et;function Ct(){let e=73408;const y=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,p=Z-1,a=Z*Z,l=new Float32Array(a),k=new Float32Array(a),S=c=>Math.min(1,Math.max(0,c)),M=c=>c*c*(3-2*c);function q(c,f,b){let z=0;for(let u=f,h=b;u<=128;u*=2,h*=.55){const d=new Float32Array(u*u);for(let i=0;i<d.length;i++)d[i]=y()-.5;const r=u/Z;for(let i=0;i<Z;i++){const A=r*i,V=A|0,B=M(A-V),I=V*u,j=(V+1)%u*u;for(let C=0;C<Z;C++){const P=r*(C+i*z&p),O=P|0,H=M(P-O),$=(O+1)%u,Y=d[I+O]+(d[I+$]-d[I+O])*H,K=d[j+O]+(d[j+$]-d[j+O])*H;c[C+i*Z]+=h*(Y+(K-Y)*B)}}z=z?0:1}}q(l,4,.43),q(k,8,.5);for(const c of[8,16,32]){const f=new Float32Array(a),b=Z/c;for(let u=0;u<c;u++)for(let h=0;h<c;h++){const d=b*(h+y()),r=b*(u+y()),i=b*(.49+.43*y()),A=1/(i*i),V=.67+y()*.33;for(let B=Math.floor(r-i);B<=r+i;B++)for(let I=Math.floor(d-i);I<=d+i;I++){const j=1-A*((B-r)*(B-r)+(I-d)*(I-d)),C=(I&p)+(B&p)*Z;j>0&&(f[C]=Math.max(f[C],j*V))}}const z=1.8/c;for(let u=0;u<a;u++)l[u]+=z*(f[u]-.42)}const x=new Uint8Array(4*a);for(let c=0;c<Z;c++)for(let f=0;f<Z;f++){const b=c*Z+f,z=l[c*Z+(f+1&p)]-l[c*Z+(f-1&p)],u=l[b+Z&a-1]-l[b-Z&a-1];x[4*b]=Math.round(255*S(.5+l[b])),x[4*b+1]=Math.round(255*S(.5+k[b])),x[4*b+2]=Math.round(255*S(.5-z*5.9)),x[4*b+3]=Math.round(255*S(.5-u*5.9))}return x}function Ft(){et??=Ct();const e=new ht(et,Z,Z);return e.name="Nubes • billows, turbulence, slope",e.wrapS=e.wrapT=mt,e.generateMipmaps=!0,e.minFilter=vt,e.magFilter=gt,e.needsUpdate=!0,e}const qt=`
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
`,Pt=`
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
    vec3 moonlight=vec3(.51,.705,1.);
    vec3 glow=moonlight*(.036*pow(align,21.)+.095*pow(align,156.)+.15*pow(align,760.));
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
    vec3 sunTint=mix(vec3(1.,.94,.76),vec3(1.,.288,.057),dusk);

    // Low-angle haze, anti-solar twilight belt, and the forward-scattering
    // aureole. Matching the sea's horizon and zenith is important in fog.
    float falloff=4.3+day*(1.-cover)*5.8;
    vec3 c=mix(uHorizon,uZenith,1.-exp2(-h*falloff));
    float viewSun=pow(sunCos,5.);
    float thin=1.-smoothstep(.26,1.,cover)*.94;
    c+=vec3(.005,.041,.046)*day*h*(1.-h)*thin;
    if(mist>.975)return c;
    float band=1.-smoothstep(.0,.33,abs(h-.166));
    c=mix(c,vec3(.327,.095,.189),.52*skyFade*dusk*band*(1.-viewSun)*thin);
    c+=sunTint*exp(-abs(d.y)*5.6)*evening*above*thin*(.064+.53*viewSun);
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
    vec3 shade=mix(vec3(.009,.021,.048),vec3(.148,.235,.353),day);
    vec3 silver=mix(vec3(.041,.077,.136),vec3(1.,.992,.98),day);
    float back=smoothstep(.15,1.,viewSun);
    vec3 cloud=mix(shade,silver,key);
    cloud=mix(cloud,vec3(.904,.296,.14),dusk*(.36+.56*back));
    cloud*=1.-(1.-thin)*.817;
    float alpha=density*skyFade*(.66+.295*smoothstep(.018,.19,h));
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
    float cutoff=.701-cover*.478;
    float skyShadow=1.-smoothstep(.015,.187,h);
    vec3 litDir=uSun.y<-.058?-uSun:uSun;
    float back=pow(max(0.,dot(d,litDir)),9.);
    float shadowing=smoothstep(.33,1.,cover);
    vec3 shade=mix(vec3(.007,.017,.041),vec3(.173,.259,.356),day);
    vec3 silver=mix(vec3(.040,.075,.123),vec3(1.036,1.022,.991),day);
    shade=mix(shade,vec3(.035,.073,.116)*(.26+.79*day),shadowing);
    silver=mix(silver,vec3(.163,.221,.294)*(.26+.75*day),shadowing);
    shade=mix(shade,vec3(.145,.055,.116),dusk*thin*(.62+.23*viewSun));
    silver=mix(silver,vec3(1.26,.336,.085),dusk*thin*(.41+.57*viewSun));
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
      float diffuse=.015+.49*key+.26*scatter+.133*detail.g+.123*z;
      vec3 local=mix(shade,silver,clamp(diffuse,0.,1.));
      local+=sunTint*(.081+.43*day)*back*scatter*thin;
      bank+=layer*local;
      alpha+=layer;
    }
    float visibility=skyFade*(1.-.55*skyShadow)*(.94+.058*cover);
    c=c*(1.-alpha*visibility)+bank*visibility;
    // The solar disc is still visible through thinner sunlit veils.
    c+=beam*sunTint*solarDisc*thin*alpha*visibility*1.35;
    // Rain shafts below dark banks; waterline blends into the fog colour.
    float showers=smoothstep(.42,.695,wisp.r);
    c=mix(c,uHorizon,wet*.46*showers*(1.-smoothstep(.02,.31,h)));
    #endif
    c*=1.-squall*.269*skyFade;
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
      float fogBand=smoothstep(.22,.95,uClimate.y)*(1.-smoothstep(.035,.36,d.y));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,uHorizon,fogBand*(1.-.74*uClimate.z));
    #endif
    #include <colorspace_fragment>
  }
`;function Lt(){const e={uZenith:{value:new Ie},uHorizon:{value:new Ie},uSun:{value:new Ke},uClouds:{value:Ft()},uClimate:{value:new je},uLiving:{value:new je},uTime:{value:new Ke},uWeather:{value:new je},uStrike:{value:new dt(.61,-.7924)}},y=new Ne({uniforms:e,defines:{SKY_SINGLE_SHEET:0},depthWrite:!1,vertexShader:qt,fragmentShader:Pt}),p=new Xe;p.setAttribute("position",new ft([-1,-1,0,3,-1,0,-1,3,0],3));const a=new pt(p,y);return a.renderOrder=900,a.frustumCulled=!1,a.name="Небо • Mare incognitum",a}function jt(e){const a=new Float32Array(300),l=new Float32Array(100);for(let b=0;b<l.length;b++)l[b]=(b+131)*.61803398875%1;const k=new Xe,S=new Ze(a,3).setUsage(yt);k.setAttribute("position",S),k.setAttribute("seed",new Ze(l,1));const M={uAir:{value:new je},uSeason:{value:new je}},q=new Ne({uniforms:M,transparent:!0,depthWrite:!1,toneMapped:!1,vertexShader:`
      attribute float seed;
      uniform vec4 uAir;    // time, wind, rain, daylight
      uniform vec4 uSeason; // bloom, amount, height, rain pass
      varying vec4 vInk;
      varying vec3 vLife;
      void main(){
        float t=uAir.x;
        vec3 p=position;
        float age,scale;
        float a=(1.-smoothstep(4.4,7.,length(cameraPosition.xz-p.xz)))*uSeason.y;
        vec3 ink;
        if(uSeason.w>.5){
          age=fract(t*(1.08+seed*.66)+seed*4.);
          a*=uAir.z*smoothstep(.0,.052,age)*(1.-smoothstep(.15,.55,age));
          scale=.26+.43*age;
          p.y+=.043+sin(age*3.14)*.079;
          ink=mix(vec3(.135,.27,.39),vec3(.69,.86,.99),uAir.w);
        }else{
          age=fract(t*(.093+seed*.088)+seed*29.);
          float sway=sin(t*1.63+seed*84.);
          p.x+=(age-.55)*uAir.y*2.7+.35*sway;
          p.z+=.44*cos(t*.76+seed*31.);
          p.y+=.05+(1.-age)*(5.2+seed*1.9)+.16*sway;
          // Most cells are empty. A gust lifts a few more leaves.
          a*=smoothstep(.0,.22,age)*(1.-smoothstep(.83,1.,age))*
            smoothstep(.5,.53,fract(seed*11.)+.27*uAir.y);
          float petals=step(seed,uSeason.x);
          scale=mix(.22,.122,petals);
          ink=mix(vec3(.30+.24*seed,.37,.076),vec3(1.,.37+.4*seed,.42+.3*seed),petals);
          ink*=.12+.91*uAir.w;
        }
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(scale*uSeason.z/max(1.,-mv.z),2.,38.);
        vInk=vec4(ink,a*smoothstep(.4,1.3,-mv.z));
        vLife=vec3(age,t*1.91+seed*47.,seed);
      }
    `,fragmentShader:`
      uniform vec4 uSeason;
      varying vec4 vInk;
      varying vec3 vLife;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float age=vLife.x;
        float a;
        if(uSeason.w>.5){
          // A shallow ring and a broken crown, just above the ground.
          vec2 offset=vec2(p.x,p.y-.09);
          float ring=abs(length(offset*vec2(1.,2.9))-.15-.47*age);
          float splash=abs(p.y+.6*abs(p.x)-.04+age*.51);
          a=(1.-smoothstep(.013,.072,ring))*.53+
            (1.-smoothstep(.012,.06,splash))*(1.-smoothstep(.12,.29,abs(p.x)))*
            (.58+.36*cos(53.*p.x))*1.13;
        }else{
          float s=sin(vLife.y),c=cos(vLife.y);
          vec2 q=mat2(c,s,-s,c)*p;
          q.x*=1.4+1.6*abs(s);
          float leaf=abs(q.x)+q.y*q.y*1.97;
          a=(1.-smoothstep(.224,.39,leaf))*(.71+.28*s);
        }
        gl_FragColor=vec4(vInk.rgb,clamp(a*vInk.a,0.,.94));
        #include <colorspace_fragment>
      }
    `}),x=new Je(k,q);x.name="Лепестки • дождевые всплески",x.frustumCulled=!1,x.renderOrder=5,x.visible=!1,e.add(x);let c=1/0,f=1/0;return function(z,u,h,d,r,i,A,V,B,I){const j=i>.17;if(x.visible=!!(u?.height&&I>.001&&(j||B>.08)),!x.visible)return;const C=Math.floor(z.position.x/1.48)-5,P=Math.floor(z.position.z/1.48)-5;if(C!==c||P!==f){for(let H=0;H<10;H++)for(let $=0;$<10;$++){const Y=C+$,K=P+H;if(Y>=c&&Y<c+10&&K>=f&&K<f+10)continue;const ne=((Y%10+10)%10+10*((K%10+10)%10))*37%100,de=(Y+.19+l[ne]*.62)*1.48,ie=(K+.13+l[ne]*17%1*.74)*1.48,ee=u.height(de,ie);S.setXYZ(ne,de,Number.isFinite(ee)&&ee>0?ee:-80,ie)}c=C,f=P,S.needsUpdate=!0}const O=j?Math.min(1,(i-.17)*5):B*Math.max(0,1-i/.17);k.setDrawRange(0,Math.ceil(I*l.length)),M.uAir.value.set(d,r,i,A),M.uSeason.value.set(V,O,h?.domElement?.height||540,j?1:0)}}const tt={macaque:[607,362,.135,3,.155,"triangle"],capybara:[638,811,.123,2,.178,"sine"],sloth:[1230,986,.448,1,0,"sine"],toucan:[537,383,.141,3,.242,"triangle"],parrot:[1271,681,.28,2,.265,"triangle"],flamingo:[345,286,.32,2,.394,"triangle"],deer:[739,568,.331,1,0,"triangle"],frog:[259,108,.124,3,.149,"triangle"],tapir:[813,1211,.32,1,0,"sine"],gull:[979,564,.538,2,.529,"triangle"],pigeon:[456,290,.352,2,.352,"sine"],quetzal:[1049,1648,.421,2,.404,"sine"],dolphin:[1020,2240,.231,2,.226,"sine"],whale:[189,98,1.951,1,0,"sine"],cat:[556,384,.471,1,0,"triangle"],dog:[288,131,.167,2,.249,"triangle"]},at={butterfly:[3849,.095],dragonfly:[312,.38],rabbit:[827,.086],lizard:[1843,.122],iguana:[1731,.39],crab:[2201,.089],turtle:[650,.163],seaTurtle:[369,.27],shoal:[820,.29],angelfish:[589,.17],ray:[397,.44],octopus:[286,.32],jellyfish:[302,.27],seahorse:[447,.134]},nt={banana:[0,4,7,9,7,null,12,9,4,2],roman:[7,7,null,12,11,7,4,2,4,null],ocean:[12,null,9,7,4,null,2,4,7,0],lantern:[16,null,19,null,21,19,null,14,null,12],harvest:[4,0,4,null,7,9,12,null,9,7],bard:[2,5,9,null,7,5,2,0,2,null]},ot=({pan:e,distance:y})=>{const p=Number.isFinite(e)?Math.min(1,Math.max(-1,e)):0,a=Number.isFinite(y)?Math.max(0,y):0;return{stereo:p,metres:a}};function _t({tone:e,rustle:y,ambient:p,music:a,random:l}){let k=-1,S=-1;function M(x,c,f){if(x<k)return;const{stereo:b,metres:z}=ot(c),u=c.species,h=(f?.21:1)/(1+(z/8)**2);if(h<.028)return;const d=.956+.095*l();if(Object.hasOwn(tt,u)){const[r,i,A,V,B,I]=tt[u];for(let j=0;j<V;j++){const C=r*d*(1+Math.sin(j*3.93)*.081),P=x+j*B;e(p,P,C,A,.047*h,i*d*(1+j*.054),I,b,A*.26),(u==="frog"||u==="macaque"||u==="parrot"||u==="whale")&&e(p,P,C*2.08,A*.91,.012*h,i*2.02,"sine",b,A*.19)}}else if(Object.hasOwn(at,u)){const[r,i]=at[u];y(x,r*d,i,.051*h,b,"bandpass",1.65,p),(u==="crab"||u==="dragonfly")&&y(x+.13,r,.07,.033*h,b,"bandpass",2.21,p)}else return;k=x+.7+l()*.46}function q(x,c){if(x<S)return;const{stereo:f,metres:b}=ot(c),z=c.festival;if(b>34||!Object.hasOwn(nt,z))return;S=x+3.1;const u=1/(1+(b/11)**2),h=nt[z];for(let d=0;d<h.length;d++){if(h[d]==null)continue;const r=293.66477*Math.pow(2,h[d]/12),i=x+.262*d;if(z==="lantern")e(a,i,r,.923,.055*u,r*.998,"sine",f,.057),e(a,i,r*2.517,.36,.011*u,r*2.521,"sine",f);else{const A=z==="roman"||z==="ocean";e(a,i,r,A?.57:.418,.063*u,A?r*1.012:r*.998,A||z==="bard"?"triangle":"sine",f,A?.069:.009),d%3===0&&e(a,i,r*.25,.27,.058*u,r*.193,"triangle",f*.5)}}}return{animal:M,festival:q}}const Dt=2*Math.PI,ue=e=>Math.min(1,Math.max(0,e)),pe=(e,y,p)=>{const a=ue((p-e)/(y-e));return a*a*(3-2*a)},Le=(e,y,p)=>e+(y-e)*p,$e=e=>()=>(e=Math.imul(1664525,e)+1013904223>>>0)/4294967296,st={off:0,low:1,medium:2,high:3,ultra:4};function lt(e,y){return e===!1?0:typeof e=="number"?e<=1?Math.ceil(ue(e)*4):Math.min(4,Math.round(e)):st[e]??st[y]??2}const it={clear:[.15,.12,0,0,0],wind:[.3,.76,0,.03,0],cloudy:[.72,.38,0,.12,0],fog:[.59,.07,0,1,0],rain:[.82,.54,.67,.3,0],storm:[1,1,1,.46,1]};function rt(e){const y=e?2400:280,p=$e(e?3011:911),a=new Float32Array(y*(e?6:3));for(let M=0;M<a.length;){const q=p(),x=p(),c=p();a[M++]=q,a[M++]=x,a[M++]=c,e&&(a[M++]=q,a[M++]=x+1,a[M++]=c)}const l=new Xe;l.setAttribute("position",new Ze(a,3));const k=new Ne({defines:e?{DROPS:1}:{},uniforms:{uState:{value:new je},uAmount:{value:0}},transparent:!0,depthWrite:!1,toneMapped:!1,blending:e?bt:Qe,vertexShader:`
      uniform vec4 uState; // time, wind-travel, light, breeze
      uniform float uAmount;
      varying float vAlpha;
      void main(){
        float t=uState.x;
        vec3 p=fract(position);
        #ifdef DROPS
          float end=step(1.,position.y);
          float seed=fract(p.x*97.+p.z*20.);
          vec3 cell=vec3(32.,18.,32.);
          float gust=.46*sin(p.z*6.28+.93*t)+.21*cos(t*.81+p.x*12.);
          vec3 vel=vec3((4.4+gust)*uState.w,-13.-9.*seed,-1.7*uState.w);
          vec3 motion=vec3(4.4*uState.y,t*vel.y,-1.7*uState.y);
          p=mod(p*cell+motion-cameraPosition,cell)-.5*cell;
          p.x+=gust*uState.w;
          p+=vel*(end*(.010+.018*seed));
          float fade=(1.-smoothstep(11.,16.,length(p.xz)))*(.082+.33*end)*(.67+.43*seed);
        #else
          vec3 cell=vec3(23.,10.,23.);
          float phase=p.x*54.+p.z*115.;
          vec3 shift=vec3(.55*sin(.73*t+phase)+.44*uState.y,.58*sin(.64*t+phase)+t*.15,.49*cos(.83*t-phase));
          p=mod(p*cell+shift-cameraPosition,cell)-.5*cell;
          float fade=(1.-smoothstep(7.,11.,length(p.xz)))*(.6+.4*sin(phase+t*2.7));
        #endif
        vec4 view=vec4(mat3(viewMatrix)*p,1.);
        vAlpha=fade*uAmount*smoothstep(.6,2.4,-view.z);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(34./max(1.,-view.z),2.,12.);
      }
    `,fragmentShader:`
      varying float vAlpha;
      uniform vec4 uState;
      void main(){
        #ifdef DROPS
          gl_FragColor=vec4(mix(vec3(.34,.52,.73),vec3(.67,.84,.96),uState.z),vAlpha);
        #else
          float dist=length(gl_PointCoord-.5);
          gl_FragColor=vec4(vec3(1.,.806,.264),vAlpha*(1.-smoothstep(.035,.49,dist)));
        #endif
        #include <colorspace_fragment>
      }
    `}),S=e?new kt(l,k):new Je(l,k);return S.frustumCulled=!1,S.renderOrder=5,S.name=e?"Дождь":"Пыльца и светляки",S}function Rt(e){const y=new Xe,p=new Float32Array(384);y.setAttribute("position",new Ze(p,3)),y.setDrawRange(0,0);const a=new Ne({uniforms:{uTime:{value:0},uPower:{value:0},uResolution:{value:720}},transparent:!0,blending:Qe,depthWrite:!1,toneMapped:!1,vertexShader:`
      uniform float uTime,uPower,uResolution; varying float opacity;
      void main(){
        vec4 p=viewMatrix*vec4(position,1.);
        float z=max(.1,-p.z);
        opacity=(.89+.068*sin(uTime*6.41+position.x)+.041*sin(uTime*11.+position.z))*uPower*(1.-smoothstep(75.,142.,z));
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(uResolution*1.93/z,4.,259.);
      }
    `,fragmentShader:`
      varying float opacity;
      void main(){
        vec2 s=gl_PointCoord-.5;
        float r=dot(s,s);
        gl_FragColor=vec4(1.,.416,.079,opacity*max(0.,exp(-r*22.)-.005));
        #include <colorspace_fragment>
      }
    `}),l=new Je(y,a);l.frustumCulled=!1,l.visible=!1,l.name="Roma • aureolae",e.add(l);const k=new Mt(new St(10.5,10.5).rotateX(-Math.PI/2),new Ne({uniforms:a.uniforms,transparent:!0,blending:Qe,depthWrite:!1,toneMapped:!1,vertexShader:`
        varying vec2 offset; varying float opacity;
        uniform float uPower, uTime;
        void main(){
          vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
          offset=uv-.5;
          opacity=(.88+.06*sin(uTime*6.4+instanceMatrix[3].x))*uPower*(1.-smoothstep(41.,93.,-p.z));
          gl_Position=projectionMatrix*p;
        }
      `,fragmentShader:`
        varying vec2 offset; varying float opacity;
        void main(){
          float r=dot(offset,offset);
          gl_FragColor=vec4(1.,.345,.047,opacity*.429*max(0.,exp(-r*19.)-.009));
          #include <colorspace_fragment>
        }
      `}),128);k.name="Roma • pools of firelight",k.count=0,k.frustumCulled=!1,k.visible=!1,e.add(k);let S=null;const M=new zt,q=new Ke;return function(c,f,b,z,u){if(l.visible=k.visible=!1,!u){S=null;return}if(z<.01)return;const h=S?.parent===c?S:c.children.find(d=>d.name==="Roma • portus, fora et ager");if(!(!h||!h.visible)){if(h!==S){S=h;let d=0;k.count=0,h.updateWorldMatrix(!0,!0),h.traverse(r=>{if(!(!r.isInstancedMesh||!r.name.endsWith("leaf:0:glow")))for(let i=0;i<r.count&&d<p.length/3;i++){if(r.instanceColor?r.instanceColor.getY(i)>.52:i%2)continue;r.getMatrixAt(i,M),q.setFromMatrixPosition(M).applyMatrix4(r.matrixWorld),q.toArray(p,d*3),d++;const A=M.elements[5]/.451;A>.65&&A<1.6&&(M.makeTranslation(q.x,q.y-2.191*A+.129,q.z),k.setMatrixAt(k.count++,M))}}),y.attributes.position.needsUpdate=!0,y.setDrawRange(0,d),k.instanceMatrix.needsUpdate=!0}l.visible=y.drawRange.count>0,k.visible=k.count>0,a.uniforms.uPower.value=z*.73,a.uniforms.uTime.value=b,a.uniforms.uResolution.value=f.domElement?.height||720}}}function Et(e){let y=-1,p=0,a=1/0,l=1/0,k=1/0,S=0;return(M,q,x,c,f,b,z,u)=>{const h=x==null&&q==="low"?0:lt(x,q),d=[0,512,1024,1536,2048][h],r=M.shadow;if(!r||!e?.shadowMap)return;if(y!==h&&(y=h,e.shadowMap.enabled=M.castShadow=d>0,r.map&&r.map.width!==d&&(r.map.dispose(),r.map=null),d)){r.mapSize.set(d,d);const A=r.camera,V=[0,17,32,41,50][h];A.left=A.bottom=-V,A.top=A.right=V,A.near=1,A.far=214,A.updateProjectionMatrix(),r.bias=-2e-4,r.normalBias=.036,r.autoUpdate=!1,r.needsUpdate=!0}if(!d)return;p+=c,c>0&&(S=Le(S,pe(.032,.077,c),.2));const i=[0,.088,.05,.029,.015][h]+(u?.23*S:0);(p>=i||Math.abs(k-z)>.002||Math.abs(a-f)+Math.abs(l-b)>.36)&&(r.needsUpdate=!0,p=0,a=f,l=b,k=z)}}const Ge={dark:661049,nightHaze:2440793,jungleSky:746125,romanSky:1398945,seaSky:481684,jungleHaze:10407630,romanHaze:15912884,seaHaze:10407643,violet:5454963,apricot:16749400,ash:8887731,squall:3425878,soil:10060645,grass:8229733,sand:12755065,sun:16773327,rose:16753755,moon:10338303,cloud:14805498,skylight:14282239,early:16307650,silver:11060981};for(const e in Ge)Ge[e]=new Ie(Ge[e]);function Wt({scene:e,renderer:y,quality:p="medium"}){const a=new xt;a.name="Mare incognitum • atmosphere";const l=Lt(),k=rt(!0),S=rt(!1),M=l.material.uniforms;a.add(l,k,S),e.add(a);const q=Rt(a),x=Et(y),c=Nt(),f=jt(a),b=new Ie,z=M.uSun.value,u=e.fog,h=e.background,d=h?.isColor?h.clone():null;e.fog=new wt(11323860,.0031),h?.isColor||(e.background=new Ie(11323860));const r=new Float32Array(9),i=new Float32Array(r.length);let A=-1,V=0,B=!0,I=0,j=0,C=0,P=0,O=-1,H=!1,$=!1,Y=7.1,K=10,ne=!1,de,ie=0,ee=0;const re=$e(810),oe={daylight:1,overcast:0,wet:0,wind:0,mist:0,bloom:0};function ke(se,Q){if($)return oe;const{camera:te,sun:ae,hemi:Ce,x:Be=0,z:Me=0,region:He="jungle",clock:w=.33,time:T=0,settings:R={},weather:Fe="clear"}=Q,Se=R.quality??p,le=Q.free?te.position.x:Be,ze=Q.free?te.position.z:Me,_e=Q.free?le>112?"rome":le<-130?"jungle":"sea":He,he=B||O===T||H||Q.paused?0:Math.min(.25,Math.max(0,se));O=T;const De=Math.max(0,Math.min(se,.25)),Ye=B?1:1-Math.exp(-De*(R.dayTime!=null&&Q.survey?2.1:1.04)),n=Math.abs(le-ie)+Math.abs(ze-ee)>80;ie=le,ee=ze;const o=B||n?1:1-Math.exp(-De*1.65),t=Q.climate;t?(i[0]=t.overcast,i[1]=t.wind,i[2]=t.rain,i[3]=t.fog,i[4]=t.storm,i[5]=t.wetness,i[6]=t.heat,i[7]=t.rainbow,i[8]=t.season==="bloom"?1:0):(i.set(it[Fe]??it.clear),i[5]=i[2],i[6]=i[7]=i[8]=0);for(let we=0;we<r.length;we++)r[we]=Le(r[we],i[we],Ye);C=Le(C,_e==="jungle"?1:0,o),P=Le(P,_e==="rome"?1:0,o);const[s,g,m,F,U,_,L,N,qe]=r,X=Number.isFinite(R.weatherFx)?ue(R.weatherFx):1,ye=R.animateLights!==!1&&!R.reduceMotion,J=!Q.sheltered&&!Q.motion?.diving;B&&(I=T*.0015),I+=he*(68e-5+.0043*g)*(R.reduceMotion?.26:1),j+=he*g,B=!1;const me=(w-.25)*Dt,Ae=.91*Math.sin(me),We=Math.cos(me),xe=-.416*Math.sin(me);z.set(.61*We+.7924*xe,Ae,.61*xe-.7924*We).normalize();const E=pe(-.15,.31,Ae),ve=pe(-.23,-.025,Ae)*(1-pe(.03,.46,Ae));if(oe.daylight=E,oe.overcast=s,oe.wet=_,oe.wind=g,oe.mist=F,oe.bloom=qe,t)M.uStrike.value.set(Math.sin(t.bearing),Math.cos(t.bearing)),V=Le(V,t.flash,1-Math.exp(-De*10)),U>.58&&he>0&&t.strike!==A&&t.strikeAge>=1.15&&t.strikeAge<1.6&&(c.cue("thunder",{sheltered:Q.sheltered}),A=t.strike);else{if(U>.58&&(Y-=he),Y<0){K=0,Y=9+re()*17,ne=!0;const we=Y*1.92;M.uStrike.value.set(Math.sin(we),Math.cos(we))}K+=he,ne&&K>1.17&&(c.cue("thunder",{sheltered:Q.sheltered}),ne=!1),V=U*pe(0,.15,K)*(1-pe(.15,.83,K))}const Re=!ye||R.reduceFlashes?0:X*V*(J?1:.21),v=Ge,Pe=M.uZenith.value,fe=M.uHorizon.value;Pe.copy(v.seaSky).lerp(v.jungleSky,C).lerp(v.romanSky,P).lerp(v.ash,s*s*.6).lerp(v.squall,m*.83).lerp(v.dark,1-E).lerp(v.violet,ve*ve*.63),fe.copy(v.seaHaze).lerp(v.jungleHaze,C).lerp(v.romanHaze,P).lerp(v.ash,s*.66).lerp(v.squall,m*.68).lerp(v.nightHaze,1-E).lerp(v.apricot,ve*(1-.64*s)*.91),fe.lerp(v.apricot,.19*L*E),Pe.lerp(fe,F*.91);const Ve=T%31,G=ye&&E<.27?pe(.02,.23,Ve)*(1-pe(.93,1.42,Ve)):0;M.uLiving.value.set(N,G,L,m*X),M.uClimate.value.set(s,F,Re,ve),M.uTime.value.set(T,I,E);const W=Number.isFinite(R.clouds)?ue(R.clouds):{low:.25,medium:.5,high:.8,ultra:1}[Se]??.5,D=W<.35?1:0;l.material.defines.SKY_SINGLE_SHEET!==D&&(l.material.defines.SKY_SINGLE_SHEET=D,l.material.needsUpdate=!0),M.uWeather.value.set(g,m,U,W>=.92?6:W>=.67?4:D?1:2),e.fog.color.copy(fe),e.background.copy(fe),e.fog.density=.00166+.00176*C+72e-5*P+.0097*F+.00124*m;const ge=Ae<-.058?-1:1,Oe=1.5;ae.target.position.set(Math.round(le/Oe)*Oe,Math.max(1,te.position.y-2.7),Math.round(ze/Oe)*Oe),ae.target.updateMatrixWorld(),ae.position.copy(z).multiplyScalar(ge),ae.position.y=Math.max(.205,ae.position.y),ae.position.normalize().multiplyScalar(103).add(ae.target.position),ae.color.copy(v.sun).lerp(v.rose,ve*.89).lerp(v.cloud,s*.84).lerp(v.moon,1-E);const ct=(2.76-.33*C+.13*P)*(1-.83*s);ae.intensity=Le(.45*(1-.54*m),ct,E)+Re*.96,Ce.color.copy(v.skylight).lerp(v.early,ve*.66).lerp(v.silver,1-E),b.copy(v.soil).lerp(v.grass,C).lerp(v.sand,P),Ce.groundColor.copy(b).lerp(v.squall,(1-E)*.64),Ce.intensity=(.85+1.18*E+.125*C+.07*P)*(1-.27*m)+Re*.38,de=ae,x(ae,Se,R.shadows,he,le,ze,w,R.adaptive!==!1);const ut=lt(R.particles,Se),Ee=Number.isFinite(R.particles)?ue(R.particles):ut*.25;return k.visible=J&&m>.012&&Ee*X>0,S.visible=J&&m<.56&&Ee>0&&C>.12,f(te,Q.world,y,T,g,m,E,qe,C,J&&!R.reduceMotion?Ee*X:0),k.geometry.setDrawRange(0,2*Math.floor(2400*X*Ee*(.47+m*.53))),S.geometry.setDrawRange(0,Math.floor(280*Ee)),k.material.uniforms.uState.value.set(T,j,E,g),k.material.uniforms.uAmount.value=m*(.75+.25*E)*Math.sqrt(X),S.material.uniforms.uState.value.set(T,j,E,g),S.material.uniforms.uAmount.value=C*(1-pe(.05,.56,m))*(.87-.59*E),q(e,y,ye?T:0,1-E,_e==="rome"&&R.animateLights!==!1),c.update(he,Q,E,C,P,m,g,U,le,ze),oe}function Te(){$||($=!0,c.dispose(),a.removeFromParent(),a.traverse(se=>{se.isInstancedMesh&&se.dispose(),se.geometry?.dispose(),se.material?.dispose()}),M.uClouds.value.dispose(),e.fog=u,e.background=h,d&&h.copy(d),de?.shadow&&(de.shadow.autoUpdate=!0,de.shadow.dispose()))}return{update:ke,dispose:Te,setVolume:c.setVolume,cue:c.cue,unlock:c.unlock,duoScore:c.duoScore,setPaused(se){H=!!se,c.setPaused(H)}}}const Ue={jungle:[0,7,9,null,12,9,7,null,4,2,null,null,0,4,7,9,null,14,12,7,null,4,2,null],sea:[7,null,12,14,16,null,9,7,null,4,null,2,0,null,7,9,null,14,12,null,9,7,null,null],rome:[12,7,5,4,null,2,4,5,null,7,9,null,12,14,16,14,null,12,7,null,4,2,0,null],night:[0,null,null,7,null,9,12,null,null,9,null,null,5,null,4,null,null,2,-3,null,0,null,null,null]},It=[-12,-15,-19,-17,-12,-15,-17,-12],be=e=>293.66477*Math.pow(2,e/12);function Nt(){let e,y,p,a,l,k,S,M,q=!1,x=!1,c=!1;const f=$e(1597),b=[];let z=.55,u=.37,h=.72,d=.75,r=!1,i=!1,A=.31,V,B,I=0,j=!1,C=!1,P=!1,O=-1,H=0,$=.49,Y=1.08,K=1.32,ne=1,de=!1;const ie=typeof window>"u"?null:window,ee=ie?.document;function re(n,o=1){const t=e.createGain();return t.gain.value=o,t.connect(n),t}function oe(n,o){if(!e.createStereoPanner||o===0)return n;const t=e.createStereoPanner();return t.pan.value=o,t.connect(n),t}function ke(n,o,t=.045){if(!n||q)return;const s=e.currentTime;n.gain.setTargetAtTime(o,s,t)}function Te(){if(!e||q)return;const n=r||ee?.hidden;ke(y,n?0:z,n||z===0?.012:.027),ke(a,h,h===0?.012:.045),ke(l,d*(x?.13:1),d===0?.012:.16),ke(p,x?u*.24:u,u===0?.012:.18)}function se(n={}){const o=z,t=u,s=h,g=d,m=r;Number.isFinite(n.volume)&&(z=ue(n.volume)),Number.isFinite(n.music)&&(u=ue(n.music)),Number.isFinite(n.effects)&&(h=ue(n.effects)),Number.isFinite(n.ambient)&&(d=ue(n.ambient)),r=!!(n.muted||n.mute),(z!==o||u!==t||h!==s||d!==g||r!==m)&&Te()}function Q(n){x=!!n,de!==x&&(de=x,Te(),O=-1)}function te(n,o,t,s="bandpass",g=l){const m=e.createBufferSource(),F=e.createBiquadFilter(),U=re(oe(g,t),0);m.buffer=S,m.loop=!0,F.type=s,F.frequency.value=n,F.Q.value=o,m.connect(F),F.connect(U),m.start(0,f()*2),b.push({s:m,f:F,v:U})}function ae(){if(!q)try{if(!e){const n=ie?.AudioContext||ie?.webkitAudioContext;if(!n)return;e=new n;const o=e.createDynamicsCompressor();o.threshold.value=-12,o.knee.value=9,o.ratio.value=5,o.attack.value=.004,o.release.value=.24,o.connect(e.destination),y=re(o,0),p=re(y,0),a=re(y,0),l=re(y,0),k=_t({tone:w,rustle:T,ambient:l,music:p,random:f});const t=e.createDelay(1);t.delayTime.value=.36,M=re(t,.17),t.connect(p),t.connect(re(t,.18)),S=e.createBuffer(1,Math.floor(e.sampleRate*3.1),e.sampleRate);const s=S.getChannelData(0);for(let g=0;g<s.length;g++)s[g]=f()*2-1;te(285,.54,-.22,"lowpass"),te(1180,.84,.38),te(3670,.85,-.13),te(255,.76,.17),te(4590,10.6,-.46),te(576,.66,.23),te(406,2.4,-.14),te(151,3.8,0,"bandpass",a),te(192,.72,.1,"lowpass"),Te(),ee?.addEventListener("visibilitychange",Ce)}e.state!=="running"&&e.resume()?.catch?.(()=>{}),i=!0}catch{}}function Ce(){!e||q||(Te(),ee?.hidden?(e.suspend()?.catch?.(()=>{}),O=-1):i&&e.resume()?.catch?.(()=>{}))}function Be(){(!e||e.state!=="running")&&ae()}for(const n of["pointerdown","keydown","touchend"])ie?.addEventListener(n,Be,{capture:!0,passive:!0});const Me=[];function He(n,o,t){const s=e.currentTime;for(let g=Me.length-1;g>=0;g--)Me[g]<=s&&Me.splice(g,1);return Me.length>=(t===a?36:30)?!1:(Me.push(n+o+.025),!0)}function w(n,o,t,s,g,m=t,F="sine",U=0,_=.011){if(!He(o,s,n))return;const L=e.createOscillator(),N=re(oe(n,U),0);n===p&&N.connect(M),L.type=F,L.frequency.setValueAtTime(t,o),t!==m&&L.frequency.exponentialRampToValueAtTime(m,o+s*.87),N.gain.setValueAtTime(1e-5,o),N.gain.exponentialRampToValueAtTime(Math.max(2e-5,g),o+Math.min(s*.4,_)),N.gain.exponentialRampToValueAtTime(1e-5,o+s),L.connect(N),L.start(o),L.stop(o+s+.024)}function T(n,o,t,s,g=0,m="bandpass",F=.66,U=a){if(!He(n,t,U))return;const _=e.createBufferSource(),L=e.createBiquadFilter(),N=re(oe(U,g),0);_.buffer=S,_.loop=!0,L.type=m,L.frequency.value=o,L.Q.value=F,N.gain.setValueAtTime(0,n),N.gain.linearRampToValueAtTime(s,n+Math.min(.07,t*.17)),N.gain.exponentialRampToValueAtTime(2e-5,n+t),_.connect(L),L.connect(N),_.start(n,f()*2),_.stop(n+t+.012)}function R(n,o={}){if(!e||!i||q||r||z===0||ee?.hidden)return;const t=e.currentTime+.006;if(n==="animal"){d>0&&!x&&k?.animal(t,o,c);return}if(n==="festival"){u>0&&!x&&k?.festival(t,o);return}if(n==="thunder"){if(d===0||x)return;const s=o.sheltered?.32:1;T(t,146,3.8,.59*s,.26,"lowpass",1.8,l),T(t+.29,79,4.4,.73*s,-.22,"lowpass",1.57,l),w(l,t+.08,65,2.8,.031*s,27,"triangle",-.13,.11);return}if(h!==0)switch(n){case"trade":for(const[s,g]of[[0,1244],[.078,1568],[.168,1975]])w(a,t+s,g,.46,.085,g*1.003),w(a,t+s,g*2.35,.17,.026);T(t,4260,.17,.085);break;case"harvest":T(t,2470,.26,.23),T(t+.09,1120,.35,.15,.25),w(a,t+.055,491,.2,.094,695),w(a,t+.135,825,.3,.083,891);break;case"board":w(a,t,155,.16,.13,71,"triangle"),T(t+.04,740,.74,.43,-.14),w(a,t+.088,378,.47,.045,215,"triangle",.24,.058);break;case"inventory":T(t,1460,.32,.19),w(a,t+.037,718,.096,.065,386,"triangle");break;case"quest":[0,4,7,12].forEach((s,g)=>w(a,t+g*.116,be(s+12),.6,.089));break;case"dive":T(t,238,.55,.29,.12,"lowpass",1.8);for(let s=0;s<4;s++)w(a,t+s*.062,350+s*74,.15,.035,540+s*86,"sine",s%2?.28:-.24);break;case"cast":T(t,1520,.23,.22,.21),w(a,t+.22,609,.24,.046,332);break;case"race":[0,.16,.32].forEach((s,g)=>w(a,t+s,g===2?1011:573,.19,.075));break;case"reel":T(t,2320,.22,.21,.23,"bandpass",2.4),w(a,t+.08,415,.24,.055,638);break;case"find":case"cache":[0,5,9,12].forEach((s,g)=>w(a,t+g*.104,be(s+14),.45,.075)),T(t,405,.27,.15);break;case"splash":T(t,735,.58,.35,.19),T(t+.113,2650,.49,.108,-.14);break;case"jump":T(t,437,.18,.15),w(a,t,131,.106,.045,235);break;case"land":T(t,529,.19,.3),w(a,t,119,.18,.09,47);break;case"click":default:w(a,t,649,.087,.071,434,"triangle");break}}let Fe=null,Se=0,le=!1;function ze(n){if(!n||!At(n.kind)){Fe=null;return}if(Fe!==n.id&&(Fe=n.id,Se=0,le=!1),!(!e||!i||q||r||z===0||ee?.hidden||e.state!=="running")&&(u>0&&(Se=Tt(n,Se,e.currentTime,(o,t,s,g,m)=>{const F=be(s);o==="tap"?w(p,t,147,.105,.061,72,"triangle"):o==="bass"?w(p,t,F,g,m,F,"sine",-.15,.025):o==="chime"?w(p,t,F*4,.51,.036,F*4.01,"sine",.22,.02):w(p,t,F,g,m,F*1.001,o==="chord"?"sine":"triangle",.13)})),!le&&h>0)){const o=n.kind==="gift";if(o?n.elapsed>1.82:n.remaining<.62){le=!0;const t=e.currentTime+.006;if(o)T(t,1500,.3,.12),w(a,t+.07,647,.23,.069,792,"triangle",-.13),w(a,t+.22,982,.21,.057,1036,"sine",.15);else if(n.kind!=="proposal")for(let s=0;s<6;s++)T(t+s*.062,940+s%3*510,.09,.087,s%2?.28:-.24)}}}function _e(n,o,t){const s=e.currentTime;O<s-.06&&(O=s+.04);const g=n<.27?Ue.night:t>.57?Ue.rome:o>.47?Ue.jungle:Ue.sea;for(;O<s+.38;){const m=g[H%24],F=It[Math.floor(H/6)%8],U=1-.39*(1-n),_=O,L=Math.sin(H*2.1)*.27;if(H%6===0&&(w(p,_,be(F-12),2.72,.1,be(F-12),"sine",-.15,.118),w(p,_+.015,be(F+7),1.85,.055,be(F+7),"triangle",.25,.12)),m!=null&&H%96<72){const N=be(m+(H%48>=24&&m>7?-12:0));w(p,_,N,1.44,.093*U,N*.998,"triangle",L,.019),w(p,_+.001,N*2.003,.46,.026*U,N*2,"sine",L),H%3===0&&w(p,_+.055,N*1.5,.87,.019,N*1.497,"sine",-L)}H%6===3&&t>.31&&w(p,_+.03,124,.146,.043,88,"sine"),O+=.327+.024*(1-n),H=(H+1)%96}}function he(n,o,t){if(n){R("splash");return}const s=e.currentTime+.009;w(a,s,(t?142:o?191:114)+f()*23,.132,.066,t?86:56,"triangle"),T(s,o?1387:t?762:843,o?.125:.228,o?.194:.146),!o&&!t&&T(s+.024,2800,.208,.073,-.2)}function De(n,o,t,s,g,m,F,U,_,L){se(o.settings),o.paused!=null&&Q(o.paused);const N=e&&i&&e.state==="running"&&!x&&!r&&z>0&&!ee?.hidden;N&&u>0&&!Fe&&_e(t,s,g);const qe=Math.hypot(_-(V??_),L-(B??L));if(V=_,B=L,c=!!o.sheltered,!N||!n||h===0&&d===0)return;const X=o.motion??{};if(!!X.diving!==P&&(P=!!X.diving,R(P?"dive":"splash")),h>0&&!o.aboard&&!o.free&&(X.airborne&&!j&&R("jump"),X.landed&&j&&R("land"),X.swimming&&!C&&R("splash"),j=!!X.airborne,C=!!X.swimming,!j&&qe>0&&qe<3.25)){I+=qe;const G=C?1.95:X.sprint?2.16:1.55;I>=G&&(I%=G,P||he(C,g>.52,Math.abs(L)<7&&(Math.abs(_+162)<15||Math.abs(_-147)<19)))}if(ne+=n,ne<.12)return;const ye=ne;ne=0;const J=(G,W,D)=>1-pe(0,D,Math.hypot(_-G,L-W)),me=Math.max(1-s-g,J(-162,0,86),J(150,0,73)),Ae=J(-440,-105,68),We=Math.max(J(290,12.45,22),J(375.44,6.64,17),J(375.44,27.36,17)),xe=Math.max(J(-176,0,43),J(158,0,44)),E=Math.max(J(245,-6,57),J(290,7,49),xe*.74)*(.14+.86*t),ve=Number.isFinite(X.speed)?ue(X.speed/12):0,Re=o.climate?.season==="rain",v=e.currentTime,Pe=.61+.23*Math.sin(v*1.06)+.16*Math.sin(v*1.86),fe=o.aboard?ue(Math.abs(o.speed??0)/10):0,Ve=[me*(.13+.16*Pe+.104*fe)+.19*U,me*(.049*Pe+.037*fe)+s*(.018+.021*F)*(.48+.52*Pe),m*(.075+.041*U+.026*s),.015+.152*F,s*(1-m)*(Re?.78:1)*(.013+.091*(1-t))*(.31+.69*Math.pow(Math.sin(v*8.6),2)),.33*Ae+.13*We,E*(.087+.051*t),(["jetski","speedboat"].includes(o.vessel)&&o.aboard?fe:o.ride&&!["bike","chariot"].includes(o.ride)?ve:0)*.2,P?.27+.07*Math.sin(v*1.23):0];if(b.forEach(({v:G,f:W},D)=>{D===7&&W.frequency.setTargetAtTime(115+Math.max(fe,ve*.8)*95,v,.26),D===2&&W.frequency.setTargetAtTime(c?743:me>.67?2240:s>.47?3700:2890,v,.22);const ce=c&&D!==7?D===2?.37:.23:1;ke(G,Math.max(0,Ve[D])*ce*(P&&D!==8?.07:1),D===4?.054:.28)}),!(P||d===0)){if(A-=ye,m>.12&&A<0){A=.19+f()*(1.3-m*.84);const G=f()*1.62-.81;if(c)T(v,550,.13,.082*m,G,"lowpass",2.71,l),w(l,v,241,.145,.007*m,149,"triangle",G);else if(me>.68){const W=460+f()*260;w(l,v,W,.084,.013*m,W*1.83,"sine",G)}else{const W=s>.5?1820+f()*1860:952+f()*643;T(v,W,.097,.088*m,G,"bandpass",1.53,l)}}if(!c){if($-=ye,Y-=ye,K-=ye,$<0)if($=(1.7+f()*5.6)*(o.climate?.season==="bloom"?.78:1),s>.35&&t>.24&&m<.4){const G=1150+f()*845,W=f()*1.58-.79,D=.11+.12*f();for(let ce=0;ce<3;ce++){const ge=G*(1+.14*ce);w(l,v+ce*D,ge,D*.87,.033,ge*(ce===2?.77:1.32),"sine",W,.038)}}else me>.47&&m<.4&&t>.37&&w(l,v,1024,.59,.017,579,"triangle",.43,.166);if(Y<0&&(Y=.68+f()*1.71,E>.09)){const G=108+f()*118,W=f()*1.24-.62;for(let D=0;D<3;D++){const ce=v+D*.194,ge=G*(.82+f()*.37);w(l,ce,ge,.255,.029*E,ge*(D===2?.84:1.1),"triangle",W,.068),w(l,ce,ge*3,.229,.009*E,ge*2.92,"sine",W,.062)}}if(K<0){if(K=2.8+f()*5.54,o.aboard)w(l,v,238+f()*78,.72,.041,148,"triangle",.33,.16),T(v+.04,489,.94,.198,-.19,"bandpass",3.3,l);else if(xe>.22&&t>.24){const G=_<0?-176:158,W=o.camera?.matrixWorld?.elements,D=Math.max(-.8,Math.min(.8,((G-_)*(W?.[0]??1)-L*(W?.[2]??0))/17));T(v,360,.22,.21*xe,D,"bandpass",1.3,l),w(l,v,158,.18,.043*xe,72,"triangle",D),T(v+.15,863,.16,.13*xe,D,"bandpass",1.3,l)}}}}}function Ye(){if(!q){q=!0;for(const n of["pointerdown","keydown","touchend"])ie?.removeEventListener(n,Be,!0);ee?.removeEventListener("visibilitychange",Ce);for(const{s:n}of b)n.stop(),n.disconnect();b.length=0,e&&e.state!=="closed"&&e.close()?.catch?.(()=>{})}}return{unlock:ae,setPaused:Q,setVolume:se,cue:R,update:De,dispose:Ye,duoScore:ze}}export{Wt as createAtmosphere};
