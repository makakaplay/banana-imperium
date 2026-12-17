import * as T from 'three';
import {ISLAND_BY_ID,islandHeight} from './adventure-world.js';

/**
 * One near-field pass, reused as a splash crown in a shower or a small
 * falling bract in sunshine. The grid moves by whole ground cells; only
 * newly exposed cells sample terrain. No pools of JavaScript particle objects.
 */
export function createSeasonField(group){
  const n=10,stride=1.48;
  const xyz=new Float32Array(n*n*3);
  const seed=new Float32Array(n*n);
  for(let i=0;i<seed.length;i++)seed[i]=((i+131)*.61803398875)%1;
  const geometry=new T.BufferGeometry();
  const positions=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',positions);
  geometry.setAttribute('seed',new T.BufferAttribute(seed,1));
  const volcano=ISLAND_BY_ID.volcano,x=volcano.x-2.46,z=volcano.z-1.6;
  const vent=new T.Vector3(x,islandHeight(volcano,x,z)+.29,z);
  const uniforms={uAir:{value:new T.Vector4()},uSeason:{value:new T.Vector4()},uVent:{value:vent}};
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:/* glsl */`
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
    `,
    fragmentShader:/* glsl */`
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
    `
  });
  const points=new T.Points(geometry,mat);
  points.name='Лепестки • дождевые всплески';
  points.frustumCulled=false;points.renderOrder=5;points.visible=false;
  group.add(points);
  let prevX=Infinity,prevZ=Infinity;
  return function update(camera,world,renderer,t,wind,rain,day,bloom,plant,amount,steam=false){
    const drops=rain>.17;
    // The lee of the caldera reuses the otherwise idle leaf buffer. A
    // passing shower immediately returns the pass to the ground splashes.
    if(steam&&!drops&&plant<.08&&amount>.001){
      const fade=1-T.MathUtils.smoothstep(camera.position.distanceToSquared(vent),72**2,115**2);
      if(fade>.001){
        points.visible=true;geometry.setDrawRange(0,Math.ceil(amount*48));
        uniforms.uAir.value.set(t,wind,rain,day);
        uniforms.uSeason.value.set(0,fade*(1-rain/.17),renderer?.domElement?.height||540,2);
        return;
      }
    }
    points.visible=!!(world?.height&&amount>.001&&(drops||plant>.08));
    if(!points.visible)return;
    const ox=Math.floor(camera.position.x/stride)-5,oz=Math.floor(camera.position.z/stride)-5;
    if(ox!==prevX||oz!==prevZ){
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const a=ox+i,b=oz+j;
        if(a>=prevX&&a<prevX+n&&b>=prevZ&&b<prevZ+n)continue;
        // Interleave addresses so a short draw range still covers all sides.
        const k=(((a%n+n)%n+n*((b%n+n)%n))*37)%(n*n);
        const x=(a+.19+seed[k]*.62)*stride,z=(b+.13+((seed[k]*17)%1)*.74)*stride;
        const h=world.height(x,z);
        positions.setXYZ(k,x,Number.isFinite(h)&&h>0?h:-80,z);
      }
      prevX=ox;prevZ=oz;positions.needsUpdate=true;
    }
    const fade=drops?Math.min(1,(rain-.17)*5):plant*Math.max(0,1-rain/.17);
    geometry.setDrawRange(0,Math.ceil(amount*seed.length));
    uniforms.uAir.value.set(t,wind,rain,day);
    uniforms.uSeason.value.set(bloom,fade,renderer?.domElement?.height||540,drops?1:0);
  };
}
