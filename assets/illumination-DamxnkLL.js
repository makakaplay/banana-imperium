import{ShaderChunk as I}from"./three-webgl-u4CfVVVx.js";import{a as U,cX as A,ab as G,V as z,M as T,ef as k,C as _}from"./three-core-N3QHc8-h.js";const X=1344,q=448,H=48,V=d=>Math.max(0,Math.min(255,Math.round(255*d))),j="Тропический континент",N="Roma • portus, fora et ager";function O(d){const f=d==="low"?2:1,b=X/f,h=q/f,u=new Uint8Array(b*h*4),x=new A(u,b,h);x.name="Vesper • static irradiance and shelter",x.minFilter=x.magFilter=G,x.generateMipmaps=!1;for(let a=-25;a<=25;a++)for(let l=-25;l<=25;l++){const i=(l+.5)*f*Math.PI/24,r=(a+.5)*f*Math.PI/24,s=3*i+2*r+.53*Math.cos(4*r),n=i-5*r+.47*Math.sin(5*i),t=Math.cos(s)*Math.sin(n)+.7*Math.cos(s*2+n)+.54*Math.sin(7*i+9*r)+.26*Math.cos(17*i-6*r);u[((a+h/2)*b+l+b/2)*4+3]=V(.55+.36*t)}x.needsUpdate=!0;function p(a,l,i,r,s,n,t,e){if(!Number.isFinite(a+l+i+r+s+n))return;const o=Math.max(0,Math.floor(b/2+(a-r-n)/f)),M=Math.min(b-1,Math.floor(b/2+(a+r+n)/f)),c=Math.max(0,Math.floor(h/2+(i-s-n)/f)),m=Math.min(h-1,Math.floor(h/2+(i+s+n)/f)),v=V(l/H);for(let y=c;y<=m;y++){const g=Math.max(0,Math.abs((y+.5-h/2)*f-i)-s);for(let P=o;P<=M;P++){const K=Math.max(0,Math.abs((P+.5-b/2)*f-a)-r),R=K*K+g*g,D=1-R/(n*n);if(D<=0)continue;const W=(y*b+P)*4+(e?0:2),L=V(t*D*D/(1+R*(e?.154:.077)));L>u[W]&&(u[W]=L,u[W+1]=v)}}}function S(a,l){const i=a.name===N,r=i?a.userData.province||"rome":"jungle";for(const e of l){if(e.region!==r)continue;const o=e.halfX??e.r,M=e.halfZ??e.r,c=Math.min(o,M);if(c<.12||(e.height??1)<.25)continue;const m=e.climbable?6.6:Math.min(4.5,1.3+c*.54+(e.height??0)*.14);p(e.x,e.y,e.z,o,M,m,e.climbable?.69:Math.min(.87,.41+c*.19),!1)}const s=new z,n=new T;let t=null;return a.traverse(e=>{if(i){if(!e.isInstancedMesh||!e.name.endsWith("leaf:0:glow"))return;e.updateWorldMatrix(!0,!1);for(let o=0;o<e.count;o++)(e.instanceColor?e.instanceColor.getY(o)>.52:o%2)||(e.getMatrixAt(o,n),s.setFromMatrixPosition(n).applyMatrix4(e.matrixWorld),p(s.x,s.y,s.z,0,0,12,.98,!0))}else if(e.isMesh&&!e.isInstancedMesh&&e.material?.userData.windStrength){const{stir:o,position:M}=e.geometry.attributes;if(!o||e.name.endsWith(" • силуэт"))return;e.updateWorldMatrix(!0,!1);for(let c=0;c<o.count;){if(o.isFloat16BufferAttribute?o.array[c]<32768:o.getX(c)>=0){c++;continue}const m=c;for(s.setScalar(0);c<o.count&&o.getX(c)<0;)s.x+=M.getX(c),s.y+=M.getY(c),s.z+=M.getZ(c++);if(c===m){c++;continue}s.multiplyScalar(1/(c-m)).applyMatrix4(e.matrixWorld),e.name.includes("Плантация • ярус")?t={mesh:e,pos:s.clone(),on:null}:p(s.x,s.y,s.z,0,0,8,.74,!0)}}}),x.needsUpdate=!0,t}function C(a){const{mesh:l,pos:i}=a;if(a.on===l.visible)return;a.on=l.visible;const r=Math.floor(b/2+i.x/f),s=Math.floor(h/2+i.z/f),n=Math.ceil(9/f);if(a.on)p(i.x,i.y,i.z,0,0,8,.74,!0);else for(let t=s-n;t<=s+n;t++)for(let e=r-n;e<=r+n;e++){const o=(t*b+e)*4;u[o]=u[o+1]=0}x.needsUpdate=!0}return{texture:x,bake:S,farmLamp:C}}const Y=I.shadowmap_pars_fragment.replace("return mix( 1.0, shadow, shadowIntensity );",`vec2 biEdge=abs(shadowCoord.xy-.5);
   float biFade=1.-smoothstep(.431,.497,max(biEdge.x,biEdge.y));
   return mix(1.,shadow,shadowIntensity*biFade);`),Z="vec2(1./1344.,1./448.)",J=`
  #include <aomap_fragment>
  // Works after morphing, skinning, batching, instancing and plant wind.
  vec3 biP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 biN=(vec4(normal,0.)*viewMatrix).xyz;
  vec2 biScale=${Z};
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
`,Q=`
  #include <normal_fragment_maps>
  float biKind=vRoman.x;
  float biStone=biKind<1.5?.80:biKind<2.5?.91:biKind<3.5?.67:biKind<4.5?.78:
                biKind<5.5?.56:biKind<6.5?.81:biKind<7.5?.94:biKind<8.5?.85:.57;
  float biGold=step(1.42*vColor.g+.044,vColor.r)*step(1.6*vColor.b+.04,vColor.g);
  float biBronze=biGold*float(biKind<.5||abs(biKind-9.)<.1);
  metalnessFactor=mix(.013,.36,biBronze);
  roughnessFactor=mix(biStone,.42,biBronze);
  // Restrict the mineral bloom to masonry; wet plaster remains chalky.
  if(biKind>.5 && biKind<4.5){
    float variation=.88-romeFinish;
    roughnessFactor+=variation*(biKind<1.5?.24:.13);
  }
  float biRoof=clamp((vec4(normal,0.)*viewMatrix).y*.71+.31,.12,1.);
  roughnessFactor=max(.32,roughnessFactor-biClimate.y*biRoof*.30);
`;function $(d,f){return d.vertexShader=`varying float biWindow;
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
      totalEmissiveRadiance+=vec3(1.07,.407,.084)*biWindow*biClimate.x*aperture;
    }`)}const ee=`
  #include <aomap_fragment>
  float biNap=1.-abs(dot(normal,normalize(vViewPosition)));
  float biKey=.42+.58*max(0.,dot((vec4(normal,0.)*viewMatrix).xyz,biSun.xyz));
  reflectedLight.indirectDiffuse+=biSun.w*(.093+biNap*biNap*biKey*.48)*
    (diffuseColor.rgb+vec3(.017,.041,.086));
`;function te(d){return/^(Fur |Pelt )/.test(d.name)?"fur":d.name.startsWith("Rome • stone")?"rome":d.name==="Влажный слоистый базальт"?"basalt":d.name.startsWith("woven linen")?"linen":d.name.startsWith("terracotta")?"pottery":"base"}const E={basalt:"roughnessFactor=max(.31,roughnessFactor-.113-biClimate.y*.28);",linen:"roughnessFactor=.94-biClimate.y*.13; metalnessFactor=0.;",pottery:"roughnessFactor=.73-biClimate.y*.25; metalnessFactor=.016;"};function ie(d){const f=O(d),b=new U(1,0,0,0),h={biField:{value:f.texture},biSun:{value:new U},biClimate:{value:new U}},u=new WeakSet,x=new WeakMap,p=new Set;let S,C,a;function l(t,e=!1){if(!t||!t.isMeshStandardMaterial&&!t.isMeshLambertMaterial&&!t.isMeshPhongMaterial||x.has(t))return;const o=t.onBeforeCompile,M=t.customProgramCacheKey,c=M.call(t),m=te(t);x.set(t,{compile:o,key:M}),t.userData.herbSeason&&(t.userData.herbSeason.value=b),e&&p.add(t),t.onBeforeCompile=function(v,y){if(o.call(this,v,y),!v.fragmentShader.includes("#include <aomap_fragment>"))return;Object.assign(v.uniforms,h);let g=`uniform sampler2D biField;uniform vec4 biSun,biClimate;
`+v.fragmentShader;g=g.replace("#include <shadowmap_pars_fragment>",Y).replace("#include <aomap_fragment>",J),m==="rome"&&(g=$(v,g)),m==="fur"&&(g=g.replace("#include <aomap_fragment>",ee)),t.isMeshStandardMaterial&&(m==="rome"?g=g.replace("#include <normal_fragment_maps>",Q):E[m]&&(g=g.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
`+E[m]))),v.fragmentShader=g},t.customProgramCacheKey=()=>c+":vesper-3:"+m,t.needsUpdate=!0}function i(t,e=!1){if(t.isMesh)if(Array.isArray(t.material))for(const o of t.material)l(o,e);else l(t.material,e)}function r(t){const e=x.get(t);e&&(t.onBeforeCompile=e.compile,t.customProgramCacheKey=e.key,t.needsUpdate=!0,x.delete(t))}function s(t,e,o,M,c,m,v,y,g,P=0,K=""){const R=o.quality??d,D=h.biClimate.value,W=o.reduceMotion||o.animateLights===!1?0:y;b.set(c,P,K==="dry"?1:0,K==="harvest"?1:0);const L=.63+.78*g;D.set((1-c)*(1+.026*Math.sin(W*6.4)),m,L*.31*Math.sin(W*.61),L*.38*Math.cos(W*.84)),h.biSun.value.set(M.x,M.y,M.z,c*(1-v)),C?.parent!==t&&(C=null,S=null);for(const w of t.children)if(w.name==="Terrain • archipelago")for(const F of w.children)(F.name==="terrain-jungle"||F.name==="terrain-rome")&&i(F);else if(w.name==="Marinus")a!==R&&w.traverse(F=>i(F,!0));else if(w.name==="Жители • два побережья")for(const F of w.children)i(F);else if((w.name===j||w.name===N)&&!u.has(w)){const F=f.bake(w,e?.obstacles??[]);w.name===j&&(C=w,S=F),w.traverse(B=>i(B)),u.add(w)}S&&f.farmLamp(S),a=R}function n(t){for(const e of p)r(e);p.clear(),C=null,S=null,t.traverse(e=>{Array.isArray(e.material)?e.material.forEach(r):e.material&&r(e.material)}),f.texture.dispose()}return{update:s,dispose:n}}const ae=new _(14989191),ne=new _(9938536),oe=new _(9223913),re=new _(10611167),se=new _(16765843),le=new _(8959743),ce=new z(0,1,0);function fe(){const d=new z,f=new z,b=new z,h=new z,u=new z;let x=!1;return(p,S,C,a)=>{if(!p.castShadow||!p.shadow?.camera)return;const l=p.shadow,i=p.target.position,r=(l.camera.right-l.camera.left)/l.mapSize.x;if(!Number.isFinite(r)||r<=0||(l.normalBias=k.clamp(r*.55,.018,.046),l.bias=-k.clamp(r*.00135,52e-6,125e-6),l.intensity=(.74+.15*C)*(1-a*.25),!l.needsUpdate&&!l.autoUpdate)||((!x||b.distanceToSquared(i)>784)&&(x=!0,b.copy(i)),d.crossVectors(ce,S),d.lengthSq()<1e-8))return;d.normalize(),f.crossVectors(S,d),h.copy(i).sub(b);const s=h.dot(d),n=h.dot(f);u.copy(d).multiplyScalar(Math.round(s/r)*r-s),u.addScaledVector(f,Math.round(n/r)*r-n),p.position.add(u),i.add(u),p.target.updateMatrixWorld()}}function ue({scene:d,renderer:f,quality:b="medium"}){const h=ie(b),u=new z,x=fe();let p=!0;function S(C,a){if(!p||!a.sun||!a.hemi)return;const{sun:l,hemi:i,camera:r,settings:s={},daylight:n=1,overcast:t=.15,wet:e=0,wind:o=.2,time:M=0}=a,c=(a.free?r?.position.x:a.x)??r?.position.x??0,m=1-k.smoothstep(c,-211,-100),v=k.smoothstep(c,85,181),y=n*(1-t*.88);u.subVectors(l.position,l.target.position).normalize();const g=(.22*v+.36*m)*y;i.position.set(-u.x*g,1,-u.z*g),i.groundColor.lerp(ne,.45*m*n).lerp(ae,.42*v*n),i.color.lerp(re,.31*m*y).lerp(oe,.28*v*y).lerp(le,.45*(1-n)),i.intensity*=1-(.17*m+.22*v)*y-.12*(1-n),l.color.lerp(se,y*(.37*m+.19*v)),l.intensity*=1+(.26*m+.17*v)*y+.13*(1-n),f?.shadowMap?.enabled&&x(l,u,n,t),h.update(d,a.world,s,u,n,e,t,M,o,a.bloom,a.climate?.season)}return{update:S,dispose(){p&&(p=!1,h.dispose(d))}}}export{ue as createIllumination};
