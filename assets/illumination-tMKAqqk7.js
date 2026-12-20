import{ShaderChunk as E}from"./three-webgl-u4CfVVVx.js";import{a as k,cX as N,ab as B,V as F,M as I,ef as L,C as _}from"./three-core-N3QHc8-h.js";const A=1344,G=448,T=48,U=d=>Math.max(0,Math.min(255,Math.round(255*d))),D="Тропический континент",j="Roma • portus, fora et ager";function X(d){const f=d==="low"?2:1,p=A/f,g=G/f,m=new Uint8Array(p*g*4),M=new N(m,p,g);M.name="Vesper • static irradiance and shelter",M.minFilter=M.magFilter=B,M.generateMipmaps=!1;for(let l=-25;l<=25;l++)for(let a=-25;a<=25;a++){const i=(a+.5)*f*Math.PI/24,c=(l+.5)*f*Math.PI/24,o=3*i+2*c+.53*Math.cos(4*c),e=i-5*c+.47*Math.sin(5*i),n=Math.cos(o)*Math.sin(e)+.7*Math.cos(o*2+e)+.54*Math.sin(7*i+9*c)+.26*Math.cos(17*i-6*c);m[((l+g/2)*p+a+p/2)*4+3]=U(.55+.36*n)}M.needsUpdate=!0;function h(l,a,i,c,o,e,n,t){if(!Number.isFinite(l+a+i+c+o+e))return;const s=Math.max(0,Math.floor(p/2+(l-c-e)/f)),v=Math.min(p-1,Math.floor(p/2+(l+c+e)/f)),r=Math.max(0,Math.floor(g/2+(i-o-e)/f)),b=Math.min(g-1,Math.floor(g/2+(i+o+e)/f)),w=U(a/T);for(let u=r;u<=b;u++){const C=Math.max(0,Math.abs((u+.5-g/2)*f-i)-o);for(let W=s;W<=v;W++){const P=Math.max(0,Math.abs((W+.5-p/2)*f-l)-c),K=P*P+C*C,x=1-K/(e*e);if(x<=0)continue;const y=(u*p+W)*4+(t?0:2),R=U(n*x*x/(1+K*(t?.154:.077)));R>m[y]&&(m[y]=R,m[y+1]=w)}}}function S(l,a){const i=l.name===j,c=i?"rome":"jungle";for(const t of a){if(t.region!==c)continue;const s=t.halfX??t.r,v=t.halfZ??t.r,r=Math.min(s,v);if(r<.12||(t.height??1)<.25)continue;const b=t.climbable?6.6:Math.min(4.5,1.3+r*.54+(t.height??0)*.14);h(t.x,t.y,t.z,s,v,b,t.climbable?.69:Math.min(.87,.41+r*.19),!1)}const o=new F,e=new I;let n=null;return l.traverse(t=>{if(i){if(!t.isInstancedMesh||!t.name.endsWith("leaf:0:glow"))return;t.updateWorldMatrix(!0,!1);for(let s=0;s<t.count;s++)(t.instanceColor?t.instanceColor.getY(s)>.52:s%2)||(t.getMatrixAt(s,e),o.setFromMatrixPosition(e).applyMatrix4(t.matrixWorld),h(o.x,o.y,o.z,0,0,12,.98,!0))}else if(t.isMesh&&!t.isInstancedMesh&&t.material?.userData.windStrength){const{stir:s,position:v}=t.geometry.attributes;if(!s||t.name.endsWith(" • силуэт"))return;t.updateWorldMatrix(!0,!1);for(let r=0;r<s.count;){if(s.isFloat16BufferAttribute?s.array[r]<32768:s.getX(r)>=0){r++;continue}const b=r;for(o.setScalar(0);r<s.count&&s.getX(r)<0;)o.x+=v.getX(r),o.y+=v.getY(r),o.z+=v.getZ(r++);if(r===b){r++;continue}o.multiplyScalar(1/(r-b)).applyMatrix4(t.matrixWorld),t.name.includes("Плантация • ярус")?n={mesh:t,pos:o.clone(),on:null}:h(o.x,o.y,o.z,0,0,8,.74,!0)}}}),M.needsUpdate=!0,n}function z(l){const{mesh:a,pos:i}=l;if(l.on===a.visible)return;l.on=a.visible;const c=Math.floor(p/2+i.x/f),o=Math.floor(g/2+i.z/f),e=Math.ceil(9/f);if(l.on)h(i.x,i.y,i.z,0,0,8,.74,!0);else for(let n=o-e;n<=o+e;n++)for(let t=c-e;t<=c+e;t++){const s=(n*p+t)*4;m[s]=m[s+1]=0}M.needsUpdate=!0}return{texture:M,bake:S,farmLamp:z}}const q=E.shadowmap_pars_fragment.replace("return mix( 1.0, shadow, shadowIntensity );",`vec2 biEdge=abs(shadowCoord.xy-.5);
   float biFade=1.-smoothstep(.431,.497,max(biEdge.x,biEdge.y));
   return mix(1.,shadow,shadowIntensity*biFade);`),H="vec2(1./1344.,1./448.)",O=`
  #include <aomap_fragment>
  // Works after morphing, skinning, batching, instancing and plant wind.
  vec3 biP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 biN=(vec4(normal,0.)*viewMatrix).xyz;
  vec2 biScale=${H};
  vec2 biUv=biP.xz*biScale+.5;
  vec4 biMap=texture2D(biField,biUv);
  float biGround=biMap.a*48.;
  float biContact=biMap.b*(1.-smoothstep(.06,3.8,abs(biP.y-biGround)));
  reflectedLight.indirectDiffuse*=1.-biContact*.62;
  reflectedLight.indirectSpecular*=1.-biContact*.52;
  reflectedLight.directDiffuse*=1.-biContact*.22;
  if(biP.x< -136. && biSun.w>.001 && biMap.b>.003){
    // Wind moves the projected clearings, not the tree contact patch.
    vec2 biPatch=biP.xz+biSun.xz*(11.-biP.y)*.71+biClimate.zw;
    float biShade=texture2D(biField,.5+(mod(biPatch,48.)-24.)*biScale).a;
    float biCover=biMap.b*(1.-smoothstep(.4,10.,biP.y-biGround))*biSun.w;
    reflectedLight.directDiffuse*=1.-biCover*(.87-.68*biShade);
    reflectedLight.indirectDiffuse*=1.-biCover*(.32-.27*biShade);
  }
  if(biClimate.x>.001&&biMap.r>.002){
    float dy=biMap.g*48.-biP.y;
    float lamp=biMap.r/(1.+.21*dy*dy*biMap.r);
    float facing=texture2D(biField,biUv+biN.xz*biScale*.83).r-biMap.r;
    float gain=clamp(.65+facing*3.1+biN.y*dy*.18,.14,1.22);
    float candle=biClimate.x*gain*lamp*(1.-smoothstep(4.,8.,abs(dy)));
    reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.43,.443,.089)*candle;
    reflectedLight.directSpecular+=vec3(.047,.018,.006)*candle;
  }
`,Y=`
  #include <normal_fragment_maps>
  float biKind=vRoman.x;
  float biStone=biKind<1.5?.80:biKind<2.5?.91:biKind<3.5?.67:biKind<4.5?.78:
                biKind<5.5?.56:biKind<6.5?.81:biKind<7.5?.94:biKind<8.5?.85:.57;
  float biGold=step(1.42*vColor.g+.044,vColor.r)*step(1.6*vColor.b+.04,vColor.g);
  float biBronze=biGold*float(biKind<.5||abs(biKind-9.)<.1);
  metalnessFactor=mix(.013,.48,biBronze);
  roughnessFactor=mix(biStone,.45,biBronze);
  float biRoof=clamp((vec4(normal,0.)*viewMatrix).y*.71+.31,.12,1.);
  roughnessFactor=max(.32,roughnessFactor-biClimate.y*biRoof*.30);
`;function Z(d,f){return d.vertexShader=`varying float biWindow;
`+d.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
    biWindow=0.;
    if(roman>5.5 && roman<6.5){
      vec3 room=instanceMatrix[3].xyz+modelMatrix[3].xyz;
      float house=fract(dot(room,vec3(.183,.372,.315)));
      biWindow=smoothstep(.35,.68,house)*(.63+.37*fract(house*11.37));
    }`),`varying float biWindow;
`+f.replace("#include <emissivemap_fragment>",`
    #include <emissivemap_fragment>
    if(biClimate.x*biWindow>.004){
      vec2 uvRoom=vRoman.yz;
      vec2 grid=abs(fract(vec2(uvRoom.x+uvRoom.y,uvRoom.x-uvRoom.y)*3.25)-.5);
      float grate=smoothstep(.016,.064,min(grid.x,grid.y));
      float side=smoothstep(.0,.21,min(uvRoom.x,1.-uvRoom.x));
      float inside=side*(.35+.65*grate)*(.33+.67*(1.-uvRoom.y));
      float aperture=vColor.r<.15?inside:.058;
      totalEmissiveRadiance+=vec3(.86,.384,.105)*biWindow*biClimate.x*aperture;
    }`)}const J=`
  #include <aomap_fragment>
  float biNap=1.-abs(dot(normal,normalize(vViewPosition)));
  float biKey=.42+.58*max(0.,dot((vec4(normal,0.)*viewMatrix).xyz,biSun.xyz));
  reflectedLight.indirectDiffuse+=biSun.w*(.093+biNap*biNap*biKey*.48)*
    (diffuseColor.rgb+vec3(.017,.041,.086));
`;function Q(d){return/^(Fur |Pelt )/.test(d.name)?"fur":d.name.startsWith("Rome • stone")?"rome":d.name==="Влажный слоистый базальт"?"basalt":d.name.startsWith("woven linen")?"linen":d.name.startsWith("terracotta")?"pottery":"base"}const V={basalt:"roughnessFactor=max(.31,roughnessFactor-.113-biClimate.y*.28);",linen:"roughnessFactor=.94-biClimate.y*.13; metalnessFactor=0.;",pottery:"roughnessFactor=.73-biClimate.y*.25; metalnessFactor=.016;"};function $(d){const f=X(d),p={biField:{value:f.texture},biSun:{value:new k},biClimate:{value:new k}},g=new WeakSet,m=new WeakMap,M=new Set;let h,S,z;function l(e,n=!1){if(!e||!e.isMeshStandardMaterial&&!e.isMeshLambertMaterial&&!e.isMeshPhongMaterial||m.has(e))return;const t=e.onBeforeCompile,s=e.customProgramCacheKey,v=s.call(e),r=Q(e);m.set(e,{compile:t,key:s}),n&&M.add(e),e.onBeforeCompile=function(b,w){if(t.call(this,b,w),!b.fragmentShader.includes("#include <aomap_fragment>"))return;Object.assign(b.uniforms,p);let u=`uniform sampler2D biField;uniform vec4 biSun,biClimate;
`+b.fragmentShader;u=u.replace("#include <shadowmap_pars_fragment>",q).replace("#include <aomap_fragment>",O),r==="rome"&&(u=Z(b,u)),r==="fur"&&(u=u.replace("#include <aomap_fragment>",J)),e.isMeshStandardMaterial&&(r==="rome"?u=u.replace("#include <normal_fragment_maps>",Y):V[r]&&(u=u.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
`+V[r]))),b.fragmentShader=u},e.customProgramCacheKey=()=>v+":vesper-3:"+r,e.needsUpdate=!0}function a(e,n=!1){if(e.isMesh)if(Array.isArray(e.material))for(const t of e.material)l(t,n);else l(e.material,n)}function i(e){const n=m.get(e);n&&(e.onBeforeCompile=n.compile,e.customProgramCacheKey=n.key,e.needsUpdate=!0,m.delete(e))}function c(e,n,t,s,v,r,b,w,u){const C=t.quality??d,W=p.biClimate.value,P=t.reduceMotion?0:w,K=.63+.78*u;W.set((1-v)*(1+.026*Math.sin(P*6.4)),r,K*.31*Math.sin(P*.61),K*.38*Math.cos(P*.84)),p.biSun.value.set(s.x,s.y,s.z,v*(1-b)),S?.parent!==e&&(S=null,h=null);for(const x of e.children)if(x.name==="Terrain • archipelago")for(const y of x.children)(y.name==="terrain-jungle"||y.name==="terrain-rome")&&a(y);else if(x.name==="Marinus")z!==C&&x.traverse(y=>a(y,!0));else if(x.name==="Жители • два побережья")for(const y of x.children)a(y);else if((x.name===D||x.name===j)&&!g.has(x)){const y=f.bake(x,n?.obstacles??[]);x.name===D&&(S=x,h=y),x.traverse(R=>a(R)),g.add(x)}h&&f.farmLamp(h),z=C}function o(e){for(const n of M)i(n);M.clear(),S=null,h=null,e.traverse(n=>{Array.isArray(n.material)?n.material.forEach(i):n.material&&i(n.material)}),f.texture.dispose()}return{update:c,dispose:o}}const ee=new _(14989191),te=new _(7902826),ie=new _(9223913),ae=new _(10937830),ne=new _(16768943),oe=new _(8959743),re=new F(0,1,0);function se(){const d=new F,f=new F,p=new F,g=new F,m=new F;let M=!1;return(h,S,z,l)=>{if(!h.castShadow||!h.shadow?.camera)return;const a=h.shadow,i=h.target.position,c=(a.camera.right-a.camera.left)/a.mapSize.x;if(!Number.isFinite(c)||c<=0||(a.normalBias=L.clamp(c*.55,.018,.046),a.bias=-L.clamp(c*.00135,52e-6,125e-6),a.intensity=(.85+.11*z)*(1-l*.18),!a.needsUpdate&&!a.autoUpdate)||((!M||p.distanceToSquared(i)>784)&&(M=!0,p.copy(i)),d.crossVectors(re,S),d.lengthSq()<1e-8))return;d.normalize(),f.crossVectors(S,d),g.copy(i).sub(p);const o=g.dot(d),e=g.dot(f);m.copy(d).multiplyScalar(Math.round(o/c)*c-o),m.addScaledVector(f,Math.round(e/c)*c-e),h.position.add(m),i.add(m),h.target.updateMatrixWorld()}}function fe({scene:d,renderer:f,quality:p="medium"}){const g=$(p),m=new F,M=se();let h=!0;function S(z,l){if(!h||!l.sun||!l.hemi)return;const{sun:a,hemi:i,camera:c,settings:o={},daylight:e=1,overcast:n=.15,wet:t=0,wind:s=.2,time:v=0}=l,r=(l.free?c?.position.x:l.x)??c?.position.x??0,b=1-L.smoothstep(r,-211,-100),w=L.smoothstep(r,85,181),u=e*(1-n*.88);m.subVectors(a.position,a.target.position).normalize();const C=(.22*w+.29*b)*u;i.position.set(-m.x*C,1,-m.z*C),i.groundColor.lerp(te,.45*b*e).lerp(ee,.42*w*e),i.color.lerp(ae,.31*b*u).lerp(ie,.28*w*u).lerp(oe,.45*(1-e)),i.intensity*=1-(.24*b+.22*w)*u-.12*(1-e),a.color.lerp(ne,u*(.25*b+.19*w)),a.intensity*=1+(.21*b+.17*w)*u+.13*(1-e),f?.shadowMap?.enabled&&M(a,m,e,n),g.update(d,l.world,o,m,e,t,n,v,s)}return{update:S,dispose(){h&&(h=!1,g.dispose(d))}}}export{fe as createIllumination};
