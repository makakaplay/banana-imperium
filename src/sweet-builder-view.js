// Isolated, on-demand orthographic drafting camera. No main scene mutations,
// animation loop, network I/O or shadow passes, even when both partners build.
import * as T from 'three';
import {makeSweetKit,makeSweetObject,CATALOG} from './sweet-assets.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const orientations=new Map();
let leased=null,releaseTimer;
function getRenderer(){
  clearTimeout(releaseTimer);
  if(!leased||leased.getContext().isContextLost()){
    leased=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    leased.setPixelRatio(1);
  }
  return leased;
}
function release(r){
  if(leased!==r||r.domElement.isConnected)return;
  // The host panel is replaced synchronously after an edit; reuse its context.
  releaseTimer=setTimeout(()=>{
    if(leased!==r||r.domElement.isConnected)return;
    r.dispose();r.forceContextLoss();leased=null;
  },450);
}

// Kit and item clones share the live scene's buffers and materials. Give the
// preview its own disposal handles without copying large vertex arrays.
function viewResources(){
  const geometries=new Map(),materials=new Map(),owned=new Set();
  function use(o){owned.add(o);return o;}
  function part(mesh,override){
    const src=mesh.geometry;
    if(!geometries.has(src)){
      const g=use(new T.BufferGeometry());
      for(const [key,a] of Object.entries(src.attributes))g.setAttribute(key,a);
      if(src.index)g.setIndex(src.index);
      g.boundingBox=src.boundingBox?.clone()??null;g.boundingSphere=src.boundingSphere?.clone()??null;
      geometries.set(src,g);
    }
    mesh.geometry=geometries.get(src);
    if(override){mesh.material=override;return;}
    const source=mesh.material;
    if(!materials.has(source)){
      const m=use(source.clone());
      if(m.map)m.map=use(m.map.clone());
      materials.set(source,m);
    }
    mesh.material=materials.get(source);
  }
  return {
    use,
    prepare(model,override){
      model.traverse(o=>{if(o.isMesh)part(o,override);});
      return model;
    },
    dispose(){for(const o of owned)o.dispose();owned.clear();geometries.clear();materials.clear();}
  };
}

const thumbs=new Map();
const half=Math.PI*.5;
function illuminate(group){
 const sun=new T.DirectionalLight('#fff0d9',2.52);sun.position.set(-5,9,4);
 group.add(sun,new T.HemisphereLight('#fffbe5','#837864',2.08));
}
function placeObject(item){
 const model=makeSweetObject(item.kind,item.color,item.material);
 model.position.set(item.x,0,item.z);model.rotation.y=item.rot*half;
 return model;
}
function placeHouse(p){
 const model=makeSweetKit(p.kit,{...p,cutaway:true});
 model.position.set(p.kitX||0,0,p.kitZ||0);model.rotation.y=(p.kitRot||0)*half;
 return model;
}

// A single, reusable rendering context. Visible cards share one small render
// target and one scene. Cache flattened images, never a renderer per object.
function makeThumbnails(renderer){
 const w=168,h=104,target=new T.WebGLRenderTarget(w,h,{samples:2});
 target.texture.colorSpace=T.SRGBColorSpace;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,95),world=new T.Scene();
 illuminate(world);
 const pixels=new Uint8Array(w*h*4),pad=document.createElement('canvas');
 pad.width=w;pad.height=h;const ctx=pad.getContext('2d'),image=ctx.createImageData(w,h);
 const pending=new Map();let task=0,stopped=false;
 function next(){
  task=0;if(stopped||!pending.size)return;
  const [img,{id,build}]=pending.entries().next().value;
  pending.delete(img);
  if(img.isConnected&&img.getClientRects().length){
   if(!thumbs.has(id)){
    const group=build(),art=viewResources();
    world.add(art.prepare(group));
    const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3()),dims=box.getSize(new T.Vector3());
    camera.position.copy(center).add(new T.Vector3(11,10,19));camera.lookAt(center);camera.updateMatrixWorld();
    const bound=box.applyMatrix4(camera.matrixWorldInverse).getSize(dims);
    const height=Math.max(.4,bound.x*h/w,bound.y)*.514,width=height*w/h;
    camera.top=height;camera.bottom=-height;camera.left=-width;camera.right=width;camera.updateProjectionMatrix();
    try{
     renderer.setRenderTarget(target);renderer.render(world,camera);
     renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
     for(let i=0;i<h;i++)image.data.set(pixels.subarray((h-i-1)*w*4,(h-i)*w*4),i*w*4);
     ctx.putImageData(image,0,0);
     thumbs.set(id,pad.toDataURL('image/png'));
    }finally{renderer.setRenderTarget(null);group.removeFromParent();art.dispose();}
   }
   img.src=thumbs.get(id);
  }
  if(pending.size)task=requestAnimationFrame(next);
 }
 const builders=new WeakMap();
 function queue(img){
  const key=builders.get(img);if(stopped||!key)return;
  pending.set(img,key);
  if(!task)task=requestAnimationFrame(next);
 }
 const observer=globalThis.IntersectionObserver?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){queue(entry.target);observer.unobserve(entry.target);}
 },{rootMargin:'60px'}):null;
 return {
  card(img,id,build){if(thumbs.has(id)){img.src=thumbs.get(id);return;}builders.set(img,{id,build});if(observer)observer.observe(img);else queue(img);},
  reset(){observer?.disconnect();pending.clear();},
  dispose(){stopped=true;if(task)cancelAnimationFrame(task);observer?.disconnect();pending.clear();target.dispose();world.clear();}
 };
}

export function mountBuilderView(host,{plot,onTap,onDrag,canDrag,onFrame,onGesture}){
 const renderer=getRenderer(),canvas=renderer.domElement;
 canvas.className='cb-canvas';canvas.tabIndex=0;
 canvas.setAttribute('aria-label','Участок в 3D. Коснись предмета для выбора, перетащи его или двигай камеру по пустому месту.');
 host.append(canvas);
 const cards=makeThumbnails(renderer);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,130);
 const ground=new T.Plane(new T.Vector3(0,1,0),0),ray=new T.Raycaster(),point=new T.Vector3();
 const art=viewResources(),actual=viewResources(),ghostArt=viewResources();
 const installed=new T.Group(),preview=new T.Group(),size=plot.size;
 const view=orientations.get(plot.id)??{angle:-.27,tilt:1.04,zoom:1,cx:0,cz:0,interior:true,grid:true};
 orientations.set(plot.id,view);
 let disposed=false,frame=0,intro=performance.now(),hasInput=false,lot=null,overlay={},markerId=null;
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)hasInput=true;
 const {use}=art;
 illuminate(scene);scene.add(installed,preview);
 const rim=new T.Mesh(use(new T.BoxGeometry(size+.1,.30,size+.1)),use(new T.MeshStandardMaterial({color:'#765138'})));
 rim.position.y=-.183;scene.add(rim);
 const board=new T.Mesh(use(new T.BoxGeometry(size,.065,size)),use(new T.MeshStandardMaterial({color:'#90875c',roughness:1})));
 board.position.y=-.047;scene.add(board);
 const grid=new T.GridHelper(size,size*2,'#ffe9a7','#f0e2b9');
 grid.position.y=.077;grid.material.transparent=true;grid.material.opacity=.245;
 grid.material.depthWrite=false;use(grid.geometry);use(grid.material);scene.add(grid);
 const innerGrid=new T.GridHelper(size,size,'#ffe7a6','#faf1d0');
 innerGrid.position.y=.078;innerGrid.material.transparent=true;innerGrid.material.opacity=.145;
 innerGrid.material.depthWrite=false;use(innerGrid.geometry);use(innerGrid.material);scene.add(innerGrid);
 const base=use(new T.PlaneGeometry(1,1)),wire=use(new T.EdgesGeometry(base));
 const shade=use(new T.MeshBasicMaterial({color:'#262012',transparent:true,opacity:.2,depthWrite:false}));
 const fill=use(new T.MeshBasicMaterial({transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide}));
 const boundary=use(new T.LineBasicMaterial({transparent:true,opacity:.92,color:'#f7d892'}));
 function square(parent,x,z,w,d,y,material,line){
  const q=new T.Mesh(base,material);q.rotation.x=-half;q.position.set(x,y,z);q.scale.set(w,d,1);
  if(line)q.add(new T.LineSegments(wire,line));
  parent.add(q);return q;
 }
 const edge=new T.LineSegments(wire,boundary);
 edge.rotation.x=-half;edge.position.y=.08;edge.scale.set(size,size,1);scene.add(edge);
 const footprint=use(new T.LineBasicMaterial({transparent:true,depthTest:false}));
 const ok=use(new T.MeshStandardMaterial({transparent:true,vertexColors:true,roughness:.72,emissiveIntensity:.17,opacity:.64,depthWrite:true,side:T.DoubleSide}));
 ok.forceSinglePass=true;
 const bad=use(ok.clone());ok.color.set('#c7ffdb');ok.emissive.set('#42cb81');bad.color.set('#ff9f91');bad.emissive.set('#fd3220');
 function box(color){
  const h=new T.Box3Helper(new T.Box3(),color);
  h.material.depthTest=false;h.material.transparent=true;h.material.opacity=.92;h.renderOrder=10;h.visible=false;
  use(h.geometry);use(h.material);scene.add(h);return h;
 }
 const userBox=box('#fff1aa'),peerBox=box('#ff88d8'),shapeBox=box('#87f0b5');
 const pin=new T.Mesh(use(new T.RingGeometry(.175,.242,24)),use(new T.MeshBasicMaterial({color:'#ffde88',depthTest:false,transparent:true})));
 pin.rotation.x=-half;pin.renderOrder=10;pin.visible=false;scene.add(pin);
 const floorShadows=new Map(),parts=new Map(),pickables=[],walls=[],ceilings=[];
 function pick(model,id){
  parts.set(id,model);
  model.traverse(o=>{if(o.isMesh){o.userData.pick=id;pickables.push(o);}});
 }
 function sync(owned){
  lot=owned;
  installed.clear();actual.dispose();floorShadows.clear();parts.clear();pickables.length=walls.length=ceilings.length=0;
  if(owned.kit){
   const house=actual.prepare(placeHouse(owned));installed.add(house);
   for(const node of house.children){
    const type=node.name==='walls'?'wall':node.name;
    pick(node,type);
    if(type==='roof')ceilings.push(node);
    if(type==='wall')walls.push({mesh:node,angle:(node.userData.face+(owned.kitRot||0))*half});
   }
   parts.set('wall',house.getObjectByName('walls'));
  }
  for(const item of owned.objects){
   const def=CATALOG[item.kind];if(!def)continue;
   const model=actual.prepare(placeObject(item));installed.add(model);pick(model,item.id);
   if(item.kind==='roof')ceilings.push(model);
   if(['wall','window','door'].includes(item.kind))walls.push({mesh:model,manual:true,item});
   if(def.category!=='build'&&item.kind!=='rug'){
    const odd=item.rot%2;
    floorShadows.set(item.id,square(installed,item.x+.045,item.z+.024,odd?def.depth:def.width,odd?def.width:def.depth,.055,shade));
   }
  }
  update(overlay);
 }
 function mark(box,id){
  const model=parts.get(id);
  box.visible=!!model;
  if(model){
   box.box.setFromObject(model);
   if(id==='wall')for(const w of walls)if(!w.manual)box.box.expandByObject(w.mesh);
   box.box.expandByScalar(.04);
  }
 }
 function update(data){
  if(disposed)return;
  overlay=data;
  preview.clear();ghostArt.dispose();
  const color=data.valid===false?'#ff6047':'#6dfeb1',ghost=data.valid===false?bad:ok;
  footprint.color.set(color);fill.color.set(color);
  shapeBox.material.color.set(color);shapeBox.visible=false;
  for(const [id,m] of parts){
   if(id==='wall'||id==='roof'||id==='floor')continue;
   m.visible=id!==data.hidden;
   if(floorShadows.has(id))floorShadows.get(id).visible=m.visible;
  }
  const ghosts=data.items||[];
  if(data.house){
   const model=ghostArt.prepare(placeHouse(data.house),ghost);
   preview.add(model);
   const p=data.house,odd=p.kitRot%2;
   square(preview,p.kitX||0,p.kitZ||0,odd?6:8,odd?8:6,.104,fill,footprint);
  }
  for(const item of ghosts){
   const def=CATALOG[item.kind];if(!def)continue;
   const mesh=ghostArt.prepare(placeObject(item),ghost);mesh.position.y+=.045;preview.add(mesh);
   const odd=item.rot%2;
   square(preview,item.x,item.z,odd?def.depth:def.width,odd?def.width:def.depth,
    item.kind==='roof'?3.02:.11,fill,footprint);
  }
  if(preview.children.length){
   shapeBox.box.setFromObject(preview).expandByScalar(.02);shapeBox.visible=true;
  }
  pin.visible=!!data.anchor;
  if(data.anchor)pin.position.set(data.anchor.x,.13,data.anchor.z);
  mark(userBox,data.selected&&data.selected!==data.hidden?data.selected:null);markerId=data.selected;
  mark(peerBox,data.partner);
  draw();
 }
 function paint(now=performance.now()){
  frame=0;if(disposed||canvas.parentElement!==host||!host.isConnected)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const dpi=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(2300000/(w*h)));
  const W=Math.round(w*dpi),H=Math.round(h*dpi);
  if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false);
  const t=hasInput?0:Math.pow(Math.max(0,1-(now-intro)/420),3);
  const tilt=view.tilt-.39*t,angle=view.angle+.21*t;
  const span=(Math.abs(Math.cos(angle))+Math.abs(Math.sin(angle)))*size;
  const radius=Math.max(span*Math.sin(tilt)+.95,span*h/w+.45)*(.513+.047*t)/view.zoom;
  camera.top=radius;camera.bottom=-radius;camera.left=-radius*w/h;camera.right=radius*w/h;
  const distance=48,reach=distance*Math.cos(tilt),height=.53;
  camera.position.set(view.cx+reach*Math.sin(angle),height+distance*Math.sin(tilt),view.cz+reach*Math.cos(angle));
  camera.lookAt(view.cx,height,view.cz);camera.updateProjectionMatrix();
  const inside=view.interior&&!overlay.exterior;
  for(const roof of ceilings)roof.visible=!inside&&roof!==parts.get(overlay.hidden);
  for(const w of walls){
   if(w.manual){
    const o=w.item,dx=o.x-view.cx,dz=o.z-view.cz;
    const obscures=tilt<1.24&&Math.sin(angle)*dx+Math.cos(angle)*dz>.65&&Math.abs(o.rot%2?Math.sin(angle):Math.cos(angle))>.41;
    w.mesh.visible=o.id!==overlay.hidden&&(!inside||!obscures||o.id===markerId||overlay.showWalls);
   }else w.mesh.visible=!inside||tilt>1.3||Math.cos(angle-w.angle)<.36;
  }
  grid.visible=innerGrid.visible=view.grid;
  renderer.render(scene,camera);onFrame?.();
  if(t>0)draw();
 }
 function draw(){if(!frame&&!disposed)frame=requestAnimationFrame(paint);}
 function project(x,z,y=0){
  const p=new T.Vector3(x,y,z).project(camera);
  return {x:(1+p.x)*canvas.clientWidth/2,y:(1-p.y)*canvas.clientHeight/2};
 }
 function getHit(x,y,onlyPoint=false){
  // Rapid re-selection can beat the next frame after a placement. Raycast
  // only after the new clones have their transforms and cutaways applied.
  if(frame){cancelAnimationFrame(frame);paint();}
  const rect=canvas.getBoundingClientRect();ray.setFromCamera({x:2*(x-rect.left)/rect.width-1,y:1-2*(y-rect.top)/rect.height},camera);
  if(!ray.ray.intersectPlane(ground,point))return null;
  let hit;
  if(!onlyPoint)hit=ray.intersectObjects(pickables,false).find(a=>{
   for(let p=a.object;p;p=p.parent)if(!p.visible)return false;
   return true;
  });
  return {x:point.x,z:point.z,id:hit?.object.userData.pick};
 }
 function clampCam(){
  view.cx=clamp(view.cx,-size*.54,size*.54);view.cz=clamp(view.cz,-size*.54,size*.54);
  view.zoom=clamp(view.zoom,.74,4.6);view.tilt=clamp(view.tilt,.35,1.568);
 }
 function orbit(action){
  hasInput=true;
  if(action==='home')Object.assign(view,{cx:0,cz:0,angle:-.27,tilt:1.04,zoom:1});
  if(action==='top'){view.tilt=view.tilt>1.5?1.04:1.568;view.angle=view.tilt>1.5?0:-.27;}
  if(action==='zoomIn')view.zoom*=1.24;
  if(action==='zoomOut')view.zoom/=1.24;
  if(action==='left')view.angle+=Math.PI/6;
  if(action==='right')view.angle-=Math.PI/6;
  if(action==='inside')view.interior=!view.interior;
  if(action==='grid')view.grid=!view.grid;
  clampCam();draw();
 }
 const pointers=new Map();
 let drag=null,pinch=null,block=false;
 function pinchData(){
  const [a,b]=[...pointers.values()];
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(a.y-b.y,a.x-b.x)};
 }
 function pan(dx,dy,initial){
  const scale=2*camera.top/canvas.clientHeight,side=dx*scale,up=dy*scale/Math.sin(initial.tilt);
  view.cx=initial.cx-side*Math.cos(initial.angle)-up*Math.sin(initial.angle);
  view.cz=initial.cz+side*Math.sin(initial.angle)-up*Math.cos(initial.angle);clampCam();draw();
 }
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onwheel=e=>{e.preventDefault();hasInput=true;view.zoom*=Math.exp(-clamp(e.deltaY,-200,200)*.0016);clampCam();draw();};
 canvas.onpointerdown=e=>{
  if(e.button>2)return;
  hasInput=true;canvas.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size>=2){
   block=true;pinch={...pinchData(),start:{...view}};drag=null;onGesture?.();return;
  }
  const hit=getHit(e.clientX,e.clientY);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,view:{...view},move:false,hit,scale:2*camera.top/canvas.clientHeight,
   mode:e.button||e.shiftKey?'orbit':canDrag?.(hit)?'object':'pan'};
 };
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pointers.size>=2){
   const p=pinchData();view.zoom=pinch.start.zoom*p.d/pinch.d;
   view.angle=pinch.start.angle-(p.a-pinch.a);
   pan(p.x-pinch.x,p.y-pinch.y,pinch.start);return;
  }
  if(block||drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.move&&Math.hypot(dx,dy)<6)return;
  drag.move=true;
  if(drag.mode==='orbit'){view.angle=drag.view.angle-dx*.012;view.tilt=drag.view.tilt+dy*.01;clampCam();draw();}
  else if(drag.mode==='object'){
   const a=drag.view.angle,u=dx*drag.scale,v=dy*drag.scale/Math.sin(drag.view.tilt);
   onDrag?.(drag.hit,{x:drag.hit.x+Math.cos(a)*u+Math.sin(a)*v,z:drag.hit.z-Math.sin(a)*u+Math.cos(a)*v});
  }
  else pan(dx,dy,drag.view);
 };
 function end(e,commit){
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  const tap=commit&&!block&&drag?.id===e.pointerId&&!drag.move&&drag.mode!=='orbit';
  if(tap)onTap?.(getHit(e.clientX,e.clientY));
  drag=null;pinch=null;if(!pointers.size)block=false;
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>end(e,false);
 canvas.onpointerup=e=>end(e,true);
 const resize=globalThis.ResizeObserver?new ResizeObserver(draw):null;
 resize?.observe(host);
 function dispose(){
  if(disposed)return;disposed=true;resize?.disconnect();cards.dispose();
  if(frame)cancelAnimationFrame(frame);
  if(canvas.parentElement===host){
   canvas.onwheel=canvas.oncontextmenu=canvas.onpointerdown=canvas.onpointerup=canvas.onpointermove=canvas.onpointercancel=canvas.onlostpointercapture=null;
   canvas.remove();
  }
  scene.clear();actual.dispose();ghostArt.dispose();art.dispose();release(renderer);
 }
 draw();return {sync,update,orbit,view,project,dispose,cards};
}
