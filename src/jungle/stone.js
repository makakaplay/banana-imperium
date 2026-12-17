// Weathered basalt shared by the terraced ridges, aquifer and carved temple.
// Geometry and shading use independent seeds: a quality change must never
// change the collision layout or the collection points in this region.
import * as T from 'three';
import { TAU,sin,cos,at,between,pick,seed } from './kit.js';

export function stoneTile(){
  const n=192, data=new Uint8Array(4*n*n), r=seed(536);
  const fields=[4,8,16,32,64].map(side=>{
    const f=Float32Array.from({length:side*side},()=>r(-1,1));
    return (u,v)=>{
      const x=u*side,y=v*side,a=Math.floor(x),b=Math.floor(y);
      let tx=x-a,ty=y-b; tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);
      const ix=(a+side)%side,jx=(a+1+side)%side,iy=((b+side)%side)*side,jy=((b+1+side)%side)*side;
      return (f[ix+iy]*(1-tx)+f[jx+iy]*tx)*(1-ty)+(f[ix+jy]*(1-tx)+f[jx+jy]*tx)*ty;
    };
  });
  const byte=v=>Math.max(0,Math.min(255,Math.round(v)));
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const u=i/n,v=j/n;
    const a=fields[0](u,v),b=fields[1](u,v),c=fields[2](u,v),d=fields[3](u,v),e=fields[4](u,v);
    const v0=v+.033*a+.013*b+.005*c;
    const fault=Math.pow(Math.abs(cos(v0*TAU*3)),23);
    const p=(j*n+i)*4;
    // R is a coarse anisotropic fault, G/B micrograin, A mineral strata.
    data[p]=byte(131+46*a+40*b+25*c+16*d+15*e-30*fault);
    data[p+1]=byte(128+61*b+37*c+24*d+13*e+r(-20,20));
    data[p+2]=byte(128+66*c+46*d+22*e+r(-17,17));data[p+3]=byte(138+58*cos(v0*TAU*5)+29*sin(v0*TAU*17)-84*fault);
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
export function basalt(env){
  if(env.stoneMaterial)return env.stoneMaterial;
  const map=env.stoneTile=stoneTile(),lite=env.quality==='low';
  const descriptor={vertexColors:true,side:T.DoubleSide,map};
  const m=lite?new T.MeshLambertMaterial(descriptor):new T.MeshStandardMaterial({...descriptor,
      roughness:.74,bumpMap:map,bumpScale:.105});
  m.name='Влажный слоистый базальт';
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vCrag;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vCrag=position;');
    shader.fragmentShader='varying vec3 vCrag;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      // Height-aligned rifts continue over the bevels, including vertical
      // faces. The spray side of the crag carries emerald wet moss.
      vec2 uvRock=vec2(dot(vCrag.xz,vec2(.124,.192)),vCrag.y*.114+vCrag.z*.027);
      vec4 grain=texture2D(map,uvRock);
      float micro=${lite?'grain.b':'texture2D(map,vMapUv*1.14).b'};
      float grainLight=.29+dot(grain,vec4(.54,.24,.14,.35))+.16*micro;
      float green=max(.0,diffuseColor.g-diffuseColor.r);
      float chute=1.-smoothstep(3.,13.,length(vCrag.xz-vec2(-445.4,-105.)));
      float soft=smoothstep(.57,.84,grain.g*.51+grain.r*.43+micro*.14);
      float moss=soft*min(.89,.07+chute*.66+green*.73);
      diffuseColor.rgb*=grainLight*vec3(1.,1.095,1.12);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.082,.242,.062)*grainLight,moss);
    `);
  };
  m.customProgramCacheKey=()=>'vr-jungle-basalt-02'+Number(lite);
  return env.stoneMaterial=m;
}

// Bevels are part of the continuous course, not floating rock decals.
// The same chamfer is reused for fallen blocks, step nosings and ruined walls.
export function ashlar(k,p,w,h,d,c,rot=0,wear=.08){
  const [x,y,z]=p,r=seed(Math.floor((x+923)*411+y*323+z*787)),u=cos(rot),v=sin(rot);
  const b=Math.min(w*.16,d*.16,h*.25,wear);
  const ring=[[-1,1,-1,0],[-1,1,0,1],[-1,-1,0,-1],[-1,-1,-1,0],[1,-1,1,0],[1,-1,0,-1],[1,1,0,1],[1,1,1,0]];
  const wrap=(t,off)=>ring.map(([i,j,aa,bb])=>{
    const a=i*(.5*w-off)-aa*b*r(.54,1.6),f=j*(.5*d-off)-bb*b*r(.54,1.6);
    return [x+a*u+f*v,y+t+r(-.20,.20)*b,z+f*u-a*v];
  });
  const base=wrap(-h/2,0),lip=wrap(h/2-b,0),top=wrap(h/2,b*.76);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    k.quad(base[i],base[j],lip[j],lip[i],c,.62,1);
    k.quad(lip[i],lip[j],top[j],top[i],c,.92,1.11);
    k.tri(top[i],top[j],at(p,0,h*.5,0),c,1.09);
  }
  // With the underside open on steps, only lintels need a solid soffit.
  if(w>6)for(let i=0;i<8;i++)k.tri(base[(i+1)%8],base[i],at(p,0,-h*.5,0),c,.57);
}

// Hand-shaped strata. A low-poly proxy shares the silhouette but drops the
// broken seams, ledge growth and wet streaks of the close model.
export function strata(k,x,y,z,w,h,d,profile,c,a,lite=false,far=false){
  const r=seed(Math.round(x*401+z*600+h*31)),n=far?7:lite?8:12;
  const kx=r(-.24,.19),kz=r(-.15,.22),dip=r(.036,.122);
  const layers=far?[[0,1,.62],[.74,.94,.87],[1,.53,1]]:h<2?
      [[0,.96,.46],[.54,1,.78],[.91,.73,.96],[1,.43,1.07]]:
      [[0,1.04,.46],[.22,.96,.74],[.34,.88,.53],[.36,.98,.85],[.63,.93,.96],[.69,.84,.59],[.72,.92,.89],[.89,.8,1.02],[.965,.68,.91],[1,.51,1.07]];
  let prev;
  const q=(j,t,b)=>profile[j%8]*(1-t)+profile[8+j%8]*t+sin(b*3+t*4)*.059;
  const v=i=>i/n*TAU;
  for(const [t,radius,light] of layers){
    const row=Array.from({length:n},(_,i)=>{
      const b=v(i)+a*t;
      const scale=radius*(q(i,t,b)+r(-.047,.048));
      const dy=Math.min(3,h*.95)*r(.0,.046)+h*dip*(.55*sin(b+.7)+.19*cos(2*b+1.6));
      return [x+w*(sin(b)*scale+t*kx),y+(t===0?-1.42:h*t+dy),z+d*(cos(b)*scale+t*kz)];
    });
    if(prev)for(let j=0;j<n;j++){
      const i=(j+1)%n,shade=r(.83,1.07);
      const moss=t>.94||t===.36&&r()<.32||t===.72&&r()<.36;
      const tint=moss?pick(r,[0x6f9538,0x52863e,0x487649]):c;
      k.quad(prev.row[j],prev.row[i],row[i],row[j],tint,prev.light*shade,light*shade);
      if(!lite&&!far&&h>2&&(t===.63||t===.89)&&r()<.51){
        const edge=(s,u)=>between(between(prev.row[j],row[j],u),between(prev.row[i],row[i],u),s);
        const offset=p=>at(p,.013*sin(v(j+.5)),0,.013*cos(v(j+.5)));
        const z0=r(.13,.74),z1=z0+r(-.17,.23),mid=offset(edge(z1,.56));
        k.tri(offset(edge(z0,.01)),mid,offset(edge(z1+.019,.55)),0x303f36,.95);
        k.tri(offset(edge(z1+.019,.55)),mid,offset(edge(z1+r(-.14,.11),.99)),0x263531,.89);
      }
    }
    prev={row,light};
  }
  const crown=[x+kx*w,y+h*1.038,z+kz*d];
  for(let i=0;i<n;i++)k.tri(prev.row[i],prev.row[(i+1)%n],crown,0x709646,r(.76,1.1));
  return crown;
}
