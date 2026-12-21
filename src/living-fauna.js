import {t,tr} from './i18n.js';
import * as T from 'three';
import {HABITATS,WILDLIFE,actionsFor,wildlifeAt} from './living-fauna-data.js';
import {geometryFor,faunaMaterial} from './living-fauna-models.js';
import {makeSweetObject} from './sweet-assets.js';
import {PETS} from './sweet-life.js';

const {sin,cos,hypot,min,max,abs,PI}=Math;
const unit=(v,f=1)=>Number.isFinite(v)?min(1,max(0,v)):f;
const chorus=new Set(['macaque','parrot','gull','pigeon','toucan','quetzal','flamingo','frog','dolphin','whale']);
const sizes={whale:3.72,dolphin:1.04,capybara:1.01,seaTurtle:1.17,shoal:1.1,toucan:1.14,quetzal:1.21,
 parrot:1.36,iguana:1.48,sloth:1.05,frog:1.21,tapir:1.24,crab:1.14,dragonfly:1.22,butterfly:1.44};
const colorVariants=[0xffffff,0xeddece,0xdbc0ad,0xffdbbb,0xbfb8ae,0xe7fbff];
const tiers={low:[28,10,.37],medium:[42,15,.57],high:[54,18,.84],ultra:[67,22,1]};
const rows=Object.values(HABITATS),capacity={perch:rows.filter(h=>h.perch&&h.id!=='strait').length};
for(const h of rows)capacity[h.species]=(capacity[h.species]??0)+h.count;
export function createLivingFauna({scene,world,api,quality='medium'}){
 const root=new T.Group();root.name='Живая природа · маршруты';scene.add(root);
 const batches=new Map(),companions=new Map(),material=faunaMaterial();
 const dummy=new T.Object3D(),color=new T.Color(),right=new T.Vector3(),hits=[];
 const tracks=rows.map(h=>({h,at:-Infinity,poses:[],lastCount:0,station:null}));
 let range,detail,amount,birds,elapsed=0,nextSound=2,paused=false,disposed=false;
 function setQuality(level,density=1,options={}){
  const [radius,d,factor]=tiers[level]??tiers.medium;
  range=radius*(.54+.46*unit(options.range));detail=d;
  amount=factor*unit(density);birds=factor*unit(options.birdDensity);
  for(const item of tracks)item.at=-Infinity;
 }
 setQuality(quality);
 function bucket(id,near){
  const key=id+Number(near);let b=batches.get(key);
  if(!b){
   const cap=capacity[id];
   const mesh=new T.InstancedMesh(geometryFor(id,near,cap),material,cap);
   mesh.name=(WILDLIFE[id]?.name??'Насест')+(near?' · вблизи':' · вдали');
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;
   mesh.castShadow=false;mesh.receiveShadow=near;
   b={mesh,seen:elapsed};root.add(mesh);batches.set(key,b);
  }
  b.seen=elapsed;
  return b.mesh;
 }
 function submit(id,p,near,m=0){
  const mesh=bucket(id,near),i=mesh.count++,pose=mesh.geometry.attributes.npcPose;
  const scale=(sizes[id]??1)*(m?.69+.18*sin(p.phase*2.6)**2:1);
  const perch=id==='perch',g=WILDLIFE[id]?.group;
  let x=p.x,y=p.y,z=p.z;
  const speed=g==='bird'?8.1:g==='insect'?15.4:id==='whale'?1.3:id==='sloth'?.56:g==='marine'?3.2:5.7;
  const beat=elapsed*speed+(p.phase||0),asleep=p.activity==='sleep'||p.activity==='shelter';
  const gait=asleep?.04:p.gait??0;
  if(g==='animal'&&!asleep&&p.activity!=='branch')y+=.016*abs(sin(beat))*gait;
  if(id==='sloth')y-=.061;
  dummy.position.set(x,y,z);
  dummy.rotation.set(-(p.tilt||0),p.yaw||0,g==='bird'?.083*sin(beat*.27)*p.flight:0,'YXZ');
  dummy.scale.set(scale,perch?p.perch:asleep?scale*.81:scale,scale);
  if(id==='jellyfish')dummy.scale.y*=1+.152*sin(beat);
  if(id==='sloth')dummy.rotation.z=(p.tilt??0)*.71;
  dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  mesh.setColorAt(i,color.setHex(colorVariants[m%colorVariants.length]));
  const gesture=id==='flamingo'?4:p.activity==='fruit'?1:p.activity==='ask'?2:p.activity==='wave'?3:0;
  pose.setXYZW(i,beat,gait,p.flight??0,gesture);
 }
 function reset(){
  for(const {mesh} of batches.values()){mesh.count=0;mesh.visible=false;}
  for(const e of companions.values())e.mesh.visible=false;
  hits.length=0;
 }
 function release(b){
  b.mesh.removeFromParent();b.mesh.geometry.dispose();b.mesh.dispose();
 }
 function finish(){
  for(const [key,b] of batches){
   const m=b.mesh;
   if(!m.count){
    if(elapsed-b.seen>18){release(b);batches.delete(key);}
    continue;
   }
   m.visible=true;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
   m.geometry.attributes.npcPose.needsUpdate=true;
   // InstancedMesh caches bounds; translated animals must not disappear after
   // swimming or flying beyond that first bounding sphere.
   m.computeBoundingSphere();m.boundingSphere.radius+=.42;
  }
 }
 function updatePets(dt,view){
  for(const [kind,pet] of Object.entries(view.pets??{})){
   if(!pet?.walker||!Object.hasOwn(PETS,kind))continue;
   const leader=pet.walker===(view.role==='guest'?'guest':'host')?(view.actor??view.position):view.peer;
   if(!leader||!Number.isFinite(leader.x)||!Number.isFinite(leader.z)||hypot(leader.x-view.position.x,leader.z-view.position.z)>range)continue;
   let e=companions.get(kind);
   if(!e){const mesh=makeSweetObject(kind);mesh.name='На прогулке · '+kind;root.add(mesh);e={mesh,x:leader.x,z:leader.z,heading:0,age:0};companions.set(kind,e);}
   const {mesh}=e;
   const yaw=Number.isFinite(leader.yaw)?leader.yaw:(view.state?.yaw??0),sign=pet.walker==='guest'?-1:1;
   let x,z,ground;
   for(let j=0;j<6;j++){
    const a=yaw+PI+sign*.71+j*1.3;
    x=leader.x+sin(a)*1.31;z=leader.z+cos(a)*1.31;
    ground=world.height(x,z);
    if(!world.solid?.(x,z,.21,ground))break;
   }
   if(ground<=-.15&&kind!=='parrot'&&kind!=='turtle')continue;
   if(!Number.isFinite(ground))continue;
   const d=hypot(x-e.x,z-e.z),f=d>4||!e.age?1:1-Math.exp(-max(0,dt)*6.8);
   e.age+=dt;e.heading=d>.13?Math.atan2(x-e.x,z-e.z):e.heading;
   e.x+=(x-e.x)*f;e.z+=(z-e.z)*f;
   const floor=world.height(e.x,e.z),air=kind==='parrot';
   if(!air&&(world.solid?.(e.x,e.z,.2,floor)||floor<-.12&&kind!=='turtle'))continue;
   mesh.visible=true;mesh.rotation.y=e.heading;mesh.rotation.x=sin(elapsed*8.6)*.064*min(d,1);
   const y=air?max(.1,floor,leader.y??0)+1.26+sin(elapsed*3.1)*.119:max(-.071,floor)+abs(sin(elapsed*7))*min(1,d)*.13;
   mesh.position.set(e.x,y,e.z);
  }
 }
 function frame(dt,view){
  const pos=view?.position;
  if(disposed||!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.z))return;
  if(paused&&dt===0&&view.time===paused.t&&pos.x===paused.x&&pos.z===paused.z)return;
  paused=dt===0?{x:pos.x,z:pos.z,t:view.time}:false;
  elapsed+=max(0,dt);reset();
  const state=api.state??{},ctx={...view,position:view.actor??pos,height:world.height,solid:world.solid,seed:state.seed,wildlife:state.wildlife};
  let voice=null;
  for(const item of tracks){
   const {h}=item,k=h.species,s=WILDLIFE[k],g=s.group;
   const distance=hypot(h.x-pos.x,h.z-pos.z);
   // One cell test per habitat; no animation, terrain samples or mesh work at
   // all outside this radius. Low settings preserve all interactive members.
   if(distance>max(range,g==='marine'?32:0)+h.radius){item.at=-Infinity;continue;}
   const near=distance<detail+h.radius*.3;
   const share=g==='bird'?birds:amount;
   const count=1+Math.round((h.count-1)*share*(near?1:.5));
   const interval=distance<9?.033:near?.085:distance<32?.18:.32;
   const update=elapsed-item.at>=interval||item.lastCount!==count||abs(view.time-item.time)>1||
    hypot(item.x-pos.x,item.z-pos.z)>1.5;
   if(update){
    item.lastCount=count;item.at=elapsed;item.time=view.time;item.x=pos.x;item.z=pos.z;
    for(let i=0;i<count;i++)item.poses[i]=wildlifeAt(h.id,ctx,i);
    if(h.perch&&h.id!=='strait'&&item.poses[0])item.station={x:h.x,z:h.z,y:world.height(h.x,h.z),perch:h.perch};
   }
   const first=item.poses[0];if(!first)continue;
   if(item.station)submit('perch',item.station,false);
   for(let i=0;i<count;i++)if(item.poses[i])submit(k,item.poses[i],near,i);
   const d=hypot(first.x-pos.x,first.z-pos.z);
   if(d<26)hits.push(first);
   if(dt&&elapsed>=nextSound&&d<(k==='whale'?22:12)&&chorus.has(k)&&first.activity!=='sleep'&&(!voice||voice.d>d))
    voice={k,d,p:first};
  }
  updatePets(dt,view);
  if(voice){
   nextSound=elapsed+3.4+1.79*(1+sin(view.time*.29+voice.p.phase));
   if(view.camera?.matrixWorld)right.setFromMatrixColumn(view.camera.matrixWorld,0);else right.set(1,0,0);
   const pan=((voice.p.x-pos.x)*right.x+(voice.p.z-pos.z)*right.z)/max(1,voice.d);
   api.cue?.('animal',{species:voice.k,distance:voice.d,pan:max(-1,min(1,pan))});
  }
  finish();
 }
 function nearest(pos){
  if(!pos||disposed)return null;
  let hit=null;
  for(const p of hits){
   const distance=hypot(p.x-pos.x,p.z-pos.z),vertical=abs((pos.y??p.y)-p.y);
   if(vertical>9||distance>=(hit?.distance??Infinity))continue;
   const actions=actionsFor(p.species,distance);
   if(actions.length)hit={...p,kind:'fauna',label:tr('Наблюдать · {0}',t(WILDLIFE[p.species].name)),distance,actions:vertical>3.5?['wild.observe']:actions};
  }
  return hit;
 }
 function interact(hit){if(hit?.id&&Object.hasOwn(HABITATS,hit.id))return api.run(hit.action??'wild.observe',[hit.id]);}
 function stats(){
  let count=0,instances=0,triangles=0;
  for(const {mesh} of batches.values())if(mesh.count){count++;instances+=mesh.count;triangles+=mesh.geometry.index.count*mesh.count/3;}
  return {batches:count,instances,triangles,cached:batches.size};
 }
 function dispose(){
  disposed=true;hits.length=0;root.removeFromParent();
  for(const batch of batches.values())release(batch);
  batches.clear();companions.clear();material.dispose();
 }
 return {frame,nearest,interact,setQuality,stats,dispose};
}
