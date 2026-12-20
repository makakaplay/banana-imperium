import * as T from 'three';
import {TAU} from './kit.js';

// One indexed falling-water mesh and one program per loaded Roman region.
// Its twelve connected parabolic streams include landing rings; the only
// animation input is the district's existing (pausable) clock.
export function fountainWater(k){
  const pos=[],rgb=[],flow=[],idx=[];
  const sides=k.low?3:4,steps=k.low?8:11;
  function vertex(x,y,z,t,c,light=1){
    const i=pos.length/3;
    pos.push(x,y,z);rgb.push(c[0]*light,c[1]*light,c[2]*light);flow.push(t);
    return i;
  }
  function strip(i,j,n){
    for(let a=0;a<n;a++){
      const b=(a+1)%n;idx.push(i+a,i+b,j+b,j+b,j+a,i+a);
    }
  }
  const sea=[.086,.558,.534],pearl=[.61,.948,.833],sky=[.262,.752,.789];
  for(let i=0;i<12;i++){
    const a=TAU*i/12,s=Math.sin(a),c=Math.cos(a);
    for(let j=0;j<=steps;j++){
      const u=j/steps,r=1.293+.866*u,y=2.445+.476*u-2.37*u*u;
      const drip=.033+.041*(1-u),vy=.476-4.74*u,len=Math.hypot(.866,vy);
      const start=pos.length/3;
      for(let m=0;m<sides;m++){
        const theta=TAU*m/sides,b=drip*Math.cos(theta),h=drip*Math.sin(theta);
        const radial=r-h*vy/len;
        vertex(radial*s+c*b,y+h*.866/len,radial*c-s*b,u*3+i*.63,m===1?pearl:m===0?sky:sea);
      }
      if(j)strip(start-sides,start,sides);
    }
    const n=k.low?8:11;
    for(const radius of (k.low?[.135]:[.126,.238])){
      const start=pos.length/3;
      for(const b of [radius,radius+.025])for(let q=0;q<n;q++){
        const t=q*TAU/n;
        vertex(s*2.159+b*Math.cos(t),.573,c*2.159+b*Math.sin(t),a+Math.sin(t),q%3?sky:pearl);
      }
      strip(start,start+n,n);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('stream',new T.Float32BufferAttribute(flow,1));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x154247});
  mat.name='Fontana • opal spill and basin ripples';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.romanFlow=k.material.userData.wind;
    shader.vertexShader='attribute float stream;uniform vec3 romanFlow;\n'+shader.vertexShader
      .replace('#include <color_vertex>',`#include <color_vertex>
        float glint=sin(stream*4.1-romanFlow.x*6.37);
        vColor.rgb*=.91+.26*glint;
      `)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed.y+=glint*(position.y<.59?.006:.012);
      `);
  };
  return (f,s)=>{
    const mesh=new T.Mesh(g,mat);mesh.scale.setScalar(s);
    const lod=new T.LOD();lod.name='Fontana';lod.position.set(f.x,f.y,f.z);
    lod.addLevel(mesh,0);lod.addLevel(new T.Group(),66,.06);
    k.group.add(lod);
  };
}
