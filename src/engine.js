import { Vector3 } from 'three';
import { keyboardAction, normalizeBindings } from './universe-input.js';

// Metres, seconds, positive Z forward. Game physics is independent of browser and rendering.
export const MOTION = Object.freeze({
  radius:.32, walk:4.4, sprint:8.3, swim:3.2, swimSprint:4.5, waterline:-.9,
  climb:2.5, jump:6.3, gravity:18, step:.43, dock:1.55,
  substep:1/90, maxFrame:.2, maxX:940, maxZ:550,minZ:-1750,
});
const M = MOTION;
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
const damping = (speed,dt) => 1 - Math.exp(-speed*dt);
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
const mixAngle = (a,b,f) => wrap(a + wrap(b-a)*f);
const valid = Number.isFinite;
const radiusOf = c => c.r ?? c.radius ?? 0;
const extentX = c => c.halfX || radiusOf(c);
const extentZ = c => c.halfZ || radiusOf(c);
const overlaps = (x,z,c) => c.halfX && c.halfZ
  ? Math.max(Math.abs(x-c.x)-c.halfX,0)**2 + Math.max(Math.abs(z-c.z)-c.halfZ,0)**2 < M.radius**2
  : (x-c.x)**2+(z-c.z)**2 < (radiusOf(c)+M.radius)**2;
const KEY = {
  KeyW:'forward',ArrowUp:'forward',KeyS:'backward',ArrowDown:'backward',
  KeyD:'right',ArrowRight:'right',KeyA:'left',ArrowLeft:'left',
  ShiftLeft:'sprint',ShiftRight:'sprint',Space:'jump',KeyQ:'descend',ControlLeft:'descend',
  KeyE:'interact',KeyF:'special',KeyV:'vehicle',KeyK:'wardrobe',KeyI:'inventory',KeyJ:'journal',KeyM:'map',Escape:'pause',
};
const alias = a => KEY[a] || KEY['Key'+String(a).toUpperCase()] || a;
const oneShot = new Set(['jump','interact','special','vehicle','wardrobe','inventory','journal','map','pause']);
const inBounds = (x,z) => valid(x) && valid(z) && Math.abs(x)<M.maxX && z>M.minZ&&z<M.maxZ;

/** Event ownership stays local to the game canvas. Keyboard edges are consumed once; a
 * missed keyup, hidden tab or menu transition can never leave a movement input latched. */
function createInputs(element, rotate, zoom, jumpEdge) {
  const doc = element?.ownerDocument;
  const win = doc?.defaultView;
  const held = new Set(), edges = new Set(), pointers = new Map(), bindings = [];
  let customKeys={};
  const keyAction=code=>keyboardAction(KEY,customKeys,code);
  function setBindings(bindings){clear();customKeys=normalizeBindings(bindings);}
  let paused=false, locked=false, wasLocked=false, unlockRequested=false;
  let analogX=0, analogY=0, autoRun=false, resetStick=null, drag=null;
  const input={forward:0,right:0,sprint:false,jump:false,descend:false};
  const oldTouch = element?.style?.touchAction;
  if (element?.style) element.style.touchAction='none';
  function refresh() {
    input.forward=clamp(Number(held.has('forward'))-Number(held.has('backward'))+analogY,-1,1);
    input.right=clamp(Number(held.has('right'))-Number(held.has('left'))+analogX,-1,1);
    input.sprint=held.has('sprint')||autoRun;
    input.jump=held.has('jump');input.descend=held.has('descend');
  }
  function press(key) {
    const action=alias(key);
    if ((paused&&action!=='pause')||held.has(action)) return;
    if (oneShot.has(action)) edges.add(action);
    if (action==='jump') jumpEdge();
    held.add(action);
    if (!oneShot.has(action)||action==='jump') {
      // Preserve direct analog axis assignments while tapping jump.
      if (action==='jump') input.jump=true; else refresh();
    }
  }
  function release(key) {
    const action=alias(key);
    if (!held.delete(action)) return;
    if (action==='jump') input.jump=false;
    else if (!oneShot.has(action)) refresh();
  }
  const consume = a => edges.delete(alias(a));
  function clear() {
    held.clear();edges.clear();pointers.clear();drag=null;
    analogX=analogY=0;autoRun=false;resetStick?.();refresh();
  }
  function unlock() {
    if (doc?.pointerLockElement===element && element) {
      unlockRequested=true;
      doc.exitPointerLock?.();
    }
  }
  function setPaused(v) {
    const changed = paused!==!!v;
    paused=!!v;
    if (changed || paused) clear();
    if (paused) unlock();
  }
  function on(target,type,fn,opts,list=bindings) {
    if (!target?.addEventListener) return;
    target.addEventListener(type,fn,opts);
    list.push(()=>target.removeEventListener(type,fn,opts));
  }
  on(win,'keydown',e=>{
    if (e.isComposing||e.altKey||e.ctrlKey&&e.code!=='ControlLeft'||e.metaKey||e.defaultPrevented) return;
    const action=keyAction(e.code);
    if (!action || (paused && action!=='pause')) return;
    if (action!=='pause' && (e.target?.isContentEditable||
        e.target?.closest?.('input,textarea,select,[role="textbox"],[contenteditable="true"]')||
        (e.code==='Space' && e.target?.closest?.('button,a,[role="button"]')))) return;
    if (!paused) e.preventDefault();
    if (!e.repeat) press(action);
  });
  on(win,'keyup',e=>{const action=keyAction(e.code);if(action)release(action);});
  function lostFocus(){
    const notify=!paused;
    clear();unlock();
    if (notify) edges.add('pause');
  }
  on(win,'blur',lostFocus);
  on(doc,'visibilitychange',()=>{if(doc.hidden)lostFocus()});
  on(doc,'pointerlockchange',()=>{
    wasLocked=locked;
    locked=!!element && doc.pointerLockElement===element;
    if (locked && paused) { unlock();return; }
    if (wasLocked && !locked && !paused && !unlockRequested) lostFocus();
    unlockRequested=false;
    drag=null;
  });
  on(doc,'mousemove',e=>{if (locked&&!paused)rotate(e.movementX||0,e.movementY||0)});
  const capture=(el,id)=>{try {el.setPointerCapture?.(id)} catch { /* OS gesture */ }};
  on(element,'pointerdown',e=>{
    if (paused || locked || e.target!==element || (e.pointerType==='mouse' && e.button!==0 && e.button!==2)) return;
    if (e.pointerType==='mouse') {
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,lock:e.button===0};
      element.focus?.({preventScroll:true});
    } else pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    capture(element,e.pointerId);
  });
  on(element,'pointermove',e=>{
    if (paused||locked) return;
    if (drag?.id===e.pointerId) {
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);
      rotate(dx,dy);return;
    }
    const p=pointers.get(e.pointerId);
    if (!p) return;
    if(pointers.size===1) rotate((e.clientX-p.x)*1.6,(e.clientY-p.y)*1.6);
    if(pointers.size===2) {
      const q=Array.from(pointers.values()).find(a=>a!==p);
      const old=Math.hypot(p.x-q.x,p.y-q.y), now=Math.hypot(e.clientX-q.x,e.clientY-q.y);
      if (Math.min(old,now)>14) zoom(old/now);
    }
    p.x=e.clientX;p.y=e.clientY;
  });
  const pointerEnd=e=>{
    pointers.delete(e.pointerId);
    if(drag?.id!==e.pointerId)return;
    const request=!paused&&!locked&&e.type==='pointerup'&&drag.lock&&drag.moved<5;
    drag=null;
    if(request && element.requestPointerLock) {
      try { element.requestPointerLock()?.catch?.(()=>{}); } catch { /* drag still works */ }
    }
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(element,name,pointerEnd);
  on(element,'contextmenu',e=>{if(!paused)e.preventDefault()});
  on(element,'wheel',e=>{
    if (paused || e.ctrlKey || e.metaKey) return;
    e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.035:.0012),-.38,.38)));
  },{passive:false});

  let unbindTouch=()=>{};
  function bindTouch({stick,knob,...buttons}={}) {
    unbindTouch();
    const cleanups=[];let stickPointer=null;
    const bind=(el,type,fn)=>on(el,type,fn,{passive:false},cleanups);
    const prep=el=>{
      const old=el.style.touchAction;
      el.style.touchAction='none';
      cleanups.push(()=>{el.style.touchAction=old});
    };
    if(stick) {
      prep(stick);
      const offset=knob?.style.transform||'';
      const move=e=>{
        if(e.pointerId!==stickPointer || paused)return;
        e.preventDefault();
        const b=stick.getBoundingClientRect(),r=Math.max(16,Math.min(b.width,b.height)*.36);
        const dx=(e.clientX-b.left-b.width/2)/r,dy=(e.clientY-b.top-b.height/2)/r;
        const d=Math.hypot(dx,dy),weight=clamp((d-.11)/.89,0,1)/Math.max(d,.001);
        analogX=dx*weight;analogY=-dy*weight;autoRun=!buttons.sprint&&d>.94;
        if(knob)knob.style.transform='translate3d('+Math.round(analogX*r)+'px,'+Math.round(-analogY*r)+'px,0) '+offset;
        refresh();
      };
      resetStick=()=>{stickPointer=null;analogX=analogY=0;autoRun=false;if(knob)knob.style.transform=offset;refresh()};
      bind(stick,'pointerdown',e=>{
        if(stickPointer!==null||paused)return;
        stickPointer=e.pointerId;capture(stick,e.pointerId);move(e);
      });
      bind(stick,'pointermove',move);
      for(const type of ['pointerup','pointercancel','lostpointercapture'])bind(stick,type,e=>{if(stickPointer===e.pointerId)resetStick?.()});
    }
    for(const [action,button] of Object.entries(buttons)){
      if(!button?.addEventListener)continue;
      prep(button);let pointerId;
      bind(button,'pointerdown',e=>{
        if(paused)return;
        e.preventDefault();pointerId=e.pointerId;capture(button,e.pointerId);press(action);
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture'])bind(button,type,e=>{
        if(pointerId===e.pointerId){release(action);pointerId=undefined;}
      });
      bind(button,'click',e=>{ if(e.detail===0&&!paused){press(action);release(action);} });
    }
    let disposed=false;
    unbindTouch=()=>{if(disposed)return;disposed=true;clear();resetStick=null;cleanups.splice(0).forEach(f=>f());};
    return unbindTouch;
  }
  return {input,press,release,consume,clear,setPaused,bindTouch,unlock,setBindings,
    get locked(){return locked},get paused(){return paused},
    dispose(){setPaused(true);unbindTouch();bindings.splice(0).forEach(f=>f());if(element?.style)element.style.touchAction=oldTouch||'';}
  };
}

/** A continuous orbit boom swept through cylinders and facade boxes. Retract on the same frame
 * a wall gets in the way; ease slowly back out when it clears. */
function boomLimit(p,dir,length,colliders,height,padding,underwater=false) {
  const dx=dir.x,dz=dir.z,a=dx*dx+dz*dz;
  let limit=length;
  for(const o of colliders){
    if (o.active===false)continue;
    const ox=p.x-o.x,oz=p.z-o.z;
    if (Math.abs(ox)>limit+extentX(o)+padding || Math.abs(oz)>limit+extentZ(o)+padding || !a)continue;
    let enter=-Infinity,exit=Infinity;
    if (o.halfX&&o.halfZ){
      const rx=o.halfX+padding,rz=o.halfZ+padding;
      if(Math.abs(dx)<1e-7) { if(Math.abs(ox)>rx)continue; }
      else {
        const tx0=(-rx-ox)/dx,tx1=(rx-ox)/dx;
        enter=Math.min(tx0,tx1);exit=Math.max(tx0,tx1);
      }
      if(Math.abs(dz)<1e-7) { if(Math.abs(oz)>rz)continue; }
      else {
        const tz0=(-rz-oz)/dz,tz1=(rz-oz)/dz;
        enter=Math.max(enter,Math.min(tz0,tz1));exit=Math.min(exit,Math.max(tz0,tz1));
      }
      if(enter>exit)continue;
    }else{
      const r=radiusOf(o)+padding,b=ox*dx+oz*dz,disc=b*b-a*(ox*ox+oz*oz-r*r);
      if (disc<0)continue;
      const root=Math.sqrt(disc);
      enter=(-b-root)/a;exit=(-b+root)/a;
      if(enter<0&&b>=0)continue;
    }
    if (exit<0 || enter>limit)continue;
    const low=(o.y??height(o.x,o.z))-padding,high=low+(o.height??8)+padding*2;
    if (Math.abs(dir.y)<1e-6) {
      if(p.y<low || p.y>high)continue;
    } else {
      const k0=(low-p.y)/dir.y,k1=(high-p.y)/dir.y;
      enter=Math.max(enter,Math.min(k0,k1));exit=Math.min(exit,Math.max(k0,k1));
    }
    if(exit>=Math.max(0,enter))limit=Math.min(limit,Math.max(0,enter-.05));
  }
  const step = length>10?.61:.33;
  for(let t=step;t<limit+step;t+=step){
    const dist=Math.min(limit,t), ground=height(p.x+dx*dist,p.z+dz*dist);
    if(p.y+dir.y*dist < (underwater?ground:Math.max(0,ground))+padding) {limit=Math.max(.24,dist-step);break;}
  }
  return Math.max(.24,limit);
}

export function createController({camera,element,height=()=>0,solid=()=>false,
  obstacles=[],position=new Vector3(),yaw=Math.PI/2,water}={}){
  const waterline=(x,z)=>{const level=water?.(x,z);return valid(level)?level:M.waterline;};
  const pos=position.isVector3?position:new Vector3(position.x,position.y,position.z);
  const pivot=new Vector3(),dir=new Vector3(),safe=pos.clone(),velocity=new Vector3();
  const near=[];
  const state={mode:'foot',speed:0,verticalSpeed:0,airborne:false,swimming:false,
    climbing:false,canClimb:false,sprint:false,moving:false,landed:false,cameraDistance:5.1,diving:false,air:24,recoveringAir:false};
  let viewYaw=yaw,pitch=.22,dist=5.1,zoomBoat=1,boom=dist,orbitTimer=0,cut=true;
  let free=false,mode='foot',jumpTime=0,groundTime=0,climb=null,leapTime=0,supported=true;
  let hop=0,landGrace=0,mustRise=false,diveLock=false;
  const currentObstacles=()=> (typeof obstacles==='function'?obstacles():obstacles)??[];
  function rotate(dx,dy) {
    const rate=clamp(Number(controller.sensitivity)||1,.12,4)*.0032;
    viewYaw=wrap(viewYaw-dx*rate);
    pitch=clamp(pitch+dy*rate*.86*(controller.invertCamera?-1:1),free?-1.5:-.55,free?1.5:1.32);
    orbitTimer=2.15;
  }
  function zoom(factor) {
    if (mode==='boat') zoomBoat=clamp(zoomBoat*factor,.6,2.1);
    else dist=clamp(dist*factor,1.35,10.5);
  }
  const io=createInputs(element,rotate,zoom,()=>{jumpTime=.16});
  const input=io.input;
  function clear() {
    io.clear();jumpTime=0;hop=landGrace=0;velocity.x=velocity.z=0;
    state.moving=state.sprint=false;state.speed=0;
  }
  function setPaused(paused){
    if(paused||io.paused!==!!paused)clear();
    io.setPaused(paused);
  }
  function resetMotion() {
    clear();velocity.y=groundTime=leapTime=0;climb=null;cut=true;
    state.airborne=state.climbing=state.canClimb=state.landed=state.swimming=false;
    state.verticalSpeed=0;state.diving=false;state.recoveringAir=false;state.air=controller.maxAir;mustRise=diveLock=false;
  }
  function setPosition(x,z,y) {
    if(!inBounds(x,z))return false;
    let floor=height(x,z);
    if(!valid(floor)||floor< -512||floor>512)return false;
    let waterY=waterline(x,z);
    let feet=valid(y)?Math.max(y,floor,waterY):Math.max(floor,waterY);
    // When loading a save after an environment update, find a nearby clear footprint.
    if(mode==='foot'&&solid(x,z,M.radius,feet)) {
      let found=false;
      for(let d=.42;d<12&&!found;d+=.42) for(let j=0;j<20;j++){
        const angle=j*Math.PI/10,tx=x+Math.sin(angle)*d,tz=z+Math.cos(angle)*d;
        const h=height(tx,tz),waterTo=waterline(tx,tz);
        if(valid(h)&&!solid(tx,tz,M.radius,Math.max(h,waterTo))){
          x=tx;z=tz;feet=Math.max(h,waterTo);floor=h;waterY=waterTo;found=true;break;
        }
      }
      if(!found)return false;
    }
    resetMotion();pos.set(x,feet,z);
    supported=feet<=Math.max(waterY,floor)+.01;
    state.swimming=supported&&floor<waterY;
    state.airborne=!supported;
    if(mode==='foot'&&supported)safe.copy(pos);
    return true;
  }
  function recoverPosition(){
    if(mode!=='foot'||free||state.climbing||state.diving||state.swimming||controller.rideSpeed)return false;
    const validPose=inBounds(pos.x,pos.z)&&valid(pos.y);
    const floor=validPose?height(pos.x,pos.z):NaN;
    if(validPose&&valid(floor)&&pos.y>=floor-.45&&pos.y<520&&!solid(pos.x,pos.z,M.radius,pos.y))return false;
    return validPose&&valid(floor)&&setPosition(pos.x,pos.z)||setPosition(safe.x,safe.z,safe.y);
  }
  function snapCamera(y=controller.yaw,p=.22,d=dist) {
    viewYaw=wrap(y);pitch=clamp(p,-.55,1.32);dist=clamp(d,1.35,10.5);cut=true;orbitTimer=0;
    follow(0,currentObstacles());
  }
  function setFreeCamera(enabled) {
    if (free===!!enabled)return;
    free=!!enabled;clear();cut=true;
    if (!free)snapCamera(controller.yaw);
  }
  function follow(dt,colliders) {
    const boat=mode==='boat',passenger=mode==='passenger',length=clamp(controller.boatLength||6.4,3,28);
    if(boat||passenger){
      orbitTimer=Math.max(0,orbitTimer-dt);
      if(orbitTimer<=0)viewYaw=mixAngle(viewYaw,controller.yaw,cut?1:damping(4.5,dt));
    }
    const depth=state.swimming?clamp((-pos.y-1.10)/.88,0,1):0;
    const submerged=depth*depth*(3-2*depth);
    const elevation=boat?Math.max(1.3,length*.19):passenger?1.37:state.swimming?1.56-.84*submerged:1.17;
    const y=pos.y+elevation,desired=boat?Math.max(7.7,length*1.35)*zoomBoat:passenger?Math.max(3,dist):dist;
    const waterAngle=Math.min(pitch,Math.asin(clamp((-.23-y)/desired,-.25,.25)));
    const angle=boat?clamp(pitch+.13,-.34,1.35):pitch+(waterAngle-pitch)*submerged;
    pivot.x=pos.x;pivot.z=pos.z;
    pivot.y=cut?y:clamp(pivot.y+(y-pivot.y)*damping(13,dt),y-.52,y+.52);
    dir.set(-Math.sin(viewYaw)*Math.cos(angle),Math.sin(angle),-Math.cos(viewYaw)*Math.cos(angle));
    const maxLength=boomLimit(pivot,dir,desired,colliders,height,Math.max(.16,(camera.near||.1)*1.7),state.swimming);
    boom=cut||maxLength<boom?maxLength:boom+(maxLength-boom)*damping(7,dt);
    camera.position.copy(pivot).addScaledVector(dir,boom);
    camera.lookAt(pivot);state.cameraDistance=boom;cut=false;
  }
  function fly(dt){
    const speed=(input.sprint?48:13)*dt,vertical=Number(input.jump)-Number(input.descend);
    const sy=Math.sin(viewYaw),cy=Math.cos(viewYaw),cp=Math.cos(pitch);
    dir.set(sy*cp,-Math.sin(pitch),cy*cp);
    const v=camera.position;
    v.x=clamp(v.x+speed*(dir.x*input.forward-cy*input.right),-M.maxX,M.maxX);
    v.z=clamp(v.z+speed*(dir.z*input.forward+sy*input.right),M.minZ,M.maxZ);
    v.y=clamp(v.y+speed*(dir.y*input.forward+vertical),Math.max(height(v.x,v.z),0)+.24,220);
    camera.lookAt(pivot.copy(v).add(dir));
  }

  // Broad phase only once per render frame, then fixed-size sweeps no longer than 10 cm.
  function gather(colliders) {
    near.length=0;
    for(const o of colliders){
      if(o.active===false)continue;
      if(Math.abs(o.x-pos.x)<extentX(o)+3.6&&Math.abs(o.z-pos.z)<extentZ(o)+3.6)near.push(o);
    }
  }
  function surface(x,z,y) {
    let h=height(x,z);
    for(const c of near)if(valid(c.height)){
      const top=(c.y??height(c.x,c.z))+c.height;
      if(top<=y+.025 && top>h && overlaps(x,z,c))h=top;
    }
    return h;
  }
  function tryMove(x,z) {
    if(!inBounds(x,z))return false;
    const floor=surface(x,z,pos.y);
    if(!valid(floor)||floor< -512||floor>pos.y+M.step&&!(state.swimming&&floor<=M.dock))return false;
    if(solid(x,z,M.radius,Math.max(floor,pos.y)))return false;
    pos.x=x;pos.z=z;
    if(floor>pos.y)pos.y=floor;
    return true;
  }
  function move(dx,dz) {
    if(Math.abs(dx)+Math.abs(dz)<1e-8||tryMove(pos.x+dx,pos.z+dz))return;
    for(const c of near){
      if(!overlaps(pos.x+dx,pos.z+dz,c))continue;
      let ox=pos.x-c.x,oz=pos.z-c.z;
      if (c.halfX&&c.halfZ) {
        ox-=clamp(ox,-c.halfX,c.halfX);
        oz-=clamp(oz,-c.halfZ,c.halfZ);
      }
      const dot=(ox*dx+oz*dz)/Math.max(.00001,ox*ox+oz*oz);
      const tx=dx-dot*ox,tz=dz-dot*oz;
      if(dot<0) {
        // A central hit has no tangential velocity. Tiny floating-point residue
        // must not grow into a sideways drift after holding forward for seconds.
        if(Math.abs(tx)+Math.abs(tz)<1e-7)return;
        if(tryMove(pos.x+tx,pos.z+tz))return;
      }
    }
    if(Math.abs(dx)>1e-8)tryMove(pos.x+dx,pos.z);
    if(Math.abs(dz)>1e-8)tryMove(pos.x,pos.z+dz);
  }
  function treeInReach(){
    let best=null,margin=.63;
    for(const c of near)if(c.climbable&&c.height>1.3){
      const d=Math.hypot(c.x-pos.x,c.z-pos.z)-radiusOf(c)-M.radius;
      if(d<margin&&d>=-.05){margin=d;best=c}
    }
    return best;
  }
  function step(h) {
    const tree=treeInReach();
    state.canClimb=!!tree;
    const ride=controller.rideSpeed||0;
    const jumping=!ride&&jumpTime>0;
    jumpTime=Math.max(0,jumpTime-h);leapTime=Math.max(0,leapTime-h);
    const sy=Math.sin(viewYaw),cy=Math.cos(viewYaw);
    const forward=input.forward,right=input.right;
    const ax=sy*forward-cy*right,az=cy*forward+sy*right;
    if (climb&&jumping) {
      jumpTime=0;leapTime=.32;supported=false;groundTime=0;
      velocity.set(-Math.sin(controller.yaw)*4.2,M.jump*.87,-Math.cos(controller.yaw)*4.2);
      climb=null;
    } else if (jumping && tree && !climb && !ride && forward>.12 && !state.swimming &&
        (tree.x-pos.x)*ax+(tree.z-pos.z)*az>0) {
      const reach=radiusOf(tree)+M.radius+.015;
      const face=Math.atan2(tree.x-pos.x,tree.z-pos.z);
      if(tryMove(tree.x-Math.sin(face)*reach,tree.z-Math.cos(face)*reach)){
        climb=tree;controller.yaw=face;velocity.set(0,0,0);jumpTime=0;supported=false;
      }
    }
    if(climb) {
      if(climb.active===false){climb=null;}
      else {
        const floor=height(pos.x,pos.z),top=(climb.y??floor)+climb.height-.72;
        const prev=pos.y;
        pos.y=clamp(pos.y+forward*M.climb*h,floor,Math.max(floor,top));
        velocity.y=(pos.y-prev)/h;
        if(forward<0&&pos.y<=floor+.01){climb=null;supported=true;velocity.y=0;}
        state.climbing=!!climb;state.swimming=state.airborne=false;
        return;
      }
    }
    state.climbing=false;
    const floorBefore=height(pos.x,pos.z);
    const canDive=!ride&&state.swimming&&floorBefore< -1.55;
    const airMax=controller.maxAir;
    if(!input.descend&&state.air>airMax*.20)diveLock=false;
    if(canDive&&(state.diving||(input.descend&&!diveLock&&!input.jump))){
      const minDepth=Math.max(-8.40,floorBefore+.36);
      const vertical=mustRise?3.7:input.jump?2.9:input.descend?-2.25:0;
      velocity.y+=(vertical-velocity.y)*damping(13,h);
      const floated=clamp(pos.y+velocity.y*h,minDepth,M.waterline);
      if(!solid(pos.x,pos.z,M.radius,floated))pos.y=floated;
      // Automatic ascent cannot be disabled by holding the descent key.
      if(mustRise&&pos.y>=M.waterline-.03){mustRise=false;velocity.y=0;}
      state.diving=pos.y<M.waterline-.04||!diveLock&&input.descend&&!input.jump;
      state.recoveringAir=mustRise;
      state.swimming=supported=true;state.airborne=false;groundTime=jumpTime=hop=0;
      const scale=(input.sprint?3.35:2.55)/Math.max(1,Math.hypot(ax,az));
      const f=damping(9,h);
      velocity.x+=(ax*scale-velocity.x)*f;velocity.z+=(az*scale-velocity.z)*f;
      if(ax*ax+az*az>.002)controller.yaw=mixAngle(controller.yaw,Math.atan2(ax,az),damping(14,h));
      move(velocity.x*h,velocity.z*h);
      if(pos.y< -1.62){
       state.air=Math.max(0,Math.min(airMax,state.air-h));
       if(state.air<=0){mustRise=true;diveLock=true;}
      }else state.air=Math.min(airMax,state.air+h*6.5);
      return;
    }
    state.air=Math.min(airMax,state.air+h*6.5);
    state.diving=state.recoveringAir=mustRise=false;
    if (supported)groundTime=.11;
    else groundTime=Math.max(0,groundTime-h);
    if(supported)landGrace=Math.max(0,landGrace-h);
    const stride=Math.hypot(ax,az);
    if(ride||state.swimming||climb||stride<.16){hop=0;landGrace=0;}
    else if(supported&&landGrace===0&&jumpTime<=0)hop=Math.max(0,hop-h*5.2);
    if (jumping&&groundTime>0&&!state.swimming) {
      if(stride>.25&&forward>.1)hop=Math.min(.70,hop+.175);
      else hop=0;
      velocity.y=M.jump;groundTime=jumpTime=0;supported=false;
    }
    const base=state.swimming?(input.sprint?M.swimSprint:M.swim):(input.sprint?M.sprint:M.walk);
    const scale=ride&&!state.swimming?ride:base*(1+hop);
    const rate=scale/Math.max(1,Math.hypot(ax,az));
    const f=damping(leapTime>0?.5:state.swimming?8:ride?4.8:supported?21:6,h);
    velocity.x+=(ax*rate-velocity.x)*f;velocity.z+=(az*rate-velocity.z)*f;
    if(ax*ax+az*az>.002&&leapTime===0)controller.yaw=mixAngle(controller.yaw,Math.atan2(ax,az),damping(18,h));
    move(velocity.x*h,velocity.z*h);
    const ground=surface(pos.x,pos.z,pos.y);
    if (!valid(ground)||ground< -512)return;
    const waterY=waterline(pos.x,pos.z);
    const floor=Math.max(ground,waterY);
    const prevAir=state.airborne;
    if (supported&&pos.y-floor<=M.step) {pos.y=floor;velocity.y=0;}
    else {
      pos.y+=velocity.y*h-.5*M.gravity*h*h;velocity.y-=M.gravity*h;
      supported=pos.y<=floor && velocity.y<=0;
      if (supported){pos.y=floor;velocity.y=0;}
    }
    state.swimming=supported&&ground<waterY;
    state.airborne=!supported;
    if(prevAir&&supported&&!state.swimming){state.landed=true;landGrace=.22;}
    state.hopBoost=hop;
  }
  function update(seconds){
    if(io.paused || !valid(seconds))return state;
    const dt=clamp(seconds,0,M.maxFrame);
    state.landed=false;state.mode=mode;
    if(free){fly(dt);return state}
    const colliders=currentObstacles();
    if(mode==='foot'){
      if(!inBounds(pos.x,pos.z)||!valid(pos.y)||pos.y< -80||pos.y>520)setPosition(safe.x,safe.z,safe.y);
      gather(colliders);
      const x=pos.x,z=pos.z;
      const n=Math.ceil(dt/M.substep);
      for(let i=0;i<n;i++)step(dt/n);
      const speed=dt?Math.hypot(pos.x-x,pos.z-z)/dt:0;
      state.speed=state.climbing?Math.abs(velocity.y):speed;
      state.moving=state.speed>.075;state.sprint=input.sprint&&state.moving;
      state.verticalSpeed=velocity.y;
      if(supported&&!state.swimming&&inBounds(pos.x,pos.z)&&valid(pos.y)&&!solid(pos.x,pos.z,M.radius,pos.y))safe.copy(pos);
    }else{
      state.speed=state.verticalSpeed=0;state.sprint=state.moving=false;
    }
    follow(dt,colliders);
    return state;
  }
  const controller={
    position:pos,yaw,input,state,boatLength:6.4,sensitivity:1,invertCamera:false,rideSpeed:0,maxAir:24,
    update,clear,setPosition,recoverPosition,setPaused,snapCamera,setFreeCamera,rotate,zoom,
    press:io.press,release:io.release,consume:io.consume,bindTouch:io.bindTouch,
    dispose:io.dispose,unlock:io.unlock,setBindings:io.setBindings,
    get paused(){return io.paused},get locked(){return io.locked},
    get freeCamera(){return free},get cameraYaw(){return viewYaw},get cameraPitch(){return pitch},
    get distance(){return dist},set distance(v){if(valid(v))dist=clamp(v,1.35,10.5)},
    get mode(){return mode},
    set mode(v){
      if ((v!=='boat'&&v!=='foot'&&v!=='passenger')||mode===v)return;
      mode=v;state.mode=v;resetMotion();supported=true;
      viewYaw=controller.yaw;orbitTimer=0;
    }
  };
  setPosition(pos.x,pos.z,position.y);
  return controller;
}
