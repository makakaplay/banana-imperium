import * as T from 'three';
import {SITES, CROPS} from './tycoon-catalog.js';
import {siteFloor,face,width,depth,stations,siteGeometry,workOrder,shelfSpot} from './tycoon-fixtures.js';
import {atelier,goodsDisplay} from './tycoon-atelier.js';
import {resident} from './npc-models.js';
import {poseNames,residentMaterials,rig} from './npc-pose.js';

const defs=Object.values(SITES);
const clamp=n=>Math.max(0,Math.min(1,n));
const {sin,cos,hypot,PI}=Math;
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const overlaps=(b,p)=>Math.abs(p.x-b.x)<b.halfX+.34&&Math.abs(p.z-b.z)<b.halfZ+.34;
const keyOf=(site,org)=>site?[org.name,org.logo,org.color,site.name,site.level,site.layout,site.offer,JSON.stringify(site.equipment)].join('|'):'-';
const stockKey=site=>site?[JSON.stringify(site.stock),JSON.stringify(site.shelf),site.open,site.bookings?.length,
 (site.plots||[]).map(p=>p?.crop?p.crop+':'+Math.floor(4*p.elapsed/CROPS[p.crop].time)+':'+p.watered:p?.prepared?'ready':'-').join(',')].join('|'):'-';

function personnel(root,low){
 const batches=new Map(),tmp=new T.Object3D();
 let palette;
 function person(s,role,x,z,angle,t,walk=0,work=0,reach=0){
  let mesh=batches.get(role);
  if(!mesh){
   palette??=residentMaterials();
   const graph=rig(resident(role,!low),12);
   mesh=new T.InstancedMesh(graph,low?palette.street:palette.portrait,12);
   mesh.name='Дело · '+role;mesh.frustumCulled=false;mesh.receiveShadow=true;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.count=0;root.add(mesh);batches.set(role,mesh);
  }
  if(mesh.count>=12)return;
  const i=mesh.count++,sign=face(s),a=mesh.geometry.attributes;
  tmp.position.set(s.x+sign*x,siteFloor(s)+.019+.019*walk*Math.abs(sin(8*t)),s.z+sign*z);
  tmp.rotation.set(0,angle+(sign<0?PI:0),0);tmp.updateMatrix();
  mesh.setMatrixAt(i,tmp.matrix);
  a.npcPose.setXYZW(i,sin(t*8)*walk,cos(t*8)*walk,work*(.17+.1*sin(t*3)),0);
  a.npcLife.setXYZW(i,t,0,reach,work);
  a.npcFace.setXYZW(i,.22*sin(t*1.77),.047*cos(t*2.7),Math.max(0,1-Math.abs(t%3.1-.12)/.12),
   ['farmer','gatherer','skipper'].includes(role)?-1.6:1.55);
 }
 function workers(s,org,site,t){
  let count=0;
  for(const w of org.staff||[]){
   if(w.site!==s.id||!w.paid||count>=(low?2:4))continue;
   if(['sailor','driver'].includes(w.job)&&org.routes?.some(r=>r.phase!=='waiting'&&r.driver===w.id))continue;
   const now=t+w.id*3.1,phase=now*.67;
   if(w.job==='farmer'||w.job==='picker'){
    const side=w.job==='farmer'?-1:1,walk=Math.abs(cos(phase))>.37;
    person(s,w.job==='farmer'?'farmer':'gatherer',side*.95,1.42*sin(phase),walk?(cos(phase)<0?PI:0):side*PI/2,now,walk?.73:0,walk?0:1);
   }else if(w.job==='producer'){
    person(s,'potter',-1.46,-.75,PI,now,0,site.job?.remaining?1:.2);
   }else if(w.job==='seller'){
    const [x,z]=shelfSpot(site.layout);
    person(s,'severa',x-.275,z+.904,PI,now,0,site.open?.64:.13);
   }else if(w.job==='cashier'){
    person(s,'livia',2.46,-.714,0,now,0,site.customer ? .55 : .1);
   }else{
    const x=(count%2===0?-1:1)*(s.type==='port'?.59:1.38);
    person(s,s.region==='jungle'?'skipper':'dock',x,s.type==='port'?.49:1.98-(count>1?.75:0),x<0?-1.03:.78,now,0,.62);
   }
   count++;
  }
 }
 // The visitor's path has no independent timer or transaction. Its source is
 // the host's reservation and monotonic sales counter. Only the exit animation
 // is local, so reconnecting does not pay for an item a second time.
 function visitor(s,entry,site,t,dt){
  const guest=site.customer;
  let v=entry.visitor;
  if(guest){
   const key=site.visits+':'+guest.good;
   if(!v||v.key!==key){
    v=entry.visitor={key,n:site.visits||0,age:Math.max(0,20-guest.left),sold:site.salesCount||0};
   }
   v.age=Math.max(20-guest.left,v.age+dt);
  }else if(v){
   v.departure=(v.departure||0)+dt;
   if(v.departure>=2.4){entry.visitor=null;return;}
  }else return;
  const [a,b]=shelfSpot(site.layout),q=v.age;
  const showX=a+.53,showZ=b+1.16;
  let x,z,angle,walk,reach=0;
  if(v.departure){
   const k=clamp(v.departure/2.26);
   x=(v.x??1.86)*(1-k);z=(v.z??1.19)*(1-k)+k*3.94;
   angle=-.41;walk=.82;
   if((site.salesCount||0)>v.sold)reach=.49*(1-k);
  }else if(q<1.6){
   const k=clamp(q/1.6);
   x=.23+(showX-.23)*k;z=3.74+(showZ-3.74)*k;
   angle=Math.atan2(showX-.23,showZ-3.74);walk=.87;
  }else if(q<2.1){
   x=showX;z=showZ;angle=PI;walk=0;reach=1;
  }else if(q<3.92){
   const k=clamp((q-2.1)/1.82);
   x=showX+(1.92-showX)*k;z=showZ+(1.09-showZ)*k+.54*sin(PI*k);
   angle=Math.atan2(1.92-showX,1.09-showZ+1.69*cos(PI*k));walk=.92;
  }else{x=1.92;z=1.09;angle=PI-.36;walk=0;reach=.84;}
  if(!v.departure){v.x=x;v.z=z;}
  person(s,v.n%2?'citizen':'matron',x,z,angle,t+v.n,walk,0,reach);
 }
 function submit(){
  for(const mesh of batches.values()){
   mesh.visible=mesh.count>0;
   if(!mesh.visible)continue;
   mesh.instanceMatrix.needsUpdate=true;
   for(const name of poseNames)mesh.geometry.attributes[name].needsUpdate=true;
  }
 }
 function dispose(){
  for(const b of batches.values()){b.removeFromParent();b.geometry.dispose();b.dispose();}
  batches.clear();palette?.dispose();
 }
 return {start(){for(const b of batches.values())b.count=0;},workers,visitor,submit,dispose};
}

export function createTycoonWorld({scene,world,api,quality='medium'}){
 const root=new T.Group();root.name='Banana Tycoon · кварталы';scene.add(root);
 let low=quality==='low',range=low?55:82,people=personnel(root,low);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide});
 const live=new Map(),points=new Map();
 let lastGeo='',unblock=[],tick=0;
 const company=()=>api.state?.orgs?.[api.scope||'shared'];
 function setQuality(level){
  range=level==='low'?55:level==='medium'?82:level==='high'?103:126;
  const next=level==='low';
  if(next!==low){people.dispose();low=next;people=personnel(root,low);}
 }
 setQuality(quality);
 function destroy(entry){
  entry.root.removeFromParent();
  entry.root.traverse(o=>{
   if(!o.isMesh)return;
   o.geometry.dispose();
   if(o.material!==mat){o.material?.map?.dispose();o.material?.dispose();}
  });
 }
 function plan(org,p){
  // Collider records are tiny. Keeping them available outside the visual radius
  // also lets the host validate a distant guest in another region.
  const key=api.scope+':'+defs.map(s=>{
   const site=org?.sites?.[s.id];
   return site?(site.level*4+(site.layout||0)):0;
  }).join(',');
  if(key===lastGeo&&(!unblock.length||unblock.every(b=>overlaps(b,p))))return;
  lastGeo=key;
  const boxes=[],decks=[];unblock=[];
  for(const s of defs){
   const site=org?.sites?.[s.id],g=siteGeometry(s,site);
   points.set(s.id,stations(s,site));
   for(const b of g.boxes){
    // Changing a display plan must never pin an avatar inside the new shelf.
    if(overlaps(b,p))unblock.push(b);else boxes.push(b);
   }
   decks.push(...g.decks);
  }
  world.addTycoonGeometry(boxes,decks);
 }
 function frame(dt=0,t){
  tick+=dt;
  const p=api.position,org=company();
  if(!p||!org)return;
  plan(org,p);people.start();
  for(const s of defs){
   const d=distance(s,p);
   let v=live.get(s.id);
   if(d>range){
    if(v&&d>range+21){destroy(v);live.delete(s.id);}
    else if(v)v.root.visible=false;
    continue;
   }
   const site=org.sites[s.id],key=keyOf(site,org);
   if(!v||v.key!==key){
    if(v)destroy(v);
    v=atelier(s,site,org,mat);
    v.key=key;v.stamp='';root.add(v.root);live.set(s.id,v);
   }
   v.root.visible=true;
   if(v.roof){
    // Prefer a clear third-person interior over looking through an awning.
    const inside=Math.abs(p.x-s.x)<width(s)+.32&&Math.abs(p.z-s.z)<depth(s)+.36;
    const c=api.camera?.position;
    const insideBoom=c&&Math.abs(c.x-s.x)<width(s)+.81&&Math.abs(c.z-s.z)<depth(s)+.72;
    v.roof.visible=!(inside||insideBoom);
    // At the checkout a close camera can be just behind the fascia. Cut
    // both layers together, or the backing plank still obscures the till.
    const clear=inside&&c&&(c.z-s.z)*face(s)>depth(s)-.12;
    v.boardMesh.visible=!clear;
    if(v.fascia)v.fascia.visible=!clear;
   }
   if(!site||d>(low?27:38)){if(v.stock)v.stock.visible=false;continue;}
   if(v.site!==site||v.revision!==api.revision||v.nextCheck<=tick||!v.nextCheck){
    const stamp=stockKey(site);
    if(v.stamp!==stamp){
     if(v.stock){v.stock.removeFromParent();v.stock.geometry.dispose();}
     v.stock=goodsDisplay(s,site,mat,v.c);
     if(v.stock)v.root.add(v.stock);
     v.stamp=stamp;
    }
    v.revision=api.revision;v.site=site;v.nextCheck=tick+.35;
    if(v.jobRemaining!==site.job?.remaining){
     v.jobRemaining=site.job?.remaining;v.jobTime=tick;
    }
   }
   if(v.stock)v.stock.visible=true;
   if(site.job){
    const remaining=Math.max(0,site.job.remaining-Math.min(.999,tick-v.jobTime));
    v.animate({job:{remaining,duration:site.job.duration}});
   }else v.animate(site);
   if(d<(low?18:28)){
    people.workers(s,org,site,tick);
    if(s.type==='shop')people.visitor(s,v,site,tick,dt);
   }
  }
  people.submit();
 }
 function nearest(pos){
  const org=company();if(!pos||!org)return null;
  plan(org,pos);
  let min=Infinity,point;
  for(const s of defs){
   if(distance(s,pos)>8||Math.abs(pos.x-s.x)>width(s)+.32||(pos.z-s.z)*face(s)<-depth(s)-.14)continue;
   for(const a of points.get(s.id)){
    const d=distance(a,pos);
    if(d<=a.radius&&d<min){point=a;min=d;}
   }
  }
  if(!point)return null;
  const order=workOrder(SITES[point.site],org.sites[point.site],api,point,org);
  return {...point,distance:min,label:order.label};
 }
 function interact(hit){
  // Re-resolve from current stock and pose, never trust a stale HUD label.
  const point=nearest(api.position);
  if(!point||hit?.id!==point.id)return;
  const org=company(),id=point.site;
  const order=workOrder(SITES[id],org.sites[id],api,point,org);
  if(!order.op){api.open(order.tab,id);return;}
  const result=api.run(order.op,[api.scope||'shared',...order.args]);
  if(result?.ok||result?.queued)api.cue?.('click');
  return result;
 }
 function dispose(){
  root.removeFromParent();people.dispose();
  for(const v of live.values())destroy(v);
  live.clear();points.clear();mat.dispose();world.addTycoonGeometry([],[]);
 }
 return {frame,nearest,interact,dispose,setQuality};
}
