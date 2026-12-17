// Treat only large, opaque, unbroken walls as occluders. Each candidate is a
// rectangle inset *inside* the actual axis-aligned masonry, not a district's
// broad bounding box. Arched doors, awnings, timber rails, wind-deformed models
// and projected silhouettes are never blockers. No depth readback or query lag.
import {Box3,Frustum,Matrix4,Vector3} from 'three';
const matrix=new Matrix4(),box=new Box3();
const limit=12,inset=.085;
const translationOnly=e=>e[0]===1&&e[5]===1&&e[10]===1&&!e[1]&&!e[2]&&!e[4]&&!e[6]&&!e[8]&&!e[9];

function candidates(o){
  const faces=[];
  for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld);
    const m=matrix.elements;
    if(Math.max(Math.abs(m[1]),Math.abs(m[4]),Math.abs(m[6]),Math.abs(m[9]))>1e-5||
       Math.min(Math.abs(m[0])+Math.abs(m[10]),Math.abs(m[2])+Math.abs(m[8]))>1e-5)continue;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(matrix);
    if(box.max.y-box.min.y<2.8)continue;
    for(const axis of [0,2]){
      const across=2-axis;
      const lo=box.min.getComponent(across),hi=box.max.getComponent(across);
      const near=box.min.getComponent(axis),far=box.max.getComponent(axis);
      if(hi-lo<3.8||far-near<3*inset)continue;
      faces.push({axis,across,box:box.clone(),near,far,lo:lo+inset,hi:hi-inset,bottom:box.min.y+inset,top:box.max.y-inset});
    }
  }
  return {faces,world:o.matrixWorld.clone()};
}

export function createRomanCover(){
  const cached=new WeakMap(),selected=[],last=[],frustum=new Frustum(),eye=new Vector3();
  let active=false,nearCut=0,revision=0;
  function begin(view,camera){
    selected.length=0;
    active=camera.isPerspectiveCamera&&!camera.view?.enabled&&!camera.filmOffset;
    if(!active)return;
    eye.setFromMatrixPosition(camera.matrixWorld);
    const e=camera.projectionMatrix.elements;
    // All four corners of the near plane must be closer than the blocker.
    nearCut=camera.near*Math.hypot(1,1/e[0],1/e[5])+inset;
    frustum.setFromProjectionMatrix(view);
  }
  function consider(o){
    const mat=o.material;
    if(!active||!mat.visible||mat.wireframe||mat.transparent||mat.alphaTest||mat.alphaHash||
       !mat.depthWrite||!mat.colorWrite||mat.clippingPlanes?.length||
       o.geometry.type!=='BoxGeometry'||!o.name.endsWith(' / box:0'))return;
    let entry=cached.get(o);
    if(!entry||!entry.world.equals(o.matrixWorld)){entry=candidates(o);cached.set(o,entry);}
    for(const f of entry.faces){
      if(!frustum.intersectsBox(f.box))continue;
      const p=eye.getComponent(f.axis);
      const dir=p<f.near?1:-1;
      const d=(dir===1?f.near-p:p-f.far)+inset;
      if(d<nearCut)continue;
      const u=eye.getComponent(f.across);
      // Prefer nearby walls which cover a large solid angle.
      const du=Math.max(f.lo-u,u-f.hi,0),dv=Math.max(f.bottom-eye.y,eye.y-f.top,0);
      const dist2=d*d+du*du+dv*dv;
      const score=(f.hi-f.lo)*(f.top-f.bottom)*d/(dist2*Math.sqrt(dist2));
      if(selected.length===limit&&score<=selected[limit-1].score)continue;
      f.score=score;f.dir=dir;f.d=d;
      f.left=(f.lo-u)/d;f.right=(f.hi-u)/d;
      f.down=(f.bottom-eye.y)/d;f.up=(f.top-eye.y)/d;
      let i=selected.length;
      while(i>0&&selected[i-1].score<score){
        if(i<limit)selected[i]=selected[i-1];
        i--;
      }
      selected[i]=f;
    }
  }
  function seal(){
    if(last.length!==selected.length||selected.some((f,i)=>f!==last[i])){
      revision++;last.length=0;
      for(const f of selected)last.push(f);
    }
    return revision;
  }
  // Project the whole target AABB conservatively into each rectangular cone.
  // Choose the far or near bound that makes each of the four inequalities
  // hardest. Any sliver protruding from behind a wall survives unchanged.
  function hides(b,i,e){
    const X=e[12]-eye.x,Y=e[13]-eye.y,Z=e[14]-eye.z;
    for(const f of selected){
      const offset=f.axis===0?X:Z, k=i+f.axis;
      const near=f.dir===1?b[k]+offset:-b[k+3]-offset;
      if(near<=f.d+inset)continue;
      const far=f.dir===1?b[k+3]+offset:-b[k]-offset;
      if(b[i+1]+Y<=f.down*(f.down>0?far:near)||b[i+4]+Y>=f.up*(f.up>0?near:far))continue;
      const u=f.across===0?X:Z,j=i+f.across;
      if(b[j]+u>f.left*(f.left>0?far:near)&&b[j+3]+u<f.right*(f.right>0?near:far))return true;
    }
    return false;
  }
  return {begin,consider,seal,hides,applies(o){return !!selected.length&&!!o.material?.userData.wind&&translationOnly(o.matrixWorld.elements);}};
}
