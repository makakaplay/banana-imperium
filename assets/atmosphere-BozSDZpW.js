import{h as mt,a as Re,V as Xe,C as Ve,ar as We,as as Ke,df as vt,t as gt,cX as yt,a9 as xt,L as wt,ab as bt,at as Ye,d7 as kt,eB as $e,ef as Mt,dq as St,dh as zt,bv as At,bz as Qe,e2 as Tt,dC as Ct,aB as Ft,M as qt}from"./three-core-N3QHc8-h.js";import{l as Lt}from"./game-DBTmFXng.js";import{I as Pt,i as Dt}from"./adventure-world-Bf2cCjMb.js";import{s as _t,b as jt}from"./duo-dances-CN8eQr_M.js";import"./index-0uL1VZti.js";import"./three-webgl-u4CfVVVx.js";import"./navigation-D4QuefS7.js";import"./land-transport-DCo3M7Pj.js";import"./adventure-garage-DsyRdYOy.js";import"./economy-BZLdL3ZI.js";import"./duo-grip-BmdPnAvZ.js";import"./sweet-life-DH1JW2ZZ.js";import"./sweet-scene-De_gx4ls.js";import"./roman-places-DLbpa_H2.js";import"./roman-venues-D8xbkyHe.js";import"./avatar-Ba1meTue.js";import"./wardrobe-DO9bT_eF.js";import"./roman-wardrobe-cvwMoCQB.js";import"./team-BNWVoF8D.js";import"./together-home-WhzrUVQM.js";import"./together-sync-DHkSp2TR.js";import"./sweet-sync-ypXYhFIo.js";import"./together-bond-BHBLiUQj.js";import"./together-prefs-D0BmtiXO.js";import"./sweet-home-B747oGuu.js";import"./together-album-Dkvp4-lJ.js";import"./adventure-activities-DQmeyyCZ.js";import"./tycoon-core-D1aeHabj.js";import"./living-guide-DmCBdDE4.js";import"./roman-sync-Ct5oIbt_.js";import"./roman-transit-B0Ppp2f8.js";const Y=256;let at;function Rt(){let e=73408;const v=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,h=Y-1,o=Y*Y,s=new Float32Array(o),y=new Float32Array(o),z=l=>Math.min(1,Math.max(0,l)),M=l=>l*l*(3-2*l);function q(l,d,x){let k=0;for(let f=d,p=x;f<=128;f*=2,p*=.55){const r=new Float32Array(f*f);for(let u=0;u<r.length;u++)r[u]=v()-.5;const c=f/Y;for(let u=0;u<Y;u++){const m=c*u,_=m|0,O=M(m-_),P=_*f,U=(_+1)%f*f;for(let I=0;I<Y;I++){const F=c*(I+u*k&h),C=F|0,Z=M(F-C),$=(C+1)%f,ae=r[P+C]+(r[P+$]-r[P+C])*Z,oe=r[U+C]+(r[U+$]-r[U+C])*Z;l[I+u*Y]+=p*(ae+(oe-ae)*O)}}k=k?0:1}}q(s,4,.43),q(y,8,.5);for(const l of[8,16,32]){const d=new Float32Array(o),x=Y/l;for(let f=0;f<l;f++)for(let p=0;p<l;p++){const r=x*(p+v()),c=x*(f+v()),u=x*(.49+.43*v()),m=1/(u*u),_=.67+v()*.33;for(let O=Math.floor(c-u);O<=c+u;O++)for(let P=Math.floor(r-u);P<=r+u;P++){const U=1-m*((O-c)*(O-c)+(P-r)*(P-r)),I=(P&h)+(O&h)*Y;U>0&&(d[I]=Math.max(d[I],U*_))}}const k=1.8/l;for(let f=0;f<o;f++)s[f]+=k*(d[f]-.42)}const A=new Uint8Array(4*o);for(let l=0;l<Y;l++)for(let d=0;d<Y;d++){const x=l*Y+d,k=s[l*Y+(d+1&h)]-s[l*Y+(d-1&h)],f=s[x+Y&o-1]-s[x-Y&o-1];A[4*x]=Math.round(255*z(.5+s[x])),A[4*x+1]=Math.round(255*z(.5+y[x])),A[4*x+2]=Math.round(255*z(.5-k*5.9)),A[4*x+3]=Math.round(255*z(.5-f*5.9))}return A}function It(){at??=Rt();const e=new yt(at,Y,Y);return e.name="Nubes • billows, turbulence, slope",e.wrapS=e.wrapT=xt,e.generateMipmaps=!0,e.minFilter=wt,e.magFilter=bt,e.needsUpdate=!0,e}const Et=`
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
`,Nt=`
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
`;function Bt(){const e={uZenith:{value:new Ve},uHorizon:{value:new Ve},uSun:{value:new Xe},uClouds:{value:It()},uClimate:{value:new Re},uLiving:{value:new Re},uTime:{value:new Xe},uWeather:{value:new Re},uStrike:{value:new mt(.61,-.7924)}},v=new We({uniforms:e,defines:{SKY_SINGLE_SHEET:0},depthWrite:!1,vertexShader:Et,fragmentShader:Nt}),h=new Ke;h.setAttribute("position",new vt([-1,-1,0,3,-1,0,-1,3,0],3));const o=new gt(h,v);return o.renderOrder=900,o.frustumCulled=!1,o.name="Небо • Mare incognitum",o}function Ht(e){const o=new Float32Array(300),s=new Float32Array(100);for(let r=0;r<s.length;r++)s[r]=(r+131)*.61803398875%1;const y=new Ke,z=new Ye(o,3).setUsage(kt);y.setAttribute("position",z),y.setAttribute("seed",new Ye(s,1));const M=Pt.volcano,q=M.x-2.46,A=M.z-1.6,l=new Xe(q,Dt(M,q,A)+.29,A),d={uAir:{value:new Re},uSeason:{value:new Re},uVent:{value:l}},x=new We({uniforms:d,transparent:!0,depthWrite:!1,toneMapped:!1,vertexShader:`
      attribute float seed;
      uniform vec4 uAir;    // time, wind, rain, daylight
      uniform vec4 uSeason; // bloom, amount, height, mode (bract/rain/steam)
      uniform vec3 uVent;
      varying vec4 vInk;
      varying vec3 vLife;
      void main(){
        float t=uAir.x;
        vec3 p=position;
        float age,scale;
        float a=(1.-smoothstep(4.4,7.,length(cameraPosition.xz-p.xz)))*uSeason.y;
        vec3 ink;
        if(uSeason.w>1.5){
          age=fract(seed*37.+t*(.092+.048*seed));
          float turn=seed*93.+age*4.7;
          float width=.38+age*(.91+.79*seed);
          p=uVent+vec3(cos(turn)*width,age*(11.5+seed*3.41),sin(turn)*width);
          p.xz+=vec2(.91,.42)*age*age*(2.5+13.*uAir.y);
          scale=1.36+(4.+seed*5.5)*age;
          a=uSeason.y*smoothstep(.0,.13,age)*(1.-smoothstep(.31,1.,age))*.33;
          a*=smoothstep(3.,7.,length(cameraPosition-p));
          ink=mix(vec3(.096,.048,.061),vec3(.39,.38,.433),age)*(.35+uAir.w);
        }else if(uSeason.w>.5){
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
        gl_PointSize=clamp(scale*uSeason.z/max(1.,-mv.z),2.,uSeason.w>1.5?112.:38.);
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
        if(uSeason.w>1.5){
          a=1.-smoothstep(.018,.235,dot(p,p));
        }else if(uSeason.w>.5){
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
    `}),k=new $e(y,x);k.name="Лепестки • дождевые всплески",k.frustumCulled=!1,k.renderOrder=5,k.visible=!1,e.add(k);let f=1/0,p=1/0;return function(c,u,m,_,O,P,U,I,F,C,Z=!1){const $=P>.17;if(Z&&!$&&F<.08&&C>.001){const re=1-Mt.smoothstep(c.position.distanceToSquared(l),5184,13225);if(re>.001){k.visible=!0,y.setDrawRange(0,Math.ceil(C*48)),d.uAir.value.set(_,O,P,U),d.uSeason.value.set(0,re*(1-P/.17),m?.domElement?.height||540,2);return}}if(k.visible=!!(u?.height&&C>.001&&($||F>.08)),!k.visible)return;const ae=Math.floor(c.position.x/1.48)-5,oe=Math.floor(c.position.z/1.48)-5;if(ae!==f||oe!==p){for(let re=0;re<10;re++)for(let ne=0;ne<10;ne++){const ee=ae+ne,K=oe+re;if(ee>=f&&ee<f+10&&K>=p&&K<p+10)continue;const ge=((ee%10+10)%10+10*((K%10+10)%10))*37%100,Q=(ee+.19+s[ge]*.62)*1.48,ye=(K+.13+s[ge]*17%1*.74)*1.48,Me=u.height(Q,ye);z.setXYZ(ge,Q,Number.isFinite(Me)&&Me>0?Me:-80,ye)}f=ae,p=oe,z.needsUpdate=!0}const ce=$?Math.min(1,(P-.17)*5):F*Math.max(0,1-P/.17);y.setDrawRange(0,Math.ceil(C*s.length)),d.uAir.value.set(_,O,P,U),d.uSeason.value.set(I,ce,m?.domElement?.height||540,$?1:0)}}const ot={macaque:[607,362,.135,3,.155,"triangle"],capybara:[638,811,.123,2,.178,"sine"],sloth:[1230,986,.448,1,0,"sine"],toucan:[537,383,.141,3,.242,"triangle"],parrot:[1271,681,.28,2,.265,"triangle"],flamingo:[345,286,.32,2,.394,"triangle"],deer:[739,568,.331,1,0,"triangle"],frog:[259,108,.124,3,.149,"triangle"],tapir:[813,1211,.32,1,0,"sine"],gull:[979,564,.538,2,.529,"triangle"],pigeon:[456,290,.352,2,.352,"sine"],quetzal:[1049,1648,.421,2,.404,"sine"],dolphin:[1020,2240,.231,2,.226,"sine"],whale:[189,98,1.951,1,0,"sine"],cat:[556,384,.471,1,0,"triangle"],dog:[288,131,.167,2,.249,"triangle"]},nt={butterfly:[3849,.095],dragonfly:[312,.38],rabbit:[827,.086],lizard:[1843,.122],iguana:[1731,.39],crab:[2201,.089],turtle:[650,.163],seaTurtle:[369,.27],shoal:[820,.29],angelfish:[589,.17],ray:[397,.44],octopus:[286,.32],jellyfish:[302,.27],seahorse:[447,.134]},it={banana:[0,4,7,9,7,null,12,9,4,2],roman:[7,7,null,12,11,7,4,2,4,null],ocean:[12,null,9,7,4,null,2,4,7,0],lantern:[16,null,19,null,21,19,null,14,null,12],harvest:[4,0,4,null,7,9,12,null,9,7],bard:[2,5,9,null,7,5,2,0,2,null]},Je=e=>{const v=Math.min(1,Math.max(0,e));return v*v*(3-2*v)},st=({pan:e,distance:v},h=!1)=>{const o=Number.isFinite(e)?Math.min(1,Math.max(-1,e)):0,s=Number.isFinite(v)?Math.max(0,v):0,y=Je((s-5)/25);return{metres:s,stereo:o*(1-.38*y)*(h?.55:1),clarity:(1-.68*y)*(h?.39:1)}};function Vt({tone:e,rustle:v,ambient:h,music:o,random:s}){let y=-1,z=-1;function M(A,l,d){if(A<y)return;const{stereo:x,metres:k,clarity:f}=st(l,d),p=l.species,r=(d?.21:1)*(1-Je((k-27)/16))/(1+(k/8)**2);if(r<.028)return;const c=.956+.095*s();if(Object.hasOwn(ot,p)){const[u,m,_,O,P,U]=ot[p];for(let I=0;I<O;I++){const F=u*c*(1+Math.sin(I*3.93)*.081),C=A+I*P;e(h,C,F,_,.047*r,m*c*(1+I*.054),U,x,_*.26),(p==="frog"||p==="macaque"||p==="parrot"||p==="whale")&&e(h,C,F*2.08,_*.91,.012*r*f,m*2.02,"sine",x,_*.19)}}else if(Object.hasOwn(nt,p)){const[u,m]=nt[p];v(A,u*c*(.52+.48*f),m,.051*r,x,"bandpass",1.65,h),(p==="crab"||p==="dragonfly")&&v(A+.13,u,.07,.033*r*f,x,"bandpass",2.21,h)}else return;y=A+.7+s()*.46}function q(A,l){if(A<z)return;const{stereo:d,metres:x,clarity:k}=st(l),f=l.festival;if(x>=34||!Object.hasOwn(it,f))return;const p=(1-Je((x-23)/11))/(1+(x/11)**2);if(p<.002)return;z=A+3.1;const r=it[f];for(let c=0;c<r.length;c++){if(r[c]==null)continue;const u=293.66477*Math.pow(2,r[c]/12),m=A+.262*c;if(f==="lantern")e(o,m,u,.923,.055*p,u*.998,"sine",d,.057),e(o,m,u*2.517,.36,.011*p*k,u*2.521,"sine",d);else{const _=f==="roman"||f==="ocean";e(o,m,u,_?.57:.418,.063*p,_?u*1.012:u*.998,_||f==="bard"?"triangle":"sine",d,(_?.069:.009)+.026*(1-k)),c%3===0&&e(o,m,u*.25,.27,.058*p,u*.193,"triangle",d*.5)}}}return{animal:M,festival:q}}const Wt=2*Math.PI,me=e=>Math.min(1,Math.max(0,e)),he=(e,v,h)=>{const o=me((h-e)/(v-e));return o*o*(3-2*o)},je=(e,v,h)=>e+(v-e)*h,et=e=>()=>(e=Math.imul(1664525,e)+1013904223>>>0)/4294967296,rt={off:0,low:1,medium:2,high:3,ultra:4,cinematic:4};function ut(e,v){return e===!1?0:typeof e=="number"?e<=1?Math.ceil(me(e)*4):Math.min(4,Math.round(e)):rt[e]??rt[v]??2}const lt={clear:[.15,.12,0,0,0],wind:[.3,.76,0,.03,0],cloudy:[.72,.38,0,.12,0],fog:[.59,.07,0,1,0],rain:[.82,.54,.67,.3,0],storm:[1,1,1,.46,1]};function ct(e){const v=e?2400:280,h=et(e?3011:911),o=new Float32Array(v*(e?6:3));for(let M=0;M<o.length;){const q=h(),A=h(),l=h();o[M++]=q,o[M++]=A,o[M++]=l,e&&(o[M++]=q,o[M++]=A+1,o[M++]=l)}const s=new Ke;s.setAttribute("position",new Ye(o,3));const y=new We({defines:e?{DROPS:1}:{},uniforms:{uState:{value:new Re},uAmount:{value:0}},transparent:!0,depthWrite:!1,toneMapped:!1,blending:e?At:Qe,vertexShader:`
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
          float fade=(1.-smoothstep(10.,16.,length(p.xz)))*(.053+.37*end)*(.59+.53*seed);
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
          gl_FragColor=vec4(mix(vec3(.32,.54,.79),vec3(.72,.91,.98),uState.z),vAlpha);
        #else
          float dist=length(gl_PointCoord-.5);
          gl_FragColor=vec4(vec3(1.,.806,.264),vAlpha*(1.-smoothstep(.035,.49,dist)));
        #endif
        #include <colorspace_fragment>
      }
    `}),z=e?new Tt(s,y):new $e(s,y);return z.frustumCulled=!1,z.renderOrder=5,z.name=e?"Дождь":"Пыльца и светляки",z}function Ot(e){const v=new Ke,h=new Float32Array(384);v.setAttribute("position",new Ye(h,3)),v.setDrawRange(0,0);const o=new We({uniforms:{uTime:{value:0},uPower:{value:0},uResolution:{value:720}},transparent:!0,blending:Qe,depthWrite:!1,toneMapped:!1,vertexShader:`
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
    `}),s=new $e(v,o);s.frustumCulled=!1,s.visible=!1,s.name="Roma • aureolae",e.add(s);const y=new Ct(new Ft(10.5,10.5).rotateX(-Math.PI/2),new We({uniforms:o.uniforms,transparent:!0,blending:Qe,depthWrite:!1,toneMapped:!1,vertexShader:`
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
      `}),128);y.name="Roma • pools of firelight",y.count=0,y.frustumCulled=!1,y.visible=!1,e.add(y);let z=null;const M=new qt,q=new Xe;return function(l,d,x,k,f){if(s.visible=y.visible=!1,!f){z=null;return}if(k<.01)return;const p=z?.parent===l?z:l.children.find(r=>r.name==="Roma • portus, fora et ager");if(!(!p||!p.visible)){if(p!==z){z=p;let r=0;y.count=0,p.updateWorldMatrix(!0,!0),p.traverse(c=>{if(!(!c.isInstancedMesh||!c.name.endsWith("leaf:0:glow")))for(let u=0;u<c.count&&r<h.length/3;u++){if(c.instanceColor?c.instanceColor.getY(u)>.52:u%2)continue;c.getMatrixAt(u,M),q.setFromMatrixPosition(M).applyMatrix4(c.matrixWorld),q.toArray(h,r*3),r++;const m=M.elements[5]/.451;m>.65&&m<1.6&&(M.makeTranslation(q.x,q.y-2.191*m+.129,q.z),y.setMatrixAt(y.count++,M))}}),v.attributes.position.needsUpdate=!0,v.setDrawRange(0,r),y.instanceMatrix.needsUpdate=!0}s.visible=v.drawRange.count>0,y.visible=y.count>0,o.uniforms.uPower.value=k*.73,o.uniforms.uTime.value=x,o.uniforms.uResolution.value=d.domElement?.height||720}}}function Ut(e){let v=-1,h=0,o=1/0,s=1/0,y=1/0,z=0;return(M,q,A,l,d,x,k,f)=>{const p=A==null&&q==="low"?0:ut(A,q),r=[0,512,1024,1536,2048][p],c=M.shadow;if(!c||!e?.shadowMap)return;if(v!==p&&(v=p,e.shadowMap.enabled=M.castShadow=r>0,c.map&&c.map.width!==r&&(c.map.dispose(),c.map=null),r)){c.mapSize.set(r,r);const m=c.camera,_=[0,17,32,41,50][p];m.left=m.bottom=-_,m.top=m.right=_,m.near=1,m.far=214,m.updateProjectionMatrix(),c.bias=-2e-4,c.normalBias=.036,c.autoUpdate=!1,c.needsUpdate=!0}if(!r)return;h+=l,l>0&&(z=je(z,he(.032,.077,l),.2));const u=[0,.088,.05,.029,.015][p]+(f?.23*z:0);(h>=u||Math.abs(y-k)>.002||Math.abs(o-d)+Math.abs(s-x)>.36)&&(c.needsUpdate=!0,h=0,o=d,s=x,y=k)}}const Ze={dark:397359,nightHaze:2242657,jungleSky:93589,romanSky:1465509,seaSky:21400,jungleHaze:8964285,romanHaze:15912884,seaHaze:9292509,violet:5319027,iris:5854863,pink:16756130,apricot:16744511,ash:7835565,squall:2636114,soil:10060645,grass:8493161,sand:12755065,sun:16774105,rose:16751175,coral:16759695,moon:11259647,cloud:14084350,skylight:14282239,early:16307650,silver:11060981};for(const e in Ze)Ze[e]=new Ve(Ze[e]);function Aa({scene:e,renderer:v,quality:h="medium"}){const o=new St;o.name="Mare incognitum • atmosphere";const s=Bt(),y=ct(!0),z=ct(!1),M=s.material.uniforms;o.add(s,y,z),e.add(o);const q=Ot(o),A=Ut(v),l=Zt(),d=Ht(o);let x;const k=new Ve,f=M.uSun.value,p=e.fog,r=e.background,c=r?.isColor?r.clone():null;e.fog=new zt(11323860,.0031),r?.isColor||(e.background=new Ve(11323860));const u=new Float32Array(9),m=new Float32Array(u.length);let _=-1,O=0,P=!0,U=0,I=0,F=0,C=0,Z=-1,$=!1,ae=!1,oe=7.1,ce=10,re=!1,ne,ee=0,K=0;const ge=et(810),Q={daylight:1,overcast:0,wet:0,wind:0,mist:0,bloom:0};function ye(ue,E){if(ae)return Q;const{camera:Se,sun:te,hemi:De,x:Te=0,z:Oe=0,region:w="jungle",clock:D=.33,time:J=0,settings:j={},weather:Ie="clear"}=E,ve=j.quality??h,xe=E.free?Se.position.x:Te,Ce=E.free?Se.position.z:Oe,Ee=E.free?xe>112?"rome":xe<-130?"jungle":"sea":w,we=P||Z===J||$||E.paused?0:Math.min(.25,Math.max(0,ue));Z=J;const Ne=Math.max(0,Math.min(ue,.25)),n=P?1:1-Math.exp(-Ne*(j.dayTime!=null&&E.survey?2.1:1.04)),i=Math.abs(xe-ee)+Math.abs(Ce-K)>80;ee=xe,K=Ce;const t=P||i?1:1-Math.exp(-Ne*1.65),a=E.climate;a?(m[0]=a.overcast,m[1]=a.wind,m[2]=a.rain,m[3]=a.fog,m[4]=a.storm,m[5]=a.wetness,m[6]=a.heat,m[7]=a.rainbow,m[8]=a.season==="bloom"?1:0):(m.set(lt[Ie]??lt.clear),m[5]=m[2],m[6]=m[7]=m[8]=0);for(let ze=0;ze<u.length;ze++)u[ze]=je(u[ze],m[ze],n);F=je(F,Ee==="jungle"?1:0,t),C=je(C,Ee==="rome"?1:0,t);const[g,S,b,X,L,R,N,Be,le]=u,de=Number.isFinite(j.weatherFx)?me(j.weatherFx):1,ie=j.animateLights!==!1&&!j.reduceMotion,fe=!E.sheltered&&!E.motion?.diving;P&&(U=J*.0015),U+=we*(68e-5+.0043*S)*(j.reduceMotion?.26:1),I+=we*S,P=!1;const He=(D-.25)*Wt,Fe=.91*Math.sin(He),be=Math.cos(He),qe=-.416*Math.sin(He);f.set(.61*be+.7924*qe,Fe,.61*qe-.7924*be).normalize();const H=he(-.15,.31,Fe),ke=he(-.23,-.025,Fe)*(1-he(.03,.46,Fe));if(Q.daylight=H,Q.overcast=g,Q.wet=R,Q.wind=S,Q.mist=X,Q.bloom=le,a)M.uStrike.value.set(Math.sin(a.bearing),Math.cos(a.bearing)),O=je(O,a.flash,1-Math.exp(-Ne*10)),L>.58&&we>0&&a.strike!==_&&a.strikeAge>=1.15&&a.strikeAge<1.6&&(l.cue("thunder",{sheltered:E.sheltered}),_=a.strike);else{if(L>.58&&(oe-=we),oe<0){ce=0,oe=9+ge()*17,re=!0;const ze=oe*1.92;M.uStrike.value.set(Math.sin(ze),Math.cos(ze))}ce+=we,re&&ce>1.17&&(l.cue("thunder",{sheltered:E.sheltered}),re=!1),O=L*he(0,.15,ce)*(1-he(.15,.83,ce))}const V=!ie||j.reduceFlashes?0:de*O*(fe?1:.21),T=Ze,Le=M.uZenith.value,Pe=M.uHorizon.value,W=be>0;Le.copy(T.seaSky).lerp(T.jungleSky,F).lerp(T.romanSky,C).lerp(T.ash,g*g*.65).lerp(T.squall,b*.84).lerp(T.dark,1-H).lerp(W?T.iris:T.violet,ke*ke*.72),Pe.copy(T.seaHaze).lerp(T.jungleHaze,F).lerp(T.romanHaze,C).lerp(T.ash,g*.66).lerp(T.squall,b*.68).lerp(T.nightHaze,1-H).lerp(W?T.pink:T.apricot,ke*(1-.73*g)*.94),Pe.lerp(T.apricot,.19*N*H),Le.lerp(Pe,X*.91);const G=J%31,B=ie&&H<.27?he(.02,.23,G)*(1-he(.93,1.42,G)):0;M.uLiving.value.set(Be,B,N,b*de),M.uClimate.value.set(g,X,V,ke),M.uTime.value.set(J,U,H);const se=Number.isFinite(j.clouds)?me(j.clouds):{low:.25,medium:.5,high:.8,ultra:1,cinematic:1}[ve]??.5,pe=se<.35?1:0;s.material.defines.SKY_SINGLE_SHEET!==pe&&(s.material.defines.SKY_SINGLE_SHEET=pe,s.material.needsUpdate=!0),M.uWeather.value.set(S,b,L,se>=.92?6:se>=.67?4:pe?1:2),e.fog.color.copy(Pe),e.background.copy(Pe),e.fog.density=.00214+(.00249+(ve==="low"?92e-5:0))*F+24e-5*C+.0104*X+.0016*b+72e-5*ke;const dt=Fe<-.058?-1:1,Ue=1.5;te.target.position.set(Math.round(xe/Ue)*Ue,Math.max(1,Se.position.y-2.7),Math.round(Ce/Ue)*Ue),te.target.updateMatrixWorld(),te.position.copy(f).multiplyScalar(dt),te.position.y=Math.max(.205,te.position.y),te.position.normalize().multiplyScalar(103).add(te.target.position),te.color.copy(T.sun).lerp(W?T.coral:T.rose,ke*.92).lerp(T.cloud,g*.84).lerp(T.moon,1-H);const ft=(2.98-.24*F-.09*C)*(1-.82*g);te.intensity=je(.53*(1-.58*b),ft,H)+V*.82,De.color.copy(T.skylight).lerp(T.early,ke*.66).lerp(T.silver,1-H),k.copy(T.soil).lerp(T.grass,F).lerp(T.sand,C),De.groundColor.copy(k).lerp(T.squall,(1-H)*.64),De.intensity=(.87+1.19*H+.231*F+.04*C)*(1-.29*b)+V*.34,ne=te,A(te,ve,j.shadows,we,xe,Ce,D,j.adaptive!==!1);const pt=ut(j.particles,ve),_e=Number.isFinite(j.particles)?me(j.particles):pt*.25,tt=fe&&ve!=="low"&&!j.reduceMotion&&j.animateLights!==!1?F*H*(1-he(.16,.71,g))*(1-b)*de*Math.sqrt(_e):0;tt>.01?(x||(x=Lt(!1),o.add(x.mesh)),x.frame(J,Se.position.y-2.1,te,.132*tt)):x&&(x.mesh.visible=!1),y.visible=fe&&b>.012&&_e*de>0,z.visible=fe&&b<.56&&_e>0&&F>.12,d(Se,E.world,v,J,S,b,H,le,F,fe&&!j.reduceMotion?_e*de:0,ve!=="low");const ht=de*_e*(j.reduceMotion?.46:1);return y.geometry.setDrawRange(0,2*Math.floor(2400*ht*(.47+b*.53))),z.geometry.setDrawRange(0,Math.floor(280*_e)),y.material.uniforms.uState.value.set(J,I,H,S),y.material.uniforms.uAmount.value=b*(.75+.25*H)*Math.sqrt(de),z.material.uniforms.uState.value.set(J,I,H,S),z.material.uniforms.uAmount.value=F*(1-he(.05,.56,b))*(.87-.59*H),q(e,v,ie?J:0,1-H,Ee==="rome"&&j.animateLights!==!1),l.update(we,E,H,F,C,b,S,L,xe,Ce),Q}function Me(){ae||(ae=!0,l.dispose(),o.removeFromParent(),o.traverse(ue=>{ue.isInstancedMesh&&ue.dispose(),ue.geometry?.dispose(),ue.material?.dispose()}),M.uClouds.value.dispose(),e.fog=p,e.background=r,c&&r.copy(c),ne?.shadow&&(ne.shadow.autoUpdate=!0,ne.shadow.dispose()))}return{update:ye,dispose:Me,setVolume:l.setVolume,cue:l.cue,unlock:l.unlock,duoScore:l.duoScore,setPaused(ue){$=!!ue,l.setPaused($)}}}const Ge={jungle:[0,7,9,null,12,9,7,null,4,2,null,null,0,4,7,9,null,14,12,7,null,4,2,null],sea:[7,null,12,14,16,null,9,7,null,4,null,2,0,null,7,9,null,14,12,null,9,7,null,null],rome:[12,7,5,4,null,2,4,5,null,7,9,null,12,14,16,14,null,12,7,null,4,2,0,null],night:[0,null,null,7,null,9,12,null,null,9,null,null,5,null,4,null,null,2,-3,null,0,null,null,null]},Gt=[-12,-15,-19,-17,-12,-15,-17,-12],Ae=e=>293.66477*Math.pow(2,e/12);function Zt(){let e,v,h,o,s,y,z,M,q=!1,A=!1,l=!1;const d=et(1597),x=[];let k=.55,f=.37,p=.72,r=.75,c=!1,u=!1,m=.31,_,O,P=0,U=!1,I=!1,F=!1,C=-1,Z=0,$=.49,ae=1.08,oe=1.32,ce=1,re=!1;const ne=typeof window>"u"?null:window,ee=ne?.document;function K(n,i=1){const t=e.createGain();return t.gain.value=i,t.connect(n),t}function ge(n,i){if(!e.createStereoPanner||i===0)return n;const t=e.createStereoPanner();return t.pan.value=i,t.connect(n),t}function Q(n,i,t=.045){if(!n||q)return;const a=e.currentTime;n.gain.setTargetAtTime(i,a,t)}function ye(){if(!e||q)return;const n=c||ee?.hidden;Q(v,n?0:k,n||k===0?.012:.027),Q(o,p,p===0?.012:.045),Q(s,r*(A?.13:1),r===0?.012:.16),Q(h,A?f*.24:f,f===0?.012:.18)}function Me(n={}){const i=k,t=f,a=p,g=r,S=c;Number.isFinite(n.volume)&&(k=me(n.volume)),Number.isFinite(n.music)&&(f=me(n.music)),Number.isFinite(n.effects)&&(p=me(n.effects)),Number.isFinite(n.ambient)&&(r=me(n.ambient)),c=!!(n.muted||n.mute),(k!==i||f!==t||p!==a||r!==g||c!==S)&&ye()}function ue(n){A=!!n,re!==A&&(re=A,ye(),C=-1)}function E(n,i,t,a="bandpass",g=s){const S=e.createBufferSource(),b=e.createBiquadFilter(),X=K(ge(g,t),0);S.buffer=z,S.loop=!0,b.type=a,b.frequency.value=n,b.Q.value=i,S.connect(b),b.connect(X),S.start(0,d()*2),x.push({s:S,f:b,v:X})}function Se(){if(!q)try{if(!e){const n=ne?.AudioContext||ne?.webkitAudioContext;if(!n)return;e=new n;const i=e.createDynamicsCompressor();i.threshold.value=-12,i.knee.value=9,i.ratio.value=5,i.attack.value=.004,i.release.value=.24,i.connect(e.destination),v=K(i,0),h=K(v,0),o=K(v,0),s=K(v,0),y=Vt({tone:w,rustle:D,ambient:s,music:h,random:d});const t=e.createDelay(1);t.delayTime.value=.36,M=K(t,.17),t.connect(h),t.connect(K(t,.18)),z=e.createBuffer(1,Math.floor(e.sampleRate*3.1),e.sampleRate);const a=z.getChannelData(0);for(let g=0;g<a.length;g++)a[g]=d()*2-1;E(285,.54,-.22,"lowpass"),E(1180,.84,.38),E(3670,.85,-.13),E(255,.76,.17),E(4590,10.6,-.46),E(576,.66,.23),E(406,2.4,-.14),E(151,3.8,0,"bandpass",o),E(192,.72,.1,"lowpass"),ye(),ee?.addEventListener("visibilitychange",te)}e.state!=="running"&&e.resume()?.catch?.(()=>{}),u=!0}catch{}}function te(){!e||q||(ye(),ee?.hidden?(e.suspend()?.catch?.(()=>{}),C=-1):u&&e.resume()?.catch?.(()=>{}))}function De(){(!e||e.state!=="running")&&Se()}for(const n of["pointerdown","keydown","touchend"])ne?.addEventListener(n,De,{capture:!0,passive:!0});const Te=[];function Oe(n,i,t){const a=e.currentTime;for(let g=Te.length-1;g>=0;g--)Te[g]<=a&&Te.splice(g,1);return Te.length>=(t===o?36:30)?!1:(Te.push(n+i+.025),!0)}function w(n,i,t,a,g,S=t,b="sine",X=0,L=.011){if(!Oe(i,a,n))return;const R=e.createOscillator(),N=K(ge(n,X),0);n===h&&N.connect(M),R.type=b,R.frequency.setValueAtTime(t,i),t!==S&&R.frequency.exponentialRampToValueAtTime(S,i+a*.87),N.gain.setValueAtTime(1e-5,i),N.gain.exponentialRampToValueAtTime(Math.max(2e-5,g),i+Math.min(a*.4,L)),N.gain.exponentialRampToValueAtTime(1e-5,i+a),R.connect(N),R.start(i),R.stop(i+a+.024)}function D(n,i,t,a,g=0,S="bandpass",b=.66,X=o){if(!Oe(n,t,X))return;const L=e.createBufferSource(),R=e.createBiquadFilter(),N=K(ge(X,g),0);L.buffer=z,L.loop=!0,R.type=S,R.frequency.value=i,R.Q.value=b,N.gain.setValueAtTime(0,n),N.gain.linearRampToValueAtTime(a,n+Math.min(.07,t*.17)),N.gain.exponentialRampToValueAtTime(2e-5,n+t),L.connect(R),R.connect(N),L.start(n,d()*2),L.stop(n+t+.012)}function J(n,i={}){if(!e||!u||q||c||k===0||ee?.hidden)return;const t=e.currentTime+.006;if(n==="animal"){r>0&&!A&&y?.animal(t,i,l);return}if(n==="festival"){f>0&&!A&&y?.festival(t,i);return}if(n==="thunder"){if(r===0||A)return;const a=i.sheltered?.32:1;D(t,146,3.8,.59*a,.26,"lowpass",1.8,s),D(t+.29,79,4.4,.73*a,-.22,"lowpass",1.57,s),w(s,t+.08,65,2.8,.031*a,27,"triangle",-.13,.11);return}if(p!==0)switch(n){case"trade":for(const[a,g]of[[0,1244],[.078,1568],[.168,1975]])w(o,t+a,g,.46,.085,g*1.003),w(o,t+a,g*2.35,.17,.026);D(t,4260,.17,.085);break;case"harvest":D(t,2470,.26,.23),D(t+.09,1120,.35,.15,.25),w(o,t+.055,491,.2,.094,695),w(o,t+.135,825,.3,.083,891);break;case"board":w(o,t,155,.16,.13,71,"triangle"),D(t+.04,740,.74,.43,-.14),w(o,t+.088,378,.47,.045,215,"triangle",.24,.058);break;case"inventory":D(t,1460,.32,.19),w(o,t+.037,718,.096,.065,386,"triangle");break;case"quest":[0,4,7,12].forEach((a,g)=>w(o,t+g*.116,Ae(a+12),.6,.089));break;case"dive":D(t,238,.55,.29,.12,"lowpass",1.8);for(let a=0;a<4;a++)w(o,t+a*.062,350+a*74,.15,.035,540+a*86,"sine",a%2?.28:-.24);break;case"cast":D(t,1520,.23,.22,.21),w(o,t+.22,609,.24,.046,332);break;case"race":[0,.16,.32].forEach((a,g)=>w(o,t+a,g===2?1011:573,.19,.075));break;case"reel":D(t,2320,.22,.21,.23,"bandpass",2.4),w(o,t+.08,415,.24,.055,638);break;case"find":case"cache":[0,5,9,12].forEach((a,g)=>w(o,t+g*.104,Ae(a+14),.45,.075)),D(t,405,.27,.15);break;case"splash":D(t,735,.58,.35,.19),D(t+.113,2650,.49,.108,-.14);break;case"jump":D(t,437,.18,.15),w(o,t,131,.106,.045,235);break;case"land":D(t,529,.19,.3),w(o,t,119,.18,.09,47);break;case"click":default:w(o,t,649,.087,.071,434,"triangle");break}}let j=null,Ie=0,ve=!1;function xe(n){if(!n||!_t(n.kind)){j=null;return}if(j!==n.id&&(j=n.id,Ie=0,ve=!1),!(!e||!u||q||c||k===0||ee?.hidden||e.state!=="running")&&(f>0&&(Ie=jt(n,Ie,e.currentTime,(i,t,a,g,S)=>{const b=Ae(a);i==="tap"?w(h,t,147,.105,.061,72,"triangle"):i==="bass"?w(h,t,b,g,S,b,"sine",-.15,.025):i==="chime"?w(h,t,b*4,.51,.036,b*4.01,"sine",.22,.02):w(h,t,b,g,S,b*1.001,i==="chord"?"sine":"triangle",.13)})),!ve&&p>0)){const i=n.kind==="gift";if(i?n.elapsed>1.82:n.remaining<.62){ve=!0;const t=e.currentTime+.006;if(i)D(t,1500,.3,.12),w(o,t+.07,647,.23,.069,792,"triangle",-.13),w(o,t+.22,982,.21,.057,1036,"sine",.15);else if(n.kind!=="proposal")for(let a=0;a<6;a++)D(t+a*.062,940+a%3*510,.09,.087,a%2?.28:-.24)}}}function Ce(n,i,t){const a=e.currentTime;C<a-.06&&(C=a+.04);const g=n<.27?Ge.night:t>.57?Ge.rome:i>.47?Ge.jungle:Ge.sea;for(;C<a+.38;){const S=g[Z%24],b=Gt[Math.floor(Z/6)%8],X=1-.39*(1-n),L=C,R=Math.sin(Z*2.1)*.27;if(Z%6===0&&(w(h,L,Ae(b-12),2.72,.1,Ae(b-12),"sine",-.15,.118),w(h,L+.015,Ae(b+7),1.85,.055,Ae(b+7),"triangle",.25,.12)),S!=null&&Z%96<72){const N=Ae(S+(Z%48>=24&&S>7?-12:0));w(h,L,N,1.44,.093*X,N*.998,"triangle",R,.019),w(h,L+.001,N*2.003,.46,.026*X,N*2,"sine",R),Z%3===0&&w(h,L+.055,N*1.5,.87,.019,N*1.497,"sine",-R)}Z%6===3&&t>.31&&w(h,L+.03,124,.146,.043,88,"sine"),C+=.327+.024*(1-n),Z=(Z+1)%96}}function Ee(n,i,t){if(n){J("splash");return}const a=e.currentTime+.009;w(o,a,(t?142:i?191:114)+d()*23,.132,.066,t?86:56,"triangle"),D(a,i?1387:t?762:843,i?.125:.228,i?.194:.146),!i&&!t&&D(a+.024,2800,.208,.073,-.2)}function we(n,i,t,a,g,S,b,X,L,R){Me(i.settings),i.paused!=null&&ue(i.paused);const N=e&&u&&e.state==="running"&&!A&&!c&&k>0&&!ee?.hidden;N&&f>0&&!j&&Ce(t,a,g);const Be=Math.hypot(L-(_??L),R-(O??R));if(_=L,O=R,l=!!i.sheltered,!N||!n||p===0&&r===0)return;const le=i.motion??{};if(!!le.diving!==F&&(F=!!le.diving,J(F?"dive":"splash")),p>0&&!i.aboard&&!i.free&&(le.airborne&&!U&&J("jump"),le.landed&&U&&J("land"),le.swimming&&!I&&J("splash"),U=!!le.airborne,I=!!le.swimming,!U&&Be>0&&Be<3.25)){P+=Be;const W=I?1.95:le.sprint?2.16:1.55;P>=W&&(P%=W,F||Ee(I,g>.52,Math.abs(R)<7&&(Math.abs(L+162)<15||Math.abs(L-147)<19)))}if(ce+=n,ce<.12)return;const de=ce;ce=0;const ie=(W,G,B)=>1-he(0,B,Math.hypot(L-W,R-G)),fe=Math.max(1-a-g,ie(-162,0,86),ie(150,0,73)),He=ie(-440,-105,68),Fe=Math.max(ie(290,12.45,22),ie(375.44,6.64,17),ie(375.44,27.36,17)),be=Math.max(ie(-176,0,43),ie(158,0,44)),qe=Math.max(ie(245,-6,57),ie(290,7,49),be*.74)*(.14+.86*t),H=Number.isFinite(le.speed)?me(le.speed/12):0,ke=i.climate?.season==="rain",V=e.currentTime,T=.61+.23*Math.sin(V*1.06)+.16*Math.sin(V*1.86),Le=i.aboard?me(Math.abs(i.speed??0)/10):0,Pe=[fe*(.13+.16*T+.104*Le)+.19*X,fe*(.049*T+.037*Le)+a*(.018+.021*b)*(.48+.52*T),S*(.075+.041*X+.026*a),.015+.152*b,a*(1-S)*(ke?.78:1)*(.013+.091*(1-t))*(.31+.69*Math.pow(Math.sin(V*8.6),2)),.33*He+.13*Fe,qe*(.087+.051*t),(["jetski","speedboat"].includes(i.vessel)&&i.aboard?Le:i.ride&&!["bike","chariot"].includes(i.ride)?H:0)*.2,F?.27+.07*Math.sin(V*1.23):0];if(x.forEach(({v:W,f:G},B)=>{B===7&&G.frequency.setTargetAtTime(115+Math.max(Le,H*.8)*95,V,.26),B===2&&G.frequency.setTargetAtTime(l?743:fe>.67?2240:a>.47?3700:2890,V,.22);const se=l&&B!==7?B===2?.37:.23:1;Q(W,Math.max(0,Pe[B])*se*(F&&B!==8?.07:1),B===4?.054:.28)}),!(F||r===0)){if(m-=de,S>.12&&m<0){m=.19+d()*(1.3-S*.84);const W=d()*1.62-.81;if(l)D(V,550,.13,.082*S,W,"lowpass",2.71,s),w(s,V,241,.145,.007*S,149,"triangle",W);else if(fe>.68){const G=460+d()*260;w(s,V,G,.084,.013*S,G*1.83,"sine",W)}else{const G=a>.5?1820+d()*1860:952+d()*643;D(V,G,.097,.088*S,W,"bandpass",1.53,s)}}if(!l){if($-=de,ae-=de,oe-=de,$<0)if($=(1.7+d()*5.6)*(i.climate?.season==="bloom"?.78:1),a>.35&&t>.24&&S<.4){const W=1150+d()*845,G=d()*1.58-.79,B=.11+.12*d();for(let se=0;se<3;se++){const pe=W*(1+.14*se);w(s,V+se*B,pe,B*.87,.033,pe*(se===2?.77:1.32),"sine",G,.038)}}else fe>.47&&S<.4&&t>.37&&w(s,V,1024,.59,.017,579,"triangle",.43,.166);if(ae<0&&(ae=.68+d()*1.71,qe>.09)){const W=108+d()*118,G=d()*1.24-.62;for(let B=0;B<3;B++){const se=V+B*.194,pe=W*(.82+d()*.37);w(s,se,pe,.255,.029*qe,pe*(B===2?.84:1.1),"triangle",G,.068),w(s,se,pe*3,.229,.009*qe,pe*2.92,"sine",G,.062)}}if(oe<0){if(oe=2.8+d()*5.54,i.aboard)w(s,V,238+d()*78,.72,.041,148,"triangle",.33,.16),D(V+.04,489,.94,.198,-.19,"bandpass",3.3,s);else if(be>.22&&t>.24){const W=L<0?-176:158,G=i.camera?.matrixWorld?.elements,B=Math.max(-.8,Math.min(.8,((W-L)*(G?.[0]??1)-R*(G?.[2]??0))/17));D(V,360,.22,.21*be,B,"bandpass",1.3,s),w(s,V,158,.18,.043*be,72,"triangle",B),D(V+.15,863,.16,.13*be,B,"bandpass",1.3,s)}}}}}function Ne(){if(!q){q=!0;for(const n of["pointerdown","keydown","touchend"])ne?.removeEventListener(n,De,!0);ee?.removeEventListener("visibilitychange",te);for(const{s:n}of x)n.stop(),n.disconnect();x.length=0,e&&e.state!=="closed"&&e.close()?.catch?.(()=>{})}}return{unlock:Se,setPaused:ue,setVolume:Me,cue:J,update:we,dispose:Ne,duoScore:xe}}export{Aa as createAtmosphere};
