// Public services: a host-sold ticket is the entire movement authority. The
// conductor, passengers and both clients project it onto the same roads.
// No vehicle positions, movement timers, fares or rewards come from clients.
import {romanStatus} from './roman-quests.js'
import {ROMAN_CITIES,ROMAN_PATHS} from './roman-places.js'

const roles=['host','guest']
const ok=message=>({ok:true,message}), no=message=>({ok:false,message})
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
const stamp=t=>Number.isFinite(t)&&t>=0&&t<1e10
const close=(pos,s)=>pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.z)&&Math.hypot(pos.x-s.x,pos.z-s.z)<=4.3
const marinePair=['junglePier','romePier']
const pier=(id,name,x,z)=>Object.freeze({id,name,x,z,marine:true})
export const ROMAN_STOPS=Object.freeze({
 ...ROMAN_CITIES,rome:Object.freeze({...ROMAN_CITIES.rome,z:2}),
 junglePier:pier('junglePier','Порт джунглей',-164.94,-2.75),
 romePier:pier('romePier','Порт Рима',149,-2.6)
})
const point=id=>[ROMAN_STOPS[id].x,ROMAN_STOPS[id].z]
const possible=(from,to)=>own(ROMAN_STOPS,from)&&own(ROMAN_STOPS,to)&&from!==to&&
 Boolean(ROMAN_STOPS[from].marine)===Boolean(ROMAN_STOPS[to].marine)
const pair=(a,b)=>a<b?a+':'+b:b+':'+a
const known=new Set()
for(const a of Object.keys(ROMAN_STOPS))for(const b of Object.keys(ROMAN_STOPS))if(possible(a,b))known.add(pair(a,b))
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
const street=id=>[...(ROMAN_PATHS[id]?.slice(0,-1)||[]),point('rome')]
export function transitPath(from,to){
 if(!possible(from,to))return []
 if(marinePair.includes(from)){
  // Clear the player's mooring at z=0. Only transfer to the pedestrian
  // jetty at embarkation/disembarkation, not while the ferry is underway.
  const path=[point('junglePier'),[-161.75,-5.95],[148.5,-5.95],point('romePier')]
  return from==='romePier'?path.reverse():path
 }
 const a=street(from),b=street(to)
 while(a.length>1&&b.length>1&&same(a.at(-2),b.at(-2))){a.pop();b.pop()}
 // Capua's and Pompeii's branches, for instance, meet 164 m east of Rome.
 return [...a,...b.slice(0,-1).reverse()].map(p=>p.slice())
}
const network=new Map()
function service(from,to){
 const key=from+'>'+to,found=network.get(key)
 if(found)return found
 const marine=!!ROMAN_STOPS[from].marine
 const points=transitPath(from,to)
 if(marine){points.shift();points.pop()}
 const legs=[]
 let length=0
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i]
  const d=Math.hypot(u-x,v-z)
  if(d<.01)continue
  legs.push({x,z,dx:(u-x)/d,dz:(v-z)/d,start:length,end:length+d})
  length+=d
 }
 // A first market sale (151) covers a round trip through all four towns,
 // but frequent trips remain slower and costlier than a personal vehicle.
 const route={legs,length,marine,base:Math.ceil(length/(marine?32:42))+(marine?4:2)}
 network.set(key,route)
 return route
}
const duration=(route,fast)=>Math.ceil(route.length/(fast?22:route.marine?12:9))
const rate=(route,fast,discount=0)=>Math.round((route.base+(fast?3:0))*(1-discount))
const discount=state=>romanStatus(state).discount
function schedule(state,role,now,from,to,fast){
 const other=state.transit?.tickets?.[role==='host'?'guest':'host']
 const partner=other?.from===from&&other.to===to&&other.fast===fast&&other.depart>now+.15
 const depart=partner?other.depart:Math.ceil(now)+(fast?5:9)
 return {depart,arrive:depart+duration(service(from,to),fast)}
}
export function transitOptions(state,role,now,from){
 if(!roles.includes(role)||!stamp(now)||!own(ROMAN_STOPS,from))return []
 const list=[]
 for(const to of Object.keys(ROMAN_STOPS)){
  if(!possible(from,to))continue
  const route=service(from,to),name=ROMAN_STOPS[to].name
  const {depart,arrive}=schedule(state,role,now,from,to,false)
  const express=state.transit?.routes?.[pair(from,to)]===true
  const reduction=discount(state)
  list.push({from,to,name,marine:route.marine,express,fare:rate(route,false,reduction),fastFare:rate(route,true,reduction),
   depart,arrive,wait:Math.ceil(depart-now),duration:arrive-depart,fastDuration:duration(route,true),discount:reduction})
 }
 return list
}
// Position is a pure projection. Smooth the steering around corners but keep
// the axle on the surveyed centreline, including in the narrow Roman arcades.
function trace(route,d){
 const leg=route.legs.find(l=>l.end>=d)||route.legs.at(-1)
 const t=d-leg.start
 return {x:leg.x+t*leg.dx,z:leg.z+t*leg.dz}
}
export function transportAt(state,role,now){
 const ticket=state?.transit?.tickets?.[role]
 if(!ticket||!roles.includes(role)||!stamp(now)||!possible(ticket.from,ticket.to))return null
 const {from,to,boarded,fast,depart,arrive}=ticket
 const route=service(from,to)
 const stage=now<depart-(fast?4:7)?'waiting':now<depart?'ready':!boarded?'missed':now<arrive?'moving':'arrived'
 const t=stage==='arrived'?1:stage==='moving'?(now-depart)/(arrive-depart):0
 const distance=t*route.length
 const coach=trace(route,distance)
 const before=trace(route,Math.max(0,distance-2.2)),after=trace(route,Math.min(route.length,distance+2.2))
 const yaw=Math.atan2(after.x-before.x,after.z-before.z)
 const offset=role==='guest'?.38:-.38
 const arrived=stage==='arrived'
 const here=arrived?ROMAN_STOPS[to]:coach
 const remaining=stage==='waiting'?depart-(fast?4:7)-now:stage==='ready'?depart-now:stage==='moving'?arrive-now:0
 return {...ticket,stage,remaining,distance,name:ROMAN_STOPS[to].name,marine:!arrived&&route.marine,
  yaw,coachX:coach.x,coachZ:coach.z,lift:arrived?0:route.marine?.91:.46,
  x:here.x+offset*Math.cos(yaw),z:here.z-offset*Math.sin(yaw)}
}
const isMap=v=>v!=null&&typeof v==='object'&&!Array.isArray(v)
function validTicket(t){
 if(!isMap(t)||!possible(t.from,t.to)||!Number.isSafeInteger(t.depart)||!stamp(t.depart)||
   typeof t.boarded!=='boolean'||typeof t.fast!=='boolean'||!Number.isSafeInteger(t.fare))return false
 const route=service(t.from,t.to)
 return t.arrive===t.depart+duration(route,t.fast)&&t.fare>=rate(route,t.fast,.12)&&t.fare<=rate(route,t.fast)
}
export function normalizeRomanTransit(raw){
 const tickets={},routes={}
 if(isMap(raw?.routes))for(const k of known)if(raw.routes[k]===true)routes[k]=true
 for(const role of roles){
  const t=raw?.tickets?.[role]
  if(!validTicket(t)||t.fast&&!routes[pair(t.from,t.to)])continue
  const {from,to,depart,arrive,boarded,fast,fare}=t
  tickets[role]={from,to,depart,arrive,boarded,fast,fare}
 }
 return {tickets,routes}
}
export function validRomanTransit(raw){
 if(!isMap(raw)||Object.keys(raw).length!==2||!isMap(raw.tickets)||!isMap(raw.routes))return false
 for(const [k,v] of Object.entries(raw.routes))if(!known.has(k)||v!==true)return false
 for(const [role,t] of Object.entries(raw.tickets)){
  if(!roles.includes(role)||!validTicket(t)||Object.keys(t).length!==7||t.fast&&!raw.routes[pair(t.from,t.to)])return false
 }
 return true
}
export function applyRomanTransit(state,op,args,ctx){
 const {role,now,position,wallet}=ctx
 if(!roles.includes(role)||!stamp(now)||!Array.isArray(args))return no('Не удалось проверить билет.')
 const transit=state.transit||normalizeRomanTransit(null)
 const ticket=transit.tickets[role]
 const atStop=from=>close(position,ROMAN_STOPS[from])&&!position.ride&&!position.aboard&&!position.diving&&!position.swimming
 if(op==='transit.ticket'||op==='transit.express'){
  if(ticket)return no('У тебя уже есть билет.')
  const [from,to]=args,fast=op==='transit.express'
  if(args.length!==2||!possible(from,to))return no('Нет такого рейса.')
  if(!atStop(from))return no('Подойди к остановке пешком.')
  if(fast&&!transit.routes[pair(from,to)])return no('Сначала пройди этот маршрут обычным рейсом.')
  const route=service(from,to),fare=rate(route,fast,discount(state))
  if(!Number.isSafeInteger(wallet?.money)||wallet.money<fare)return no('На билет нужно '+fare+' ден.')
  const {depart,arrive}=schedule(state,role,now,from,to,fast)
  wallet.money-=fare
  transit.tickets[role]={from,to,depart,arrive,boarded:false,fast,fare}
  state.transit=transit
  return ok(ROMAN_STOPS[to].name+' · −'+fare+' ден. Посадка на этой же остановке.')
 }
 if(!ticket||args.length)return no('Нет действительного билета.')
 if(op==='transit.board'){
  if(ticket.boarded)return no('Место уже занято.')
  if(!atStop(ticket.from))return no('Вернись к остановке отправления.')
  if(now>=ticket.depart)Object.assign(ticket,schedule(state,role,now,ticket.from,ticket.to,ticket.fast))
  ticket.boarded=true
  return ok('Место '+(role==='host'?'I':'II')+' · '+ROMAN_STOPS[ticket.to].name+'. Отправление через '+Math.ceil(ticket.depart-now)+' с.')
 }
 if(op==='transit.leave'){
  if(ticket.boarded&&now<ticket.arrive)return no('Выход на конечной остановке.')
  if(!ticket.boarded){
   // A refund is allowed only for a never-boarded ticket, and only once.
   if(!Number.isSafeInteger(wallet?.money)||wallet.money<0||wallet.money+ticket.fare>1e9)return no('В кошельке нет места для возврата.')
   delete transit.tickets[role]
   wallet.money+=ticket.fare
   return ok('Билет возвращён · +'+ticket.fare+' ден.')
  }
  const {x,z,yaw}=transportAt(state,role,now)
  transit.routes[pair(ticket.from,ticket.to)]=true
  delete transit.tickets[role]
  return {...ok(ROMAN_STOPS[ticket.to].name+' · маршрут экспресса открыт.'),x,z,yaw}
 }
 return no('Неизвестная операция на линии.')
}
