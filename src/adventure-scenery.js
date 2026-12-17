import * as T from 'three';
import {Model,prng} from './marine/kit.js';
import {ISLANDS,CAVERNS,RESERVATIONS} from './adventure-world.js';
import {sculptDiscovery} from './adventure-sculpt.js';
import {reefFinish} from './marine/reef-garden.js';
export function buildDiscovery(ctx,p){
 const group=new T.Group();
 group.name='Island Adventures · '+(p.name||p.id);
 const low=ctx.quality==='low',rng=prng(p.seed||123);
 const m=new Model(3500), glow=new Model(150), detail=new Model(600);
 const under=new Model(1200), agents=[],gates=[],figures=[],kelp=[];
 const point=(x,z,dy=0)=>[x,ctx.height(x,z)+dy,z];
 const coll=(x,z,r,h,climbable=false)=>ctx.collider(x,z,r,{height:h,climbable});
 function slab(x,z,w,d,y,h){
  return ctx.collider(x,z,Math.hypot(w,d)*.5,{y,height:h,halfX:w*.5,halfZ:d*.5});
 }
 function gate(key,mesh,c){
  gates.push({key,mesh,c});group.add(mesh);
 }
 function animate(mesh,fn,range=96){group.add(mesh);agents.push({mesh,fn,range});}
 function figure(mesh,near,far){
  group.add(mesh);figures.push({mesh,near,far});
 }
 sculptDiscovery({ctx,p,group,m,detail,glow,under,low,rng,point,coll,slab,gate,animate,figure,
  blocked:(x,z,d)=>RESERVATIONS[p.id]?.some(([tx,tz])=>(tx-x)**2+(tz-z)**2<d*d),
  kelp,diveSpots:RESERVATIONS[p.id]||[],cave:CAVERNS.find(c=>c.id===p.id)});
 function add(model,name,material=null,shadow=true){
  if(!model.used)return null;
  const mesh=model.mesh(name,material);mesh.castShadow=shadow;
  group.add(mesh);return mesh;
 }
 add(m,'Путевые ориентиры · '+p.id);
 const small=add(detail,'Малая пластика · '+p.id,null,false);
 const lights=add(glow,'Огни архипелага · '+p.id,glow.used?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):null,false);
 const reefMat=under.used?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):null;
 const reef=add(under,'Живой риф · '+p.id,reefMat,false);
 const animateReef=reef&&reefFinish(reef,kelp,low);
 const at=p.x!==undefined?p:CAVERNS.find(c=>c.id===p.id);
 function setDiscovery(s){
  const found=s?.found??{}, puzzles=s?.puzzles??{};
  for(const {key,mesh,c} of gates){
   const open=key==='seal'?puzzles.gate:key==='relic'?puzzles.echo&&found.seal:
    key==='gem'?puzzles.dusk:key==='cache'?found.wreck&&puzzles.chart:puzzles.ore;
   c.gateOpen=!!(open||found[key]);c.active=!c.gateOpen;
   if(mesh.userData.primed!==true){mesh.position.y=c.gateOpen?3.9:0;mesh.userData.primed=true;}
  }
 }
 function update(dt,time,x,z,wind=.25,level=1,texture=1){
  const d=Math.hypot(x-at.x,z-at.z);
  if(small)small.visible=d<(p.rx||0)+16+29*level;
  if(reef){
   reef.visible=d<p.rx+34;
   if(reef.visible)animateReef(time,texture);
  }
  if(lights)lights.visible=d<126;
  for(const f of figures)f.mesh.visible=d>=f.near&&d<f.far;
  for(const {mesh,fn,range} of agents){
   mesh.visible=d<range;
   if(mesh.visible)fn(mesh,time,wind,x,z,dt);
  }
  for(const {mesh,c} of gates){
   const target=c.gateOpen?3.9:0;
   mesh.position.y+=(target-mesh.position.y)*(1-Math.exp(-7*Math.max(.001,dt)));
   mesh.visible=mesh.position.y<3.86;
  }
 }
 return {group,update,setDiscovery};
}
