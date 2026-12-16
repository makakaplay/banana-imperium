import{g as Ze,a as qe,V as De,C as Me,ak as Re,al as Ee,c9 as Xe,an as Ye,c7 as Ke,a1 as Qe,L as Je,a3 as $e,c8 as et,cU as tt,am as Ie,bo as at,bs as je,cA as ot,ce as Ne,cp as nt,av as it,M as st}from"./three-core-PvJJ11c6.js";const E=256;let Le;function rt(){let e=73408;const p=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,l=E-1,o=E*E,r=new Float32Array(o),m=new Float32Array(o),x=i=>Math.min(1,Math.max(0,i)),d=i=>i*i*(3-2*i);function R(i,b,v){let _=0;for(let c=b,k=v;c<=128;c*=2,k*=.55){const f=new Float32Array(c*c);for(let h=0;h<f.length;h++)f[h]=p()-.5;const u=c/E;for(let h=0;h<E;h++){const z=u*h,C=z|0,T=d(z-C),q=C*c,I=(C+1)%c*c;for(let V=0;V<E;V++){const J=u*(V+h*_&l),H=J|0,ne=d(J-H),Z=(H+1)%c,$=f[q+H]+(f[q+Z]-f[q+H])*ne,N=f[I+H]+(f[I+Z]-f[I+H])*ne;i[V+h*E]+=k*($+(N-$)*T)}}_=_?0:1}}R(r,4,.43),R(m,8,.5);for(const i of[8,16,32]){const b=new Float32Array(o),v=E/i;for(let c=0;c<i;c++)for(let k=0;k<i;k++){const f=v*(k+p()),u=v*(c+p()),h=v*(.49+.43*p()),z=1/(h*h),C=.67+p()*.33;for(let T=Math.floor(u-h);T<=u+h;T++)for(let q=Math.floor(f-h);q<=f+h;q++){const I=1-z*((T-u)*(T-u)+(q-f)*(q-f)),V=(q&l)+(T&l)*E;I>0&&(b[V]=Math.max(b[V],I*C))}}const _=1.8/i;for(let c=0;c<o;c++)r[c]+=_*(b[c]-.42)}const g=new Uint8Array(4*o);for(let i=0;i<E;i++)for(let b=0;b<E;b++){const v=i*E+b,_=r[i*E+(b+1&l)]-r[i*E+(b-1&l)],c=r[v+E&o-1]-r[v-E&o-1];g[4*v]=Math.round(255*x(.5+r[v])),g[4*v+1]=Math.round(255*x(.5+m[v])),g[4*v+2]=Math.round(255*x(.5-_*5.9)),g[4*v+3]=Math.round(255*x(.5-c*5.9))}return g}function lt(){Le??=rt();const e=new Ke(Le,E,E);return e.name="Nubes • billows, turbulence, slope",e.wrapS=e.wrapT=Qe,e.generateMipmaps=!0,e.minFilter=Je,e.magFilter=$e,e.needsUpdate=!0,e}const ct=`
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
`;function dt(){const e={uZenith:{value:new Me},uHorizon:{value:new Me},uSun:{value:new De},uClouds:{value:lt()},uClimate:{value:new qe},uTime:{value:new De},uWeather:{value:new qe},uStrike:{value:new Ze(.61,-.7924)}},p=new Re({uniforms:e,defines:{SKY_SINGLE_SHEET:0},depthWrite:!1,vertexShader:ct,fragmentShader:ut}),l=new Ee;l.setAttribute("position",new Xe([-1,-1,0,3,-1,0,-1,3,0],3));const o=new Ye(l,p);return o.renderOrder=900,o.frustumCulled=!1,o.name="Небо • Mare incognitum",o}const ft=2*Math.PI,he=e=>Math.min(1,Math.max(0,e)),ue=(e,p,l)=>{const o=he((l-e)/(p-e));return o*o*(3-2*o)},ke=(e,p,l)=>e+(p-e)*l,He=e=>()=>(e=Math.imul(1664525,e)+1013904223>>>0)/4294967296,Be={off:0,low:1,medium:2,high:3,ultra:4};function Ue(e,p){return e===!1?0:typeof e=="number"?e<=1?Math.ceil(he(e)*4):Math.min(4,Math.round(e)):Be[e]??Be[p]??2}const Ve={clear:[.15,.12,0,0,0],wind:[.3,.76,0,.03,0],cloudy:[.72,.38,0,.12,0],fog:[.59,.07,0,1,0],rain:[.82,.54,.67,.3,0],storm:[1,1,1,.46,1]};function We(e){const p=e?2400:280,l=He(e?3011:911),o=new Float32Array(p*(e?6:3));for(let d=0;d<o.length;){const R=l(),g=l(),i=l();o[d++]=R,o[d++]=g,o[d++]=i,e&&(o[d++]=R,o[d++]=g+1,o[d++]=i)}const r=new Ee;r.setAttribute("position",new Ie(o,3));const m=new Re({defines:e?{DROPS:1}:{},uniforms:{uState:{value:new qe},uAmount:{value:0}},transparent:!0,depthWrite:!1,toneMapped:!1,blending:e?at:je,vertexShader:`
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
    `}),x=e?new ot(r,m):new Ne(r,m);return x.frustumCulled=!1,x.renderOrder=5,x.name=e?"Дождь":"Пыльца и светляки",x}function pt(e){const p=new Ee,l=new Float32Array(384);p.setAttribute("position",new Ie(l,3)),p.setDrawRange(0,0);const o=new Re({uniforms:{uTime:{value:0},uPower:{value:0},uResolution:{value:720}},transparent:!0,blending:je,depthWrite:!1,toneMapped:!1,vertexShader:`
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
    `}),r=new Ne(p,o);r.frustumCulled=!1,r.visible=!1,r.name="Roma • aureolae",e.add(r);const m=new nt(new it(10.5,10.5).rotateX(-Math.PI/2),new Re({uniforms:o.uniforms,transparent:!0,blending:je,depthWrite:!1,toneMapped:!1,vertexShader:`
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
      `}),128);m.name="Roma • pools of firelight",m.count=0,m.frustumCulled=!1,m.visible=!1,e.add(m);let x=null;const d=new st,R=new De;return function(i,b,v,_,c){if(r.visible=m.visible=!1,!c){x=null;return}if(_<.01)return;const k=x?.parent===i?x:i.children.find(f=>f.name==="Roma • portus, fora et ager");if(!(!k||!k.visible)){if(k!==x){x=k;let f=0;m.count=0,k.updateWorldMatrix(!0,!0),k.traverse(u=>{if(!(!u.isInstancedMesh||!u.name.endsWith("leaf:0:glow")))for(let h=0;h<u.count&&f<l.length/3;h++){if(u.instanceColor?u.instanceColor.getY(h)>.52:h%2)continue;u.getMatrixAt(h,d),R.setFromMatrixPosition(d).applyMatrix4(u.matrixWorld),R.toArray(l,f*3),f++;const z=d.elements[5]/.451;z>.65&&z<1.6&&(d.makeTranslation(R.x,R.y-2.191*z+.129,R.z),m.setMatrixAt(m.count++,d))}}),p.attributes.position.needsUpdate=!0,p.setDrawRange(0,f),m.instanceMatrix.needsUpdate=!0}r.visible=p.drawRange.count>0,m.visible=m.count>0,o.uniforms.uPower.value=_*.73,o.uniforms.uTime.value=v,o.uniforms.uResolution.value=b.domElement?.height||720}}}function mt(e){let p=-1,l=0,o=1/0,r=1/0,m=1/0,x=0;return(d,R,g,i,b,v,_,c)=>{const k=g==null&&R==="low"?0:Ue(g,R),f=[0,512,1024,1536,2048][k],u=d.shadow;if(!u||!e?.shadowMap)return;if(p!==k&&(p=k,e.shadowMap.enabled=d.castShadow=f>0,u.map&&u.map.width!==f&&(u.map.dispose(),u.map=null),f)){u.mapSize.set(f,f);const z=u.camera,C=[0,17,32,41,50][k];z.left=z.bottom=-C,z.top=z.right=C,z.near=1,z.far=214,z.updateProjectionMatrix(),u.bias=-2e-4,u.normalBias=.036,u.autoUpdate=!1,u.needsUpdate=!0}if(!f)return;l+=i,i>0&&(x=ke(x,ue(.032,.077,i),.2));const h=[0,.088,.05,.029,.015][k]+(c?.23*x:0);(l>=h||Math.abs(m-_)>.002||Math.abs(o-b)+Math.abs(r-v)>.36)&&(u.needsUpdate=!0,l=0,o=b,r=v,m=_)}}const Pe={dark:661049,nightHaze:2440793,jungleSky:746125,romanSky:1398945,seaSky:481684,jungleHaze:10407630,romanHaze:15912884,seaHaze:10407643,violet:5454963,apricot:16749400,ash:8887731,squall:3425878,soil:10060645,grass:8229733,sand:12755065,sun:16773327,rose:16753755,moon:10338303,cloud:14805498,skylight:14282239,early:16307650,silver:11060981};for(const e in Pe)Pe[e]=new Me(Pe[e]);function yt({scene:e,renderer:p,quality:l="medium"}){const o=new et;o.name="Mare incognitum • atmosphere";const r=dt(),m=We(!0),x=We(!1),d=r.material.uniforms;o.add(r,m,x),e.add(o);const R=pt(o),g=mt(p),i=vt(),b=new Me,v=d.uSun.value,_=e.fog,c=e.background,k=c?.isColor?c.clone():null;e.fog=new tt(11323860,.0031),c?.isColor||(e.background=new Me(11323860));const f=new Float32Array(5);let u=!0,h=0,z=0,C=0,T=0,q=-1,I=!1,V=!1,J=7.1,H=10,ne=!1,Z,$=0,N=0;const be=He(810),X={daylight:1,overcast:0,wet:0,wind:0,mist:0};function ve(K,W){if(V)return X;const{camera:ge,sun:U,hemi:ye,x:S=0,z:L=0,region:de="jungle",clock:ze=.33,time:ie=0,settings:ee={},weather:_e="clear"}=W,a=ee.quality??l,t=W.free?ge.position.x:S,n=W.free?ge.position.z:L,s=W.free?t>112?"rome":t<-130?"jungle":"sea":de,w=u||q===ie||I||W.paused?0:Math.min(.25,Math.max(0,K));q=ie;const D=Math.max(0,Math.min(K,.25)),B=u?1:1-Math.exp(-D*(ee.dayTime!=null&&W.survey?2.1:1.04)),te=Math.abs(t-$)+Math.abs(n-N)>80;$=t,N=n;const A=u||te?1:1-Math.exp(-D*1.65),F=Ve[_e]??Ve.clear;for(let ce=0;ce<f.length;ce++)f[ce]=ke(f[ce],F[ce],B);C=ke(C,s==="jungle"?1:0,A),T=ke(T,s==="rome"?1:0,A);const[y,ae,j,le,G]=f;u&&(h=ie*.0015),h+=w*(68e-5+.0043*ae)*(ee.reduceMotion?.26:1),z+=w*ae,u=!1;const fe=(ze-.25)*ft,pe=.91*Math.sin(fe),Ce=Math.cos(fe),me=-.416*Math.sin(fe);v.set(.61*Ce+.7924*me,pe,.61*me-.7924*Ce).normalize();const P=ue(-.15,.31,pe),oe=ue(-.23,-.025,pe)*(1-ue(.03,.46,pe));if(X.daylight=P,X.overcast=y,X.wet=j,X.wind=ae,X.mist=le,G>.58&&(J-=w),J<0){H=0,J=9+be()*17,ne=!0;const ce=J*1.92;d.uStrike.value.set(Math.sin(ce),Math.cos(ce))}H+=w,ne&&H>1.17&&(i.cue("thunder"),ne=!1);const xe=ee.reduceMotion?0:G*ue(0,.15,H)*(1-ue(.15,.83,H)),M=Pe,Y=d.uZenith.value,O=d.uHorizon.value;Y.copy(M.seaSky).lerp(M.jungleSky,C).lerp(M.romanSky,T).lerp(M.ash,y*y*.6).lerp(M.squall,j*.83).lerp(M.dark,1-P).lerp(M.violet,oe*oe*.63),O.copy(M.seaHaze).lerp(M.jungleHaze,C).lerp(M.romanHaze,T).lerp(M.ash,y*.66).lerp(M.squall,j*.68).lerp(M.nightHaze,1-P).lerp(M.apricot,oe*(1-.64*y)*.91),Y.lerp(O,le*.91),d.uClimate.value.set(y,le,xe,oe),d.uTime.value.set(ie,h,P);const Q=a==="low"?1:0;r.material.defines.SKY_SINGLE_SHEET!==Q&&(r.material.defines.SKY_SINGLE_SHEET=Q,r.material.needsUpdate=!0),d.uWeather.value.set(ae,j,G,a==="ultra"?6:a==="high"?4:a==="medium"?2:1),e.fog.color.copy(O),e.background.copy(O),e.fog.density=.00166+.00176*C+72e-5*T+.0097*le+.00124*j;const re=pe<-.058?-1:1,Te=1.5;U.target.position.set(Math.round(t/Te)*Te,Math.max(1,ge.position.y-2.7),Math.round(n/Te)*Te),U.target.updateMatrixWorld(),U.position.copy(v).multiplyScalar(re),U.position.y=Math.max(.205,U.position.y),U.position.normalize().multiplyScalar(103).add(U.target.position),U.color.copy(M.sun).lerp(M.rose,oe*.89).lerp(M.cloud,y*.84).lerp(M.moon,1-P);const Ge=(2.76-.33*C+.13*T)*(1-.83*y);U.intensity=ke(.45*(1-.54*j),Ge,P)+xe*.96,ye.color.copy(M.skylight).lerp(M.early,oe*.66).lerp(M.silver,1-P),b.copy(M.soil).lerp(M.grass,C).lerp(M.sand,T),ye.groundColor.copy(b).lerp(M.squall,(1-P)*.64),ye.intensity=(.85+1.18*P+.125*C+.07*T)*(1-.27*j)+xe*.38,Z=U,g(U,a,ee.shadows,w,t,n,ze,ee.adaptive!==!1);const Oe=Ue(ee.particles,a),Ae=Number.isFinite(ee.particles)?he(ee.particles):Oe*.25;return m.visible=j>.012&&Ae>0,x.visible=j<.56&&Ae>0&&C>.12,m.geometry.setDrawRange(0,2*Math.floor(2400*Ae*(.47+j*.53))),x.geometry.setDrawRange(0,Math.floor(280*Ae)),m.material.uniforms.uState.value.set(ie,z,P,ae),m.material.uniforms.uAmount.value=j*(.75+.25*P),x.material.uniforms.uState.value.set(ie,z,P,ae),x.material.uniforms.uAmount.value=C*(1-ue(.05,.56,j))*(.87-.59*P),R(e,p,ie,1-P,s==="rome"),i.update(w,W,P,C,T,j,ae,G,t,n),X}function Se(){V||(V=!0,i.dispose(),o.removeFromParent(),o.traverse(K=>{K.isInstancedMesh&&K.dispose(),K.geometry?.dispose(),K.material?.dispose()}),d.uClouds.value.dispose(),e.fog=_,e.background=c,k&&c.copy(k),Z?.shadow&&(Z.shadow.autoUpdate=!0,Z.shadow.dispose()))}return{update:ve,dispose:Se,setVolume:i.setVolume,cue:i.cue,unlock:i.unlock,setPaused(K){I=!!K,i.setPaused(I)}}}const Fe={jungle:[0,7,9,null,12,9,7,null,4,2,null,null,0,4,7,9,null,14,12,7,null,4,2,null],sea:[7,null,12,14,16,null,9,7,null,4,null,2,0,null,7,9,null,14,12,null,9,7,null,null],rome:[12,7,5,4,null,2,4,5,null,7,9,null,12,14,16,14,null,12,7,null,4,2,0,null],night:[0,null,null,7,null,9,12,null,null,9,null,null,5,null,4,null,null,2,-3,null,0,null,null,null]},ht=[-12,-15,-19,-17,-12,-15,-17,-12],we=e=>293.66477*Math.pow(2,e/12);function vt(){let e,p,l,o,r,m,x,d=!1,R=!1;const g=He(1597),i=[];let b=.55,v=.37,_=.72,c=!1,k=!1,f,u,h=0,z=!1,C=!1,T=-1,q=0,I=.49,V=1.08,J=1.32,H=1,ne=!1;const Z=typeof window>"u"?null:window,$=Z?.document;function N(a,t=1){const n=e.createGain();return n.gain.value=t,n.connect(a),n}function be(a,t){if(!e.createStereoPanner||t===0)return a;const n=e.createStereoPanner();return n.pan.value=t,n.connect(a),n}function X(a,t,n=.045){if(!a||d)return;const s=e.currentTime;a.gain.setTargetAtTime(t,s,n)}function ve(){if(!e||d)return;const a=c||$?.hidden;X(p,a?0:b,a||b===0?.012:.027),X(o,_,_===0?.012:.045),X(r,R?.13:1,.16),X(l,R?v*.24:v,v===0?.012:.18)}function Se(a={}){const t=b,n=v,s=_,w=c;Number.isFinite(a.volume)&&(b=he(a.volume)),Number.isFinite(a.music)&&(v=he(a.music)),Number.isFinite(a.effects)&&(_=he(a.effects)),c=!!(a.muted||a.mute),(b!==t||v!==n||_!==s||c!==w)&&ve()}function K(a){R=!!a,ne!==R&&(ne=R,ve(),T=-1)}function W(a,t,n,s="bandpass"){const w=e.createBufferSource(),D=e.createBiquadFilter(),B=N(be(r,n),0);w.buffer=m,w.loop=!0,D.type=s,D.frequency.value=a,D.Q.value=t,w.connect(D),D.connect(B),w.start(0,g()*2),i.push({s:w,f:D,v:B})}function ge(){if(!d)try{if(!e){const a=Z?.AudioContext||Z?.webkitAudioContext;if(!a)return;e=new a;const t=e.createDynamicsCompressor();t.threshold.value=-12,t.knee.value=9,t.ratio.value=5,t.attack.value=.004,t.release.value=.24,t.connect(e.destination),p=N(t,0),l=N(p,0),o=N(p,0),r=N(o,0);const n=e.createDelay(1);n.delayTime.value=.36,x=N(n,.17),n.connect(l),n.connect(N(n,.18)),m=e.createBuffer(1,Math.floor(e.sampleRate*3.1),e.sampleRate);const s=m.getChannelData(0);for(let w=0;w<s.length;w++)s[w]=g()*2-1;W(285,.54,-.22,"lowpass"),W(1180,.84,.38),W(3670,.85,-.13),W(255,.76,.17),W(4590,10.6,-.46),W(576,.66,.23),W(406,2.4,-.14),ve(),$?.addEventListener("visibilitychange",U)}e.state!=="running"&&e.resume()?.catch?.(()=>{}),k=!0}catch{}}function U(){!e||d||(ve(),$?.hidden?(e.suspend()?.catch?.(()=>{}),T=-1):k&&e.resume()?.catch?.(()=>{}))}function ye(){(!e||e.state!=="running")&&ge()}for(const a of["pointerdown","keydown","touchend"])Z?.addEventListener(a,ye,{capture:!0,passive:!0});function S(a,t,n,s,w,D=n,B="sine",te=0,A=.011){const F=e.createOscillator(),y=N(be(a,te),0);a===l&&y.connect(x),F.type=B,F.frequency.setValueAtTime(n,t),n!==D&&F.frequency.exponentialRampToValueAtTime(D,t+s*.87),y.gain.setValueAtTime(1e-5,t),y.gain.exponentialRampToValueAtTime(Math.max(2e-5,w),t+Math.min(s*.4,A)),y.gain.exponentialRampToValueAtTime(1e-5,t+s),F.connect(y),F.start(t),F.stop(t+s+.024)}function L(a,t,n,s,w=0,D="bandpass",B=.66,te=o){const A=e.createBufferSource(),F=e.createBiquadFilter(),y=N(be(te,w),0);A.buffer=m,A.loop=!0,F.type=D,F.frequency.value=t,F.Q.value=B,y.gain.setValueAtTime(0,a),y.gain.linearRampToValueAtTime(s,a+Math.min(.07,n*.17)),y.gain.exponentialRampToValueAtTime(2e-5,a+n),A.connect(F),F.connect(y),A.start(a,g()*2),A.stop(a+n+.012)}function de(a){if(!e||!k||d||c||_===0||b===0)return;const t=e.currentTime+.006;switch(a){case"thunder":L(t,146,3.8,.78,.26,"lowpass",1.8),L(t+.29,79,4.4,.91,-.22,"lowpass",1.57),S(r,t+.08,65,2.8,.031,27,"triangle",-.13,.11);break;case"trade":for(const[n,s]of[[0,1244],[.078,1568],[.168,1975]])S(o,t+n,s,.46,.085,s*1.003),S(o,t+n,s*2.35,.17,.026);L(t,4260,.17,.085);break;case"harvest":L(t,2470,.26,.23),L(t+.09,1120,.35,.15,.25),S(o,t+.055,491,.2,.094,695),S(o,t+.135,825,.3,.083,891);break;case"board":S(o,t,155,.16,.13,71,"triangle"),L(t+.04,740,.74,.43,-.14),S(o,t+.088,378,.47,.045,215,"triangle",.24,.058);break;case"inventory":L(t,1460,.32,.19),S(o,t+.037,718,.096,.065,386,"triangle");break;case"quest":[0,4,7,12].forEach((n,s)=>S(o,t+s*.116,we(n+12),.6,.089));break;case"splash":L(t,735,.58,.35,.19),L(t+.113,2650,.49,.108,-.14);break;case"jump":L(t,437,.18,.15),S(o,t,131,.106,.045,235);break;case"land":L(t,529,.19,.3),S(o,t,119,.18,.09,47);break;case"click":default:S(o,t,649,.087,.071,434,"triangle");break}}function ze(a,t,n){const s=e.currentTime;T<s-.06&&(T=s+.04);const w=a<.27?Fe.night:n>.57?Fe.rome:t>.47?Fe.jungle:Fe.sea;for(;T<s+.38;){const D=w[q%24],B=ht[Math.floor(q/6)%8],te=1-.39*(1-a),A=T,F=Math.sin(q*2.1)*.27;if(q%6===0&&(S(l,A,we(B-12),2.72,.1,we(B-12),"sine",-.15,.118),S(l,A+.015,we(B+7),1.85,.055,we(B+7),"triangle",.25,.12)),D!=null&&q%96<72){const y=we(D+(q%48>=24&&D>7?-12:0));S(l,A,y,1.44,.093*te,y*.998,"triangle",F,.019),S(l,A+.001,y*2.003,.46,.026*te,y*2,"sine",F),q%3===0&&S(l,A+.055,y*1.5,.87,.019,y*1.497,"sine",-F)}q%6===3&&n>.31&&S(l,A+.03,124,.146,.043,88,"sine"),T+=.327+.024*(1-a),q=(q+1)%96}}function ie(a,t,n){if(a){de("splash");return}const s=e.currentTime+.009;S(o,s,(n?142:t?191:114)+g()*23,.132,.066,n?86:56,"triangle"),L(s,t?1387:n?762:843,t?.125:.228,t?.194:.146),!t&&!n&&L(s+.024,2800,.208,.073,-.2)}function ee(a,t,n,s,w,D,B,te,A,F){Se(t.settings),t.paused!=null&&K(t.paused);const y=e&&k&&e.state==="running"&&!R&&!c&&b>0&&!$?.hidden;y&&v>0&&ze(n,s,w);const ae=Math.hypot(A-(f??A),F-(u??F));if(f=A,u=F,!y||!a||_===0)return;const j=t.motion??{};if(!t.aboard&&!t.free&&(j.airborne&&!z&&de("jump"),j.landed&&z&&de("land"),j.swimming&&!C&&de("splash"),z=!!j.airborne,C=!!j.swimming,!z&&ae>0&&ae<3.25)){h+=ae;const Y=C?1.95:j.sprint?2.16:1.55;h>=Y&&(h%=Y,ie(C,w>.52,Math.abs(F)<7&&(Math.abs(A+162)<15||Math.abs(A-147)<19)))}if(H+=a,H<.12)return;const le=H;H=0;const G=(Y,O,Q)=>1-ue(0,Q,Math.hypot(A-Y,F-O)),fe=Math.max(1-s-w,G(-162,0,86),G(150,0,73)),pe=G(-440,-105,68),Ce=Math.max(G(290,12.45,22),G(375.44,6.64,17),G(375.44,27.36,17)),me=Math.max(G(245,-6,57),G(290,7,49),G(171,0,46)*.74),P=e.currentTime,oe=.61+.23*Math.sin(P*1.06)+.16*Math.sin(P*1.86),xe=t.aboard?he(Math.abs(t.speed??0)/10):0,M=[fe*(.13+.16*oe+.104*xe)+.19*te,fe*(.049*oe+.037*xe)+s*(.018+.021*B)*(.48+.52*oe),D*(.086+.057*te),.015+.152*B,s*(1-D)*(.013+.091*(1-n))*(.31+.69*Math.pow(Math.sin(P*8.6),2)),.33*pe+.13*Ce,me*(.087+.051*n)];if(i.forEach(({v:Y},O)=>X(Y,Math.max(0,M[O]),O===4?.054:.28)),I-=le,V-=le,J-=le,I<0)if(I=1.7+g()*5.6,s>.35&&n>.24&&D<.4){const Y=1150+g()*845,O=g()*1.58-.79,Q=.11+.12*g();for(let se=0;se<3;se++){const re=Y*(1+.14*se);S(r,P+se*Q,re,Q*.87,.033,re*(se===2?.77:1.32),"sine",O,.038)}}else fe>.47&&D<.4&&n>.37&&S(r,P,1024,.59,.017,579,"triangle",.43,.166);if(V<0&&(V=.68+g()*1.71,me>.09)){const Y=108+g()*118,O=g()*1.24-.62;for(let Q=0;Q<3;Q++){const se=P+Q*.194,re=Y*(.82+g()*.37);S(r,se,re,.255,.029*me,re*(Q===2?.84:1.1),"triangle",O,.068),S(r,se,re*3,.229,.009*me,re*2.92,"sine",O,.062)}}J<0&&(J=2.8+g()*5.54,t.aboard&&(S(r,P,238+g()*78,.72,.041,148,"triangle",.33,.16),L(P+.04,489,.94,.198,-.19,"bandpass",3.3,r)))}function _e(){if(!d){d=!0;for(const a of["pointerdown","keydown","touchend"])Z?.removeEventListener(a,ye,!0);$?.removeEventListener("visibilitychange",U);for(const{s:a}of i)a.stop(),a.disconnect();i.length=0,e&&e.state!=="closed"&&e.close()?.catch?.(()=>{})}}return{unlock:ge,setPaused:K,setVolume:Se,cue:de,update:ee,dispose:_e}}export{yt as createAtmosphere};
