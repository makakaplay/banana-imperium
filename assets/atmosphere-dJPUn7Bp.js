import{h as Ze,a as _e,V as De,C as Me,ar as qe,as as Ee,df as Xe,t as Ye,cX as Ke,a9 as Qe,L as Je,ab as $e,dq as et,dh as tt,at as Ie,bv as at,bz as je,e2 as ot,eB as Ne,dC as nt,aB as it,M as st}from"./three-core-N3QHc8-h.js";const H=256;let Be;function rt(){let e=73408;const p=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,l=H-1,a=H*H,r=new Float32Array(a),h=new Float32Array(a),b=s=>Math.min(1,Math.max(0,s)),d=s=>s*s*(3-2*s);function F(s,M,y){let P=0;for(let c=M,S=y;c<=128;c*=2,S*=.55){const f=new Float32Array(c*c);for(let m=0;m<f.length;m++)f[m]=p()-.5;const u=c/H;for(let m=0;m<H;m++){const z=u*m,T=z|0,C=d(z-T),D=T*c,_=(T+1)%c*c;for(let I=0;I<H;I++){const $=u*(I+m*P&l),V=$|0,ee=d($-V),ie=(V+1)%c,te=f[D+V]+(f[D+ie]-f[D+V])*ee,se=f[_+V]+(f[_+ie]-f[_+V])*ee;s[I+m*H]+=S*(te+(se-te)*C)}}P=P?0:1}}F(r,4,.43),F(h,8,.5);for(const s of[8,16,32]){const M=new Float32Array(a),y=H/s;for(let c=0;c<s;c++)for(let S=0;S<s;S++){const f=y*(S+p()),u=y*(c+p()),m=y*(.49+.43*p()),z=1/(m*m),T=.67+p()*.33;for(let C=Math.floor(u-m);C<=u+m;C++)for(let D=Math.floor(f-m);D<=f+m;D++){const _=1-z*((C-u)*(C-u)+(D-f)*(D-f)),I=(D&l)+(C&l)*H;_>0&&(M[I]=Math.max(M[I],_*T))}}const P=1.8/s;for(let c=0;c<a;c++)r[c]+=P*(M[c]-.42)}const w=new Uint8Array(4*a);for(let s=0;s<H;s++)for(let M=0;M<H;M++){const y=s*H+M,P=r[s*H+(M+1&l)]-r[s*H+(M-1&l)],c=r[y+H&a-1]-r[y-H&a-1];w[4*y]=Math.round(255*b(.5+r[y])),w[4*y+1]=Math.round(255*b(.5+h[y])),w[4*y+2]=Math.round(255*b(.5-P*5.9)),w[4*y+3]=Math.round(255*b(.5-c*5.9))}return w}function lt(){Be??=rt();const e=new Ke(Be,H,H);return e.name="Nubes • billows, turbulence, slope",e.wrapS=e.wrapT=Qe,e.generateMipmaps=!0,e.minFilter=Je,e.magFilter=$e,e.needsUpdate=!0,e}const ct=`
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
`,ut=`
  varying vec3 vRay;
  uniform vec3 uZenith, uHorizon, uSun, uTime;
  uniform vec4 uClimate, uWeather;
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
`;function dt(){const e={uZenith:{value:new Me},uHorizon:{value:new Me},uSun:{value:new De},uClouds:{value:lt()},uClimate:{value:new _e},uTime:{value:new De},uWeather:{value:new _e},uStrike:{value:new Ze(.61,-.7924)}},p=new qe({uniforms:e,defines:{SKY_SINGLE_SHEET:0},depthWrite:!1,vertexShader:ct,fragmentShader:ut}),l=new Ee;l.setAttribute("position",new Xe([-1,-1,0,3,-1,0,-1,3,0],3));const a=new Ye(l,p);return a.renderOrder=900,a.frustumCulled=!1,a.name="Небо • Mare incognitum",a}const ft=2*Math.PI,ve=e=>Math.min(1,Math.max(0,e)),me=(e,p,l)=>{const a=ve((l-e)/(p-e));return a*a*(3-2*a)},ke=(e,p,l)=>e+(p-e)*l,He=e=>()=>(e=Math.imul(1664525,e)+1013904223>>>0)/4294967296,Le={off:0,low:1,medium:2,high:3,ultra:4};function Ue(e,p){return e===!1?0:typeof e=="number"?e<=1?Math.ceil(ve(e)*4):Math.min(4,Math.round(e)):Le[e]??Le[p]??2}const Ve={clear:[.15,.12,0,0,0],wind:[.3,.76,0,.03,0],cloudy:[.72,.38,0,.12,0],fog:[.59,.07,0,1,0],rain:[.82,.54,.67,.3,0],storm:[1,1,1,.46,1]};function We(e){const p=e?2400:280,l=He(e?3011:911),a=new Float32Array(p*(e?6:3));for(let d=0;d<a.length;){const F=l(),w=l(),s=l();a[d++]=F,a[d++]=w,a[d++]=s,e&&(a[d++]=F,a[d++]=w+1,a[d++]=s)}const r=new Ee;r.setAttribute("position",new Ie(a,3));const h=new qe({defines:e?{DROPS:1}:{},uniforms:{uState:{value:new _e},uAmount:{value:0}},transparent:!0,depthWrite:!1,toneMapped:!1,blending:e?at:je,vertexShader:`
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
    `}),b=e?new ot(r,h):new Ne(r,h);return b.frustumCulled=!1,b.renderOrder=5,b.name=e?"Дождь":"Пыльца и светляки",b}function pt(e){const p=new Ee,l=new Float32Array(384);p.setAttribute("position",new Ie(l,3)),p.setDrawRange(0,0);const a=new qe({uniforms:{uTime:{value:0},uPower:{value:0},uResolution:{value:720}},transparent:!0,blending:je,depthWrite:!1,toneMapped:!1,vertexShader:`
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
    `}),r=new Ne(p,a);r.frustumCulled=!1,r.visible=!1,r.name="Roma • aureolae",e.add(r);const h=new nt(new it(10.5,10.5).rotateX(-Math.PI/2),new qe({uniforms:a.uniforms,transparent:!0,blending:je,depthWrite:!1,toneMapped:!1,vertexShader:`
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
      `}),128);h.name="Roma • pools of firelight",h.count=0,h.frustumCulled=!1,h.visible=!1,e.add(h);let b=null;const d=new st,F=new De;return function(s,M,y,P,c){if(r.visible=h.visible=!1,!c){b=null;return}if(P<.01)return;const S=b?.parent===s?b:s.children.find(f=>f.name==="Roma • portus, fora et ager");if(!(!S||!S.visible)){if(S!==b){b=S;let f=0;h.count=0,S.updateWorldMatrix(!0,!0),S.traverse(u=>{if(!(!u.isInstancedMesh||!u.name.endsWith("leaf:0:glow")))for(let m=0;m<u.count&&f<l.length/3;m++){if(u.instanceColor?u.instanceColor.getY(m)>.52:m%2)continue;u.getMatrixAt(m,d),F.setFromMatrixPosition(d).applyMatrix4(u.matrixWorld),F.toArray(l,f*3),f++;const z=d.elements[5]/.451;z>.65&&z<1.6&&(d.makeTranslation(F.x,F.y-2.191*z+.129,F.z),h.setMatrixAt(h.count++,d))}}),p.attributes.position.needsUpdate=!0,p.setDrawRange(0,f),h.instanceMatrix.needsUpdate=!0}r.visible=p.drawRange.count>0,h.visible=h.count>0,a.uniforms.uPower.value=P*.73,a.uniforms.uTime.value=y,a.uniforms.uResolution.value=M.domElement?.height||720}}}function ht(e){let p=-1,l=0,a=1/0,r=1/0,h=1/0,b=0;return(d,F,w,s,M,y,P,c)=>{const S=w==null&&F==="low"?0:Ue(w,F),f=[0,512,1024,1536,2048][S],u=d.shadow;if(!u||!e?.shadowMap)return;if(p!==S&&(p=S,e.shadowMap.enabled=d.castShadow=f>0,u.map&&u.map.width!==f&&(u.map.dispose(),u.map=null),f)){u.mapSize.set(f,f);const z=u.camera,T=[0,17,32,41,50][S];z.left=z.bottom=-T,z.top=z.right=T,z.near=1,z.far=214,z.updateProjectionMatrix(),u.bias=-2e-4,u.normalBias=.036,u.autoUpdate=!1,u.needsUpdate=!0}if(!f)return;l+=s,s>0&&(b=ke(b,me(.032,.077,s),.2));const m=[0,.088,.05,.029,.015][S]+(c?.23*b:0);(l>=m||Math.abs(h-P)>.002||Math.abs(a-M)+Math.abs(r-y)>.36)&&(u.needsUpdate=!0,l=0,a=M,r=y,h=P)}}const Pe={dark:661049,nightHaze:2440793,jungleSky:746125,romanSky:1398945,seaSky:481684,jungleHaze:10407630,romanHaze:15912884,seaHaze:10407643,violet:5454963,apricot:16749400,ash:8887731,squall:3425878,soil:10060645,grass:8229733,sand:12755065,sun:16773327,rose:16753755,moon:10338303,cloud:14805498,skylight:14282239,early:16307650,silver:11060981};for(const e in Pe)Pe[e]=new Me(Pe[e]);function yt({scene:e,renderer:p,quality:l="medium"}){const a=new et;a.name="Mare incognitum • atmosphere";const r=dt(),h=We(!0),b=We(!1),d=r.material.uniforms;a.add(r,h,b),e.add(a);const F=pt(a),w=ht(p),s=vt(),M=new Me,y=d.uSun.value,P=e.fog,c=e.background,S=c?.isColor?c.clone():null;e.fog=new tt(11323860,.0031),c?.isColor||(e.background=new Me(11323860));const f=new Float32Array(5);let u=!0,m=0,z=0,T=0,C=0,D=-1,_=!1,I=!1,$=7.1,V=10,ee=!1,ie,te=0,se=0;const ae=He(810),oe={daylight:1,overcast:0,wet:0,wind:0,mist:0};function ge(Y,re){if(I)return oe;const{camera:Z,sun:O,hemi:be,x:Se=0,z:v=0,region:j="jungle",clock:ce=.33,time:ue=0,settings:ne={},weather:Re="clear"}=re,fe=ne.quality??l,o=re.free?Z.position.x:Se,t=re.free?Z.position.z:v,n=re.free?o>112?"rome":o<-130?"jungle":"sea":j,i=u||D===ue||_||re.paused?0:Math.min(.25,Math.max(0,Y));D=ue;const A=Math.max(0,Math.min(Y,.25)),R=u?1:1-Math.exp(-A*(ne.dayTime!=null&&re.survey?2.1:1.04)),W=Math.abs(o-te)+Math.abs(t-se)>80;te=o,se=t;const K=u||W?1:1-Math.exp(-A*1.65),q=Ve[Re]??Ve.clear;for(let he=0;he<f.length;he++)f[he]=ke(f[he],q[he],R);T=ke(T,n==="jungle"?1:0,K),C=ke(C,n==="rome"?1:0,K);const[g,k,B,N,pe]=f;u&&(m=ue*.0015),m+=i*(68e-5+.0043*k)*(ne.reduceMotion?.26:1),z+=i*k,u=!1;const X=(ce-.25)*ft,de=.91*Math.sin(X),ze=Math.cos(X),Te=-.416*Math.sin(X);y.set(.61*ze+.7924*Te,de,.61*Te-.7924*ze).normalize();const E=me(-.15,.31,de),L=me(-.23,-.025,de)*(1-me(.03,.46,de));if(oe.daylight=E,oe.overcast=g,oe.wet=B,oe.wind=k,oe.mist=N,pe>.58&&($-=i),$<0){V=0,$=9+ae()*17,ee=!0;const he=$*1.92;d.uStrike.value.set(Math.sin(he),Math.cos(he))}V+=i,ee&&V>1.17&&(s.cue("thunder"),ee=!1);const ye=ne.reduceMotion?0:pe*me(0,.15,V)*(1-me(.15,.83,V)),x=Pe,Ce=d.uZenith.value,U=d.uHorizon.value;Ce.copy(x.seaSky).lerp(x.jungleSky,T).lerp(x.romanSky,C).lerp(x.ash,g*g*.6).lerp(x.squall,B*.83).lerp(x.dark,1-E).lerp(x.violet,L*L*.63),U.copy(x.seaHaze).lerp(x.jungleHaze,T).lerp(x.romanHaze,C).lerp(x.ash,g*.66).lerp(x.squall,B*.68).lerp(x.nightHaze,1-E).lerp(x.apricot,L*(1-.64*g)*.91),Ce.lerp(U,N*.91),d.uClimate.value.set(g,N,ye,L),d.uTime.value.set(ue,m,E);const Q=fe==="low"?1:0;r.material.defines.SKY_SINGLE_SHEET!==Q&&(r.material.defines.SKY_SINGLE_SHEET=Q,r.material.needsUpdate=!0),d.uWeather.value.set(k,B,pe,fe==="ultra"?6:fe==="high"?4:fe==="medium"?2:1),e.fog.color.copy(U),e.background.copy(U),e.fog.density=.00166+.00176*T+72e-5*C+.0097*N+.00124*B;const le=de<-.058?-1:1,J=1.5;O.target.position.set(Math.round(o/J)*J,Math.max(1,Z.position.y-2.7),Math.round(t/J)*J),O.target.updateMatrixWorld(),O.position.copy(y).multiplyScalar(le),O.position.y=Math.max(.205,O.position.y),O.position.normalize().multiplyScalar(103).add(O.target.position),O.color.copy(x.sun).lerp(x.rose,L*.89).lerp(x.cloud,g*.84).lerp(x.moon,1-E);const Ge=(2.76-.33*T+.13*C)*(1-.83*g);O.intensity=ke(.45*(1-.54*B),Ge,E)+ye*.96,be.color.copy(x.skylight).lerp(x.early,L*.66).lerp(x.silver,1-E),M.copy(x.soil).lerp(x.grass,T).lerp(x.sand,C),be.groundColor.copy(M).lerp(x.squall,(1-E)*.64),be.intensity=(.85+1.18*E+.125*T+.07*C)*(1-.27*B)+ye*.38,ie=O,w(O,fe,ne.shadows,i,o,t,ce,ne.adaptive!==!1);const Oe=Ue(ne.particles,fe),Ae=Number.isFinite(ne.particles)?ve(ne.particles):Oe*.25;return h.visible=B>.012&&Ae>0,b.visible=B<.56&&Ae>0&&T>.12,h.geometry.setDrawRange(0,2*Math.floor(2400*Ae*(.47+B*.53))),b.geometry.setDrawRange(0,Math.floor(280*Ae)),h.material.uniforms.uState.value.set(ue,z,E,k),h.material.uniforms.uAmount.value=B*(.75+.25*E),b.material.uniforms.uState.value.set(ue,z,E,k),b.material.uniforms.uAmount.value=T*(1-me(.05,.56,B))*(.87-.59*E),F(e,p,ue,1-E,n==="rome"),s.update(i,re,E,T,C,B,k,pe,o,t),oe}function we(){I||(I=!0,s.dispose(),a.removeFromParent(),a.traverse(Y=>{Y.isInstancedMesh&&Y.dispose(),Y.geometry?.dispose(),Y.material?.dispose()}),d.uClouds.value.dispose(),e.fog=P,e.background=c,S&&c.copy(S),ie?.shadow&&(ie.shadow.autoUpdate=!0,ie.shadow.dispose()))}return{update:ge,dispose:we,setVolume:s.setVolume,cue:s.cue,unlock:s.unlock,setPaused(Y){_=!!Y,s.setPaused(_)}}}const Fe={jungle:[0,7,9,null,12,9,7,null,4,2,null,null,0,4,7,9,null,14,12,7,null,4,2,null],sea:[7,null,12,14,16,null,9,7,null,4,null,2,0,null,7,9,null,14,12,null,9,7,null,null],rome:[12,7,5,4,null,2,4,5,null,7,9,null,12,14,16,14,null,12,7,null,4,2,0,null],night:[0,null,null,7,null,9,12,null,null,9,null,null,5,null,4,null,null,2,-3,null,0,null,null,null]},mt=[-12,-15,-19,-17,-12,-15,-17,-12],xe=e=>293.66477*Math.pow(2,e/12);function vt(){let e,p,l,a,r,h,b,d=!1,F=!1;const w=He(1597),s=[];let M=.55,y=.37,P=.72,c=!1,S=!1,f,u,m=0,z=!1,T=!1,C=!1,D=-1,_=0,I=.49,$=1.08,V=1.32,ee=1,ie=!1;const te=typeof window>"u"?null:window,se=te?.document;function ae(o,t=1){const n=e.createGain();return n.gain.value=t,n.connect(o),n}function oe(o,t){if(!e.createStereoPanner||t===0)return o;const n=e.createStereoPanner();return n.pan.value=t,n.connect(o),n}function ge(o,t,n=.045){if(!o||d)return;const i=e.currentTime;o.gain.setTargetAtTime(t,i,n)}function we(){if(!e||d)return;const o=c||se?.hidden;ge(p,o?0:M,o||M===0?.012:.027),ge(a,P,P===0?.012:.045),ge(r,F?.13:1,.16),ge(l,F?y*.24:y,y===0?.012:.18)}function Y(o={}){const t=M,n=y,i=P,A=c;Number.isFinite(o.volume)&&(M=ve(o.volume)),Number.isFinite(o.music)&&(y=ve(o.music)),Number.isFinite(o.effects)&&(P=ve(o.effects)),c=!!(o.muted||o.mute),(M!==t||y!==n||P!==i||c!==A)&&we()}function re(o){F=!!o,ie!==F&&(ie=F,we(),D=-1)}function Z(o,t,n,i="bandpass"){const A=e.createBufferSource(),R=e.createBiquadFilter(),W=ae(oe(r,n),0);A.buffer=h,A.loop=!0,R.type=i,R.frequency.value=o,R.Q.value=t,A.connect(R),R.connect(W),A.start(0,w()*2),s.push({s:A,f:R,v:W})}function O(){if(!d)try{if(!e){const o=te?.AudioContext||te?.webkitAudioContext;if(!o)return;e=new o;const t=e.createDynamicsCompressor();t.threshold.value=-12,t.knee.value=9,t.ratio.value=5,t.attack.value=.004,t.release.value=.24,t.connect(e.destination),p=ae(t,0),l=ae(p,0),a=ae(p,0),r=ae(a,0);const n=e.createDelay(1);n.delayTime.value=.36,b=ae(n,.17),n.connect(l),n.connect(ae(n,.18)),h=e.createBuffer(1,Math.floor(e.sampleRate*3.1),e.sampleRate);const i=h.getChannelData(0);for(let A=0;A<i.length;A++)i[A]=w()*2-1;Z(285,.54,-.22,"lowpass"),Z(1180,.84,.38),Z(3670,.85,-.13),Z(255,.76,.17),Z(4590,10.6,-.46),Z(576,.66,.23),Z(406,2.4,-.14),Z(151,3.8,0),Z(192,.72,.1,"lowpass"),we(),se?.addEventListener("visibilitychange",be)}e.state!=="running"&&e.resume()?.catch?.(()=>{}),S=!0}catch{}}function be(){!e||d||(we(),se?.hidden?(e.suspend()?.catch?.(()=>{}),D=-1):S&&e.resume()?.catch?.(()=>{}))}function Se(){(!e||e.state!=="running")&&O()}for(const o of["pointerdown","keydown","touchend"])te?.addEventListener(o,Se,{capture:!0,passive:!0});function v(o,t,n,i,A,R=n,W="sine",K=0,q=.011){const g=e.createOscillator(),k=ae(oe(o,K),0);o===l&&k.connect(b),g.type=W,g.frequency.setValueAtTime(n,t),n!==R&&g.frequency.exponentialRampToValueAtTime(R,t+i*.87),k.gain.setValueAtTime(1e-5,t),k.gain.exponentialRampToValueAtTime(Math.max(2e-5,A),t+Math.min(i*.4,q)),k.gain.exponentialRampToValueAtTime(1e-5,t+i),g.connect(k),g.start(t),g.stop(t+i+.024)}function j(o,t,n,i,A=0,R="bandpass",W=.66,K=a){const q=e.createBufferSource(),g=e.createBiquadFilter(),k=ae(oe(K,A),0);q.buffer=h,q.loop=!0,g.type=R,g.frequency.value=t,g.Q.value=W,k.gain.setValueAtTime(0,o),k.gain.linearRampToValueAtTime(i,o+Math.min(.07,n*.17)),k.gain.exponentialRampToValueAtTime(2e-5,o+n),q.connect(g),g.connect(k),q.start(o,w()*2),q.stop(o+n+.012)}function ce(o){if(!e||!S||d||c||P===0||M===0)return;const t=e.currentTime+.006;switch(o){case"thunder":j(t,146,3.8,.78,.26,"lowpass",1.8),j(t+.29,79,4.4,.91,-.22,"lowpass",1.57),v(r,t+.08,65,2.8,.031,27,"triangle",-.13,.11);break;case"trade":for(const[n,i]of[[0,1244],[.078,1568],[.168,1975]])v(a,t+n,i,.46,.085,i*1.003),v(a,t+n,i*2.35,.17,.026);j(t,4260,.17,.085);break;case"harvest":j(t,2470,.26,.23),j(t+.09,1120,.35,.15,.25),v(a,t+.055,491,.2,.094,695),v(a,t+.135,825,.3,.083,891);break;case"board":v(a,t,155,.16,.13,71,"triangle"),j(t+.04,740,.74,.43,-.14),v(a,t+.088,378,.47,.045,215,"triangle",.24,.058);break;case"inventory":j(t,1460,.32,.19),v(a,t+.037,718,.096,.065,386,"triangle");break;case"quest":[0,4,7,12].forEach((n,i)=>v(a,t+i*.116,xe(n+12),.6,.089));break;case"dive":j(t,238,.55,.29,.12,"lowpass",1.8);for(let n=0;n<4;n++)v(a,t+n*.062,350+n*74,.15,.035,540+n*86,"sine",n%2?.28:-.24);break;case"cast":j(t,1520,.23,.22,.21),v(a,t+.22,609,.24,.046,332);break;case"race":[0,.16,.32].forEach((n,i)=>v(a,t+n,i===2?1011:573,.19,.075));break;case"reel":j(t,2320,.22,.21,.23,"bandpass",2.4),v(a,t+.08,415,.24,.055,638);break;case"find":case"cache":[0,5,9,12].forEach((n,i)=>v(a,t+i*.104,xe(n+14),.45,.075)),j(t,405,.27,.15);break;case"splash":j(t,735,.58,.35,.19),j(t+.113,2650,.49,.108,-.14);break;case"jump":j(t,437,.18,.15),v(a,t,131,.106,.045,235);break;case"land":j(t,529,.19,.3),v(a,t,119,.18,.09,47);break;case"click":default:v(a,t,649,.087,.071,434,"triangle");break}}function ue(o,t,n){const i=e.currentTime;D<i-.06&&(D=i+.04);const A=o<.27?Fe.night:n>.57?Fe.rome:t>.47?Fe.jungle:Fe.sea;for(;D<i+.38;){const R=A[_%24],W=mt[Math.floor(_/6)%8],K=1-.39*(1-o),q=D,g=Math.sin(_*2.1)*.27;if(_%6===0&&(v(l,q,xe(W-12),2.72,.1,xe(W-12),"sine",-.15,.118),v(l,q+.015,xe(W+7),1.85,.055,xe(W+7),"triangle",.25,.12)),R!=null&&_%96<72){const k=xe(R+(_%48>=24&&R>7?-12:0));v(l,q,k,1.44,.093*K,k*.998,"triangle",g,.019),v(l,q+.001,k*2.003,.46,.026*K,k*2,"sine",g),_%3===0&&v(l,q+.055,k*1.5,.87,.019,k*1.497,"sine",-g)}_%6===3&&n>.31&&v(l,q+.03,124,.146,.043,88,"sine"),D+=.327+.024*(1-o),_=(_+1)%96}}function ne(o,t,n){if(o){ce("splash");return}const i=e.currentTime+.009;v(a,i,(n?142:t?191:114)+w()*23,.132,.066,n?86:56,"triangle"),j(i,t?1387:n?762:843,t?.125:.228,t?.194:.146),!t&&!n&&j(i+.024,2800,.208,.073,-.2)}function Re(o,t,n,i,A,R,W,K,q,g){Y(t.settings),t.paused!=null&&re(t.paused);const k=e&&S&&e.state==="running"&&!F&&!c&&M>0&&!se?.hidden;k&&y>0&&ue(n,i,A);const B=Math.hypot(q-(f??q),g-(u??g));if(f=q,u=g,!k||!o||P===0)return;const N=t.motion??{};if(!!N.diving!==C&&(C=!!N.diving,ce(C?"dive":"splash")),!t.aboard&&!t.free&&(N.airborne&&!z&&ce("jump"),N.landed&&z&&ce("land"),N.swimming&&!T&&ce("splash"),z=!!N.airborne,T=!!N.swimming,!z&&B>0&&B<3.25)){m+=B;const U=T?1.95:N.sprint?2.16:1.55;m>=U&&(m%=U,C||ne(T,A>.52,Math.abs(g)<7&&(Math.abs(q+162)<15||Math.abs(q-147)<19)))}if(ee+=o,ee<.12)return;const pe=ee;ee=0;const X=(U,Q,G)=>1-me(0,G,Math.hypot(q-U,g-Q)),de=Math.max(1-i-A,X(-162,0,86),X(150,0,73)),ze=X(-440,-105,68),Te=Math.max(X(290,12.45,22),X(375.44,6.64,17),X(375.44,27.36,17)),E=Math.max(X(245,-6,57),X(290,7,49),X(171,0,46)*.74),L=e.currentTime,ye=.61+.23*Math.sin(L*1.06)+.16*Math.sin(L*1.86),x=t.aboard?ve(Math.abs(t.speed??0)/10):0,Ce=[de*(.13+.16*ye+.104*x)+.19*K,de*(.049*ye+.037*x)+i*(.018+.021*W)*(.48+.52*ye),R*(.086+.057*K),.015+.152*W,i*(1-R)*(.013+.091*(1-n))*(.31+.69*Math.pow(Math.sin(L*8.6),2)),.33*ze+.13*Te,E*(.087+.051*n),(["jetski","speedboat"].includes(t.vessel)&&t.aboard?x:t.ride&&!["bike","chariot"].includes(t.ride)?ve(N.speed/12):0)*.2,C?.27+.07*Math.sin(L*1.23):0];if(s.forEach(({v:U,f:Q},G)=>{G===7&&Q&&Q.frequency.setTargetAtTime(115+Math.max(x,N.speed/15)*95,L,.26),ge(U,Math.max(0,Ce[G])*(C&&G!==8?.07:1),G===4?.054:.28)}),!C){if(I-=pe,$-=pe,V-=pe,I<0)if(I=1.7+w()*5.6,i>.35&&n>.24&&R<.4){const U=1150+w()*845,Q=w()*1.58-.79,G=.11+.12*w();for(let le=0;le<3;le++){const J=U*(1+.14*le);v(r,L+le*G,J,G*.87,.033,J*(le===2?.77:1.32),"sine",Q,.038)}}else de>.47&&R<.4&&n>.37&&v(r,L,1024,.59,.017,579,"triangle",.43,.166);if($<0&&($=.68+w()*1.71,E>.09)){const U=108+w()*118,Q=w()*1.24-.62;for(let G=0;G<3;G++){const le=L+G*.194,J=U*(.82+w()*.37);v(r,le,J,.255,.029*E,J*(G===2?.84:1.1),"triangle",Q,.068),v(r,le,J*3,.229,.009*E,J*2.92,"sine",Q,.062)}}V<0&&(V=2.8+w()*5.54,t.aboard&&(v(r,L,238+w()*78,.72,.041,148,"triangle",.33,.16),j(L+.04,489,.94,.198,-.19,"bandpass",3.3,r)))}}function fe(){if(!d){d=!0;for(const o of["pointerdown","keydown","touchend"])te?.removeEventListener(o,Se,!0);se?.removeEventListener("visibilitychange",be);for(const{s:o}of s)o.stop(),o.disconnect();s.length=0,e&&e.state!=="closed"&&e.close()?.catch?.(()=>{})}}return{unlock:O,setPaused:re,setVolume:Y,cue:ce,update:Re,dispose:fe}}export{yt as createAtmosphere};
