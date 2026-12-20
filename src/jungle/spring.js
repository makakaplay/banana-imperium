import * as T from 'three';
import {seed} from './kit.js';

// Tangent coordinate of the fast current is Y for the fall, X for the
// stream. Unifying the ribbons, pool and stream keeps this to one draw.
export function springMaterial(noise,clock,lite,poolY){
  const wm=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:noise});
  wm.name='Семь рукавов • течение, водовороты и пена';
  wm.onBeforeCompile=shader=>{
    shader.uniforms.springTime=clock;
    shader.uniforms.poolY={value:poolY};
    shader.vertexShader=`
      attribute float stir;
      varying vec4 spring;
      uniform float springTime;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      spring=vec4(position,stir);
      if(stir<2.5)transformed.x+=(.038+.026*step(1.5,stir))*sin(position.z*7.4+position.y*1.41+springTime*7.);
      else transformed.y+=.018*sin(position.x*7.+position.z*5.-springTime*4.);
    `);
    shader.fragmentShader=`
      varying vec4 spring;
      uniform float springTime,poolY;
    `+shader.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 w=spring.xyz;
      float type=spring.w;
      float fall=1.-step(2.5,type);
      float t=springTime;
      vec2 uv=fall>.5?vec2(w.z*.55,w.y*.102+t*.64):vec2(w.z*.57,w.x*.43-t*.64);
      vec3 flow=texture2D(map,uv).rgb;
      float detail=${lite?'flow.b':'texture2D(map,uv*vec2(2.4,1.81)+flow.gb*.022+vec2(.01,-t*.16)).b'};
      float foil=flow.g*.62+flow.r*.22+detail*.29;
      float foam=smoothstep(.57,.79,foil);
      if(fall>.5){
        float height=w.y-poolY;
        float base=1.-smoothstep(.42,4.52,height+flow.b*.96);
        float arc=smoothstep(12.6,16.33,height+flow.r*.61);
        float jet=step(1.5,type);
        float rim=.55*base+.29*arc+.19*jet;
        float edge=rim+foam*.81+.09*detail;
        vec3 torrent=diffuseColor.rgb*vec3(.68,1.07,1.06)*(.59+flow.r*.43);
        diffuseColor.rgb=mix(torrent,vec3(.74,1.,.945),min(1.,edge));
      }else{
        float swirl=length((w.xz-vec2(-445.4,-105.))*vec2(1.,.32));
        float surge=1.-smoothstep(.16,2.74,swirl);
        float ring=smoothstep(.71,.99,cos(swirl*14.-t*6.+flow.r*2.7));
        float wash=step(4.5,type);
        diffuseColor.rgb*=vec3(.63,1.13,1.04)*(.65+.57*flow.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.95,.94),
            min(1.,(foam*(.75+.17*wash)+surge*(.49+.54*ring))*.94));
      }
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*.161;
    `);
  };
  wm.customProgramCacheKey=()=>'vr-cascade'+(lite?'-lite':'');
  return wm;
}

// GPU-animated point sprites. A small number of translucent plumes and
// droplets share one immutable buffer, including on mobile.
export function waterMist(env,clock,poolY,z0){
  const lite=env.quality==='low',n=lite?68:190,r=seed(391);
  const a=new Float32Array(3*n),p=new Float32Array(4*n);
  for(let i=0;i<n;i++){
    const fog=i%5===0;
    a.set([-445.33+r(-.32,.56),poolY+r(-.31,.18),z0+r(-3.2,3.2)],3*i);
    p.set([r(),fog?r(.18,.48):r(.5,1.18),r(.63,2.6),fog?r(1.96,4.14):r(.062,.178)],4*i);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(a,3));
  geo.setAttribute('plume',new T.BufferAttribute(p,4));
  geo.boundingSphere=new T.Sphere(new T.Vector3(-444,poolY+1,z0),8);
  const pm=new T.PointsMaterial({color:0xe6fcff,transparent:true,opacity:.9,depthWrite:false,size:1.04});
  pm.onBeforeCompile=shader=>{
    shader.uniforms.mistTime=clock;
    shader.vertexShader='uniform float mistTime;attribute vec4 plume;varying float mistAlpha;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float t=fract(plume.x+mistTime*plume.y), cloud=step(.4,plume.w);
        transformed.y+=plume.z*mix(4.*t*(1.-t),t*1.27,cloud);
        transformed.x+=plume.z*.75*t;
        transformed.z+=sin(t*3.14159)*(.53+cloud)*sin(plume.x*625.);
        mistAlpha=sin(t*3.14159)*mix(.94,.24,cloud);
      `).replace('gl_PointSize = size;', 'gl_PointSize = size*plume.w*(.76+.74*t*cloud);');
    shader.fragmentShader='varying float mistAlpha;\n'+shader.fragmentShader.replace('#include <map_particle_fragment>',`
      vec2 center=gl_PointCoord*2.-1.;
      diffuseColor.a*=mistAlpha*(1.-smoothstep(.015,.99,dot(center,center)));
    `);
  };
  pm.customProgramCacheKey=()=>'vr-cascade-mist';
  const spray=new T.Points(geo,pm);spray.name='Jungle • влажная дымка и брызги';
  env.group.add(spray);return spray;
}
