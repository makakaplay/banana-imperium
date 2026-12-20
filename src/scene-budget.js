// The world streams whole regions. Their repeated architecture and vegetation
// are already batched, but a single visible corner of a district would submit
// its entire batch (including all trees behind the camera). Compact only the
// *render* prefix of those buffers, retaining the source order, colours,
// per-instance material channels, harvest slots and game coordinates.
import {createRomanCover} from './roman-cover.js';
import {BufferAttribute, Frustum, Matrix4, REVISION} from 'three';

const JUNGLE='Тропический континент', ROME='Roma • portus, fora et ager', LAND='Terrain • archipelago';
const SEA='Mare incognitum',SURFACE='Mare • shelf and open sea';
const ACTORS=new Set(['Жители • два побережья','Живая природа · маршруты','Поселения • праздники','Империя • поручения и игры']);
const epsilon=.012;
function overlaps(planes,b,k) {
  // Support point of the AABB along each inward clip plane.
  for(let i=0;i<6;i++) {
    const p=planes[i],n=p.normal;
    if(n.x*b[k+(n.x>0?3:0)]+n.y*b[k+(n.y>0?4:1)]+n.z*b[k+(n.z>0?5:2)]+p.constant < -epsilon)return false;
  }
  return true;
}
function margin(g) {
  // Worst case, not current frame: herbarium and woven materials displace
  // vertices in model space. Expand before applying per-instance scale.
  const stir=g.attributes.stir,roman=g.attributes.roman;
  // Character batches move wings, limbs, equipment and tails in shader
  // space. Preserve a whole extra arm span before applying actor scale.
  let pad=g.attributes.npcPose ? 1.4 : g.attributes.billow ? .27 : 0;
  if(stir)for(let i=0;i<stir.count;i++)pad=Math.max(pad,.36*stir.getX(i));
  if(roman&&!roman.isInstancedBufferAttribute&&[7,8].includes(roman.getX(0)))pad=.2;
  return pad;
}
function instanceBounds(b,o,padding) {
  const g=o.geometry, a=o.instanceMatrix.array;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  const x=(min.x+max.x)*.5,y=(min.y+max.y)*.5,z=(min.z+max.z)*.5;
  const w=(max.x-min.x)*.5+padding,h=(max.y-min.y)*.5+padding,d=(max.z-min.z)*.5+padding;
  // Absolute linear transform of a local half box. Handles rotated non-uniform
  // scale and avoids repeatedly allocating a Matrix4 and a Box3 per instance.
  for(let j=0,k=0;j<o.count*16;j+=16,k+=6)for(let axis=0;axis<3;axis++) {
    const i=j+axis;
    const c=a[i]*x+a[i+4]*y+a[i+8]*z+a[i+12];
    const r=Math.abs(a[i])*w+Math.abs(a[i+4])*h+Math.abs(a[i+8])*d;
    b[k+axis]=c-r;b[k+axis+3]=c+r;
  }
}
function indexBounds(g,stride,pad) {
  const p=g.attributes.position.array,idx=g.index.array;
  const b=new Float32Array(6*Math.ceil(idx.length/stride));
  for(let j=0,k=0;j<idx.length;j+=stride,k+=6) {
    let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
    for(let i=j,n=Math.min(idx.length,j+stride);i<n;i++){
      const v=idx[i]*3;
      x=Math.min(x,p[v]);X=Math.max(X,p[v]);y=Math.min(y,p[v+1]);Y=Math.max(Y,p[v+1]);
      z=Math.min(z,p[v+2]);Z=Math.max(Z,p[v+2]);
    }
    b[k]=x-pad;b[k+1]=y-pad;b[k+2]=z-pad;b[k+3]=X+pad;b[k+4]=Y+pad;b[k+5]=Z+pad;
  }
  return b;
}
function channel(attr,width) {
  return {attr,width,source:attr.array,scratch:null,version:-1};
}
function batch(o) {
  const g=o.geometry,inst=o.isInstancedMesh, wave=o.name===SURFACE;
  const pad=wave?2:margin(g);
  let channels,bounds,stride=0;
  if(inst){
    if(!o.boundingSphere)o.computeBoundingSphere();
    channels=[channel(o.instanceMatrix,16)];
    if(o.instanceColor)channels.push(channel(o.instanceColor,3));
    // A compacted actor must retain the matching gait, greeting, face,
    // tint and expression. These builders own one geometry per packet.
    for(const key of ['roman','npcPose','npcLife','npcFace']){
      const a=g.attributes[key];
      if(a?.isInstancedBufferAttribute)channels.push(channel(a,a.itemSize));
    }
    bounds=new Float32Array(6*o.instanceMatrix.count);
  }else{
    // One static unshared terrain or village mesh, one original draw. Keep
    // contiguous pages in authored order, not a draw call per tile. The
    // village has flat normals and no index: supply an identity index once.
    if(!g.index){
      const size=g.attributes.position.count;
      const a=size>65535?new Uint32Array(size):new Uint16Array(size);
      for(let i=0;i<size;i++)a[i]=i;
      g.setIndex(new BufferAttribute(a,1));
    }
    stride=g.type==='PlaneGeometry'?48:192;
    channels=[channel(g.index,stride)];
    bounds=indexBounds(g,stride,pad);
  }
  return {o,geometry:g,wave,channels,bounds,pad,stride,order:new Uint32Array(bounds.length/6),
    sourceCount:-1,prefix:-1,compacted:false,hidden:false,matrix:new Matrix4(),clip:new Matrix4(),shade:new Matrix4(),valid:false};
}
function restore(v) {
  const {o}=v;
  if(v.hidden){o.visible=true;v.hidden=false;return;}
  if(v.stride)o.geometry.setDrawRange(0,Infinity);
  else o.count=v.sourceCount;
  for(const a of v.channels)a.attr.array=a.source;
}
function upload(a,compact,order,n) {
  const {source,width,attr}=a;
  attr.clearUpdateRanges();
  if(compact){
    const out=a.scratch??=new source.constructor(source.length);
    let at=0;
    for(let j=0;j<n;j++){
      const start=order[j]*width,end=Math.min(start+width,source.length);
      for(let i=start;i<end;i++)out[at++]=source[i];
    }
    attr.array=out;
    attr.addUpdateRange(0,at);
  }
  attr.needsUpdate=true;
  a.version=attr.version;
}

export function bindSceneBudget(scene) {
  const priorBefore=scene.onBeforeRender,priorAfter=scene.onAfterRender;
  const batches=new WeakMap(),pending=[],packets=[],cover=createRomanCover();
  let revision=0;
  const waterOrigin=new Matrix4(),view=new Matrix4(),light=new Matrix4(),clip=new Matrix4(),shade=new Matrix4();
  const frustum=new Frustum(),shadow=new Frustum();
  const report={batches:0,instances:0,pages:0,triangles:0,uploads:0};
  let camera,useLight=false,protect=false,enabled=true;
  let generation,afterFrame;
  // Three r180's WebGLObjects cache keys buffer uploads by info.render.frame.
  // projectObject reads frame N, the renderer increments N *before* shadows,
  // then the shadow pass writes N+1. The next color pass can therefore skip
  // a changed caster buffer for a whole frame. Reserve two distinct transient
  // keys per render in this scene. Restore the normal public frame count in
  // onAfterRender. Never touch calls, triangles, clocks or gameplay counters.
  function beginGeneration(renderer){
    if(REVISION!=='180'||!Number.isInteger(renderer.info?.render?.frame))return;
    generation=renderer.info.render;
    afterFrame=generation.frame+1;
    generation.frame*=2;
  }
  function finishGeneration(){
    if(generation)generation.frame=afterFrame;
    generation=null;
  }
  function compact(o){
    let v=batches.get(o);
    // Ocean quality changes exchange the plane on the existing mesh.
    // Never submit an old index buffer to a replacement vertex array.
    if(!v||v.geometry!==o.geometry){v=batch(o);batches.set(o,v);}
    // The sea vertex shader ignores modelMatrix, translating its grid by
    // cameraPosition.xz. Match that space without moving the boat or shore.
    const transform=v.wave?waterOrigin:o.matrixWorld;
    const {bounds,order,channels,stride}=v;
    const count=stride?order.length:o.count;
    const casts=o.castShadow&&useLight,masked=cover.applies(o);
    const full=o.castShadow&&protect;
    const moved=count!==v.sourceCount||channels[0].version!==channels[0].attr.version;
    let dirty=moved;
    for(const a of channels)if(a.version!==a.attr.version){a.source=a.attr.array;dirty=true;}
    if(moved&&!stride)instanceBounds(bounds,o,v.pad);
    v.sourceCount=count;
    // At rest the camera and all bounds are unchanged. Reuse the exact
    // previous prefix with *no* CPU repacking or GPU buffer upload.
    if(dirty||!v.valid||v.revision!==revision||v.full!==full||v.casts!==casts||!view.equals(v.clip)||
       !transform.equals(v.matrix)||(casts&&!light.equals(v.shade))){
      v.clip.copy(view);v.matrix.copy(transform);v.valid=true;v.revision=revision;v.full=full;v.casts=casts;
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(view,transform));
      if(casts){v.shade.copy(light);shadow.setFromProjectionMatrix(shade.multiplyMatrices(light,o.matrixWorld));}
      let n=0;
      for(let i=0;i<count;i++){
        if(!full&&(!casts||!overlaps(shadow.planes,bounds,i*6))){
          if(!overlaps(frustum.planes,bounds,i*6))continue;
          if(masked&&cover.hides(bounds,i*6,o.matrixWorld.elements))continue;
        }
        if(order[n]!==i)dirty=true;
        order[n++]=i;
      }
      dirty ||= n!==v.prefix;
      v.prefix=n;
      // Preserve source data if the whole packet is outside the frustum.
      // No zero-count draw or unused instance upload on this path.
      if(n&&((n<count&&dirty)||(n===count&&v.compacted))){
        for(const a of channels)upload(a,n<count,order,n);
        report.uploads++;
      }else for(const a of channels)a.version=a.attr.version;
      if(n)v.compacted=n<count;
    }
    const n=v.prefix;
    if(n===count)return;
    pending.push(v);
    report.batches++;
    let drawCount;
    if(stride){
      drawCount=n?Math.min(stride*n,channels[0].source.length-order[n-1]*stride+(n-1)*stride):0;
      report.pages+=count-n;report.triangles+=(channels[0].source.length-drawCount)/3;
    }else{
      report.instances+=count-n;
      report.triangles+=(count-n)*(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    }
    if(!n){
      // A direct LOD child can be made visible again during projectObject.
      if(o.parent?.isLOD){if(stride)o.geometry.setDrawRange(0,0);else o.count=0;}
      else {o.visible=false;v.hidden=true;}
      return;
    }
    for(const a of channels)a.attr.array=a.scratch;
    if(stride)o.geometry.setDrawRange(0,drawCount);
    else o.count=n;
  }
  function visit(o){
    if(!o.visible)return;
    if(o.isLOD&&o.autoUpdate)o.update(camera);
    if(o.isInstancedMesh && o.instanceColor && (o.userData.novaBatch||o.name.startsWith('Jungle • ')||o.material?.userData.wind)){
      // Explicitly opted-in static batches only. Moving characters keep their own updates.
      if(o.count>0){
        if(o.material?.userData.wind)cover.consider(o);
        packets.push(o);
      }
    }else if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&
      (o.name.startsWith('terrain-')||o.name.startsWith('Jungle • ')&&o.geometry.attributes.stir||o.geometry.attributes.billow)&&
      o.geometry.drawRange.count===Infinity&&!o.geometry.groups.length&&
      o.geometry.attributes.position.count>=(o.name.startsWith('terrain-')?500:4500)){
      packets.push(o);
    }
    for(const c of o.children)visit(c);
  }
  function release(){
    finishGeneration();
    for(const v of pending)restore(v);
    pending.length=0;
  }
  // Invalidate dormant LODs too: the renderer may still hold their old
  // compact GPU prefixes after the CPU arrays have been restored.
  function reset(){
    release();
    scene.traverse(o=>{
      const v=batches.get(o);
      if(!v)return;
      if(v.compacted)for(const a of v.channels){
        a.attr.clearUpdateRanges();
        a.attr.needsUpdate=true;
      }
      v.compacted=v.valid=false;
    });
  }
  function before(renderer,root,cam,target){
    release();
    priorBefore.call(this,renderer,root,cam,target);
    report.batches=report.instances=report.pages=report.triangles=report.uploads=0;
    if(!enabled)return;
    beginGeneration(renderer);
    camera=cam;
    view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    useLight=protect=false;
    const shadows=renderer.shadowMap;
    if(shadows?.enabled&&(shadows.autoUpdate||shadows.needsUpdate))for(const l of scene.children){
      if(!l.visible||!l.isLight||!l.castShadow||!l.shadow||!(l.shadow.autoUpdate||l.shadow.needsUpdate))continue;
      // Preserve off-screen casters in the sun's orthographic volume. For
      // any future multi-shadow/point-light pipeline retain all casters.
      if(useLight||!l.isDirectionalLight){protect=true;break;}
      l.shadow.updateMatrices(l);
      const c=l.shadow.camera;
      light.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);useLight=true;
    }
    cover.begin(view,cam);
    for(const child of root.children){
      if(!child.visible)continue;
      if(child.name===ROME||child.name===JUNGLE||child.name===LAND||child.name==='NOVARIUS')visit(child);
      else if(child.name===SEA){
        const m=cam.matrixWorld.elements;
        waterOrigin.makeTranslation(m[12],0,m[14]);
        for(const o of child.children)if(o.visible&&o.name===SURFACE&&o.isMesh&&
          o.geometry.type==='PlaneGeometry'&&o.geometry.index&&o.geometry.drawRange.count===Infinity)packets.push(o);
      }else if(ACTORS.has(child.name)){
        // Only these pooled direct children have the supported per-instance
        // channels. The local avatar, companion, quest state and hit targets
        // are never traversed, removed or mutated by this render pass.
        for(const o of child.children)if(o.visible&&o.isInstancedMesh&&o.instanceColor&&o.count>0&&
          (o.geometry.attributes.npcPose||o.name.startsWith('Толпа · ')||
           o.name.startsWith('Площадь • ')||o.name.startsWith('Игры • ')))packets.push(o);
      }
    }
    revision=cover.seal();
    for(const o of packets)compact(o);
    packets.length=0;
  }
  function after(renderer,root,cam){
    release();priorAfter.call(this,renderer,root,cam);
  }
  scene.onBeforeRender=before;scene.onAfterRender=after;
  return {report,setEnabled(on){if(!on&&enabled)reset();enabled=!!on;},dispose(){
    reset();
    if(scene.onBeforeRender===before)scene.onBeforeRender=priorBefore;
    if(scene.onAfterRender===after)scene.onAfterRender=priorAfter;
  }};
}
