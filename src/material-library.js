import {DataTexture,LinearFilter,ShaderChunk,Matrix4,Vector3,Vector4} from 'three';

// A fixed, metre-aligned irradiance field rather than one point light per
// brazier. RG: projected flux and emitter elevation, BA: near-ground occlusion
// and foundation height. Only re-baked on region arrival / a farm lamp change.
// 2.30 MiB (0.57 MiB on Low), no mip chain, independent of screen resolution.
const W=1344,H=448,HEIGHT=48;
const byte=f=>Math.max(0,Math.min(255,Math.round(255*f)));
const JUNGLE='Тропический континент',ROME='Roma • portus, fora et ager';
function lightField(quality){
  const step=quality==='low'?2:1, w=W/step,h=H/step;
  const pixels=new Uint8Array(w*h*4);
  const texture=new DataTexture(pixels,w,h);
  texture.name='Vesper • static irradiance and shelter';
  texture.minFilter=texture.magFilter=LinearFilter;
  texture.generateMipmaps=false;
  // Tileable penumbra table fits into the unused alpha channel over mid-sea.
  // It is only read in the tropics. No generic screen-space noise overlay.
  for(let j=-25;j<=25;j++)for(let i=-25;i<=25;i++){
    const u=(i+.5)*step*Math.PI/24,v=(j+.5)*step*Math.PI/24;
    const a=3*u+2*v+.53*Math.cos(4*v),b=u-5*v+.47*Math.sin(5*u);
    const p=Math.cos(a)*Math.sin(b)+.7*Math.cos(a*2+b)+.54*Math.sin(7*u+9*v)+.26*Math.cos(17*u-6*v);
    pixels[((j+h/2)*w+i+w/2)*4+3]=byte(.55+.36*p);
  }
  texture.needsUpdate=true;
  function paint(x,y,z,rx,rz,r,amount,lamp){
    if(!Number.isFinite(x+y+z+rx+rz+r))return;
    const lo=Math.max(0,Math.floor(w/2+(x-rx-r)/step));
    const hi=Math.min(w-1,Math.floor(w/2+(x+rx+r)/step));
    const bottom=Math.max(0,Math.floor(h/2+(z-rz-r)/step));
    const top=Math.min(h-1,Math.floor(h/2+(z+rz+r)/step));
    const elevation=byte(y/HEIGHT);
    for(let j=bottom;j<=top;j++){
      const dz=Math.max(0,Math.abs((j+.5-h/2)*step-z)-rz);
      for(let i=lo;i<=hi;i++){
        const dx=Math.max(0,Math.abs((i+.5-w/2)*step-x)-rx);
        const d2=dx*dx+dz*dz,t=1-d2/(r*r);
        if(t<=0)continue;
        const k=(j*w+i)*4+(lamp?0:2);
        // Keep the strongest occluder, not the sum of overlapping colliders.
        // Falloff is analytic with a finite cutoff to avoid distant red leaks.
        const power=byte(amount*t*t/(1+d2*(lamp ? .154 : .077)));
        if(power>pixels[k]){pixels[k]=power;pixels[k+1]=elevation;}
      }
    }
  }
  function bake(root,obstacles){
    const rome=root.name===ROME;
    // Provincial kits reuse the capital's renderer, not its obstacle list.
    const id=rome?(root.userData.province||'rome'):'jungle';
    // Bins from the game are read once, never mutated. Unload/reload therefore
    // does not change exposure or compound the contact shadows.
    for(const o of obstacles){
      if(o.region!==id)continue;
      const x=o.halfX??o.r,z=o.halfZ??o.r;
      const extent=Math.min(x,z);
      if(extent<.12||(o.height??1)<.25)continue;
      const radius=o.climbable?6.6:Math.min(4.5,1.3+extent*.54+(o.height??0)*.14);
      paint(o.x,o.y,o.z,x,z,radius,o.climbable ? .69 : Math.min(.87,.41+extent*.19),false);
    }
    const p=new Vector3(),m=new Matrix4();
    let farm=null;
    root.traverse(o=>{
      if(rome){
        // Exactly the ember nodes in atelier.js, not their white-hot cores
        // or the corresponding far-LOD copies.
        if(!o.isInstancedMesh||!o.name.endsWith('leaf:0:glow'))return;
        o.updateWorldMatrix(true,false);
        for(let i=0;i<o.count;i++){
          if(o.instanceColor?o.instanceColor.getY(i)>.52:i%2)continue;
          o.getMatrixAt(i,m);
          p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
          paint(p.x,p.y,p.z,0,0,12,.98,true);
        }
      }else if(o.isMesh&&!o.isInstancedMesh&&o.material?.userData.windStrength){
        // The village kit marks the contiguous triangles of each wax cylinder
        // with a negative stir attribute; no second hand-placed list needed.
        const {stir,position}=o.geometry.attributes;
        if(!stir||o.name.endsWith(' • силуэт'))return;
        o.updateWorldMatrix(true,false);
        for(let i=0;i<stir.count;){
          if(stir.isFloat16BufferAttribute ? stir.array[i]<32768 : stir.getX(i)>=0){i++;continue;}
          const a=i;p.setScalar(0);
          while(i<stir.count&&stir.getX(i)<0){
            p.x+=position.getX(i);p.y+=position.getY(i);p.z+=position.getZ(i++);
          }
          if(i===a){i++;continue;}
          p.multiplyScalar(1/(i-a)).applyMatrix4(o.matrixWorld);
          if(o.name.includes('Плантация • ярус'))farm={mesh:o,pos:p.clone(),on:null};
          else paint(p.x,p.y,p.z,0,0,8,.74,true);
        }
      }
    });
    texture.needsUpdate=true;
    return farm;
  }
  function farmLamp(farm){
    const {mesh,pos}=farm;
    if(farm.on===mesh.visible)return;
    farm.on=mesh.visible;
    // The farm is isolated from other lamp lobes. Clearing only its two
    // emissive channels leaves the foundation field untouched.
    const x=Math.floor(w/2+pos.x/step),y=Math.floor(h/2+pos.z/step),r=Math.ceil(9/step);
    if(farm.on)paint(pos.x,pos.y,pos.z,0,0,8,.74,true);
    else for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++){
      const k=(j*w+i)*4;pixels[k]=pixels[k+1]=0;
    }
    texture.needsUpdate=true;
  }
  return {texture,bake,farmLamp};
}

// Keep Three's native PCF and sampling kernel. Only soften the last 13% of
// the orthographic map, per material, never by mutating global shader chunks.
const softEdge=ShaderChunk.shadowmap_pars_fragment.replace(
  'return mix( 1.0, shadow, shadowIntensity );',
  `vec2 biEdge=abs(shadowCoord.xy-.5);
   float biFade=1.-smoothstep(.431,.497,max(biEdge.x,biEdge.y));
   return mix(1.,shadow,shadowIntensity*biFade);`
);
const terrainUV='vec2(1./1344.,1./448.)';
const fieldShader=/* glsl */`
  #include <aomap_fragment>
  // Works after morphing, skinning, batching, instancing and plant wind.
  vec3 biP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 biN=(vec4(normal,0.)*viewMatrix).xyz;
  vec2 biScale=${terrainUV};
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
`;

// Per-part finish for the existing packed stone / linen / imbrex material.
// The regional code still owns all texture lookups, UVs and vertex motion.
const romanFinish=/* glsl */`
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
`;
// Window occupancy is stable per aperture, not per pixel or frame. Keep the
// bronze diamond grille dark against the oil-lit cloth and warm sill.
function lightWindows(shader,frag){
  shader.vertexShader='varying float biWindow;\n'+shader.vertexShader.replace(
    '#include <project_vertex>',`#include <project_vertex>
    biWindow=0.;
    if(roman>5.5 && roman<6.5){
      vec3 room=instanceMatrix[3].xyz+modelMatrix[3].xyz;
      float house=fract(dot(room,vec3(.183,.372,.315)));
      biWindow=smoothstep(.35,.68,house)*(.63+.37*fract(house*11.37));
    }`);
  return 'varying float biWindow;\n'+frag.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(biClimate.x*biWindow>.004){
      vec2 uvRoom=vRoman.yz;
      vec2 grid=abs(fract(vec2(uvRoom.x+uvRoom.y,uvRoom.x-uvRoom.y)*3.25)-.5);
      float grate=smoothstep(.016,.064,min(grid.x,grid.y));
      float side=smoothstep(.0,.21,min(uvRoom.x,1.-uvRoom.x));
      float inside=side*(.35+.65*grate)*(.33+.67*(1.-uvRoom.y));
      float aperture=vColor.r<.15?inside:.058;
      totalEmissiveRadiance+=vec3(1.07,.407,.084)*biWindow*biClimate.x*aperture;
    }`);
}
const furScatter=/* glsl */`
  #include <aomap_fragment>
  float biNap=1.-abs(dot(normal,normalize(vViewPosition)));
  float biKey=.42+.58*max(0.,dot((vec4(normal,0.)*viewMatrix).xyz,biSun.xyz));
  reflectedLight.indirectDiffuse+=biSun.w*(.093+biNap*biNap*biKey*.48)*
    (diffuseColor.rgb+vec3(.017,.041,.086));
`;
function materialKind(mat){
  if(/^(Fur |Pelt )/.test(mat.name))return 'fur';
  if(mat.name.startsWith('Rome • stone'))return 'rome';
  if(mat.name==='Влажный слоистый базальт')return 'basalt';
  if(mat.name.startsWith('woven linen'))return 'linen';
  if(mat.name.startsWith('terracotta'))return 'pottery';
  return 'base';
}
const weatherFinish={
  basalt:'roughnessFactor=max(.31,roughnessFactor-.113-biClimate.y*.28);',
  linen:'roughnessFactor=.94-biClimate.y*.13; metalnessFactor=0.;',
  pottery:'roughnessFactor=.73-biClimate.y*.25; metalnessFactor=.016;'
};
export function createSurfaceLibrary(quality){
  const field=lightField(quality),botany=new Vector4(1,0,0,0);
  const state={biField:{value:field.texture},biSun:{value:new Vector4()},biClimate:{value:new Vector4()}};
  const seen=new WeakSet(),wrapped=new WeakMap(),actors=new Set();
  let farm,continent,priorQuality;
  function apply(mat,actor=false){
    if(!mat||(!mat.isMeshStandardMaterial&&!mat.isMeshLambertMaterial&&!mat.isMeshPhongMaterial)||wrapped.has(mat))return;
    const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey,base=key.call(mat),kind=materialKind(mat);
    wrapped.set(mat,{compile,key});
    if(mat.userData.herbSeason)mat.userData.herbSeason.value=botany;
    if(actor)actors.add(mat);
    mat.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      if(!shader.fragmentShader.includes('#include <aomap_fragment>'))return;
      Object.assign(shader.uniforms,state);
      let frag='uniform sampler2D biField;uniform vec4 biSun,biClimate;\n'+shader.fragmentShader;
      frag=frag.replace('#include <shadowmap_pars_fragment>',softEdge)
        .replace('#include <aomap_fragment>',fieldShader);
      if(kind==='rome')frag=lightWindows(shader,frag);
      if(kind==='fur')frag=frag.replace('#include <aomap_fragment>',furScatter);
      if(mat.isMeshStandardMaterial){
        if(kind==='rome')frag=frag.replace('#include <normal_fragment_maps>',romanFinish);
        else if(weatherFinish[kind])frag=frag.replace('#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n'+weatherFinish[kind]);
      }
      shader.fragmentShader=frag;
    };
    mat.customProgramCacheKey=()=>base+':vesper-3:'+kind;
    mat.needsUpdate=true;
  }
  function attach(node,actor=false){
    if(!node.isMesh)return;
    if(Array.isArray(node.material))for(const m of node.material)apply(m,actor);
    else apply(node.material,actor);
  }
  function restore(mat){
    const old=wrapped.get(mat);
    if(!old)return;
    mat.onBeforeCompile=old.compile;mat.customProgramCacheKey=old.key;
    mat.needsUpdate=true;wrapped.delete(mat);
  }
  function update(scene,world,settings,dir,day,wet,cloud,time,wind,bloom=0,season=''){
    const q=settings.quality??quality;
    const climate=state.biClimate.value;
    const angle=settings.reduceMotion||settings.animateLights===false?0:time;
    botany.set(day,bloom,season==='dry'?1:0,season==='harvest'?1:0);
    const drift=.63+.78*wind;
    climate.set((1-day)*(1+.026*Math.sin(angle*6.4)),wet,drift*.31*Math.sin(angle*.61),drift*.38*Math.cos(angle*.84));
    state.biSun.value.set(dir.x,dir.y,dir.z,day*(1-cloud));
    if(continent?.parent!==scene){continent=null;farm=null;}
    for(const group of scene.children){
      if(group.name==='Terrain • archipelago'){
        for(const m of group.children)if(m.name==='terrain-jungle'||m.name==='terrain-rome')attach(m);
      }else if(group.name==='Marinus'){
        if(priorQuality!==q)group.traverse(m=>attach(m,true));
      }else if(group.name==='Жители • два побережья'){
        for(const m of group.children)attach(m);
      }else if((group.name===JUNGLE||group.name===ROME)&&!seen.has(group)){
        const farmTier=field.bake(group,world?.obstacles??[]);
        if(group.name===JUNGLE){continent=group;farm=farmTier;}
        group.traverse(m=>attach(m));
        seen.add(group);
      }
    }
    if(farm)field.farmLamp(farm);
    priorQuality=q;
  }
  function dispose(scene){
    for(const m of actors)restore(m);
    actors.clear();continent=null;farm=null;
    scene.traverse(o=>{
      if(Array.isArray(o.material))o.material.forEach(restore);
      else if(o.material)restore(o.material);
    });
    field.texture.dispose();
  }
  return {update,dispose};
}
