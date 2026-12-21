import {t} from './i18n.js';
import {raisedLoggia,loggiaSteps,loggiaLanding} from './sweet-assets/roman-estates.js';
import * as T from 'three';
import {PLOTS,localPoint,pointAt} from './sweet-build.js';
import {disposeRenderResources} from './render-resources.js';
import {CATALOG,detachSweetAssets,makeSweetCourt,makeSweetKit,makeSweetObject,makeSweetPlant} from './sweet-assets.js';
import {growth,gardenSlots,PETS,petStatus} from './sweet-life.js';

export const extent=p=>typeof p?.size==='number'?{width:p.size,depth:p.size}:{width:p?.width??p?.size?.width??16,depth:p?.depth??p?.size?.depth??16};
const darkWood=new T.MeshStandardMaterial({color:'#563b24',roughness:.99});
const trim=new T.MeshStandardMaterial({color:'#b88d55',roughness:.88});
const skirtGeo=new T.BoxGeometry(1,1,1);
const noSolid=new Set(['rMosaic','rStar','rRug','rug','carpet','rugRound','rugRoman','roof','foundation','floor','terrace','stairs','light','lantern','door','picture','painting','cushion','pillow','flower','flowers','sconce','plot']);
function tile(parent,x,y,z,w,h,d,mat){
 const m=new T.Mesh(skirtGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;parent.add(m);return m;
}
function marker(spec,owned){
 const root=new T.Group();
 for(const x of [-.62,.62])tile(root,x,.78,0,.10,1.56,.10,darkWood);
 tile(root,0,1.34,.0,1.65,.60,.1,trim);
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=512;c.height=192;
  const ctx=c.getContext('2d');ctx.fillStyle=owned?'#22433d':'#3b2b1d';ctx.fillRect(0,0,512,192);
  ctx.strokeStyle='#d2aa70';ctx.lineWidth=4;ctx.strokeRect(12,12,488,168);
  ctx.strokeStyle='#aa7545';ctx.lineWidth=2;ctx.strokeRect(18,18,476,156);
  for(const x of [51,461]){
   ctx.fillStyle='#ddad65';ctx.beginPath();
   ctx.moveTo(x,49);ctx.lineTo(x+10,65);ctx.lineTo(x,81);ctx.lineTo(x-10,65);ctx.fill();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffedd0';ctx.font='600 40px Georgia';ctx.fillText(t(owned?'НАШ ДОМ':'УЧАСТОК'),256,66);
  ctx.fillStyle='#e7c786';ctx.font='700 25px system-ui';ctx.fillText(spec.name.slice(0,28),256,127,461);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(1.59,.55),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
  m.position.set(0,1.34,.055);root.add(m);root.userData.free=()=>{m.geometry.dispose();m.material.dispose();texture.dispose();};
 }
 return root;
}
const heights={rBed:.73,rChair:.48,rBench:.48,rRecline:.48,rCouch:.48,bed:.73,canopy:.73,armchair:.48,chair:.48,ottoman:.45,swing:.49,hammock:.64,bench:.48,loveseat:.48};
export function createSweetScene({scene,world,quality}){
 const entry=new Map(),root=new T.Group(),light=new T.PointLight(0xffba70,0,12,1.7);
 root.name='Sweet Home';root.add(light);scene.add(root);
 let lastState=null,interactions=[];
 for(const p of PLOTS){
  const {width,depth}=extent(p),coords=[0,-1,1].flatMap(a=>[0,-1,1].map(b=>[a,b]));
  const ys=coords.map(([a,b])=>world.height(p.x+a*width*.5,p.z+b*depth*.5));
  const y=Math.max(...ys)+.08,group=new T.Group(),building=new T.Group(),objects=new T.Group(),garden=new T.Group();
  group.position.set(p.x,y,p.z);group.add(building,objects,garden);
  const flag=marker(p,false);flag.position.set(0,0,depth/2+.5);group.add(flag);
  root.add(group);group.visible=false;
  entry.set(p.id,{p,group,building,objects,garden,flag,kit:null,visuals:new Map(),signature:'',floor:y,base:Math.min(...ys),width,depth,roof:null,pets:new Map(),cropMeshes:new Map()});
 }
 const coord=(plotId,x=0,z=0)=>{const e=entry.get(plotId);return e?{x:e.p.x+x,y:e.floor,z:e.p.z+z}:null;};
 function sync(state){
  if(state?.owned===lastState)return;lastState=state?.owned;
  const boxes=[],decks=[],hit=[];
  function wall(e,x,z,hx,hz,height=2.9,y=e.floor){
   if(hx>0&&hz>0)boxes.push({x:e.p.x+x,z:e.p.z+z,y,height,halfX:hx,halfZ:hz,r:Math.max(hx,hz)});
  }
  for(const [id,e] of entry){
   const plot=state?.owned?.[id],key=plot?JSON.stringify([plot.kit,plot.estate,plot.kitX,plot.kitZ,plot.kitRot,plot.floor,plot.wall,plot.roof,plot.floorMat,plot.wallMat,plot.roofMat]):'';
   const lower=world.height(e.p.x,e.p.z+e.depth/2+1.15),rise=e.floor-lower;
   const steps=rise>.2?Math.min(16,Math.ceil(rise/.27)):0;
   if(key!==e.signature){
    e.building.clear();e.kit=null;e.roof=null;e.signature=key;
    e.flag.userData.free?.();e.flag.removeFromParent();e.flag=marker(e.p,Boolean(plot));e.flag.position.set(plot?-.31*e.width:0,0,e.depth/2+.45);e.group.add(e.flag);
    if(plot){
     const down=Math.max(.31,e.floor-e.base+.16);
     tile(e.building,0,-down*.5-.014,0,e.width,down,e.depth,darkWood);
     e.building.add(makeSweetCourt(e.width,e.depth,e.p.city||(e.p.id==='rome'?'rome':null)));
     for(let i=0;i<steps;i++){
      const h=Math.max(.04,rise*(1-i/steps));
      tile(e.building,0,-rise+h/2,e.depth/2+(i+.5)*.37,2.4,h,.39,darkWood);
     }
     if(plot.kit){
      e.kit=makeSweetKit(plot.kit,plot);
      e.kit.position.set(plot.kitX||0,0,plot.kitZ||0);e.kit.rotation.y=(plot.kitRot||0)*Math.PI/2;
      if(e.kit){e.building.add(e.kit);e.roof=e.kit.getObjectByName('roof');}
     }
    }
   }
   if(!plot){for(const v of e.visuals.values())v.mesh.removeFromParent();e.visuals.clear();continue;}
   decks.push({x:e.p.x,z:e.p.z,y:e.floor,rx:e.width/2,rz:e.depth/2});
   for(let i=0;i<steps;i++)decks.push({x:e.p.x,z:e.p.z+e.depth/2+(i+.5)*.37,y:e.floor-rise*i/steps,rx:1.2,rz:.205});
   if(plot.kit){
    if(raisedLoggia(plot.estate)){
     for(const a of [...loggiaSteps,loggiaLanding])decks.push({x:e.p.x+a.x,z:e.p.z+a.z,y:e.floor+a.y,rx:a.w/2,rz:a.d/2});
     wall(e,-6.105,-1.89,.054,4.44,4.1);wall(e,4.264,-4.859,.066,1.411,4.3);
     wall(e,-.91,-6.186,5.29,.061,4.31);wall(e,0,-3.521,4.2,.059,4.3);
     wall(e,1.72,-5.75,1.06,.312,.42,e.floor+3.14);
     hit.push({kind:'bench',interaction:'sit',id:id+'/loggia',x:e.p.x+1.72,z:e.p.z-5.73,y:e.floor+3.62,yaw:0});
    }
    const rotated=(x,z,hx,hz)=>{
     const q=pointAt(plot,x,z),odd=plot.kitRot%2;
     wall(e,q.x,q.z,odd?hz:hx,odd?hx:hz);
    };
    rotated(-4,0,.13,3);rotated(4,0,.13,3);rotated(0,-3,4,.13);
    rotated(-2.61,3,1.39,.13);rotated(2.61,3,1.39,.13);
   }
   const keep=new Set();
   for(const obj of plot.objects??[]){
    const def=CATALOG[obj.kind];if(!def)continue;
    keep.add(obj.id);
    let visual=e.visuals.get(obj.id);
    const style=obj.kind+':'+obj.color+':'+(obj.material||'');
    if(visual?.style!==style){
     visual?.mesh.removeFromParent();const mesh=makeSweetObject(obj.kind,obj.color,obj.material);
     if(!mesh)continue;
     visual={style,mesh};e.visuals.set(obj.id,visual);e.objects.add(mesh);
    }
    visual.mesh.position.set(obj.x,0,obj.z);visual.mesh.rotation.y=obj.rot*Math.PI/2;
    const odd=obj.rot%2===1,ax=(odd?def.depth:def.width)/2,az=(odd?def.width:def.depth)/2;
    if(obj.kind==='stairs'){
     const angle=obj.rot*Math.PI/2;
     for(let step=0;step<5;step++){
      const dz=.8-step*.4;
      decks.push({x:e.p.x+obj.x+Math.sin(angle)*dz,z:e.p.z+obj.z+Math.cos(angle)*dz,y:e.floor+(step+1)*.10,rx:odd?.21:ax,rz:odd?az:.21});
     }
    }else if(obj.kind==='foundation'||obj.kind==='terrace'||obj.kind==='floor'){
     decks.push({x:e.p.x+obj.x,z:e.p.z+obj.z,y:e.floor+.03,rx:ax,rz:az});
    }else if(obj.kind==='tfRunner'){}
    else if(obj.kind==='tfArch'){
     for(const side of [-1,1])wall(e,obj.x+(odd?0:1.14)*side,obj.z+(odd?1.14:0)*side,odd?.29:.23,odd?.23:.29,2.5);
    }else if(!noSolid.has(obj.kind)&&def.category!=='decor'&&def.category!=='lighting'){
     wall(e,obj.x,obj.z,Math.max(.09,ax-.03),Math.max(.09,az-.03),['wall','fence','window','rColumn','rScreen','rScroll','rCurtain','rCypress','rVine'].includes(obj.kind)?2.4:obj.kind==='hammock'?1.0:.63);
    }
    if(def.affordance||['bed','loveseat','bench','hammock','stove','plot','greenhouse','dining','picnic'].includes(obj.kind))
     hit.push({kind:obj.kind,interaction:def.affordance,id:id+'/'+obj.id,x:e.p.x+obj.x,z:e.p.z+obj.z,y:e.floor+(heights[obj.kind]??0),yaw:obj.rot*Math.PI/2});
   }
   for(const [k,v] of e.visuals)if(!keep.has(k)){v.mesh.removeFromParent();e.visuals.delete(k);}
  }
  interactions=hit;world.setSweetGeometry?.(boxes,decks);
 }
 function nearest(pos,kind=null,d=3,id=null,accept=()=>true){
  let best=null,dd=d*d;
  for(const a of interactions){
   if(!accept(a)||id&&a.id!==id||kind&&a.kind!==kind&&a.interaction!==kind)continue;
   const near=(a.x-pos.x)**2+(a.z-pos.z)**2;
   if(near<dd&&Math.abs(a.y-pos.y)<3){best=a;dd=near;}
  }
  return best;
 }
 function homeAt(pos,d=0){
  let best=null,dist=Infinity;
  for(const e of entry.values()){
   const x=Math.abs(pos.x-e.p.x),z=Math.abs(pos.z-e.p.z);
   if(x<=e.width/2+d&&z<=e.depth/2+d&&x*x+z*z<dist){best=e.p;dist=x*x+z*z;}
  }
  return best;
 }
 function sheltered(pos){
  if(!pos||!lastState)return false;
  const home=homeAt(pos),plot=lastState[home?.id],e=entry.get(home?.id);
  if(!plot||pos.y>e.floor+2.99||pos.y<e.floor-.15)return false;
  const x=pos.x-home.x,z=pos.z-home.z,p=localPoint(plot,x,z);
  if(plot.kit&&Math.abs(p.x)<4&&Math.abs(p.z)<3)return true;
  return plot.objects?.some(o=>o.kind==='roof'&&Math.abs(o.x-x)<CATALOG.roof.width/2&&Math.abs(o.z-z)<CATALOG.roof.depth/2)??false;
 }
 function updatePets(e,life,id,time,d){
  for(const [kind,v] of e.pets){
   const keep=life?.pets?.[kind]?.plot===id;
   v.mesh.visible=!!keep&&!life.pets[kind].walker;
   v.nest.visible=!!keep&&d<27;v.ball.visible=false;
  }
  if(d>37)return;
  const kinds=Object.keys(PETS);
  for(const [kind,pet] of Object.entries(life?.pets??{})){
   if(!pet||pet.plot!==id||!Object.hasOwn(PETS,kind))continue;
   const i=kinds.indexOf(kind),angle=i*2.39;
   let v=e.pets.get(kind);
   if(!v){
    const mesh=makeSweetObject(kind),nest=makeSweetObject('pet-nest'),ball=makeSweetObject('pet-ball',['gold','red','jade','pink','ocean','brown','sand'][i]);
    v={mesh,nest,ball};e.pets.set(kind,v);e.objects.add(mesh,nest,ball);
   }
   const {mesh,nest,ball}=v;
   const ready=(x,z)=>!world.solid?.(x+e.p.x,z+e.p.z,.33,e.floor);
   if(v.layout!==lastState){
    v.layout=lastState;
    for(let n=0;n<16;n++){
     const a=angle+n*.34,x=(e.width/2-1.42)*Math.sin(a),z=(e.depth/2-1.32)*Math.cos(a);
     if(!ready(x,z)&&n<15)continue;
     nest.position.set(x,0,z);nest.rotation.y=a+Math.PI;break;
    }
   }
   nest.visible=d<27;mesh.visible=!pet.walker;ball.visible=!pet.walker&&d<21;
   if(pet.walker)continue;
   const status=petStatus(pet,time),slow=kind==='turtle',fly=kind==='parrot';
   const phase=time*(slow?.28:status.playing?2.16:.76)+angle;
   const radius=status.rest?0:status.playing?.84:.68;
   let x=nest.position.x+Math.sin(phase)*radius,z=nest.position.z+Math.cos(phase)*radius;
   if(!ready(x,z)){x=nest.position.x;z=nest.position.z;}
   const rise=status.rest?.106:fly?1.13+.16*Math.sin(phase*3):status.playing?.17*Math.abs(Math.sin(phase*3)):0;
   mesh.position.set(x,rise,z);mesh.scale.y=status.rest?.72+Math.sin(time*1.8)*.026:1;
   mesh.rotation.y=status.rest?nest.rotation.y:phase+Math.PI*.5;mesh.rotation.z=fly?Math.sin(phase*2)*.14:0;
   ball.position.set(nest.position.x+(status.playing?.76*Math.sin(phase+.73):.56),status.playing?.23*Math.abs(Math.sin(phase*2)):0,
     nest.position.z+(status.playing?.76*Math.cos(phase+.73):.27));
   ball.rotation.z=status.playing?phase*3:0;
  }
 }
 function frame(pos,camera,state,life,time){
  sync(state);
  let nearestLit=null,near=12;
  for(const [id,e] of entry){
   const d=Math.hypot(pos.x-e.p.x,pos.z-e.p.z);
   e.group.visible=d<(quality==='low'?91:145);
   if(!e.group.visible)continue;
   const own=state?.owned?.[id],local=localPoint(own||{},pos.x-e.p.x,pos.z-e.p.z);
   const inside=Math.abs(local.x)<3.9&&Math.abs(local.z)<2.9;
   if(e.roof)e.roof.visible=!inside;
   if(inside&&d<near&&e.kit){nearestLit=e;near=d;}
   if(state?.owned?.[id]&&d<40){
    const beds=life?.beds?.[id]??[];
    const slots=gardenSlots(state.owned[id]);
    for(let i=slots.length;i<6;i++){e.cropMeshes.get(i)?.mesh?.removeFromParent();e.cropMeshes.delete(i);}
    for(let i=0;i<Math.min(6,slots.length);i++){
     const stem=beds[i],g=stem?growth(stem,time):0;
     const slot=slots[i],obj=slot.object,a=obj.rot*Math.PI/2,dx=slot.x??0,dz=slot.z??0;
     const bucket=Math.min(5,Math.floor(g*5)),stamp=`${stem?.crop??'.'}:${bucket}:${!!stem?.water}:${obj.id}:${obj.x}:${obj.z}:${obj.rot}`;
     const old=e.cropMeshes.get(i);
     if(old?.stamp!==stamp){
      old?.mesh?.removeFromParent();
      const mesh=makeSweetPlant(stem?.crop??null,bucket===5?1:bucket/5,!!stem?.water);
      if(mesh){mesh.position.set(obj.x+Math.cos(a)*dx+Math.sin(a)*dz,.145,obj.z-Math.sin(a)*dx+Math.cos(a)*dz);mesh.scale.setScalar(slot.scale??1);e.garden.add(mesh);}
      e.cropMeshes.set(i,{stamp,mesh});
     }
    }
   }
   updatePets(e,life,id,time,d);
  }
  light.intensity=nearestLit&&quality!=='low'?9:0;
  if(nearestLit)light.position.set(nearestLit.p.x-.9,nearestLit.floor+2.35,nearestLit.p.z);
 }
 let disposed=false;
 function dispose(){
  if(disposed)return;
  disposed=true;
  root.removeFromParent();
  disposeRenderResources(detachSweetAssets(root),scene);
  entry.clear();interactions=[];lastState=null;
  world.setSweetGeometry?.([],[]);
 }
 return {coord,homeAt,sheltered,nearest,frame,dispose};
}
