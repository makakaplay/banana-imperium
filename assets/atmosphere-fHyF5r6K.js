import{h as ut,a as qe,V as Xe,C as De,ar as Re,as as Oe,df as dt,t as ft,cX as pt,a9 as ht,L as mt,ab as vt,at as Ve,d7 as gt,eB as Ke,dq as yt,dh as xt,bv as wt,bz as Ye,e2 as bt,dC as kt,aB as Mt,M as St}from"./three-core-N3QHc8-h.js";const Z=256;let Je;function zt(){let e=73408;const v=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,p=Z-1,a=Z*Z,i=new Float32Array(a),x=new Float32Array(a),k=c=>Math.min(1,Math.max(0,c)),w=c=>c*c*(3-2*c);function L(c,f,y){let S=0;for(let u=f,h=y;u<=128;u*=2,h*=.55){const d=new Float32Array(u*u);for(let s=0;s<d.length;s++)d[s]=v()-.5;const r=u/Z;for(let s=0;s<Z;s++){const A=r*s,O=A|0,B=w(A-O),I=O*u,D=(O+1)%u*u;for(let F=0;F<Z;F++){const j=r*(F+s*S&p),G=j|0,W=w(j-G),Q=(G+1)%u,X=d[I+G]+(d[I+Q]-d[I+G])*W,Y=d[D+G]+(d[D+Q]-d[D+G])*W;c[F+s*Z]+=h*(X+(Y-X)*B)}}S=S?0:1}}L(i,4,.43),L(x,8,.5);for(const c of[8,16,32]){const f=new Float32Array(a),y=Z/c;for(let u=0;u<c;u++)for(let h=0;h<c;h++){const d=y*(h+v()),r=y*(u+v()),s=y*(.49+.43*v()),A=1/(s*s),O=.67+v()*.33;for(let B=Math.floor(r-s);B<=r+s;B++)for(let I=Math.floor(d-s);I<=d+s;I++){const D=1-A*((B-r)*(B-r)+(I-d)*(I-d)),F=(I&p)+(B&p)*Z;D>0&&(f[F]=Math.max(f[F],D*O))}}const S=1.8/c;for(let u=0;u<a;u++)i[u]+=S*(f[u]-.42)}const g=new Uint8Array(4*a);for(let c=0;c<Z;c++)for(let f=0;f<Z;f++){const y=c*Z+f,S=i[c*Z+(f+1&p)]-i[c*Z+(f-1&p)],u=i[y+Z&a-1]-i[y-Z&a-1];g[4*y]=Math.round(255*k(.5+i[y])),g[4*y+1]=Math.round(255*k(.5+x[y])),g[4*y+2]=Math.round(255*k(.5-S*5.9)),g[4*y+3]=Math.round(255*k(.5-u*5.9))}return g}function At(){Je??=zt();const e=new pt(Je,Z,Z);return e.name="Nubes • billows, turbulence, slope",e.wrapS=e.wrapT=ht,e.generateMipmaps=!0,e.minFilter=mt,e.magFilter=vt,e.needsUpdate=!0,e}const Tt=`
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
`,Ct=`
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
`;function Ft(){const e={uZenith:{value:new De},uHorizon:{value:new De},uSun:{value:new Xe},uClouds:{value:At()},uClimate:{value:new qe},uLiving:{value:new qe},uTime:{value:new Xe},uWeather:{value:new qe},uStrike:{value:new ut(.61,-.7924)}},v=new Re({uniforms:e,defines:{SKY_SINGLE_SHEET:0},depthWrite:!1,vertexShader:Tt,fragmentShader:Ct}),p=new Oe;p.setAttribute("position",new dt([-1,-1,0,3,-1,0,-1,3,0],3));const a=new ft(p,v);return a.renderOrder=900,a.frustumCulled=!1,a.name="Небо • Mare incognitum",a}function qt(e){const a=new Float32Array(300),i=new Float32Array(100);for(let y=0;y<i.length;y++)i[y]=(y+131)*.61803398875%1;const x=new Oe,k=new Ve(a,3).setUsage(gt);x.setAttribute("position",k),x.setAttribute("seed",new Ve(i,1));const w={uAir:{value:new qe},uSeason:{value:new qe}},L=new Re({uniforms:w,transparent:!0,depthWrite:!1,toneMapped:!1,vertexShader:`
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
    `}),g=new Ke(x,L);g.name="Лепестки • дождевые всплески",g.frustumCulled=!1,g.renderOrder=5,g.visible=!1,e.add(g);let c=1/0,f=1/0;return function(S,u,h,d,r,s,A,O,B,I){const D=s>.17;if(g.visible=!!(u?.height&&I>.001&&(D||B>.08)),!g.visible)return;const F=Math.floor(S.position.x/1.48)-5,j=Math.floor(S.position.z/1.48)-5;if(F!==c||j!==f){for(let W=0;W<10;W++)for(let Q=0;Q<10;Q++){const X=F+Q,Y=j+W;if(X>=c&&X<c+10&&Y>=f&&Y<f+10)continue;const ae=((X%10+10)%10+10*((Y%10+10)%10))*37%100,de=(X+.19+i[ae]*.62)*1.48,re=(Y+.13+i[ae]*17%1*.74)*1.48,ee=u.height(de,re);k.setXYZ(ae,de,Number.isFinite(ee)&&ee>0?ee:-80,re)}c=F,f=j,k.needsUpdate=!0}const G=D?Math.min(1,(s-.17)*5):B*Math.max(0,1-s/.17);x.setDrawRange(0,Math.ceil(I*i.length)),w.uAir.value.set(d,r,s,A),w.uSeason.value.set(O,G,h?.domElement?.height||540,D?1:0)}}const $e={macaque:[607,362,.135,3,.155,"triangle"],capybara:[638,811,.123,2,.178,"sine"],sloth:[1230,986,.448,1,0,"sine"],toucan:[537,383,.141,3,.242,"triangle"],parrot:[1271,681,.28,2,.265,"triangle"],flamingo:[345,286,.32,2,.394,"triangle"],deer:[739,568,.331,1,0,"triangle"],frog:[259,108,.124,3,.149,"triangle"],tapir:[813,1211,.32,1,0,"sine"],gull:[979,564,.538,2,.529,"triangle"],pigeon:[456,290,.352,2,.352,"sine"],quetzal:[1049,1648,.421,2,.404,"sine"],dolphin:[1020,2240,.231,2,.226,"sine"],whale:[189,98,1.951,1,0,"sine"],cat:[556,384,.471,1,0,"triangle"],dog:[288,131,.167,2,.249,"triangle"]},et={butterfly:[3849,.095],dragonfly:[312,.38],rabbit:[827,.086],lizard:[1843,.122],iguana:[1731,.39],crab:[2201,.089],turtle:[650,.163],seaTurtle:[369,.27],shoal:[820,.29],angelfish:[589,.17],ray:[397,.44],octopus:[286,.32],jellyfish:[302,.27],seahorse:[447,.134]},tt={banana:[0,4,7,9,7,null,12,9,4,2],roman:[7,7,null,12,11,7,4,2,4,null],ocean:[12,null,9,7,4,null,2,4,7,0],lantern:[16,null,19,null,21,19,null,14,null,12],harvest:[4,0,4,null,7,9,12,null,9,7],bard:[2,5,9,null,7,5,2,0,2,null]},at=({pan:e,distance:v})=>{const p=Number.isFinite(e)?Math.min(1,Math.max(-1,e)):0,a=Number.isFinite(v)?Math.max(0,v):0;return{stereo:p,metres:a}};function Pt({tone:e,rustle:v,ambient:p,music:a,random:i}){let x=-1,k=-1;function w(g,c,f){if(g<x)return;const{stereo:y,metres:S}=at(c),u=c.species,h=(f?.21:1)/(1+(S/8)**2);if(h<.028)return;const d=.956+.095*i();if(Object.hasOwn($e,u)){const[r,s,A,O,B,I]=$e[u];for(let D=0;D<O;D++){const F=r*d*(1+Math.sin(D*3.93)*.081),j=g+D*B;e(p,j,F,A,.047*h,s*d*(1+D*.054),I,y,A*.26),(u==="frog"||u==="macaque"||u==="parrot"||u==="whale")&&e(p,j,F*2.08,A*.91,.012*h,s*2.02,"sine",y,A*.19)}}else if(Object.hasOwn(et,u)){const[r,s]=et[u];v(g,r*d,s,.051*h,y,"bandpass",1.65,p),(u==="crab"||u==="dragonfly")&&v(g+.13,r,.07,.033*h,y,"bandpass",2.21,p)}else return;x=g+.7+i()*.46}function L(g,c){if(g<k)return;const{stereo:f,metres:y}=at(c),S=c.festival;if(y>34||!Object.hasOwn(tt,S))return;k=g+3.1;const u=1/(1+(y/11)**2),h=tt[S];for(let d=0;d<h.length;d++){if(h[d]==null)continue;const r=293.66477*Math.pow(2,h[d]/12),s=g+.262*d;if(S==="lantern")e(a,s,r,.923,.055*u,r*.998,"sine",f,.057),e(a,s,r*2.517,.36,.011*u,r*2.521,"sine",f);else{const A=S==="roman"||S==="ocean";e(a,s,r,A?.57:.418,.063*u,A?r*1.012:r*.998,A||S==="bard"?"triangle":"sine",f,A?.069:.009),d%3===0&&e(a,s,r*.25,.27,.058*u,r*.193,"triangle",f*.5)}}}return{animal:w,festival:L}}const Lt=2*Math.PI,ue=e=>Math.min(1,Math.max(0,e)),pe=(e,v,p)=>{const a=ue((p-e)/(v-e));return a*a*(3-2*a)},Fe=(e,v,p)=>e+(v-e)*p,Qe=e=>()=>(e=Math.imul(1664525,e)+1013904223>>>0)/4294967296,ot={off:0,low:1,medium:2,high:3,ultra:4};function it(e,v){return e===!1?0:typeof e=="number"?e<=1?Math.ceil(ue(e)*4):Math.min(4,Math.round(e)):ot[e]??ot[v]??2}const nt={clear:[.15,.12,0,0,0],wind:[.3,.76,0,.03,0],cloudy:[.72,.38,0,.12,0],fog:[.59,.07,0,1,0],rain:[.82,.54,.67,.3,0],storm:[1,1,1,.46,1]};function st(e){const v=e?2400:280,p=Qe(e?3011:911),a=new Float32Array(v*(e?6:3));for(let w=0;w<a.length;){const L=p(),g=p(),c=p();a[w++]=L,a[w++]=g,a[w++]=c,e&&(a[w++]=L,a[w++]=g+1,a[w++]=c)}const i=new Oe;i.setAttribute("position",new Ve(a,3));const x=new Re({defines:e?{DROPS:1}:{},uniforms:{uState:{value:new qe},uAmount:{value:0}},transparent:!0,depthWrite:!1,toneMapped:!1,blending:e?wt:Ye,vertexShader:`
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
    `}),k=e?new bt(i,x):new Ke(i,x);return k.frustumCulled=!1,k.renderOrder=5,k.name=e?"Дождь":"Пыльца и светляки",k}function jt(e){const v=new Oe,p=new Float32Array(384);v.setAttribute("position",new Ve(p,3)),v.setDrawRange(0,0);const a=new Re({uniforms:{uTime:{value:0},uPower:{value:0},uResolution:{value:720}},transparent:!0,blending:Ye,depthWrite:!1,toneMapped:!1,vertexShader:`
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
    `}),i=new Ke(v,a);i.frustumCulled=!1,i.visible=!1,i.name="Roma • aureolae",e.add(i);const x=new kt(new Mt(10.5,10.5).rotateX(-Math.PI/2),new Re({uniforms:a.uniforms,transparent:!0,blending:Ye,depthWrite:!1,toneMapped:!1,vertexShader:`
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
      `}),128);x.name="Roma • pools of firelight",x.count=0,x.frustumCulled=!1,x.visible=!1,e.add(x);let k=null;const w=new St,L=new Xe;return function(c,f,y,S,u){if(i.visible=x.visible=!1,!u){k=null;return}if(S<.01)return;const h=k?.parent===c?k:c.children.find(d=>d.name==="Roma • portus, fora et ager");if(!(!h||!h.visible)){if(h!==k){k=h;let d=0;x.count=0,h.updateWorldMatrix(!0,!0),h.traverse(r=>{if(!(!r.isInstancedMesh||!r.name.endsWith("leaf:0:glow")))for(let s=0;s<r.count&&d<p.length/3;s++){if(r.instanceColor?r.instanceColor.getY(s)>.52:s%2)continue;r.getMatrixAt(s,w),L.setFromMatrixPosition(w).applyMatrix4(r.matrixWorld),L.toArray(p,d*3),d++;const A=w.elements[5]/.451;A>.65&&A<1.6&&(w.makeTranslation(L.x,L.y-2.191*A+.129,L.z),x.setMatrixAt(x.count++,w))}}),v.attributes.position.needsUpdate=!0,v.setDrawRange(0,d),x.instanceMatrix.needsUpdate=!0}i.visible=v.drawRange.count>0,x.visible=x.count>0,a.uniforms.uPower.value=S*.73,a.uniforms.uTime.value=y,a.uniforms.uResolution.value=f.domElement?.height||720}}}function _t(e){let v=-1,p=0,a=1/0,i=1/0,x=1/0,k=0;return(w,L,g,c,f,y,S,u)=>{const h=g==null&&L==="low"?0:it(g,L),d=[0,512,1024,1536,2048][h],r=w.shadow;if(!r||!e?.shadowMap)return;if(v!==h&&(v=h,e.shadowMap.enabled=w.castShadow=d>0,r.map&&r.map.width!==d&&(r.map.dispose(),r.map=null),d)){r.mapSize.set(d,d);const A=r.camera,O=[0,17,32,41,50][h];A.left=A.bottom=-O,A.top=A.right=O,A.near=1,A.far=214,A.updateProjectionMatrix(),r.bias=-2e-4,r.normalBias=.036,r.autoUpdate=!1,r.needsUpdate=!0}if(!d)return;p+=c,c>0&&(k=Fe(k,pe(.032,.077,c),.2));const s=[0,.088,.05,.029,.015][h]+(u?.23*k:0);(p>=s||Math.abs(x-S)>.002||Math.abs(a-f)+Math.abs(i-y)>.36)&&(r.needsUpdate=!0,p=0,a=f,i=y,x=S)}}const We={dark:661049,nightHaze:2440793,jungleSky:746125,romanSky:1398945,seaSky:481684,jungleHaze:10407630,romanHaze:15912884,seaHaze:10407643,violet:5454963,apricot:16749400,ash:8887731,squall:3425878,soil:10060645,grass:8229733,sand:12755065,sun:16773327,rose:16753755,moon:10338303,cloud:14805498,skylight:14282239,early:16307650,silver:11060981};for(const e in We)We[e]=new De(We[e]);function Nt({scene:e,renderer:v,quality:p="medium"}){const a=new yt;a.name="Mare incognitum • atmosphere";const i=Ft(),x=st(!0),k=st(!1),w=i.material.uniforms;a.add(i,x,k),e.add(a);const L=jt(a),g=_t(v),c=Rt(),f=qt(a),y=new De,S=w.uSun.value,u=e.fog,h=e.background,d=h?.isColor?h.clone():null;e.fog=new xt(11323860,.0031),h?.isColor||(e.background=new De(11323860));const r=new Float32Array(9),s=new Float32Array(r.length);let A=-1,O=0,B=!0,I=0,D=0,F=0,j=0,G=-1,W=!1,Q=!1,X=7.1,Y=10,ae=!1,de,re=0,ee=0;const le=Qe(810),oe={daylight:1,overcast:0,wet:0,wind:0,mist:0,bloom:0};function ke(ne,K){if(Q)return oe;const{camera:J,sun:$,hemi:Ce,x:Ee=0,z:Me=0,region:Ie="jungle",clock:z=.33,time:C=0,settings:E={},weather:Ue="clear"}=K,Pe=E.quality??p,he=K.free?J.position.x:Ee,Se=K.free?J.position.z:Me,n=K.free?he>112?"rome":he<-130?"jungle":"sea":Ie,o=B||G===C||W||K.paused?0:Math.min(.25,Math.max(0,ne));G=C;const t=Math.max(0,Math.min(ne,.25)),l=B?1:1-Math.exp(-t*(E.dayTime!=null&&K.survey?2.1:1.04)),T=Math.abs(he-re)+Math.abs(Se-ee)>80;re=he,ee=Se;const P=B||T?1:1-Math.exp(-t*1.65),M=K.climate;M?(s[0]=M.overcast,s[1]=M.wind,s[2]=M.rain,s[3]=M.fog,s[4]=M.storm,s[5]=M.wetness,s[6]=M.heat,s[7]=M.rainbow,s[8]=M.season==="bloom"?1:0):(s.set(nt[Ue]??nt.clear),s[5]=s[2],s[6]=s[7]=s[8]=0);for(let be=0;be<r.length;be++)r[be]=Fe(r[be],s[be],l);F=Fe(F,n==="jungle"?1:0,P),j=Fe(j,n==="rome"?1:0,P);const[N,q,b,R,me,se,ze,ie,ge]=r,ye=Number.isFinite(E.weatherFx)?ue(E.weatherFx):1,Le=E.animateLights!==!1&&!E.reduceMotion,fe=!K.sheltered&&!K.motion?.diving;B&&(I=C*.0015),I+=o*(68e-5+.0043*q)*(E.reduceMotion?.26:1),D+=o*q,B=!1;const xe=(z-.25)*Lt,we=.91*Math.sin(xe),Ne=Math.cos(xe),V=-.416*Math.sin(xe);S.set(.61*Ne+.7924*V,we,.61*V-.7924*Ne).normalize();const H=pe(-.15,.31,we),ce=pe(-.23,-.025,we)*(1-pe(.03,.46,we));if(oe.daylight=H,oe.overcast=N,oe.wet=se,oe.wind=q,oe.mist=R,oe.bloom=ge,M)w.uStrike.value.set(Math.sin(M.bearing),Math.cos(M.bearing)),O=Fe(O,M.flash,1-Math.exp(-t*10)),me>.58&&o>0&&M.strike!==A&&M.strikeAge>=1.15&&M.strikeAge<1.6&&(c.cue("thunder",{sheltered:K.sheltered}),A=M.strike);else{if(me>.58&&(X-=o),X<0){Y=0,X=9+le()*17,ae=!0;const be=X*1.92;w.uStrike.value.set(Math.sin(be),Math.cos(be))}Y+=o,ae&&Y>1.17&&(c.cue("thunder",{sheltered:K.sheltered}),ae=!1),O=me*pe(0,.15,Y)*(1-pe(.15,.83,Y))}const je=!Le||E.reduceFlashes?0:ye*O*(fe?1:.21),m=We,U=w.uZenith.value,_=w.uHorizon.value;U.copy(m.seaSky).lerp(m.jungleSky,F).lerp(m.romanSky,j).lerp(m.ash,N*N*.6).lerp(m.squall,b*.83).lerp(m.dark,1-H).lerp(m.violet,ce*ce*.63),_.copy(m.seaHaze).lerp(m.jungleHaze,F).lerp(m.romanHaze,j).lerp(m.ash,N*.66).lerp(m.squall,b*.68).lerp(m.nightHaze,1-H).lerp(m.apricot,ce*(1-.64*N)*.91),_.lerp(m.apricot,.19*ze*H),U.lerp(_,R*.91);const te=C%31,ve=Le&&H<.27?pe(.02,.23,te)*(1-pe(.93,1.42,te)):0;w.uLiving.value.set(ie,ve,ze,b*ye),w.uClimate.value.set(N,R,je,ce),w.uTime.value.set(C,I,H);const Ge=Number.isFinite(E.clouds)?ue(E.clouds):{low:.25,medium:.5,high:.8,ultra:1}[Pe]??.5,Ze=Ge<.35?1:0;i.material.defines.SKY_SINGLE_SHEET!==Ze&&(i.material.defines.SKY_SINGLE_SHEET=Ze,i.material.needsUpdate=!0),w.uWeather.value.set(q,b,me,Ge>=.92?6:Ge>=.67?4:Ze?1:2),e.fog.color.copy(_),e.background.copy(_),e.fog.density=.00166+.00176*F+72e-5*j+.0097*R+.00124*b;const rt=we<-.058?-1:1,He=1.5;$.target.position.set(Math.round(he/He)*He,Math.max(1,J.position.y-2.7),Math.round(Se/He)*He),$.target.updateMatrixWorld(),$.position.copy(S).multiplyScalar(rt),$.position.y=Math.max(.205,$.position.y),$.position.normalize().multiplyScalar(103).add($.target.position),$.color.copy(m.sun).lerp(m.rose,ce*.89).lerp(m.cloud,N*.84).lerp(m.moon,1-H);const lt=(2.76-.33*F+.13*j)*(1-.83*N);$.intensity=Fe(.45*(1-.54*b),lt,H)+je*.96,Ce.color.copy(m.skylight).lerp(m.early,ce*.66).lerp(m.silver,1-H),y.copy(m.soil).lerp(m.grass,F).lerp(m.sand,j),Ce.groundColor.copy(y).lerp(m.squall,(1-H)*.64),Ce.intensity=(.85+1.18*H+.125*F+.07*j)*(1-.27*b)+je*.38,de=$,g($,Pe,E.shadows,o,he,Se,z,E.adaptive!==!1);const ct=it(E.particles,Pe),_e=Number.isFinite(E.particles)?ue(E.particles):ct*.25;return x.visible=fe&&b>.012&&_e*ye>0,k.visible=fe&&b<.56&&_e>0&&F>.12,f(J,K.world,v,C,q,b,H,ge,F,fe&&!E.reduceMotion?_e*ye:0),x.geometry.setDrawRange(0,2*Math.floor(2400*ye*_e*(.47+b*.53))),k.geometry.setDrawRange(0,Math.floor(280*_e)),x.material.uniforms.uState.value.set(C,D,H,q),x.material.uniforms.uAmount.value=b*(.75+.25*H)*Math.sqrt(ye),k.material.uniforms.uState.value.set(C,D,H,q),k.material.uniforms.uAmount.value=F*(1-pe(.05,.56,b))*(.87-.59*H),L(e,v,Le?C:0,1-H,n==="rome"&&E.animateLights!==!1),c.update(o,K,H,F,j,b,q,me,he,Se),oe}function Te(){Q||(Q=!0,c.dispose(),a.removeFromParent(),a.traverse(ne=>{ne.isInstancedMesh&&ne.dispose(),ne.geometry?.dispose(),ne.material?.dispose()}),w.uClouds.value.dispose(),e.fog=u,e.background=h,d&&h.copy(d),de?.shadow&&(de.shadow.autoUpdate=!0,de.shadow.dispose()))}return{update:ke,dispose:Te,setVolume:c.setVolume,cue:c.cue,unlock:c.unlock,setPaused(ne){W=!!ne,c.setPaused(W)}}}const Be={jungle:[0,7,9,null,12,9,7,null,4,2,null,null,0,4,7,9,null,14,12,7,null,4,2,null],sea:[7,null,12,14,16,null,9,7,null,4,null,2,0,null,7,9,null,14,12,null,9,7,null,null],rome:[12,7,5,4,null,2,4,5,null,7,9,null,12,14,16,14,null,12,7,null,4,2,0,null],night:[0,null,null,7,null,9,12,null,null,9,null,null,5,null,4,null,null,2,-3,null,0,null,null,null]},Dt=[-12,-15,-19,-17,-12,-15,-17,-12],Ae=e=>293.66477*Math.pow(2,e/12);function Rt(){let e,v,p,a,i,x,k,w,L=!1,g=!1,c=!1;const f=Qe(1597),y=[];let S=.55,u=.37,h=.72,d=.75,r=!1,s=!1,A=.31,O,B,I=0,D=!1,F=!1,j=!1,G=-1,W=0,Q=.49,X=1.08,Y=1.32,ae=1,de=!1;const re=typeof window>"u"?null:window,ee=re?.document;function le(n,o=1){const t=e.createGain();return t.gain.value=o,t.connect(n),t}function oe(n,o){if(!e.createStereoPanner||o===0)return n;const t=e.createStereoPanner();return t.pan.value=o,t.connect(n),t}function ke(n,o,t=.045){if(!n||L)return;const l=e.currentTime;n.gain.setTargetAtTime(o,l,t)}function Te(){if(!e||L)return;const n=r||ee?.hidden;ke(v,n?0:S,n||S===0?.012:.027),ke(a,h,h===0?.012:.045),ke(i,d*(g?.13:1),d===0?.012:.16),ke(p,g?u*.24:u,u===0?.012:.18)}function ne(n={}){const o=S,t=u,l=h,T=d,P=r;Number.isFinite(n.volume)&&(S=ue(n.volume)),Number.isFinite(n.music)&&(u=ue(n.music)),Number.isFinite(n.effects)&&(h=ue(n.effects)),Number.isFinite(n.ambient)&&(d=ue(n.ambient)),r=!!(n.muted||n.mute),(S!==o||u!==t||h!==l||d!==T||r!==P)&&Te()}function K(n){g=!!n,de!==g&&(de=g,Te(),G=-1)}function J(n,o,t,l="bandpass",T=i){const P=e.createBufferSource(),M=e.createBiquadFilter(),N=le(oe(T,t),0);P.buffer=k,P.loop=!0,M.type=l,M.frequency.value=n,M.Q.value=o,P.connect(M),M.connect(N),P.start(0,f()*2),y.push({s:P,f:M,v:N})}function $(){if(!L)try{if(!e){const n=re?.AudioContext||re?.webkitAudioContext;if(!n)return;e=new n;const o=e.createDynamicsCompressor();o.threshold.value=-12,o.knee.value=9,o.ratio.value=5,o.attack.value=.004,o.release.value=.24,o.connect(e.destination),v=le(o,0),p=le(v,0),a=le(v,0),i=le(v,0),x=Pt({tone:z,rustle:C,ambient:i,music:p,random:f});const t=e.createDelay(1);t.delayTime.value=.36,w=le(t,.17),t.connect(p),t.connect(le(t,.18)),k=e.createBuffer(1,Math.floor(e.sampleRate*3.1),e.sampleRate);const l=k.getChannelData(0);for(let T=0;T<l.length;T++)l[T]=f()*2-1;J(285,.54,-.22,"lowpass"),J(1180,.84,.38),J(3670,.85,-.13),J(255,.76,.17),J(4590,10.6,-.46),J(576,.66,.23),J(406,2.4,-.14),J(151,3.8,0,"bandpass",a),J(192,.72,.1,"lowpass"),Te(),ee?.addEventListener("visibilitychange",Ce)}e.state!=="running"&&e.resume()?.catch?.(()=>{}),s=!0}catch{}}function Ce(){!e||L||(Te(),ee?.hidden?(e.suspend()?.catch?.(()=>{}),G=-1):s&&e.resume()?.catch?.(()=>{}))}function Ee(){(!e||e.state!=="running")&&$()}for(const n of["pointerdown","keydown","touchend"])re?.addEventListener(n,Ee,{capture:!0,passive:!0});const Me=[];function Ie(n,o,t){const l=e.currentTime;for(let T=Me.length-1;T>=0;T--)Me[T]<=l&&Me.splice(T,1);return Me.length>=(t===a?36:30)?!1:(Me.push(n+o+.025),!0)}function z(n,o,t,l,T,P=t,M="sine",N=0,q=.011){if(!Ie(o,l,n))return;const b=e.createOscillator(),R=le(oe(n,N),0);n===p&&R.connect(w),b.type=M,b.frequency.setValueAtTime(t,o),t!==P&&b.frequency.exponentialRampToValueAtTime(P,o+l*.87),R.gain.setValueAtTime(1e-5,o),R.gain.exponentialRampToValueAtTime(Math.max(2e-5,T),o+Math.min(l*.4,q)),R.gain.exponentialRampToValueAtTime(1e-5,o+l),b.connect(R),b.start(o),b.stop(o+l+.024)}function C(n,o,t,l,T=0,P="bandpass",M=.66,N=a){if(!Ie(n,t,N))return;const q=e.createBufferSource(),b=e.createBiquadFilter(),R=le(oe(N,T),0);q.buffer=k,q.loop=!0,b.type=P,b.frequency.value=o,b.Q.value=M,R.gain.setValueAtTime(0,n),R.gain.linearRampToValueAtTime(l,n+Math.min(.07,t*.17)),R.gain.exponentialRampToValueAtTime(2e-5,n+t),q.connect(b),b.connect(R),q.start(n,f()*2),q.stop(n+t+.012)}function E(n,o={}){if(!e||!s||L||r||S===0||ee?.hidden)return;const t=e.currentTime+.006;if(n==="animal"){d>0&&!g&&x?.animal(t,o,c);return}if(n==="festival"){u>0&&!g&&x?.festival(t,o);return}if(n==="thunder"){if(d===0||g)return;const l=o.sheltered?.32:1;C(t,146,3.8,.59*l,.26,"lowpass",1.8,i),C(t+.29,79,4.4,.73*l,-.22,"lowpass",1.57,i),z(i,t+.08,65,2.8,.031*l,27,"triangle",-.13,.11);return}if(h!==0)switch(n){case"trade":for(const[l,T]of[[0,1244],[.078,1568],[.168,1975]])z(a,t+l,T,.46,.085,T*1.003),z(a,t+l,T*2.35,.17,.026);C(t,4260,.17,.085);break;case"harvest":C(t,2470,.26,.23),C(t+.09,1120,.35,.15,.25),z(a,t+.055,491,.2,.094,695),z(a,t+.135,825,.3,.083,891);break;case"board":z(a,t,155,.16,.13,71,"triangle"),C(t+.04,740,.74,.43,-.14),z(a,t+.088,378,.47,.045,215,"triangle",.24,.058);break;case"inventory":C(t,1460,.32,.19),z(a,t+.037,718,.096,.065,386,"triangle");break;case"quest":[0,4,7,12].forEach((l,T)=>z(a,t+T*.116,Ae(l+12),.6,.089));break;case"dive":C(t,238,.55,.29,.12,"lowpass",1.8);for(let l=0;l<4;l++)z(a,t+l*.062,350+l*74,.15,.035,540+l*86,"sine",l%2?.28:-.24);break;case"cast":C(t,1520,.23,.22,.21),z(a,t+.22,609,.24,.046,332);break;case"race":[0,.16,.32].forEach((l,T)=>z(a,t+l,T===2?1011:573,.19,.075));break;case"reel":C(t,2320,.22,.21,.23,"bandpass",2.4),z(a,t+.08,415,.24,.055,638);break;case"find":case"cache":[0,5,9,12].forEach((l,T)=>z(a,t+T*.104,Ae(l+14),.45,.075)),C(t,405,.27,.15);break;case"splash":C(t,735,.58,.35,.19),C(t+.113,2650,.49,.108,-.14);break;case"jump":C(t,437,.18,.15),z(a,t,131,.106,.045,235);break;case"land":C(t,529,.19,.3),z(a,t,119,.18,.09,47);break;case"click":default:z(a,t,649,.087,.071,434,"triangle");break}}function Ue(n,o,t){const l=e.currentTime;G<l-.06&&(G=l+.04);const T=n<.27?Be.night:t>.57?Be.rome:o>.47?Be.jungle:Be.sea;for(;G<l+.38;){const P=T[W%24],M=Dt[Math.floor(W/6)%8],N=1-.39*(1-n),q=G,b=Math.sin(W*2.1)*.27;if(W%6===0&&(z(p,q,Ae(M-12),2.72,.1,Ae(M-12),"sine",-.15,.118),z(p,q+.015,Ae(M+7),1.85,.055,Ae(M+7),"triangle",.25,.12)),P!=null&&W%96<72){const R=Ae(P+(W%48>=24&&P>7?-12:0));z(p,q,R,1.44,.093*N,R*.998,"triangle",b,.019),z(p,q+.001,R*2.003,.46,.026*N,R*2,"sine",b),W%3===0&&z(p,q+.055,R*1.5,.87,.019,R*1.497,"sine",-b)}W%6===3&&t>.31&&z(p,q+.03,124,.146,.043,88,"sine"),G+=.327+.024*(1-n),W=(W+1)%96}}function Pe(n,o,t){if(n){E("splash");return}const l=e.currentTime+.009;z(a,l,(t?142:o?191:114)+f()*23,.132,.066,t?86:56,"triangle"),C(l,o?1387:t?762:843,o?.125:.228,o?.194:.146),!o&&!t&&C(l+.024,2800,.208,.073,-.2)}function he(n,o,t,l,T,P,M,N,q,b){ne(o.settings),o.paused!=null&&K(o.paused);const R=e&&s&&e.state==="running"&&!g&&!r&&S>0&&!ee?.hidden;R&&u>0&&Ue(t,l,T);const me=Math.hypot(q-(O??q),b-(B??b));if(O=q,B=b,c=!!o.sheltered,!R||!n||h===0&&d===0)return;const se=o.motion??{};if(!!se.diving!==j&&(j=!!se.diving,E(j?"dive":"splash")),h>0&&!o.aboard&&!o.free&&(se.airborne&&!D&&E("jump"),se.landed&&D&&E("land"),se.swimming&&!F&&E("splash"),D=!!se.airborne,F=!!se.swimming,!D&&me>0&&me<3.25)){I+=me;const m=F?1.95:se.sprint?2.16:1.55;I>=m&&(I%=m,j||Pe(F,T>.52,Math.abs(b)<7&&(Math.abs(q+162)<15||Math.abs(q-147)<19)))}if(ae+=n,ae<.12)return;const ze=ae;ae=0;const ie=(m,U,_)=>1-pe(0,_,Math.hypot(q-m,b-U)),ge=Math.max(1-l-T,ie(-162,0,86),ie(150,0,73)),ye=ie(-440,-105,68),Le=Math.max(ie(290,12.45,22),ie(375.44,6.64,17),ie(375.44,27.36,17)),fe=Math.max(ie(-176,0,43),ie(158,0,44)),xe=Math.max(ie(245,-6,57),ie(290,7,49),fe*.74)*(.14+.86*t),we=Number.isFinite(se.speed)?ue(se.speed/12):0,Ne=o.climate?.season==="rain",V=e.currentTime,H=.61+.23*Math.sin(V*1.06)+.16*Math.sin(V*1.86),ce=o.aboard?ue(Math.abs(o.speed??0)/10):0,je=[ge*(.13+.16*H+.104*ce)+.19*N,ge*(.049*H+.037*ce)+l*(.018+.021*M)*(.48+.52*H),P*(.075+.041*N+.026*l),.015+.152*M,l*(1-P)*(Ne?.78:1)*(.013+.091*(1-t))*(.31+.69*Math.pow(Math.sin(V*8.6),2)),.33*ye+.13*Le,xe*(.087+.051*t),(["jetski","speedboat"].includes(o.vessel)&&o.aboard?ce:o.ride&&!["bike","chariot"].includes(o.ride)?we:0)*.2,j?.27+.07*Math.sin(V*1.23):0];if(y.forEach(({v:m,f:U},_)=>{_===7&&U.frequency.setTargetAtTime(115+Math.max(ce,we*.8)*95,V,.26),_===2&&U.frequency.setTargetAtTime(c?743:ge>.67?2240:l>.47?3700:2890,V,.22);const te=c&&_!==7?_===2?.37:.23:1;ke(m,Math.max(0,je[_])*te*(j&&_!==8?.07:1),_===4?.054:.28)}),!(j||d===0)){if(A-=ze,P>.12&&A<0){A=.19+f()*(1.3-P*.84);const m=f()*1.62-.81;if(c)C(V,550,.13,.082*P,m,"lowpass",2.71,i),z(i,V,241,.145,.007*P,149,"triangle",m);else if(ge>.68){const U=460+f()*260;z(i,V,U,.084,.013*P,U*1.83,"sine",m)}else{const U=l>.5?1820+f()*1860:952+f()*643;C(V,U,.097,.088*P,m,"bandpass",1.53,i)}}if(!c){if(Q-=ze,X-=ze,Y-=ze,Q<0)if(Q=(1.7+f()*5.6)*(o.climate?.season==="bloom"?.78:1),l>.35&&t>.24&&P<.4){const m=1150+f()*845,U=f()*1.58-.79,_=.11+.12*f();for(let te=0;te<3;te++){const ve=m*(1+.14*te);z(i,V+te*_,ve,_*.87,.033,ve*(te===2?.77:1.32),"sine",U,.038)}}else ge>.47&&P<.4&&t>.37&&z(i,V,1024,.59,.017,579,"triangle",.43,.166);if(X<0&&(X=.68+f()*1.71,xe>.09)){const m=108+f()*118,U=f()*1.24-.62;for(let _=0;_<3;_++){const te=V+_*.194,ve=m*(.82+f()*.37);z(i,te,ve,.255,.029*xe,ve*(_===2?.84:1.1),"triangle",U,.068),z(i,te,ve*3,.229,.009*xe,ve*2.92,"sine",U,.062)}}if(Y<0){if(Y=2.8+f()*5.54,o.aboard)z(i,V,238+f()*78,.72,.041,148,"triangle",.33,.16),C(V+.04,489,.94,.198,-.19,"bandpass",3.3,i);else if(fe>.22&&t>.24){const m=q<0?-176:158,U=o.camera?.matrixWorld?.elements,_=Math.max(-.8,Math.min(.8,((m-q)*(U?.[0]??1)-b*(U?.[2]??0))/17));C(V,360,.22,.21*fe,_,"bandpass",1.3,i),z(i,V,158,.18,.043*fe,72,"triangle",_),C(V+.15,863,.16,.13*fe,_,"bandpass",1.3,i)}}}}}function Se(){if(!L){L=!0;for(const n of["pointerdown","keydown","touchend"])re?.removeEventListener(n,Ee,!0);ee?.removeEventListener("visibilitychange",Ce);for(const{s:n}of y)n.stop(),n.disconnect();y.length=0,e&&e.state!=="closed"&&e.close()?.catch?.(()=>{})}}return{unlock:$,setPaused:K,setVolume:ne,cue:E,update:he,dispose:Se}}export{Nt as createAtmosphere};
