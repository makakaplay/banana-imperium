import * as T from 'three';
import {Model,clamp} from './marine/kit.js';
import {FISH,castLimit} from './adventure-activities.js';
import {fishingTarget,streamPoint} from './fishing-aim.js';
const {sin,cos,hypot,PI}=Math,tau=PI*2;
const brass=0xf5bd69,leather=0x5c3122,ink=0x183335,ivory=0xfff0ce;
const v=()=>new T.Vector3(),ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const pigment=(alpha=1)=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,forceSinglePass:true});
function tackle(type){
 const m=new Model(),sea=type==='line',stem=sea?0x27758a:0xe6a651;
 // Split cane, brass ferrules, wrapped grip and a crank on a transverse reel.
 m.rod([0,0,-.32],[0,0,.29],.047,leather,.04,10);
 for(let i=0;i<8;i++)m.rod([0,0,-.3+.069*i],[0,0,-.277+.069*i],.048,i%3?0x966240:brass);
 for(let i=0;i<6;i++){
  const z=.26+i*.367,r=.037-.0038*i;
  m.rod([0,0,z],[0,0,z+.37],r,stem,r-.0038,8);
  m.rod([0,0,z],[0,0,z+.05],r+.002,i%2?ink:brass);
  m.rod([0,-r,z],[0,-r-.03,z],.011,brass);
  m.rod([0,-r-.03,z],[0,-r-.0262,z+.367],.005,ivory,.005,4);
 }
 m.rod([0,0,.18],[0,-.12,.18],.021,ink);
 m.rod([-.057,-.14,.18],[.057,-.14,.18],.082,ivory,.082,12);
 for(const side of [-1,1])m.rod([side*.052,-.14,.18],[side*.071,-.14,.18],.105,sea?0x133543:brass,.097,14);
 m.rod([.081,-.14,.18],[.09,-.22,.19],.015,brass);
 m.rod([.09,-.22,.19],[.15,-.22,.19],.023,ink);
 return m.mesh('Удочка · '+(sea?'морская':'бамбуковая'));
}
function floatMesh(){
 const m=new Model(),red=0xff492b;
 for(const [a,b,r,s,c] of [[-.17,-.045,.023,.12,ivory],[-.045,.038,.12,.128,ivory],[.038,.088,.128,.116,ink],[.088,.18,.116,.044,red],[.18,.34,.026,.023,ivory],[.34,.425,.04,.031,red]]){
  m.rod([0,a,0],[0,b,0],r,c,s,14);
 }
 return m.mesh('Поплавок · киноварь',pigment());
}
function swimmer(){
 const m=new Model(),body=0x0b4248,stripe=0x369186,fin=0xf3ae53;
 // A tapered, elliptical body around a +Z spine, paired side fins, forked tail.
 const sections=[[-.42,.045,.045],[-.25,.126,.118],[.02,.148,.176],[.23,.113,.139],[.34,.069,.083],[.41,.016,.018]];
 const at=(s,i)=>[sin(tau*i/12)*s[1],cos(tau*i/12)*s[2],s[0]];
 for(let j=1;j<sections.length;j++)for(let i=0;i<12;i++){
  const a=sections[j-1],b=sections[j],k=Math.min(i,11-i);
  m.quad(at(a,i),at(b,i),at(b,i+1),at(a,i+1),[body,stripe,0x71cabc,0xc0dfc8,ivory,ivory][k]);
 }
 for(const s of [-1,1]){
  m.tri([s*.12,.02,.15],[s*.30,-.025,-.09],[s*.12,-.05,-.012],fin);
  m.tri([0,.045,-.36],[s*.18,.063,-.65],[0,0,-.56],0xf9ac56);
  m.tri([0,-.045,-.36],[s*.18,.063,-.65],[0,0,-.56],body);
  m.rod([s*.094,.049,.245],[s*.128,.049,.245],.037,ivory);
  m.rod([s*.128,.049,.245],[s*.135,.049,.245],.024,ink);
  for(let i=0;i<3;i++){
   const z=-.16+i*.11;
   m.tri([0,.18,z],[s*.15,.055,z+.055],[s*.045,.177,z+.042],i===1?fin:0x9fe0c8);
  }
 }
 m.tri([0,.13,.09],[0,.24,-.14],[0,.088,-.28],fin);
 const fish=m.mesh('Рыба · подход к наживке',pigment(.91));fish.renderOrder=2;
 return fish;
}
function lineMesh(){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(19*3),3).setUsage(T.DynamicDrawUsage));
 const line=new T.Line(geometry,new T.LineBasicMaterial({color:0xfff4cd,opacity:.91,transparent:true}));
 line.name='Леска';line.frustumCulled=false;line.renderOrder=4;return line;
}
function ripple(){
 const geometry=new T.RingGeometry(.93,1,34);geometry.rotateX(-PI*.5);
 const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xdcfffa,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
 m.name='Всплеск · расходящиеся круги';m.renderOrder=3;return m;
}
function bubbles(){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(17*3),3).setUsage(T.DynamicDrawUsage));
 const drops=new T.Points(geo,new T.PointsMaterial({color:0xd9fffc,size:.088,transparent:true,opacity:.9,depthWrite:false}));
 drops.name='Брызги · поклёвка';drops.frustumCulled=false;drops.renderOrder=3;return drops;
}
// Mirror the four harmonics and exact same clock as the ocean surface.
// Stream height is sampled independently of the sea, even 40m above it.
function surface(x,z,t,squall,height,fresh){
 if(fresh)return height(x,z)+.171;
 return (.078+.136*squall)*sin(.49*x+.14*z-1.52*t)
  +(.055+.108*squall)*sin(-.26*x+.63*z+1.87*t)
  +(.119+.214*squall)*sin(-.18*x+.18*z+1.03*t)
  +(.063+.177*squall)*sin(.077*x+.116*z-.795*t);
}
export function fishingRig(scene,api,who){
 const root=new T.Group();root.name='Рыбалка · '+who;scene.add(root);
 const bob=floatMesh(),line=lineMesh(),fish=swimmer(),rings=[ripple(),ripple()],spray=bubbles();
 const rods={};root.add(bob,line,fish,...rings,spray);
 for(const m of root.children)m.castShadow=m.receiveShadow=false;
 const tip=v(),goal=v(),hand=v(),start=v(),hook=v(),response={caught:false,strike:false};
 let c=null,caught=0,biteAt=0,target=null,grip,model,banked=0;
 const water=scene.getObjectByName('Mare • shelf and open sea')?.material?.uniforms?.uClimate;
 const deactivate=()=>{root.visible=false;c=null;caught=0;};
 deactivate();
 function frame(avatar,active,state,now,visible=true){
  if(!avatar?.group||!visible){deactivate();return;}
  if(active&&c?.id!==active.id){
   c=active;caught=0;biteAt=c.bite;
   target=Number.isFinite(c.tx)?{x:c.tx,z:c.tz}:fishingTarget(c,c.water,api.height,who);
   banked=Object.values(state.fish).reduce((sum,f)=>sum+f.count,0);
   if(!rods[c.rod]){const rod=rods[c.rod]=tackle(c.rod);root.add(rod);rod.castShadow=rod.receiveShadow=false;}
   for(const [id,m] of Object.entries(rods))m.visible=id===c.rod;
   fish.material.color.setHex(0xffffff);fish.material.opacity=.93;
  }
  if(!c)return;
  if(!active&&!caught){
   const last=state.lastCatch[who],count=Object.values(state.fish).reduce((sum,f)=>sum+f.count,0);
   if(!last||last.castId!==c.id||count<=banked||now<biteAt-.3||now>castLimit(c)+1.85){deactivate();return;}
   caught=now;fish.material.color.set(FISH.find(f=>f.id===last.id)?.color||0xffd797).lerp(new T.Color(0xffffff),.45);
   fish.material.opacity=1;
  }
  if(caught?now-caught>=1.12:now>castLimit(c)+.21){deactivate();return;}
  const actor=avatar.group;
  if(!actor.visible||hypot(actor.position.x-c.x,actor.position.z-c.z)>(c.water==='deep'?18:5)){deactivate();return;}
  root.visible=true;
  const age=Math.max(0,now-(c.start??biteAt-3)),left=biteAt-now;
  const hit=left<=0&&!caught,catchAge=caught?now-caught:0;
  const launch=ease((age-.255)/.60),travel=ease(catchAge/.84);
  const raise=ease(age/.23)-ease((age-.24)/.28);
  const strike=hit?.16*sin(now*21):caught?.91*sin(Math.min(1,catchAge/1.1)*PI):0;
  const w=ease(age/.15)*(1-ease((catchAge-.84)/.28));
  response.caught=!!caught;response.strike=hit;
  avatar.poseDuo?.('casting',w,1.31*raise+strike+.035*sin(now*3),who==='host',response);
  if(model!==actor){model=actor;grip=actor.getObjectByName('Hand_R');}
  if(grip)grip.localToWorld(hand.set(0,-.077,.018));else hand.copy(actor.position).add(new T.Vector3(.3,1,.4));
  const yaw=Math.atan2(target.x-hand.x,target.z-hand.z),fresh=c.water==='fresh';
  const t=water?.value.x??api.waterTime??now,squall=water?.value.y??api.storm??0;
  const surfaceAt=(x,z)=>surface(x,z,t,squall,api.height,fresh);
  const y=surfaceAt(target.x,target.z);
  const slope=Math.atan2(y-hand.y,Math.max(3,hypot(target.x-hand.x,target.z-hand.z)));
  const lift=.48+.51*slope+1.68*raise+.58*strike+.032*sin(3*t)-.19*sin(launch*PI);
  const rod=rods[c.rod];
  rod.position.copy(hand);rod.rotation.set(-lift,yaw,0,'YXZ');
  tip.set(0,-.033,2.46).applyQuaternion(rod.quaternion).add(hand);
  start.copy(tip);start.y-=.44;
  goal.set(target.x,y+.056+.022*sin(5*t),target.z);
  const pull=hit?Math.max(0,sin((-left)*8.6+.56)):.0;
  hook.copy(start).lerp(goal,launch);hook.y+=sin(launch*PI)*1.17-.31*pull;
  if(caught){
   hook.lerp(hand,travel);hook.y+=sin(travel*PI)*1.82;
  }
  bob.position.copy(hook);bob.rotation.z=.09*sin(t*4)+.44*pull;
  bob.visible=!caught||travel<.87;
  const cords=line.geometry.attributes.position;
  for(let i=0;i<cords.count;i++){
   const u=i/(cords.count-1),arc=sin(u*PI)*(.046+.21*launch+.18*sin(launch*PI))*(1-pull*.69);
   cords.setXYZ(i,tip.x+(hook.x-tip.x)*u,tip.y+(hook.y-tip.y)*u-arc,tip.z+(hook.z-tip.z)*u);
  }
  cords.needsUpdate=true;
  const landed=age>.805,swim=ease(1-(left-.12)/Math.max(.7,biteAt-(c.start??biteAt-3)-.84));
  fish.visible=landed&&travel<.995;
  const path=who==='guest'?-1:1,phase=(1-swim)*2.65*path;
  const theta=yaw+.91*path+phase;
  const radius=.27+(1-swim)*(fresh?1.52:2.52);
  let x=target.x+sin(theta)*radius,z=target.z+cos(theta)*radius;
  if(fresh){
   x=target.x+(1-swim)*1.7*path;
   z=streamPoint((x+444.82)/26.7).z+.36*sin(phase*2);
  }
  const fishY=surfaceAt(x,z);
  fish.position.set(x,fishY+.044+.045*sin(now*9)+.084*pull,z);
  const factor=fresh?.96:1.13;
  fish.scale.set(factor,factor*(caught?1:.64),factor);
  fish.rotation.set(-.04-.09*pull,Math.atan2(target.x-x,target.z-z)+.24*sin(now*11),.13*cos(t*4),'YXZ');
  if(caught){
   fish.position.copy(hook);fish.position.y-=.20;
   fish.rotation.set(-1.07,theta+travel*5,.44*sin(now*24),'YXZ');
  }
  for(let i=0;i<2;i++){
   const r=rings[i],cycle=((age-.805)*(hit?1.45:.73)+i*.5)%1;
   r.visible=landed&&travel<.28;
   r.position.copy(goal);r.position.y+=.012;
   r.scale.setScalar(.11+cycle*(hit?.99:.74));
   r.material.opacity=(1-cycle)*(hit?.92:.65);
  }
  const impact=age-.805;
  spray.visible=landed&&travel<.44;
  const drops=spray.geometry.attributes.position;
  for(let i=0;i<drops.count;i++){
   const a=tau*i/drops.count,step=(impact*1.93+i*.064)%1;
   const splash=(hit||caught||impact<.47),r=.085+step*(splash?.52:.275);
   const cx=splash?goal.x:x,cz=splash?goal.z:z;
   const h=splash?.3+.19*sin(i*7.9):.085;
   drops.setXYZ(i,cx+r*cos(a),(splash?y:fishY)+.055+sin(PI*step)*h,cz+r*sin(a));
  }
  drops.needsUpdate=true;
  spray.material.size=hit||caught?.084:.052;
 }
 function dispose(){
  scene.remove(root);
  for(const m of root.children){m.geometry.dispose();m.material.dispose();}
 }
 return {frame,dispose,deactivate,get running(){return !!c;}};
}
