// The chart, ship's hull probes, underwater camera and feet all sample this field.
// Keep this module data-only: no Three.js import or mesh allocation on a menu.
export const ISLANDS=Object.freeze([
 {id:'lagoon',name:'Изумрудная лагуна',x:-100,z:88,rx:41,rz:33,seed:647,sand:0xf9efcf,grass:0x409454},
 {id:'temple',name:'Остров потерянного храма',x:-104,z:-164,rx:40,rz:35,seed:401,sand:0xe2c293,grass:0x48804a},
 {id:'volcano',name:'Огненная гора',x:16,z:-181,rx:47,rz:38,seed:914,sand:0x705952,grass:0x494249},
 {id:'pirates',name:'Бухта пиратов',x:91,z:70,rx:42,rz:34,seed:83,sand:0xe7be88,grass:0x808647},
 {id:'hearts',name:'Остров двух сердец',x:14,z:167,rx:48,rz:36,seed:318,sand:0xffddbe,grass:0x709a58}
].map(Object.freeze));
export const ISLAND_BY_ID=Object.freeze(Object.fromEntries(ISLANDS.map(p=>[p.id,p])));
export const CAVERNS=Object.freeze([
 {id:'lagoon',x:-149,z:88,face:1,submerged:true},
 {id:'temple',x:-104,z:-177,face:0},
 {id:'volcano',x:6,z:-188,face:1},
 {id:'pirates',x:102,z:65,face:-1},
 {id:'hearts',x:21,z:153,face:0},
 {id:'jungle',x:-438,z:-135,face:0},
 {id:'rome',x:368,z:93,face:2}
]);
// Clear the ports of call, puzzle staircases, lanterns and treasure plinths.
// The activity module has the gold, quest order and personal discovery state.
export const RESERVATIONS=Object.freeze({
 lagoon:[[-110,85],[-90,88],[-100,73],[-113,98],[-100,128],[-149,88]],
 temple:[[-104,-163],[-111,-158],[-97,-158],[-119,-174],[-91,-174],[-104,-177],[-104,-206]],
 volcano:[[16,-181],[3,-173],[29,-173],[6,-188],[16,-226]],
 pirates:[[80,65],[102,65],[91,55],[85,78],[97,78],[91,111]],
 hearts:[[4,177],[24,177],[14,168],[21,153],[28,163],[17,211]]
});
const {sin,cos,hypot,atan2,abs,exp}=Math;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const fade=(lo,hi,x)=>ease(clamp((x-lo)/(hi-lo)));
function rim(id,a){
 const scallop=.025*sin(9*a+.84)+.015*cos(13*a);
 if(id==='lagoon')return .96+.058*sin(3*a+.9)+scallop-.235*Math.pow(Math.max(0,cos(a)),16);
 if(id==='pirates')return .946+.07*cos(4*a+.57)+scallop-.275*Math.pow(Math.max(0,sin(a)),18);
 if(id==='temple')return .94+.07*cos(3*a-.16)-.052*cos(5*a)+scallop;
 if(id==='hearts')return .94+.049*sin(5*a+.28)+.059*cos(2*a)+scallop;
 return .961+.056*cos(4*a+.4)+.034*sin(7*a+.855)+scallop;
}
export function islandHeight(p,x,z){
 const u=x-p.x,v=z-p.z,dx=u/p.rx,dz=v/p.rz,r=hypot(dx,dz);
 if(r>=1.35)return -9;
 const a=atan2(dz,dx),edge=rim(p.id,a),q=r/edge;
 // This signed-distance shelf tapers to the global sea floor in all directions.
 const shelf=fade(.91,1.31,r); const coast=fade(1.055,.687,q);
 if(!coast)return -2.35-6.65*shelf;
 const ripple=sin(u*.32+v*.17)*.28+cos(v*.53-u*.16)*.14+sin(u*.81+v*.41)*.074;
 const dome=(cx,cz,s)=>exp(-((u-cx)**2+(v-cz)**2)/s);
 let h;
 switch(p.id){
  case 'lagoon': h=1.44+1.6*dome(-11,5,220)+1.2*dome(2,-13,102)+ripple*.61;break;
  case 'temple': h=3.36+1.75*dome(-17,-9,153)+2.4*dome(12,-14,105)+ripple*.78;h+=(3.62-h)*fade(13,8,Math.max(abs(u),abs(v)));h-=1.86*fade(6.7,2.4,hypot(u,v+13));break;
  case 'volcano': {
   const d=hypot(u,v*1.04);
   h=1.8+15.2*fade(31,2,d)+ripple*.77+fade(3,14,d)*(1.23*sin(5*a+q*4)+.52*cos(11*a));
   h+=(16.94-h)*fade(5,2,d);h+=(10.75-h)*fade(6.1,3.8,hypot(u+10,v+7));
   break;
  }
  case 'pirates':h=1.92+1.82*dome(12,-10,175)+3.36*dome(-16,-11,94)+ripple;break;
  case 'hearts':h=2.26+5.68*dome(-15,-15,112)+2.69*dome(18,-7,141)+ripple*.74;break;
 }
 // A narrow shallow inlet needs the same finite underwater slope as outer sand.
 return -2.35+(h+2.35)*coast-6.65*shelf;
}
export function islandAt(x,z,margin=0){
 if(x<-183-margin||x>167+margin)return null;
 for(const p of ISLANDS){
  const u=(x-p.x)/(p.rx+margin),v=(z-p.z)/(p.rz+margin);
  if(abs(u)>1.11||abs(v)>1.11)continue;
  if(margin?hypot(u,v)<1:islandHeight(p,x,z)>0)return p;
 }
 return null;
}
export function seabed(x,z) {
 let result=-9;
 for(const p of ISLANDS){
  if(abs(x-p.x)>1.35*p.rx||abs(z-p.z)>1.35*p.rz)continue;
  result=Math.max(result,islandHeight(p,x,z));
 }
 return result;
}
