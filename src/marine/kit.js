import * as T from 'three';

// A small, append-only mesh kit: one coloured mesh per rig/hull/islet,
// not one Object3D per plank. All coordinates are local to the result.
const palette = new Map();
const tau = Math.PI * 2;
export const mix = (a,b,t) => a+(b-a)*t;
export const lerp3 = (p,q,t) => [mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)];
export const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x));

export function prng(seed) {
  let n = seed >>> 0;
  return () => (n = (Math.imul(n,1664525)+1013904223)>>>0) / 4294967296;
}

export class Model {
  constructor(capacity=512){
    this.points=new Float32Array(9*capacity);
    this.colors=new Float32Array(9*capacity);
    this.used=0;
  }
  grow(){
    const points=new Float32Array(this.points.length*2),colors=new Float32Array(points.length);
    points.set(this.points);colors.set(this.colors);
    this.points=points;this.colors=colors;
  }
  get vertexCount(){return this.used/3;}
  tri(a,b,c,hex,value=1) {
    if(!palette.has(hex)) palette.set(hex,new T.Color(hex));
    const {r,g,b:blue}=palette.get(hex);
    const i=this.used;
    if(i===this.points.length)this.grow();
    const p=this.points,q=this.colors;
    p[i]=a[0];p[i+1]=a[1];p[i+2]=a[2];
    p[i+3]=b[0];p[i+4]=b[1];p[i+5]=b[2];
    p[i+6]=c[0];p[i+7]=c[1];p[i+8]=c[2];
    const x=r*value, y=g*value, z=blue*value;
    q[i]=q[i+3]=q[i+6]=x;
    q[i+1]=q[i+4]=q[i+7]=y;
    q[i+2]=q[i+5]=q[i+8]=z;
    this.used+=9;
  }
  quad(a,b,c,d,hex,value=1) {
    this.tri(a,b,c,hex,value); this.tri(a,c,d,hex,value);
  }
  box(x,y,z,w,h,d,hex,yaw=0) {
    const s=Math.sin(yaw), c=Math.cos(yaw);
    const corner=(u,v,t)=> [x+u*c*w+t*s*d,y+h*v,z+t*c*d-u*s*w];
    const a=corner(-.5,-.5,-.5),b=corner(.5,-.5,-.5),e=corner(.5,-.5,.5),f=corner(-.5,-.5,.5);
    const A=corner(-.5,.5,-.5),B=corner(.5,.5,-.5),E=corner(.5,.5,.5),F=corner(-.5,.5,.5);
    this.quad(a,b,e,f,hex,.68); this.quad(A,F,E,B,hex);
    this.quad(a,A,B,b,hex,.98); this.quad(b,B,E,e,hex,.92);
    this.quad(e,E,F,f,hex,.98); this.quad(f,F,A,a,hex,.92);
  }
  rod(p,q,r,hex,r2=r,n=7,caps=true) {
    const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],len=Math.hypot(x,y,z);
    if(len<.00001) return;
    const dx=x/len,dy=y/len,dz=z/len, d=Math.hypot(dx,dz);
    const ax=d>.00001?-dz/d:1, az=d>.00001?dx/d:0;
    const bx=dy*az,by=dz*ax-dx*az,bz=-dy*ax;
    let a,b;
    for(let i=0;i<=n;i++) {
      const cos=Math.cos(i*tau/n),sin=Math.sin(i*tau/n);
      const u=ax*cos+bx*sin,v=by*sin,w=az*cos+bz*sin;
      const c=[p[0]+u*r,p[1]+v*r,p[2]+w*r],e=[q[0]+u*r2,q[1]+v*r2,q[2]+w*r2];
      if(i) {
        this.quad(a,c,e,b,hex,1-(i%3)*.035);
        if(caps) {this.tri(p,c,a,hex,.91);this.tri(q,b,e,hex,1.08);}
      }
      a=c;b=e;
    }
  }
  rope(p,q,r,hex,sag=0,n=4) {
    let a=p;
    for(let i=1;i<=n;i++){
      const b=lerp3(p,q,i/n); b[1]-=Math.sin(Math.PI*i/n)*sag;
      this.rod(a,b,r,hex,r,4,false);a=b;
    }
  }
  mesh(name,material) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(this.points.slice(0,this.used),3));
    g.setAttribute('color',new T.BufferAttribute(this.colors.slice(0,this.used),3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,material||new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82}));
    m.name=name; m.castShadow=true;m.receiveShadow=true;
    return m;
  }
}
