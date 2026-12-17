// Hand-built procedural mesh kit. Colours in sRGB; vertex colours in linear light.
import * as T from 'three';
export const PI=Math.PI, TAU=2*PI, sin=Math.sin, cos=Math.cos;
export function seed(s){
  return function(a=0,b=1){ s=(Math.imul(1664525,s)+1013904223)>>>0;return a+(b-a)*s/4294967296; };
}
export const pick=(r,items)=>items[Math.floor(r(0,items.length))];
export const at=(p,dx,dy,dz)=>[p[0]+dx,p[1]+dy,p[2]+dz];
export const polar=(p,r,a,y=0)=>at(p,r*sin(a),y,r*cos(a));
export const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const local=(x,y,z,a=0,s=1)=>(dx,dy,dz)=>[x+s*(dx*cos(a)+dz*sin(a)),y+dy*s,z+s*(dz*cos(a)-dx*sin(a))];
const rgb=new Map();
export class Kit {
  constructor(){this.xyz=[];this.col=[];this.stir=[];}
  v(p,col,light=1,wind=0){
    let c=rgb.get(col);if(!c){c=new T.Color(col);rgb.set(col,c);}
    this.xyz.push(...p);this.col.push(c.r*light,c.g*light,c.b*light);this.stir.push(wind);
  }
  tri(a,b,c,col,k=1,wind=0){
    this.v(a,col,k,wind);this.v(b,col,k,wind);this.v(c,col,k,wind);
  }
  quad(a,b,c,d,col,ka=1,kb=ka,wa=0,wb=wa){
    this.v(a,col,ka,wa);this.v(b,col,ka,wa);this.v(c,col,kb,wb);
    this.v(a,col,ka,wa);this.v(c,col,kb,wb);this.v(d,col,kb,wb);
  }
  // Pole/frustum between arbitrary endpoints.
  bar(a,b,r,rt=r,c=0x8d5b39,n=6,caps=false,k=1){
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u=new T.Vector3(Math.abs(axis.y)>.96?1:0,Math.abs(axis.y)>.96?0:1,0).cross(axis).normalize();
    const v=new T.Vector3().crossVectors(axis,u);
    let pa,pb;
    for(let i=0;i<=n;i++){
      const s=sin(i*TAU/n),t=cos(i*TAU/n);
      const x=u.x*t+v.x*s,y=u.y*t+v.y*s,z=u.z*t+v.z*s;
      const qa=at(a,r*x,r*y,r*z),qb=at(b,rt*x,rt*y,rt*z);
      if(i){
        const shade=k*(i%2?.94:1.04);
        this.quad(pa,qa,qb,pb,c,.75*shade,shade);
        if(caps){this.tri(qa,pa,a,c,.76*k);this.tri(pb,qb,b,c,1.08*k);}
      }
      pa=qa;pb=qb;
    }
  }
  post(a,h,r,c=0x8d5b39,n=6,rt=r,caps=true){this.bar(a,at(a,0,h,0),r,rt,c,n,caps);}
  box(p,w,h,d,c,a=0,k=1){
    let f=local(...p,a),v=[];
    for(const y of [-h/2,h/2])for(const [x,z]of[[-w/2,-d/2],[-w/2,d/2],[w/2,d/2],[w/2,-d/2]])v.push(f(x,y,z));
    for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(v[i],v[j],v[j+4],v[i+4],c,.76*k,k);}
    this.quad(v[4],v[5],v[6],v[7],c,k*1.1);this.quad(v[3],v[2],v[1],v[0],c,.6*k);
  }
  // Irregular loft with a stable angular profile, useful for boulders and foliage.
  loft(p,layers,n,c,random=()=>1,variation=0,wind=0){
    const profile=Array.from({length:n},()=>random(1-variation,1+variation));
    let prev=null,prevLight=1;
    for(const [dy,rx,rz=rx,dx=0,dz=0,light=1,angle=0]of layers){
      const ring=profile.map((factor,i)=>at(p,dx+rx*factor*sin(i*TAU/n+angle),dy,dz+rz*factor*cos(i*TAU/n+angle)));
      if(prev)for(let i=0;i<n;i++){
        const j=(i+1)%n,k=i%2?.92:1.04;
        this.quad(prev[i],prev[j],ring[j],ring[i],c,prevLight*k,light*k,wind,wind);
      }
      prev=ring;prevLight=light;
    }
    const mid=between(prev[0],prev[Math.floor(n/2)],.5);
    for(let i=0;i<n;i++)this.tri(prev[i],prev[(i+1)%n],mid,c,prevLight,wind);
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    // Preserve >1.0 linear vertex highlights. Position and UV stay full
    // precision (world coordinates ±600 m), while compact local attributes
    // economise on the high vertex count of the instanced plant meshes.
    const hue=new T.Float16BufferAttribute(this.col.length,3),gust=new T.Float16BufferAttribute(this.stir.length,1);
    for(let i=0;i<this.col.length;i++)hue.array[i]=T.DataUtils.toHalfFloat(this.col[i]);
    for(let i=0;i<this.stir.length;i++)gust.array[i]=T.DataUtils.toHalfFloat(this.stir[i]);
    g.setAttribute('color',hue);g.setAttribute('stir',gust);
    const uv=new Float32Array(this.stir.length*2);
    for(let i=0;i<this.stir.length;i++){
      const x=this.xyz[i*3],y=this.xyz[i*3+1],z=this.xyz[i*3+2];
      uv[i*2]=x*.43+z*.32+y*.034;uv[i*2+1]=z*.46+y*.48+x*.057;
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.computeVertexNormals();
    const normals=g.attributes.normal.array,compact=new T.Int8BufferAttribute(normals.length,3,true);
    for(let i=0;i<normals.length;i++)compact.array[i]=Math.round(normals[i]*127);
    g.setAttribute('normal',compact);
    g.computeBoundingSphere();return g;
  }
}
// A negative "stir" is a lantern wick, positive values are a wind weight.
// Shared uniforms let fabric, palms and signal flags read the same gusts.
export function jungleMaterial(clock,wind){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const strength=material.userData.windStrength={value:.25};
  material.onBeforeCompile=shader=>{
    shader.uniforms.windTime=clock;
    shader.uniforms.windStrength=strength;
    const flutter=wind?`
        if(stir>0.){
          vec2 pos = position.xz;
          #ifdef USE_INSTANCING
            pos+=instanceMatrix[3].xz;
          #endif
          float phase=windTime*(1.15+windStrength)+dot(pos,vec2(.46,.31));
          float gust=sin(phase)+.26*sin(phase*2.7+position.y*1.1);
          transformed += stir*(.45+windStrength*1.6)*vec3(.11*gust,.032*sin(pos.y*2.35+windTime*2.3),-.041*gust);
        }
    `:'';
    shader.vertexShader=`
      uniform float windTime,windStrength;
      attribute float stir;
      varying float wick;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wick=max(-stir,0.)*(1.+.045*sin(windTime*7.23+position.x*2.));
      ${flutter}
    `);
    shader.fragmentShader='varying float wick;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb*.062 + wick*vec3(1.,.34,.04);
    `);
  };
  material.customProgramCacheKey=()=>wind?'woven-lantern-gust-3':'woven-lantern-3';
  return material;
}
export function mesh(group,name,kit,material,cast=true){
  const m=new T.Mesh(kit.geometry(),material);m.name='Jungle • '+name;m.castShadow=cast;m.receiveShadow=true;group.add(m);return m;
}
export function matrix(x,y,z,a,s,sy=s,sz=s){
  return new T.Matrix4().makeRotationY(a).scale(new T.Vector3(s,sy,sz)).setPosition(x,y,z);
}
export function instances(parent,name,model,mat,n,cast=true){
  const o=new T.InstancedMesh(model.geometry(),mat,n);
  o.name='Jungle • '+name;o.castShadow=cast;o.receiveShadow=true;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.count=0;parent.add(o);return o;
}
export function finishInstances(o,n){
  o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=true;
  if(o.instanceColor)o.instanceColor.needsUpdate=true;
  if(n)o.computeBoundingSphere();
}

