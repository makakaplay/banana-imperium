// Meridiana • two-seat public coaches and the narrow harbour ferry.
// Meshes are baked per moving assembly. Never one draw per spoke or fitting.
import {Group,MeshStandardMaterial,DoubleSide} from 'three'
import {Model} from './marine/kit.js'
import {ROMAN_STOPS,transportAt} from './roman-transit.js'
const {cos,sin,PI}=Math,tau=PI*2,sides=[-1,1]
const ivory=0xffefcf,red=0xa23e32,sea=0x1b6364,bronze=0xad6734,brass=0xe6b554,
 ink=0x222d3b,cedar=0x733e29,warm=0xb87443,dark=0x412923,linen=0xe7d4a9
const pin=(m,x,y,z,h,r,c,q=r,n=8)=>m.rod([x,y,z],[x,y+h,z],r,c,q,n)
const wire=(m,a,b,r,c)=>m.rod(a,b,r,c,r,5,false)
function ring(m,point,n,w,c,spokes=0,center=null){
 for(let i=0;i<n;i++){
  const p=point(i*tau/n),q=point((i+1)*tau/n)
  wire(m,p,q,w,c)
  if(spokes>0&&i%spokes===0)wire(m,center,p,w*.57,brass)
 }
}
function oval(m,x,y,z,rx,ry,rz,c,n=8){
 const p=(a,t)=>[x+rx*cos(a)*cos(t),y+ry*sin(t),z+rz*sin(a)*cos(t)]
 for(let i=0;i<n;++i){
  const u=tau*i/n,v=tau*(i+1)/n
  for(let j=0;j<4;++j){
   const b=(j-2)*PI/4,t=b+PI/4
   if(!j)m.tri(p(u,b),p(u,t),p(v,t),c)
   else if(j===3)m.tri(p(u,b),p(u,t),p(v,b),c)
   else m.quad(p(u,b),p(u,t),p(v,t),p(v,b),c)
  }
 }
}
function mast(m,x,z,y,c){
 pin(m,x,y,z,.89,.029,brass)
 pin(m,x,y+.858,z,.18,.07,brass,.012)
 m.quad([x,y+.8,z],[x+.331,y+.762,z+.061],[x+.343,y+.437,z+.1],[x,y+.492,z],c)
 m.tri([x+.331,y+.762,z+.061],[x+.634,y+.628,z-.022],[x+.343,y+.437,z+.1],ivory)
}
function driver(m,x,y,z,c){
 // Seated coachman, relaxed shoulders, wrapped turban and sash.
 pin(m,x,y,z,.46,.184,c,.204)
 pin(m,x,y+.094,z,.076,.207,brass,.208)
 oval(m,x,y+.579,z,.135,.168,.135,0xc58254)
 pin(m,x,y+.637,z,.106,.161,linen,.118,10)
 pin(m,x,y+.66,z,.041,.163,c,.158,10)
 for(const d of sides){
  const u=x+d*.14
  oval(m,x+d*.052,y+.595,z+.122,.015,.02,.012,dark,5)
  wire(m,[u,y+.39,z],[u+d*.104,y+.189,z+.16],.071,ivory)
  wire(m,[u+d*.104,y+.189,z+.16],[u+d*.02,y+.27,z+.411],.052,0xc58254)
  wire(m,[u,y+.022,z],[u,y-.027,z+.236],.096,c)
  wire(m,[u,y-.04,z+.236],[u,y-.23,z+.238],.062,dark)
 }
}
function roadSign(m,seaStop){
 const paint=seaStop?sea:red
 pin(m,0,0,0,.17,.265,0xcdab7b,.228)
 pin(m,0,.17,0,.32,.151,bronze,.09)
 pin(m,0,.43,0,2.52,.072,ink,.055)
 for(const h of [.475,1.072,2.065,2.937])pin(m,0,h,0,.086,.099,brass)
 const center=[0,2.55,0]
 m.rod([0,2.55,-.075],[0,2.55,.075],.442,brass,.442,14)
 m.rod([0,2.55,-.085],[0,2.55,.085],.387,paint,.387,14)
 for(const u of [-.102,.102]){
  if(seaStop){
   m.tri([-.215,2.53,u],[.047,2.53,u],[.047,2.799,u],ivory)
   m.tri([.087,2.531,u],[.217,2.531,u],[.087,2.704,u],linen)
   m.quad([-.25,2.49,u],[.245,2.49,u],[.166,2.4,u],[-.147,2.4,u],brass)
  }else{
   ring(m,a=>[.234*cos(a),center[1]+.234*sin(a),u],16,.026,ivory,2,[0,center[1],u])
  }
 }
 pin(m,0,2.98,0,.212,.086,brass,.023)
 for(const side of sides){
  const x=.14*side
  m.quad([0,1.97,-.01],[x,1.97,-.01],[x,1.24,.017],[0,1.144,.021],paint)
  wire(m,[x,1.97,.01],[x,1.24,.037],.014,brass)
 }
}
function wheels(m){
 for(const side of sides){
  const x=.892*side
  ring(m,t=>[x,.407*cos(t),.407*sin(t)],18,.057,ink)
  ring(m,t=>[x+side*.053,.404*cos(t),.404*sin(t)],18,.023,bronze,2,[x,0,0])
  m.rod([x-.132,0,0],[x+.132,0,0],.123,brass,.122)
  m.rod([x-.148,0,0],[x+.148,0,0],.075,cedar,.073)
 }
}
function pony(m){
 const colt=0xaf6340
 oval(m,0,1.018,2.48,.333,.363,.789,colt,12)
 oval(m,0,1.04,2.078,.331,.369,.412,colt)
 m.rod([0,1.079,2.886],[0,1.72,3.126],.278,colt,.157,10)
 oval(m,0,1.727,3.212,.188,.18,.223,colt)
 m.rod([0,1.73,3.236],[0,1.539,3.534],.161,colt,.12,10)
 oval(m,0,1.54,3.53,.145,.112,.129,dark)
 for(const s of sides){
  wire(m,[.181*s,1.724,3.238],[.111*s,1.594,3.46],.025,dark)
  m.rod([s*.092,1.848,3.142],[s*.14,2.033,3.073],.068,colt,.012,6)
  oval(m,s*.165,1.764,3.277,.037,.036,.034,ink,6)
  oval(m,s*.186,1.778,3.287,.014,.013,.012,ivory,5)
  m.rope([s*.144,1.53,3.47],[s*.16,1.369,1.361],.013,dark,.285,7)
  wire(m,[s*.436,.572,1.119],[s*.382,.901,2.898],.04,warm)
  wire(m,[s*.382,.901,2.898],[s*.283,1.29,2.815],.045,red)
 }
 for(let i=0;i<7;i++){
  const y=1.301+i*.078,z=2.544+i*.071
  m.rod([0,y,z+.064],[0,y+.122,z-.068],.092,dark,.046,6)
 }
 m.rod([0,1.223,1.796],[0,.491,1.472],.072,dark,.12)
 m.rod([0,.508,1.471],[0,.371,1.37],.125,dark,.031)
 ring(m,t=>[.339*cos(t),1.032+.37*sin(t),2.502],12,.041,dark)
 ring(m,t=>[.334*cos(t),1.256+.076*sin(t),2.914+.314*sin(t)],12,.047,red)
 pin(m,0,1.123,3.193,.116,.089,brass,.055)
}
function coach(mat,fast){
 const g=new Group(),m=new Model(),c=fast?sea:red
 g.name=fast?'Меридиана · экспресс':'Меридиана · экипаж'
 m.box(0,.41,0,1.47,.104,2.337,cedar)
 for(let i=0;i<8;i++)m.box((i-3.5)*.181,.472,0,.176,.041,2.306,i%2?warm:bronze)
 m.box(0,.68,-.103,1.392,.318,.438,dark)
 m.box(0,.894,-.093,1.446,.138,.534,c)
 m.box(0,.931,-.377,1.456,.393,.123,c)
 m.box(0,.847,.876,1.435,.564,.34,cedar)
 for(const z of [-.718,.718])m.rod([-.91,.46,z],[.91,.46,z],.086,dark)
 for(const side of sides){
  const x=side*.748
  for(const z of [-1.078,1.06]){
   pin(m,x,.432,z,.857,.051,bronze)
   pin(m,x,1.289,z,.101,.078,brass,.026)
  }
  m.box(x,.715,-.343,.081,.474,1.44,c)
  for(const h of [.54,.942,1.135])wire(m,[x,h,-1.054],[x,h,1.041],.036,brass)
  for(let i=0;i<4;i++){
   const k=i*.333-.858,a=x+side*.045
   m.quad([a,.735,k-.122],[a,.857,k],[a,.735,k+.122],[a,.617,k],i%2?brass:ivory)
  }
  m.box(x,.29,.546,.265,.068,.594,warm)
 }
 for(let j=0;j<7;j++)m.box((j-3)*.204,.707,-1.046,.202,.493,.091,j%2?red:c)
 m.box(0,.958,-1.046,1.52,.056,.134,brass)
 for(let i=0;i<7;i++)pin(m,(i-3)*.19,.695,-1.111,.079,.04,brass)
 mast(m,-.746,1.106,1.268,c)
 driver(m,0,1.112,.851,sea)
 pony(m)
 g.add(m.mesh('Корпус экипажа',mat))
 const pair=new Model();wheels(pair)
 const front=pair.mesh('Спицы · передняя ось',mat),back=front.clone()
 front.position.set(0,.462,.718);back.position.set(0,.462,-.718);g.add(front,back)
 const legs=[]
 for(const d of sides){
  const joint=new Model()
  for(const side of sides){
   const x=side*d*.181
   const z=side*.421
   joint.rod([x,.013,z],[x,-.351,z+.052*side],.107,0xa6603b,.067,7)
   joint.rod([x,-.34,z+.052*side],[x,-.744,z-.054*side],.061,0x844831,.038,7)
   pin(joint,x,-.813,z-.054*side,.107,.079,dark,.061,6)
  }
  const link=joint.mesh('Рысь · '+d,mat)
  link.position.set(0,.817,2.489);legs.push(link);g.add(link)
 }
 g.userData.move=(distance,t)=>{
  front.rotation.x=back.rotation.x=distance/.462
  const stride=sin(distance*1.41)*.38
  legs[0].rotation.x=stride;legs[1].rotation.x=-stride
  g.rotation.z=.008*sin(distance*1.71)
 }
 return g
}
function ferry(mat,fast){
 const g=new Group(),m=new Model(),accent=fast?red:sea
 g.name='Меридиана · прибрежный паром'
 const section=(t,s,y)=>{
  const z=(t-.5)*5.642,d=Math.pow(Math.abs(2*t-1),2.2)
  return [s*(1.053-.884*d)*(.67+y*.33),-.295+y*1.181+d*.532*y,z]
 }
 for(let j=0;j<14;j++){
  const a=j/14,b=(j+1)/14
  for(const side of sides){
   for(let p=0;p<4;p++){
    const u=p*.25,v=u+.25
    m.quad(section(a,side,u),section(b,side,u),section(b,side,v),section(a,side,v),[cedar,accent,accent,warm][p])
    wire(m,section(a,side,u),section(b,side,u),.021,p===2?brass:cedar)
   }
   wire(m,section(a,side,1),section(b,side,1),.052,ivory)
   wire(m,section(a,side,.88),section(b,side,.88),.035,brass)
  }
  const plank=(u,s)=>[section(u,s,1)[0],.872,section(u,s,1)[2]]
  m.quad(plank(a,-1),plank(a,1),plank(b,1),plank(b,-1),j%2?0xb77743:0xbb8850)
 }
 for(const s of sides){
  m.box(0,.614,2.82*s,.318,1.626,.073,cedar)
  pin(m,0,1.144,2.81*s,.48,.083,bronze,.103)
  for(const z of [-1.25,1.25])pin(m,s*.772,.852,z,.494,.04,warm)
  m.rope([s*.772,1.329,-1.25],[s*.772,1.329,1.25],.022,linen,.189,7)
 }
 m.box(0,1.151,-.099,1.452,.51,.454,accent)
 m.box(0,1.364,-.134,1.534,.071,.505,ivory)
 m.box(0,1.094,1.258,1.302,.442,.41,cedar)
 driver(m,0,1.311,1.239,red)
 mast(m,-.591,1.728,1.243,accent)
 g.add(m.mesh('Палуба · пассажирская',mat))
 const oars=[]
 for(const s of sides){
  const blade=new Model()
  for(let j=-1;j<=1;j++){
   const z=j*.89
   wire(blade,[s*.719,.592,z],[-s*.603,-.896,z],.029,warm)
   blade.rod([-s*.522,-.827,z],[-s*.879,-1.19,z],.054,ivory,.119,6)
  }
  const row=blade.mesh('Вёсла',mat)
  row.position.set(-s*1.01,.944,0);oars.push(row);g.add(row)
 }
 g.userData.move=(distance,t)=>{
  for(const row of oars)row.rotation.x=.417*sin(distance*.785)
  g.rotation.z=.022*sin(t*2.761)
  g.rotation.x=.018*sin(t*1.861)
 }
 return g
}
export function createRomanTraffic({scene,world,quality}){
 const root=new Group()
 root.name='Римские линии · Меридиана'
 scene.add(root)
 const mat=new MeshStandardMaterial({vertexColors:true,roughness:.79,side:DoubleSide})
 const signs=new Map(),vehicles=new Map()
 const free=node=>{
  node.removeFromParent()
  const ships=new Set()
  node.traverse(obj=>{if(obj.geometry)ships.add(obj.geometry)})
  for(const geo of ships)geo.dispose()
 }
 let range=65
 const setQuality=q=>{range=q==='low'?42:q==='high'||q==='ultra'?91:65}
 setQuality(quality)
 const stops=Object.values(ROMAN_STOPS)
 // The kiosk sits to one side of the road; the stop itself is the place to
 // wait for a coach. The combined marker is visible from both approaches.
 function frame(state,role,now,pos){
  if(!pos||!Number.isFinite(now))return
  for(const p of stops){
   const d=Math.hypot(pos.x-p.x,pos.z-p.z)
   let sign=signs.get(p.id)
   if(d>range){
    if(sign){free(sign);signs.delete(p.id)}
    continue
   }
   if(!sign){
    const m=new Model();roadSign(m,p.marine)
    sign=m.mesh((p.marine?'Паром · ':'Экипажи · ')+p.name,mat)
    const side=p.id==='rome'?1.293:0,x=p.x+side,z=p.z+(p.marine?-.769:p.id==='rome'?.045:1.324)
    sign.position.set(x,world.height(x,z),z)
    root.add(sign);signs.set(p.id,sign)
   }
   sign.rotation.y=Math.atan2(pos.x-sign.position.x,pos.z-sign.position.z)
  }
  const keep=new Set()
  for(const owner of [role,role==='host'?'guest':'host']){
   const trip=transportAt(state,owner,now)
   if(!trip||trip.stage==='missed'||trip.stage==='arrived'||trip.stage==='waiting'&&!trip.boarded)continue
   const {from,to,depart,fast,coachX:x,coachZ:z,marine}=trip
   const key=from+'>'+to+'@'+depart+(fast?':express':'')
   if(keep.has(key)||Math.hypot(x-pos.x,z-pos.z)>range+17)continue
   keep.add(key)
   let v=vehicles.get(key)
   if(!v){
    v=marine?ferry(mat,fast):coach(mat,fast)
    v.userData.line=key
    vehicles.set(key,v);root.add(v)
   }
   v.position.set(x,marine?.036+.044*sin(now*2.49):world.height(x,z)+.021,z)
   v.rotation.y=trip.yaw
   v.userData.move(trip.distance,now)
  }
  for(const [key,v] of vehicles)if(!keep.has(key)){free(v);vehicles.delete(key)}
 }
 function dispose(){
  for(const v of [...signs.values(),...vehicles.values()])free(v)
  signs.clear();vehicles.clear();root.removeFromParent();mat.dispose()
 }
 return {frame,setQuality,dispose}
}
