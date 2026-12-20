import * as T from 'three';
import './fishing.css';
import {createFishingField} from './fishing-field.js';
import { Model } from './marine/kit.js';
import { ADVENTURE_POINTS, RACES, PUZZLES, activityReach, activityIsland, racePoint, routeEligible, checkRadius, isReward } from './adventure-activities.js';
const {sin,cos,hypot}=Math,tau=Math.PI*2;
const brass=0xe5af53, gold=0xffda73,oak=0x91482f,white=0xf8ece0,teal=0x286a65,ink=0x313135,iron=0x594731;
const rod=(m,a,b,r,c,top=r)=>m.rod(a,b,r,c,top,9);
function treasureModel(name){
 const m=new Model();
 const pole=(x,y,z,h,c)=>rod(m,[x,y,z],[x,y+h,z],.05,c);
 const hoop=(x,y,z,r,c,w=.023)=>{
  for(let i=0;i<16;i++){
   const a=tau*i/16,b=tau*(i+1)/16;
   rod(m,[x+r*cos(a),y+r*sin(a),z],[x+r*cos(b),y+r*sin(b),z],w,c);
  }
 };
 if(name==='camp'){
  // Canvas tent with an open, shaded mouth, real seams, guy ropes and bedroll.
  const x=1.6,z=-1.24;
  for(const s of [-1,1]){
   const l=x+s*1.35;
   m.quad([x,1.93,z-1.6],[x,1.93,z+1.6],[l,.03,z+1.6],[l,.03,z-1.6],s===1?0x569486:0x397e72);
   m.tri([l,.03,z+1.59],[x,1.92,z+1.59],[x+s*.74,.04,z+1.61],0xefc76a);
   for(const v of [-1,1]){
    rod(m,[x,1.91,z+v*1.6],[l,.03,z+v*1.6],.034,white);
    m.rope([x,1.94,z+v*1.6],[x+s*1.63,.02,z+v*2],.013,white,.08);
    pole(x+s*1.63,0,z+v*2,.24,oak);
   }
  }
  m.tri([x,1.92,z-1.59],[x+1.35,.03,z-1.59],[x-1.35,.03,z-1.59],0x143933);
  rod(m,[x,1.94,z-1.71],[x,1.94,z+1.8],.05,oak);
  m.box(x,.042,z,2.52,.08,3.16,0xcc9659);
  rod(m,[x-.6,.18,z],[x+.6,.18,z],.15,0x92554c);
  for(let i=0;i<11;i++){const a=i*tau/11;rod(m,[-1.42+.5*sin(a),0,.55+.5*cos(a)],[-1.42+.5*sin(a),.2,.55+.5*cos(a)],.155,0x5b5750,.098);}
  for(let i=0;i<4;i++){const a=i*tau/4;rod(m,[-1.42+.43*sin(a),.1,.55+.43*cos(a)],[-1.42-.43*sin(a),.32,.55-.43*cos(a)],.085,oak);}
 }else if(name==='ember'){
  for(let i=0;i<9;i++){
   const a=i*tau/9;rod(m,[.2*sin(a),0,.2*cos(a)],[.12*sin(a+.45),.23+(i%3)*.14,.12*cos(a+.45)],.108,[0xffb94c,0xfc6f29,0xffdd85][i%3],.005);
  }
 }else if(name==='campSign'||name==='fish'||name==='lookout'){
  pole(-.33,-.1,0,1.18,oak);pole(.33,-.1,0,1.18,oak);
  for(let i=0;i<3;i++)m.box(0,.69+i*.16,0,1.1,.151,.14,i===1?0x2a7669:0x23584d);
  if(name==='fish'){
   rod(m,[-.3,.84,.115],[.15,.84,.115],.07,0xf9df9c,.145);
   rod(m,[.15,.84,.115],[.36,.84,.115],.145,0xf9df9c,.01);
   m.tri([-.24,.84,.11],[-.44,.69,.11],[-.44,1,.11],0xf9df9c);
  }else if(name==='campSign'){
   m.tri([-.26,.672,.11],[0,1.03,.11],[.26,.672,.11],0xf9df9c);m.tri([-.09,.67,.12],[0,.85,.12],[.09,.67,.12],0x23584d);
  }else {hoop(0,.845,.104,.154,brass);m.tri([-.067,.755,.12],[0,1,.12],[.067,.755,.12],white);}
 }else if(name==='puzzleA'||name==='puzzleB'||name==='lit'){
  const c=name==='lit'?0x74e3be:name==='puzzleA'?0xf5c158:0x74b7f4;
  for(const [y,r,h,k] of [[-.12,.62,.22,0x6d6055],[.1,.55,.13,0xbbaa89],[.23,.38,.14,0x655b4f],[.37,.32,.49,0x9a8d75],[.86,.42,.1,brass],[.96,.4,.12,ink]]){
   rod(m,[0,y,0],[0,y+h,0],r,k,r*.95);
  }
  for(const sign of [-1,1])pole(sign*.2,1.07,0,.33,brass);
  rod(m,[-.26,1.32,0],[.26,1.32,0],.064,iron);
  rod(m,[0,1.21,0],[0,1.68,name==='lit'?-.26:.26],.055,iron);
  rod(m,[-.21,1.68,name==='lit'?-.26:.26],[.21,1.68,name==='lit'?-.26:.26],.078,c);
  for(const side of [-1,1])if(name==='puzzleB'||side===1)pole(.086*side,.47,.302,.29,c);
 }else if(name==='shell'||name==='pearl'){
  for(let i=0;i<12;i++){
   const t=i/11*2.9-1.45;
   const a=[0,.14,-.27],b=[.56*sin(t),.27+.3*cos(t),-.14+.38*cos(t)];
   rod(m,a,b,.032,i%2?0xf9bd93:0xffe6c6,.084);
  }
  rod(m,[0,.09,.16],[0,.18,.16],.35,0xf6d8bd);
  if(name==='pearl'){rod(m,[0,.15,.23],[0,.29,.23],.04,white,.156);rod(m,[0,.29,.23],[0,.427,.23],.156,0xedfdfd,.046);}
 }else if(name==='ore'){
  for(let i=0;i<7;i++){
   const a=tau*i/7,b=[.41*sin(a),.46+(i%3)*.19,.41*cos(a)],c=[.47*sin(a),b[1]+.23,.47*cos(a)];
   rod(m,[.24*sin(a),-.04,.24*cos(a)],b,.14,0x367784,.113);rod(m,b,c,.116,0x7be6d9,.001);
  }
 }else if(name==='map'){
  m.box(0,.17,0,.9,.43,.57,oak);m.box(0,.41,0,.97,.08,.68,iron);m.box(0,.465,0,.69,.035,.54,0xffedb5);
  for(const side of [-1,1])rod(m,[side*.34,.514,-.307],[side*.34,.514,.307],.07,0xd1aa6d);
  for(const s of [-1,1])rod(m,[-.13,.495,.12*s],[.13,.495,-.12*s],.021,0xb84932);
 }else if(name==='idol'){
  rod(m,[0,-.08,0],[0,.26,0],.41,iron,.32);rod(m,[0,.26,0],[0,.38,0],.3,brass);
  rod(m,[0,.38,0],[0,.83,0],.237,teal,.142);
  rod(m,[0,.77,0],[0,1.02,0],.215,teal,.281);rod(m,[0,1.02,0],[0,1.21,0],.281,teal,.096);
  for(const sign of [-1,1]){hoop(sign*.267,1,0,.087,brass,.036);rod(m,[sign*.102,.957,.18],[sign*.102,.961,.254],.05,gold);}
  rod(m,[0,.866,.106],[0,.866,.279],.111,brass,.085);
 }else if(name==='ring'){
  hoop(0,0,0,1.3,0xe3b761,.046);hoop(0,0,0,1.39,teal,.035);
  for(const side of [-1,1]){
   pole(side*1.35,-1.23,0,2.75,white);
   m.tri([side*1.35,1.55,0],[side*1.35,.86,0],[side*.62,1.41,0],0xe8a04a);
  }
 }else{
  m.box(0,.25,0,1.15,.53,.74,0x7f3b26);
  for(let j=0;j<4;j++)m.box(0,.093+j*.13,0,1.18,.117,.76,j%2?0x975234:0x834326);
  for(let i=0;i<9;i++){
   const a=i*Math.PI/9,b=(i+1)*Math.PI/9;
   const p=(s,t)=>[s*.595,.52+.29*sin(t),.388*cos(t)];
   m.quad(p(-1,a),p(1,a),p(1,b),p(-1,b),i%2?0xb5763e:0x93542b);
   for(const s of [-1,1]){
    m.tri([s*.595,.52,0],p(s,a),p(s,b),oak);
    const v=p(s*.648,a),u=p(s*.648,b);rod(m,v,u,.038,brass);
   }
  }
  for(const s of [-1,1]){m.box(.388*s,.272,0,.072,.57,.795,brass);m.box(0,.506,s*.393,1.224,.073,.03,iron);}
  m.box(0,.43,.41,.19,.236,.065,brass);m.box(0,.43,.45,.055,.092,.008,ink);
 }
 const mesh=m.mesh('Экспедиция · '+name);
 if(name==='ember'||name==='ring'){mesh.material.emissive.set(name==='ember'?0xfc6921:0x976626);mesh.material.emissiveIntensity=name==='ember'?1.3:.24;}
 mesh.castShadow=false;return mesh;
}

const distance=(p,t)=>hypot(p.x-t.x,p.z-t.z);
const puzzleOf=t=>PUZZLES.find(p=>p.id===t.puzzle);
function available(t,s){
 if(t.puzzle)return !s.puzzles[t.puzzle];
 return !isReward(t)||!s.found[t.id];
}
function label(t,s){
 if(t.kind==='camp')return s.camps[t.island]?'Отдохнуть в лагере':'Поставить палатку';
 if(t.puzzle)return 'Механизм · '+t.label;
 if(t.kind==='fish')return 'Забросить удочку';
 if(t.kind==='lookout')return t.label;
 return (t.kind==='chest'?'Открыть · ':'Осмотреть · ')+t.label;
}
export function createAdventureField({scene,world,api}){
 const group=new T.Group();scene.add(group);group.name='Экспедиции · тайники и трассы';
 const fishing=createFishingField(scene,api);
 const templates=new Map(),placed=new Map();
 let visitRetry=0,gateRetry=0,fieldAt=0,ring=null,lastGate='',lastCount='',speech='';
 let raceHud;
 const mesh=(name)=>{
  if(!templates.has(name))templates.set(name,treasureModel(name));
  return templates.get(name).clone();
 };
 const invoke=(op,args)=>{
  const reply=api.run(op,args);
  if(reply?.message)api.notify(reply.message);
  if(reply?.ok&&(['discover','camp','check'].includes(op)))api.cue?.(op==='check'?'race':'cache');
  return reply;
 };
 function nearest(pos){
  if(!api.ready)return null;
  const cast=fishing.nearest(pos);
  if(cast)return cast;
  if(api.position.aboard||api.position.ride)return null;
  const p={...api.position,x:pos.x,y:pos.y,z:pos.z};
  let min=Infinity,hit=null;
  for(const t of ADVENTURE_POINTS){
   if(!available(t,api.state)||!activityReach(p,t,world.height))continue;
   const d=distance(t,p);
   if(d<min){hit={...t,label:label(t,api.state)};min=d;}
  }
  return hit;
 }
 function interact(hit){
  if(!api.ready||!hit)return false;
  if(hit.kind==='fishing-active'){fishing.act();return true;}
  const t=ADVENTURE_POINTS.find(p=>p.id===hit.id);
  if(!t||!available(t,api.state)||!activityReach(api.position,t,world.height))return false;
  if(t.kind==='fish'){fishing.act();return true;}
  if(t.kind==='camp'&&api.state.camps[t.island]){api.open('camp',{site:t.island});return true;}
  invoke(t.kind==='camp'?'camp':'discover',[t.kind==='camp'?t.island:t.id]);return true;
 }
 function placeNearby(p,s){
  for(const t of ADVENTURE_POINTS){
   const old=placed.get(t.id),d=distance(p,t);
   // The marker is walk-through; tuck it away at arm's reach instead
   // of leaving a sign inside the avatar or across the line.
   const obscures=t.kind==='fish'&&(d<1.12||api.peer&&distance(t,api.peer)<1.12);
   const nearby=!obscures&&d<(old?66:58);
   const style=!nearby||s.found[t.id]?null:t.kind==='puzzle'?(s.puzzles[t.puzzle]||s.live.switches[t.puzzle]?.id===t.id?'lit':puzzleOf(t).a===t.id?'puzzleA':'puzzleB'):
    t.kind==='camp'&& !s.camps[t.island]?'campSign':t.kind;
   if(style===old?.style)continue;
   if(old){group.remove(old.object);placed.delete(t.id);}
   if(!style)continue;
   const object=mesh(style),y=world.height(t.x,t.z);
   object.position.set(t.x,Math.max(y,-8.6)+.025,t.z);
   if(style==='camp'){
    const ember=mesh('ember');ember.position.set(-1.42,.24,.55);object.add(ember);
   }
   object.name=t.label;group.add(object);placed.set(t.id,{object,style});
  }
 }
 function updateRace(now,p,run){
  if(!run){
   if(ring)ring.visible=false;
   if(raceHud)raceHud.hidden=true;
   lastGate='';speech='';return;
  }
  const route=RACES.find(r=>r.id===run.id);
  if(!route)return;
  const key=run.id+'/'+run.next+'/'+run.start,pt=racePoint(route,run.next);
  const ahead=now-run.start,d=distance(p,pt),ready=routeEligible(route,p);
  if(!ring){ring=mesh('ring');group.add(ring);}
  if(lastGate!==key){
   const prev=racePoint(route,run.next-1);
   const wide=checkRadius(route)*.72;
   ring.position.set(pt.x,Math.max(0,world.height(pt.x,pt.z))+wide*.86,pt.z);
   ring.scale.set(wide/1.3,wide/1.3,wide/1.3);
   ring.rotation.y=Math.atan2(pt.x-prev.x,pt.z-prev.z);ring.visible=true;
   lastGate=key;gateRetry=0;
  }
  if(!raceHud&&typeof document!=='undefined'){
   const hud=document.querySelector('.hud');
   if(hud){raceHud=document.createElement('div');raceHud.className='ia-race-hud';hud.append(raceHud);}
  }
  if(raceHud){
   raceHud.hidden=false;
   const tip=ahead<0?'Старт через '+Math.ceil(-ahead):!ready?'Нужно: '+route.vehicle:
    ahead>3600?'Время истекло · открой гонки':(Math.floor(ahead*10)/10).toFixed(1)+' c · '+run.next+'/'+(route.points.length-1)+' · '+Math.round(d)+' м';
   if(tip!==speech){raceHud.textContent=tip;speech=tip;}
  }
  if(ahead<0&&lastCount!==Math.ceil(-ahead)){lastCount=Math.ceil(-ahead);api.cue?.('race');}
  if(ready&&ahead>=0&&ahead<=3600&&d<=checkRadius(route)&&now>=gateRetry){
   gateRetry=now+1.25;invoke('check',[run.next]);
  }
 }
 function frame(dt){
  if(!api.ready){fishing.frame();return;}
  const p=api.position,s=api.state,now=api.now;
  fishing.frame(p,s,now);
  if(!p||!s)return;
  if(now>=fieldAt){
   fieldAt=now+.2;
   placeNearby(p,s);
   const island=activityIsland(p,world.height);
   if(island&&!s.visited[island.id]&&now>=visitRetry){visitRetry=now+2.6;invoke('visit',[island.id]);}
  }
  for(const item of placed.values())if(item.style==='camp')item.object.children[0].scale.y=.94+.2*sin(now*11)+.13*sin(now*23.89);
  updateRace(now,p,s.live.race[api.role]);
 }
 function dispose(){
  fishing.dispose();raceHud?.remove();scene.remove(group);
  for(const proto of templates.values()){proto.geometry.dispose();proto.material.dispose();}
  placed.clear();templates.clear();
 }
 return {nearest,frame,interact,dispose};
}
