/**
 * Lofting tools for the residents and coastal fauna. Each part belongs to one
 * joint and to a finish in the little dye atlas; all parts share a single draw.
 * Rings share edge normals, unlike the faceted props at the far distance.
 */
import * as T from 'three';
const {sin,cos,PI}=Math, TAU=2*PI;
const color=new T.Color();
export const SKIN=0, LINEN=1, BRASS=2, HAIR=3, LEATHER=4, ENAMEL=5;
export class Portrait {
  p=[]; rgb=[]; tags=[]; index=[]; joint=0; finish=SKIN;
  constructor(detail=true){this.near=detail;}
  use(finish,joint=this.joint){this.finish=finish;this.joint=joint;}
  point(x,y,z,c,tone=1){
    const id=this.p.length/3;
    this.p.push(x,y,z);color.setHex(c).multiplyScalar(tone);
    this.rgb.push(color.r,color.g,color.b);this.tags.push(this.joint,this.finish);
    return id;
  }
  face(a,b,c,paint,tone=1){
    this.index.push(this.point(...a,paint,tone),this.point(...b,paint,tone),this.point(...c,paint,tone));
  }
  // Sample a rectangular patch. Duplicating the seam is unnecessary since the
  // grain coordinate is a continuous local projection, independent of world pose.
  patch(n,m,paint,sample,closed=false){
    const stride=closed?n:n+1;
    for(let i=0;i<=m;i++){
      const row=this.p.length/3;
      for(let j=0;j<stride;j++){
        const [x,y,z,tone=1,c=paint]=sample(j/n,i/m,j,i);
        this.point(x,y,z,c,tone);
      }
      if(i)for(let j=0;j<n;j++){
        const a=row+j,b=row+(j+1)%stride;
        this.index.push(a-stride,b-stride,b,b,a,a-stride);
      }
    }
  }
  // Section: y, half-width, depth, offset-x, offset-z, occlusion, local pigment.
  loft(x,y,z,sections,c,n=10,pleat=0,tilt=0){
    this.patch(n,sections.length-1,c,(u,v,j,i)=>{
      const [dy,w,d,ox=0,oz=0,ao=1,pigment=c]=sections[i];
      const a=TAU*u,k=j%2?1-pleat:1,dx=k*w*sin(a);
      return [x+ox+dx,y+dy+tilt*dx,z+oz+k*d*cos(a),ao*(j%2?1-pleat*2.7:1),pigment];
    },true);
  }
  oval(x,y,z,w,h,d,c,n=8){
    const sections=n>8?[[-1,.012],[-.81,.58],[-.42,.91],[0,1],[.48,.88],[.82,.57],[1,.012]]:
      n>5?[[-1,.018],[-.5,.87],[.23,.98],[.77,.64],[1,.018]]:
      [[-1,.024],[-.16,1],[.68,.73],[1,.024]];
    this.loft(x,y,z,sections.map(([y,k])=>[y*h,k*w,k*d,0,0,.92+y*.09]),c,n);
  }
  // Smooth tapered ring transport. Radii can vary along each curve.
  line(path,r,c,n=5){
    const t=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
    const diff=Math.abs(path[1][2]-path[0][2])>Math.abs(path[1][0]-path[0][0]);
    b.set(diff?1:0,0,diff?0:1);
    this.patch(n,path.length-1,c,(u,v,j,i)=>{
      const p=path[i];
      if(!j){
        const l=path[Math.max(0,i-1)],m=path[Math.min(path.length-1,i+1)];
        t.set(m[0]-l[0],m[1]-l[1],m[2]-l[2]).normalize();
        a.crossVectors(t,b);
        if(a.lengthSq()<1e-8)a.crossVectors(t,Math.abs(t.y)<.8?new T.Vector3(0,1,0):new T.Vector3(1,0,0));
        a.normalize();b.crossVectors(a,t).normalize();
      }
      const dx=(p[3]??r)*sin(u*TAU),dz=(p[4]??p[3]??r)*cos(u*TAU);
      return [p[0]+a.x*dx+b.x*dz,p[1]+a.y*dx+b.y*dz,p[2]+a.z*dx+b.z*dz,.93+.07*v];
    },true);
  }
  finishGeometry(){
    const g=new T.BufferGeometry();
    g.setIndex(this.index);
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    g.setAttribute('npcPart',new T.Int8BufferAttribute(this.tags,2));
    g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
}
