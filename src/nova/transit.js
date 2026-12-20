import {stations,lines,clamp,distance,buses,G,roads,C,pt} from './atlas.js'
export const period=16,dwell=7,count=4
const ease=t=>t*t*(3-2*t)
const lerp=(a,b,t)=>a+(b-a)*t
const unit=(a,b)=>{const d=distance(a,b);return {x:(b.x-a.x)/d,z:(b.z-a.z)/d}}
const tangents=stations.map(row=>row.map((_,i)=>unit(row[Math.max(i-1,0)],row[Math.min(i+1,7)])))
// Short straight pieces keep all four cars level with the platform.
function center(l,t){
 const i=clamp(Math.floor(t),0,6),u=t-i,a=stations[l][i],b=stations[l][i+1],d=distance(a,b)
 const v=tangents[l][i],w=tangents[l][i+1],q=clamp((u*d-19)/(d-38)),k=ease(q)
 const h=(axis)=>lerp(a[axis]+v[axis]*u*d,b[axis]+w[axis]*(u-1)*d,k)
 return {x:h('x'),z:h('z'),y:lerp(a.y,b.y,k)}
}
export function track(l,t,side=1){
 const p=center(l,t),v=unit(center(l,t-.0001),center(l,t+.0001))
 const off=side*4.85*ease(clamp(Math.min(t,7-t)*2.1))
 return {...p,x:p.x+off*v.z,z:p.z-off*v.x,yaw:Math.atan2(v.x,v.z)}
}
export function offset(p,x,z){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 return {...p,x:p.x+c*x+s*z,z:p.z-s*x+c*z}
}
export function train(l,k,time){
 const f=(Math.max(0,time)/period+k*14/count)%14,j=Math.floor(f),sec=(f-j)*period
 const i=j<=7?j:14-j,dir=j<7?1:-1,next=i+dir
 const u=clamp((sec-dwell)/(period-dwell)),t=i+dir*ease(u),d=distance(stations[l][i],stations[l][next])
 const at=track(l,t,dir),door=clamp(Math.min(sec,dwell-sec)*1.6)
 const cars=Array.from({length:4},(_,n)=>{
  const m=(n-1.5)*7.6
  const p=track(l,t+m/d,dir)
  if(i===0||i===7||next===0||next===7){
   // The double track merges at a terminal. Do not shift the consist sideways while stopped.
   if(t<.075||t>6.925)return offset(at,0,m)
  }
  return p
 })
 return {...at,l,k,i,id:lines[l][i],next:lines[l][next],sec,t,dir,door,cars,
  speed:6*u*(1-u)*d/(period-dwell),open:sec>=.6&&sec<dwell-.35,
  wait:Math.max(0,dwell-sec),eta:period-sec}
}
export function departures(l,id,time){
 const i=lines[l].indexOf(id)
 if(i<0)return []
 const stops=i===0||i===7?[i]:[i,14-i]
 return stops.flatMap(j=>Array.from({length:count},(_,k)=>{
  const cycle=14*period,delta=(j*period-k*cycle/count-time%cycle+cycle*2)%cycle
  const left=delta>cycle-dwell?delta-cycle:delta
  return {l,k,id,dir:j<7?1:-1,end:lines[l][j<7?7:0],seconds:left,ready:left<=-.6&&left> -dwell+.35}
 })).sort((a,b)=>a.seconds-b.seconds)
}
export function platform(l,id){
 const i=lines[l].indexOf(id),p=track(l,i,0)
 return i===0||i===7?offset(p,5,0):p
}
export const busDwell=6
export function trip(path,time,loop=false,speed=16,delay=busDwell){
 const legs=path.slice(0,loop?path.length:-1).map((a,i)=>{
  const b=path[(i+1)%path.length]
  return {a,b,i,d:distance(a,b)/speed}
 })
 const total=legs.reduce((s,v)=>s+delay+v.d,0)
 let sec=loop?time%total:Math.max(0,time)
 for(const {a,b,i,d} of legs){
  if(sec<delay+d){
   const u=clamp((sec-delay)/d)
   return {x:lerp(a.x,b.x,u),z:lerp(a.z,b.z,u),yaw:Math.atan2(b.x-a.x,b.z-a.z),y:G+.1,i,open:sec<delay,wait:delay-sec,total,done:false}
  }
  sec-=delay+d
 }
 return {...path.at(-1),i:path.length-1,done:true,open:true,total,y:G,yaw:0}
}
export const busAt=(l,time)=>trip(buses[l],time,true)
const snap=v=>roads.reduce((a,b)=>Math.abs(a-v)<Math.abs(b-v)?a:b)
export function pickup(p){
 if(Math.abs(p.x)>510)return pt(Math.sign(p.x)*680,Math.sign(p.x)*120)
 return pt(snap(p.x),snap(p.z-C))
}
export function taxiPath(start,end){
 const points=[start]
 const approach=p=>Math.abs(p.x)>400?pt(Math.sign(p.x)*360,Math.sign(p.x)*120):p
 const a=approach(start),b=approach(end)
 points.push(a,{x:b.x,z:a.z},b,end)
 return points.filter((p,i)=>!i||distance(p,points[i-1])>.1)
}
export function attraction(v,t){
 const a=t*Math.PI/12,r=10
 if(v.type==='wheel')return {...v,x:v.x+Math.sin(a)*r,y:G+12-Math.cos(a)*r,z:v.z+1.6,yaw:0}
 if(v.type==='spin')return {x:v.x+5*Math.sin(2*a),z:v.z+5*Math.cos(2*a),y:G+1+.45*Math.sin(a*6),yaw:2*a+Math.PI/2}
 const water=v.type==='slide'
 return {x:v.x+9*Math.sin(a),z:v.z+7*Math.cos(a),y:G+1+(water?(1-t/24)*9:4*(1-Math.cos(2*a))),yaw:Math.atan2(9*Math.cos(a),-7*Math.sin(a))}
}
