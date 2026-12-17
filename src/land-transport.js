import {createParkingVisual,distantDisplay} from './parking-visual.js';
import * as T from 'three';
import {coach,cartWheel} from './adventure-motors.js';
import {setGrip} from './duo-grip.js';
import {PAINTS,LAND_CATALOG,PARKING,hubLocation,canDrive,rideSlot} from './adventure-garage.js';
import { Model, clamp } from './marine/kit.js';

// Same units as the walker: Y up, local +Z forward. Paid rides and sale exhibits share
// meshes; only a title-backed slot can participate in a normal driving lease.
const types = Object.freeze({
  bike:  {...LAND_CATALOG.bike, r:.337, axles:[-.61,.72], lift:.195, pillion:.262, offset:[0,-.726]},
  moto:  {...LAND_CATALOG.moto, r:.351, axles:[-.70,.81], lift:.216, pillion:.294, offset:[0,-.716]},
  dune: {...LAND_CATALOG.dune,r:.372,track:.829,axles:[-.915,.943],lift:.21,pillion:.21,offset:[.376,0]},
  jeep: {...LAND_CATALOG.jeep,r:.42,track:.911,axles:[-1.017,1.041],lift:.21,pillion:.21,offset:[.376,0]},
  chariot: {...LAND_CATALOG.chariot,r:.515,track:.916,axles:[0],lift:.2,pillion:.2,offset:[.376,0]},
  quad: {...LAND_CATALOG.quad,r:.329,track:.521,axles:[-.70,.76],lift:.215,pillion:.294,offset:[0,-.716]},
  buggy: {track:.899,...LAND_CATALOG.buggy, r:.364, axles:[-.91,.914], lift:.20, pillion:.20, offset:[.376,0]},
});
const parking=PARKING;
export const LAND_PARKING=parking.map(([id,x,z,yaw,owned],slot)=>({id,x,z,yaw,slot,owned:!!owned})).filter(o=>!o.owned);
const sideBySide=id=>id==='buggy'||id==='jeep'||id==='chariot'||id==='dune';
const tau=2*Math.PI, {cos,sin,abs}=Math;
const sides=[-1,1];
const charcoal=0x20232b, tire=0x252631, graphite=0x36333b, steel=0xa7bab5,
      leather=0x763823, brass=0xe6a13d, amber=0xffb521, yellow=0xffda30, lemon=0xffed84,
      teal=0x176559, dark=0x123a39, jade=0x3e9b75, enamel=0xfff0cc, red=0xd33f27;
const point=(x,r,a)=>[x,r*cos(a),r*sin(a)];
const isVehicle=id=>typeof id==='string'&&Object.hasOwn(types,id);
export const landRideName=id=>isVehicle(id)?types[id].name:'';
const validKey=id=>typeof id==='string'&&/^[0-9a-f]{24}$/.test(id);
let rideNumber=0;
const ridePrefix=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');

// Each actual driver gets a new lease when mounting. Only a passenger riding
// that exact lease may be rendered in seat 2 (no stale packet can reattach).
export function normalizeLandSeat(seat){
  if(!seat||!validKey(seat.key))return null;
  if(seat.role==='passenger')return {role:'passenger',key:seat.key};
  if(seat.role==='driver'&&isVehicle(seat.type)&&Number.isInteger(seat.slot)&&parking[seat.slot]?.[0]===seat.type){
    const angle=(a,limit)=>Number.isFinite(a)?clamp(a,-limit,limit):0;
    return {role:'driver',key:seat.key,type:seat.type,slot:seat.slot,pitch:angle(seat.pitch,.35),bank:angle(seat.bank,.3)};
  }
  return null;
}

export function canBoardLandPassenger(pose,position){
  if(!position||pose?.seat?.role!=='driver'||pose.aboard||pose.swimming||pose.airborne||pose.speed>2.65)return false;
  return Math.hypot(pose.x-position.x,pose.z-position.z)<3.05&&abs(pose.y-position.y)<.9;
}

// Prefer either side of the chassis, then wider ground on the same level.
// Stepping off into a river/rock/platform edge is never an acceptable fallback.
export function findLandPassengerExit(world,anchor,fallback){
  function clear(x,z,y0,drop){
    if(!Number.isFinite(x+z+y0)||abs(x)>=938.65||abs(z)>=548.65)return null;
    const y=world.height(x,z);
    if(!Number.isFinite(y)||y<.12||abs(y-y0)>drop||world.solid?.(x,z,.44,y))return null;
    for(const [a,b] of [[.33,0],[-.33,0],[0,.33],[0,-.33],[.24,.24],[-.24,.24],[.24,-.24],[-.24,-.24]]){
      const h=world.height(x+a,z+b);
      if(!Number.isFinite(h)||h<.1||abs(h-y)>.4)return null;
    }
    return {x,y,z};
  }
  if(anchor&&Number.isFinite(anchor.x+anchor.z+anchor.yaw)){
    const {x,z,yaw}=anchor;
    const f=world.height(x,z);
    if(f>=.12)for(const d of [1.32,1.66,2.139,2.91,3.8,5.08])
      for(const a of [1.4,-1.4,1.81,-1.81,2.54,-2.54,Math.PI,0]){
        const safe=clear(x+d*sin(yaw+a),z+d*cos(yaw+a),f,.82);
        if(safe)return safe;
      }
  }
  if(fallback)return clear(fallback.x,fallback.z,fallback.y,1.3);
  return null;
}

export function placeLandRider(group,vehicle,id,passenger=false){
  if(!group||!vehicle||!isVehicle(id))return false;
  const [x,z]=passenger?types[id].offset:[sideBySide(id)?-.376:0,0];
  vehicle.updateWorldMatrix(true,false);
  group.position.set(x,0,z).applyMatrix4(vehicle.matrixWorld);
  group.rotation.set(vehicle.rotation.x,vehicle.rotation.y,vehicle.rotation.z,'YXZ');
  return true;
}

// Lathe the tyre, colour-banded sidewalls and aluminium rim together. Both
// tyres on a car axle share one draw; wheels rotate about the axle, not origin.
function wheel(m,id,x,r){
  const cycle=id==='bike',car=!!types[id].track,w=cycle?.037:car?.144:.109,
        inner=r*(cycle?.78:car?.583:.64);
  const profile=[
    [-w*.58,inner-.014,brass],[-w*.69,inner,steel],[-w*.68,inner+.015,graphite],
    [-w*.92,inner+.023,cycle?enamel:tire],[-w,r*.937,cycle?charcoal:tire],
    [-w*.78,r*.981,tire],[-w*.49,r,tire],[w*.49,r,tire],[w*.78,r*.981,charcoal],
    [w,r*.937,cycle?enamel:tire],[w*.92,inner+.023,graphite],[w*.68,inner+.015,steel],
    [w*.69,inner,brass],[w*.58,inner-.014,steel],[-w*.58,inner-.014,steel]
  ];
  for(let i=0;i<28;i++){
    const a=tau*i/28,b=a+tau/28;
    for(let n=1;n<profile.length;n++){
      const [u,h,col]=profile[n-1], [v,k]=profile[n];
      m.quad(point(x+u,h,a),point(x+v,k,a),point(x+v,k,b),point(x+u,h,b),col);
    }
    if(!cycle&&i%2===0)for(const d of sides){
      const top=(l,t)=>point(x+w*d*l,r+.003,a+t*.109);
      m.quad(top(0,0),top(.69,.48),top(.69,1.18),top(0,.68),0x403f41);
    }
  }
  const hub=cycle?.034:car?.111:.079;
  m.rod([x-w,0,0],[x+w,0,0],hub,graphite,hub,12);
  for(const s of sides){
    m.rod([x+w*.91*s,0,0],[x+w*1.08*s,0,0],hub,steel,hub*.84,12);
    m.rod([x+w*1.08*s,0,0],[x+w*1.21*s,0,0],hub*.61,brass,hub*.60,9);
  }
  const n=cycle?14:car?6:8;
  for(let j=0;j<n;j++){
    const a=tau*j/n,offset=j%2?1:-1;
    if(cycle)m.rod(point(x+w*.68*offset,hub,a+.42),point(x,inner,a),.004,steel,.004,4,false);
    else {
      for(const s of sides){
        const p=point(x+w*.78*s,hub*.86,a-.32),q=point(x+w*.78*s,hub*.86,a+.21),
              b=point(x+w*.55*s,inner,a+.38),c=point(x+w*.55*s,inner,a+.14);
        m.quad(p,q,b,c,car?enamel:brass);
        const t=point(x,inner,a+.38),u=point(x,hub*.86,a+.21);
        m.quad(q,u,t,b,graphite);
      }
    }
  }
}

// Sculpted longitudinal profiles, with an optional superellipse for broad
// bonnet panels. Lower flanks darken towards the keel rather than flat paint.
function shell(m,x,rows,paint,square=.93,n=12){
  let last;
  const curve=t=>Math.sign(t)*Math.pow(abs(t),square);
  for(const [z,y,w,h,coat=paint] of rows){
    const row=Array.from({length:n},(_,i)=>[x+w*curve(cos(tau*i/n)),y+h*curve(sin(tau*i/n)),z]);
    if(last)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      m.quad(last[i],last[j],row[j],row[i],coat,.88+.13*sin(tau*(i+.5)/n));
    }
    last=row;
  }
}
function fruit(m,x,y,z,size=1,paint=yellow){
  shell(m,x,[[-.21,.126,.001,.001],[-.192,.093,.017,.024,0x714523],
    [-.145,.04,.031,.042],[-.06,.005,.047,.045],[.035,.001,.045,.045],
    [.114,.027,.039,.037],[.18,.087,.021,.027],[.196,.13,.014,.016,0x85a743],
    [.202,.14,.001,.001,0x514229]].map(([u,v,a,b,c])=>[z+size*u,y+size*v,a*size,b*size,c]),paint,.92,7);
}
function lamp(m,x,y,z,r,dir=1){
  const lens=dir>0?0xffefb4:0xfc4235;
  m.rod([x,y,z-r*.93*dir],[x,y,z],r*.72,charcoal,r*1.07,12);
  m.rod([x,y,z],[x,y,z+r*.22*dir],r*1.08,brass,r,12);
  m.rod([x,y,z+r*.22*dir],[x,y,z+r*.46*dir],r*.88,lens,r*.67,12);
  m.rod([x-r*.21,y+r*.25,z+r*.46*dir],[x-r*.21,y+r*.25,z+r*.47*dir],r*.19,enamel,r*.16,7);
}
function fender(m,x,y,z,w,paint){
  const r=y+.048, at=(u,dr,a)=>[x+u,y+cos(a)*(r+dr),z+sin(a)*(r+dr)];
  for(let j=0;j<14;j++){
    const a=-1.23+2.42*j/14,b=a+2.42/14;
    m.quad(at(-w,0,a),at(-w,0,b),at(w,0,b),at(w,0,a),paint);
    for(const d of sides){
      const edge=(t,l)=>at(d*w*(1+.06*l),-.035*l,t);
      m.quad(edge(a,0),edge(b,0),edge(b,1),edge(a,1),paint,.69);
      m.quad(edge(a,1),edge(b,1),edge(b,1.33),edge(a,1.33),brass);
    }
  }
}
function saddle(m,thick){
  const h=thick?.677:.663, w=thick?.152:.135;
  shell(m,0,[[-(thick?.56:.226),h+.032,.001,.001],[-(thick?.497:.167),h+.02,w,.058],
    [-.054,h,w,.055],[.074,h,w*.66,.034],[.122,h,.002,.001]],leather,.62);
  for(const d of sides)m.rod([d*w*.94,h+.025,-.162],[d*w*.87,h+.013,0],.007,0xe29b5d,.006,5);
}
function steering(m,moto){
  for(const d of sides){
    m.rod([.024*d,.963,.539],[.244*d,1.044,.537],.023,steel,.019,7);
    m.rod([d*.237,1.044,.537],[d*.465,1.04,.488],.03,leather,.029,9);
    m.rod([d*.453,1.04,.492],[d*.474,1.04,.487],.032,brass,.032,8);
    m.rod([d*.251,1.031,.54],[d*.436,1.01,.57],.01,steel,.008,5);
    m.rope([d*.232,1.032,.547],[d*.043,.712,.65],.006,charcoal,.104,6);
    if(moto){
      m.rod([d*.23,1.04,.54],[d*.393,1.198,.61],.012,steel,.01,6);
      m.rod([d*.394,1.194,.59],[d*.394,1.194,.619],.063,charcoal,.052,9);
      m.rod([d*.394,1.194,.581],[d*.394,1.194,.589],.054,0xa9d7dc,.054,9);
    }
  }
}
function cycle(m){
  const {r,axles:[rear,front]}=types.bike;
  fender(m,0,r,rear,.052,teal);fender(m,0,r,front,.052,teal);
  for(const s of sides){
    const hub=[s*.056,r,rear];
    m.rod(hub,[s*.042,.592,-.093],.019,teal,.021);
    m.rod(hub,[s*.054,.31,.098],.024,teal,.023);
    m.rod([s*.07,r,front],[s*.022,.751,.589],.017,teal,.032);
    m.rod([s*.016,.481,-.061],[s*.016,.79,.555],.013,brass,.013);
    for(const d of sides)m.rod([s*.078,r+.054*d,rear],[s*.078,.31+.094*d,.093],.006,graphite,.006,4);
  }
  // The down tube follows a banana silhouette; separate brown flower tip and
  // green stem carry all the way through to the headset.
  shell(m,0,[[-.345,.527,.001,.002],[-.306,.483,.026,.037,0x5d331c],[-.215,.404,.048,.061],
    [-.082,.349,.067,.071],[.08,.332,.068,.071],[.211,.361,.064,.071],[.36,.44,.066,.075],
    [.49,.577,.054,.064],[.544,.683,.034,.054],[.564,.741,.027,.044,jade],[.564,.753,.002,.001,teal]],yellow);
  m.rod([0,.297,.099],[0,.65,-.11],.03,teal,.025);
  m.rod([0,.611,.651],[0,.985,.535],.027,steel,.023);
  m.rod([0,.65,.64],[0,.902,.559],.043,teal,.041);
  m.rod([0,.885,.565],[0,.917,.554],.045,brass,.042);
  saddle(m,false);steering(m,false);
  pillionSaddle(m,false);
  // Woven front basket with a tiny crop, distinct from collectible bunches.
  for(const s of sides){
    m.rod([s*.14,.774,.65],[s*.043,.779,.606],.012,graphite);
    for(let j=0;j<5;j++){
      const y=.779+.048*j, w=.16+j*.009,d=.122+j*.007;
      m.box(0,y,.787+d*s,w*2,.021,.014,j%2?0xa76635:0xd19c56);
      m.box(s*w,y,.787,.018,.021,d*2,0xbe8243);
    }
    for(const u of [-1,0,1])m.rod([s*.16,.77,.787+u*.124],[s*.203,.989,.787+u*.153],.012,leather,.01,5);
  }
  for(const i of [-1,0,1])fruit(m,.084*i,.936+(i===0?.049:0),.792,.8,i===0?lemon:yellow);
  lamp(m,0,.891,.969,.061);lamp(m,0,.616,-.914,.037,-1);
}
function pillionSaddle(m,moto){
  const y=moto?.790:.757,z=moto?-.698:-.729,w=moto?.17:.162;
  shell(m,0,[[z-.253,y+.011,.003,.001],[z-.207,y,w,.064],
    [z-.108,y+.012,w*1.03,.062],[z+.116,y-.008,w*.86,.062],
    [z+.184,y-.017,w*.61,.038],[z+.19,y-.017,.003,.001]],leather,.5);
  for(const s of sides){
    m.rod([s*w,.723,z-.172],[s*w,.713,z+.105],.018,teal);
    m.rod([s*w*.84,.725,z-.07],[s*.077,.378,z-.011],.017,steel);
    m.rod([s*w*.88,.732,z+.094],[s*.073,.475,z+.285],.016,graphite);
    m.rod([s*w*.93,.735,z+.118],[s*.24,.872,z+.143],.013,steel);
    m.rod([s*.24,.872,z+.143],[s*.237,.886,z+.219],.021,graphite,.019);
    m.rod([s*.237,.886,z+.219],[s*w*.95,.736,z+.222],.012,brass);
    m.rod([s*.092,.378,z+.151],[s*.287,.361,z+.147],.022,graphite,.022,6);
    m.rod([s*.257,.361,z+.148],[s*.295,.361,z+.146],.023,brass,.019,6);
    for(let i=0;i<5;i++){
      const a=i/5, d=z-.16+a*.29;
      m.rod([s*w*.985,y+.034,d],[s*w*.971,y+.035,d+.016],.004,0xdd9759,.004,4,false);
    }
  }
}
function crank(m){
  m.rod([-.22,0,0],[.22,0,0],.015,steel);
  m.rod([.062,0,0],[.084,0,0],.095,brass,.095,14);
  m.rod([.084,0,0],[.086,0,0],.072,graphite,.072,14);
  for(const s of sides){
    m.rod([s*.154,0,0],[s*.171,s*.093,0],.014,steel,.013,6);
    m.rod([s*.163,s*.093,0],[s*.297,s*.093,0],.021,graphite,.021,7);
    m.rod([s*.274,s*.093,0],[s*.301,s*.093,0],.022,amber,.022,7);
  }
}
function motorcycle(m){
  const {r,axles:[rear,front]}=types.moto;
  fender(m,0,r,rear,.126,dark);fender(m,0,r,front,.122,yellow);
  for(const d of sides){
    const hub=[.137*d,r,rear],hinge=[.121*d,.393,-.134];
    m.rod(hub,hinge,.038,graphite,.052);
    m.rod(hub,[d*.143,.63,-.389],.026,steel,.026);
    for(let j=1;j<=6;j++){
      const t=j/8,z=rear+.312*t,y=r+.279*t;
      m.rod([d*.143,y,z],[d*.143,y+.012,z+.013],.043,red,.043,7);
    }
    m.rod([d*.137,r,front],[d*.114,.981,.563],.026,steel,.023);
    m.rod([d*.137,r,front],[d*.13,.617,.705],.037,graphite,.036);
    m.rod([d*.128,.63,.695],[d*.114,.958,.568],.036,brass,.036);
    m.rod([d*.081,.61,-.424],[d*.118,.27,.11],.029,teal,.029);
    m.rod([d*.118,.27,.11],[d*.095,.721,.507],.031,teal,.033);
    m.rod([d*.072,.63,-.42],[d*.086,.677,.538],.022,teal,.024);
    m.rod([d*.073,.355,.11],[d*.26,.355,.11],.024,charcoal,.027);
    m.rod([d*.153,.222,.21],[d*.214,.281,-.249],.028,steel,.033);
    m.rod([d*.214,.281,-.249],[d*.236,.423,-.897],.051,steel,.074,10);
    m.rod([d*.236,.423,-.897],[d*.241,.441,-.957],.073,brass,.077,10);
    m.rod([d*.241,.441,-.957],[d*.242,.447,-.968],.058,charcoal,.057,10);
    m.rod([d*.16,.504,-.431],[d*.165,.548,-.45],.046,red,.042);
    m.rod([d*.1,.89,.645],[d*.201,.89,.701],.035,amber,.036);
  }
  // Twin ribbed cylinders and the tank carry the same coachwork stripe.
  m.rod([-.168,.373,-.006],[.168,.373,-.006],.152,graphite,.152,12);
  for(const d of sides){
    m.rod([d*.166,.373,-.006],[d*.193,.373,-.006],.119,steel,.105,12);
    m.rod([d*.193,.373,-.006],[d*.204,.373,-.006],.073,graphite,.073,10);
    for(let i=0;i<5;i++){
      const a=i*.031;
      m.rod([d*.065,.416+a,.121+a],[d*.065,.435+a,.14+a],.092,i%2?steel:charcoal,.088,7);
    }
    shell(m,d*.164,[[-.617,.558,.003,.001],[-.502,.557,.071,.087],[-.31,.545,.057,.086],
      [-.216,.535,.002,.012]],dark,.54,8);
  }
  shell(m,0,[[-.102,.625,.007,.008],[.079,.651,.133,.085],[.218,.691,.184,.146],
    [.399,.709,.196,.146],[.51,.722,.114,.091],[.574,.706,.01,.001]],amber);
  for(const d of sides)fruit(m,d*.182,.68,.311,.526,lemon);
  m.rod([0,.826,.324],[0,.863,.324],.051,steel,.048,12);
  saddle(m,true);steering(m,true);pillionSaddle(m,true);
  lamp(m,0,.898,.767,.141);lamp(m,0,.675,-.966,.058,-1);
  m.box(0,.574,-.963,.219,.098,.014,enamel);
  m.box(0,.574,-.972,.12,.021,.004,charcoal);
}
function pickup(m){
  // Widen the coachwork, not the cabin furnishings, so both bucket seats
  // retain useful elbow room without stretching the steering wheel.
  const wrap=(fn,values)=>m[fn](...values);
  const xw=1.34, p=([x,y,z])=>[x*xw,y,z];
  const wide={
    rod:(a,b,...rest)=>wrap('rod',[p(a),p(b),...rest]),
    rope:(a,b,...rest)=>wrap('rope',[p(a),p(b),...rest]),
    box:(x,y,z,w,...rest)=>wrap('box',[x*xw,y,z,w*xw,...rest]),
    quad:(a,b,c,d,...rest)=>wrap('quad',[p(a),p(b),p(c),p(d),...rest])
  };
  pickupCoach(wide);
  for(const x of [-.376,.376]){
    shell(m,x,[[-.284,.598,.01,.001],[-.211,.613,.294,.083],[.129,.596,.266,.085],
      [.192,.586,.001,.001]],leather,.5);
    for(const s of sides){
      m.rod([x+s*.233,.621,-.209],[x+s*.247,.966,-.239],.074,leather,.068);
      m.rod([x+s*.233,.962,-.239],[x+s*.086,.974,-.239],.037,leather,.037);
      m.rod([x+s*.291,.624,-.22],[x+s*.291,.652,.173],.021,brass);
    }
  }
  const rim=a=>[-.376+.278*sin(a),.966+.15*cos(a),.391+.128*cos(a)];
  m.rod([-.376,.756,.55],[-.376,.961,.389],.033,graphite);
  for(let i=0;i<18;i++){
    m.rod(rim(tau*i/18),rim(tau*(i+1)/18),.022,leather,.022,6,false);
    if(i%6===0)m.rod([-.376,.966,.39],rim(tau*i/18),.012,brass);
  }
  m.rod([.118,.928,.483],[.632,.928,.483],.032,graphite,.032,9);
  m.rod([.118,.928,.483],[.116,.853,.527],.018,brass);m.rod([.632,.928,.483],[.634,.853,.527],.018,brass);
}
function pickupCoach(m){
  const {r,axles}=types.buggy;
  for(const z of axles){
    m.rod([-.67,r,z],[.67,r,z],.05,graphite,.05,8);
    for(const s of sides){
      fender(m,s*.671,r,z,.175,teal);
      m.rod([s*.428,.257,z+.14],[s*.626,.36,z],.024,steel);
    }
  }
  // Swept boat-tail apron, short hood, fluted radiator and brush guards.
  shell(m,0,[[-1.402,.447,.002,.001],[-1.368,.447,.444,.133],[-1.278,.454,.569,.169],
    [-.582,.437,.582,.153],[.446,.393,.539,.132],[1.159,.418,.48,.17],
    [1.32,.414,.415,.133],[1.341,.414,.001,.001]],dark,.46,16);
  shell(m,0,[[.383,.573,.002,.001],[.474,.59,.489,.235],[.643,.597,.512,.267],
    [1.102,.584,.491,.229],[1.27,.557,.438,.194],[1.31,.538,.354,.152],
    [1.315,.538,.001,.001]],yellow,.48,16);
  for(const x of [-.118,.118]){
    m.rod([x,.863,.637],[x,.813,1.08],.018,teal,.016,7);
    m.rod([x,.813,1.08],[x,.755,1.254],.017,teal,.014,7);
  }
  m.box(0,.558,1.321,.525,.324,.028,brass);
  m.box(0,.558,1.34,.491,.296,.018,charcoal);
  for(let i=-4;i<=4;i++)m.rod([i*.055,.43,1.354],[i*.055,.694,1.355],.011,steel,.011,5);
  for(const s of sides){
    m.box(s*.599,.309,-.002,.252,.047,.854,graphite);
    for(let i=0;i<4;i++)m.box(s*.613,.337,(i-1.5)*.167,.191,.013,.042,steel);
    m.rod([s*.513,.416,-.577],[s*.512,.435,.514],.047,teal);
    m.rod([s*.512,.657,-.591],[s*.508,.692,.58],.028,teal);
    m.rod([s*.513,.416,-.552],[s*.512,.685,.121],.021,brass);
    m.rod([s*.511,.658,-.461],[s*.512,.436,.148],.021,brass);
    m.rod([s*.516,.549,.36],[s*.592,.846,.765],.036,teal);
    m.rod([s*.582,.823,.732],[s*.535,.808,1.082],.034,teal);
    m.rod([s*.532,.807,1.077],[s*.552,.402,1.39],.035,teal);
    for(let j=0;j<4;j++)m.box(s*.507,.621,.795+j*.091,.02,.146,.039,dark);
    lamp(m,s*.414,.648,1.281,.102);
    lamp(m,s*.498,.508,-1.364,.069,-1);
    m.rod([s*.501,.684,-.491],[s*.501,1.343,-.438],.037,dark);
    m.rod([s*.501,1.343,-.438],[s*.42,1.442,-.438],.037,dark);
    m.rod([s*.488,1.229,-.469],[s*.495,.701,-1.207],.026,teal);
    m.rod([s*.465,.76,.515],[s*.464,1.114,.424],.021,brass);
    m.rod([s*.462,1.071,.432],[s*.628,1.126,.434],.013,steel);
    m.rod([s*.633,1.124,.421],[s*.633,1.124,.469],.068,graphite,.052,8);
    m.rod([s*.633,1.124,.409],[s*.633,1.124,.414],.058,0xaeccd1,.058,8);
  }
  m.rod([-.42,1.442,-.438],[.42,1.442,-.438],.037,dark);
  m.rod([-.465,1.115,.424],[.465,1.115,.424],.018,brass);
  for(const z of [-1.414,1.4]){
    m.rod([-.664,.367,z],[.664,.367,z],.055,steel,.055,8);
    for(const s of sides)m.box(s*.303,.365,z,.095,.154,.143,graphite);
  }
  // Hardwood produce bed. Leave a channel for a macaque's curling tail.
  for(let j=-3;j<=3;j++)m.box(j*.154,.591,-.952,.146,.067,.824,j%2?0xa35f32:0xb17943);
  for(const s of sides){
    for(let i=0;i<2;i++){
      m.box(s*.53,.678+i*.136,-.951,.044,.108,.858,0xae7542);
      if(s>0)m.box(0,.678+i*.136,-1.369,1.054,.108,.041,0xc3894e);
    }
    for(const z of [-1.319,-.907,-.584]){
      m.box(s*.569,.723,z,.043,.402,.066,teal);
      m.rod([s*.584,.821,z],[s*.598,.821,z],.017,brass,.017,6);
    }
    for(let i=0;i<3;i++)fruit(m,s*(.168+.119*i),.735+i*.037,-1.052,1.49-i*.06,i%2?amber:yellow);
    fruit(m,s*.346,.872,-1.06,1.362,lemon);
    for(const x of [.161,.441])m.box(s*x,.745,-1.41,.03,.289,.03,brass);
  }
  m.box(0,.716,-1.399,.249,.154,.026,teal);
  for(const x of [-.071,0,.071])m.box(x,.716,-1.418,.018,.103,.015,enamel);
}

function tyrePair(id,mat){
  const g=new Model(2500), r=types[id].r;
  if(id==='chariot')for(const s of sides)cartWheel(g,types[id].track*s,r);
  else wheel(g,id,0,r);
  const single=g.mesh('Wheel',mat);
  if(!types[id].track||id==='chariot')return single;
  // All four tyres share one geometry, draw and material. Each wheel turns
  // about *its own* kingpin, not about the midpoint of the front axle.
  const wheels=new T.InstancedMesh(single.geometry,mat,4);
  wheels.name='Wheel';wheels.castShadow=wheels.receiveShadow=true;
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  wheels.userData.id=id;
  // Direct showroom and peer models are released with their geometry.
  // Local fleet clones release their own instance buffers on each LOD swap.
  single.geometry.addEventListener('dispose',()=>wheels.dispose());
  updateWheels(wheels,0,0);
  return wheels;
}
const wheelMatrix=new T.Matrix4(),wheelTurn=new T.Euler();
function updateWheels(wheels,roll,steer){
  const {r,axles,track}=types[wheels.userData.id];
  let slot=0;
  for(const z of axles)for(const s of sides){
    const angle=z>0?steer*(1+s*.24*steer):0;
    wheelMatrix.makeRotationFromEuler(wheelTurn.set(roll,angle,0,'YXZ'));
    wheelMatrix.setPosition(s*track,r,z);
    wheels.setMatrixAt(slot++,wheelMatrix);
  }
  wheels.instanceMatrix.needsUpdate=true;
}

// One feathered contact pass for the whole chassis. In particular the Low
// preset disables shadow maps, but parked wheels should still feel grounded.
function contact(id){
  const pos=[],colour=[],idx=[], car=!!types[id].track;
  function patch(x,z,w,d,opacity){
    const first=pos.length/3;
    pos.push(x,.009,z);colour.push(.029,.032,.016,opacity);
    for(let i=0;i<14;i++){
      const a=i*tau/14;
      pos.push(x+w*cos(a),.009,z+d*sin(a));colour.push(.029,.032,.016,0);
      idx.push(first,first+1+(i+1)%14,first+1+i);
    }
  }
  patch(0,0,car?1.29:id==='moto'?.59:.442,car?1.72:1.26,car?.53:.27);
  for(const z of types[id].axles)for(const x of car?[-types[id].track,types[id].track]:[0])patch(x,z,car?.31:.211,.381,.46);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,4));g.setIndex(idx);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  mesh.name='Wheel contact';mesh.renderOrder=-1;return mesh;
}

/** Independent mesh set for a network peer. Dispose once on leaving the room;
 * front and rear wheels share their geometry and paint. */
export function createLandVehicle(id,edition){
  if(!isVehicle(id))return null;
  const {r,axles,name}=types[id],group=new T.Group();
  group.name=name;group.rotation.order='YXZ';
  group.userData={id,radius:r};
  const paint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.52,metalness:.16});
  const body=new Model(5800);
  const base=({bike:cycle,moto:motorcycle,buggy:pickup})[id];
  const tint=PAINTS[edition?.paint]?.[1];
  if(base){
    base(body);
    if(tint){
      const c=new T.Color(tint),v=body.colors;
      for(let i=0;i<body.used;i+=3){
        if(v[i+1]>v[i]*2.1&&v[i+1]>.048&&v[i+2]<v[i+1]*1.18||v[i]>.67&&v[i+1]>.24&&v[i+2]<.055){
          const q=.72+.27*Math.max(v[i],v[i+1]);v[i]=q*c.r;v[i+1]=q*c.g;v[i+2]=q*c.b;
        }
      }
    }
  }else coach(body,id,{shell,lamp,saddle,steering,pillionSaddle,fender},tint);
  if(edition?.trim){
    const x=types[id].track?.541:.207, z=types[id].track?-1.162:-.92;
    body.rod([x,.516,z],[x,1.816,z],.017,brass,.012,6);
    for(const i of [0,1,2]){
      const y=1.81-i*.078;
      body.quad([x,y,z],[x,y-.077,z],[x+.064,y-.082,z-.341],[x+.064,y+.012,z-.364],i===1?enamel:red);
    }
  }
  group.add(body.mesh('Coachwork',paint),contact(id));
  const axle=tyrePair(id,paint);
  if(axle.isInstancedMesh)group.add(axle);
  else for(const z of axles){
    const wheels=axle.clone();wheels.rotation.order='YXZ';wheels.position.set(0,r,z);group.add(wheels);
  }
  if(id==='bike'){
    const c=new Model(256);crank(c);
    const pedals=c.mesh('Crank',paint);
    pedals.position.set(0,.31,.093);group.add(pedals);
  }
  return group;
}

/** One state per avatar (the remote player's ride is independent). The boat
 * steer action supplies the breathing, shoulders, eyes and head. Solve the
 * knees to the circular pedals/footrests using the lengths in avatar_rig.py. */
const poses=new WeakMap();
// Two-link IK pins the wrists to the bars while the steer's breathing and
// shoulder motion stay alive. Work entirely in the Chest's coordinates, with
// a slightly outward elbow pole. No per-frame allocations or scene traversal.
function grip(rig,group,id,passenger){
  const {arms,toChest,rotation,target,axis,bend,fore,quat}=rig;
  if(!arms)return;
  toChest.identity();
  for(let o=arms[0].upper.parent;o&&o!==group;o=o.parent){
    o.updateMatrix();toChest.premultiply(o.matrix);
  }
  toChest.invert();
  rotation.extractRotation(toChest);
  const car=sideBySide(id);
  for(const {upper,elbow,hand,s,l1,l2,rest1,rest2,wrist} of arms){
    if(passenger)target.set(s*(car?.176:.219),car?(id==='buggy'?.977:1.041):.932,car?.371:.105);
    else target.set(s*(car?.226:.331),car?1.047:1.091,car?.311:.414);
    target.applyMatrix4(toChest).sub(upper.position);
    const d=clamp(target.length(),.001,l1+l2-.001);
    const along=(d*d+l1*l1-l2*l2)/(2*d);
    axis.copy(target).normalize();
    bend.set(s*.41,-1,0);
    bend.addScaledVector(axis,-bend.dot(axis)).setLength(Math.sqrt(Math.max(0,l1*l1-along*along)));
    bend.addScaledVector(axis,along);
    fore.copy(target).sub(bend).normalize();
    upper.quaternion.setFromUnitVectors(rest1,bend.normalize());
    quat.setFromUnitVectors(rest2,fore);
    elbow.quaternion.copy(upper.quaternion).invert().multiply(quat);
    hand.quaternion.setFromRotationMatrix(rotation).multiply(wrist).premultiply(quat.invert());
  }
}
export function poseRider(avatarGroup,id,dt=0,speed=0,passenger=false,occupied=false){
  if(!avatarGroup)return;
  let rig=poses.get(avatarGroup);
  if(!isVehicle(id)){
    if(rig){
      rig.model.position.y=rig.base;
      setGrip(avatarGroup,0);
      if(rig.tag&&rig.tag.position.y===rig.riddenY)rig.tag.position.y=rig.tagY;
      for(const b of rig.bones)if(b.bone.quaternion.angleTo(b.pose)<1e-5)b.bone.quaternion.copy(b.base);
      poses.delete(avatarGroup);
    }
    return;
  }
  if(!rig){
    const model=avatarGroup.children[0];
    if(!model)return;
    const bones=[];
    const lookup=name=>{
      const bone=model.getObjectByName(name);
      if(bone)bones.push({bone,base:bone.quaternion.clone(),pose:bone.quaternion.clone()});
      return bone;
    };
    const legs=sides.map(s=>['Thigh','Knee','Foot'].map(j=>lookup(j+(s===1?'_R':'_L'))));
    if(legs.flat().some(b=>!b))return;
    const arms=sides.map(s=>{
      const side=s===1?'_R':'_L',upper=lookup('Arm'+side),elbow=lookup('Elbow'+side),hand=lookup('Hand'+side);
      if(!upper||!elbow||!hand)return null;
      const wrist=new T.Quaternion().setFromEuler(new T.Euler(-.85,.063*s,-.073*s));
      return {upper,elbow,hand,s,wrist,l1:elbow.position.length(),l2:hand.position.length(),
        rest1:elbow.position.clone().normalize(),rest2:hand.position.clone().normalize()};
    });
    const tail=lookup('Tail0');
    rig={model,base:model.position.y,bones,legs,tail,phase:0,arms:arms.every(Boolean)?arms:null,
      toChest:new T.Matrix4(),rotation:new T.Matrix4(),target:new T.Vector3(),axis:new T.Vector3(),
      bend:new T.Vector3(),fore:new T.Vector3(),quat:new T.Quaternion()};
    poses.set(avatarGroup,rig);
  }
  for(const entry of rig.bones){
    if(entry.bone.quaternion.angleTo(entry.pose)>1e-5)entry.base.copy(entry.bone.quaternion);
    else entry.bone.quaternion.copy(entry.base);
  }
  const lift=passenger?types[id].pillion:types[id].lift;
  rig.model.position.y=rig.base+lift;
  // Wardrobe attaches the name to the unscaled game root, not to the skin.
  // Leave room for hats, including an outfit changed while already riding.
  for(const tag of avatarGroup.children)if(tag.isSprite&&tag.name==='Marinus • nickname'){
    if(tag!==rig.tag||tag.position.y!==rig.riddenY){rig.tag=tag;rig.tagY=tag.position.y;}
    tag.position.y=rig.riddenY=rig.tagY+lift+(passenger?.22:0);
  }
  if(id==='bike'&&!passenger)rig.phase=(rig.phase+dt*abs(speed)*1.62)%tau;
  for(let i=0;i<2;i++){
    const [thigh,knee,foot]=rig.legs[i],s=sides[i];
    // Quad pillion uses the high folding pegs in front of the rear
    // wheel. Both chariot riders tuck their feet inside the curved apron.
    let down=.282,reach=.297,spread=.035;
    if(id==='quad'){
      down=passenger?.172:.403;reach=passenger?.494:.105;spread=passenger?.55:.416;
    }else if(id==='chariot'){
      down=.279;reach=.2;spread=-.18;
    }else if(passenger&&!sideBySide(id)){
      down=id==='bike'?.374:.406;reach=.154;
    }else if(id==='bike'){
      down=.349-s*.093*cos(rig.phase);reach=.076+s*.093*sin(rig.phase);
    }else if(id==='moto'){
      down=.325;reach=.106;
    }
    const d=Math.hypot(down,reach),femur=i?.255:.276,shin=.282;
    const a=Math.atan2(reach,down)+Math.acos(clamp((femur*femur+d*d-shin*shin)/(2*femur*d),-1,1));
    const b=Math.atan2(reach-femur*sin(a),down-femur*cos(a));
    const bend=(i?.319:.493)-a,ankle=(i?-.362:-.313)-b;
    thigh.rotation.set(bend,0,s*spread);
    knee.rotation.set(ankle-bend,0,0);
    foot.rotation.set(-ankle,0,0);
  }
  grip(rig,avatarGroup,id,passenger);
  setGrip(avatarGroup,passenger?.72:.90);
  if(occupied&&!passenger&&!sideBySide(id))rig.tail?.rotateY(-.74);
  if(passenger&&sideBySide(id))rig.tail?.rotateY(.31);
  for(const b of rig.bones)b.pose.copy(b.bone.quaternion);
}

export function animateLandVehicle(object,dt=0,speed=0,airborne=false){
  if(!object)return;
  const data=object.userData,yaw=object.rotation.y;
  if(!Number.isFinite(dt+speed+yaw)||dt<0||!data.radius)return;
  const delta=yaw-(data.lastWheelYaw??yaw);
  data.lastWheelYaw=yaw;
  const rate=Math.atan2(sin(delta),cos(delta))/Math.max(.001,dt);
  const goal=airborne?0:clamp(rate*.14,-.27,.27)*Math.min(abs(speed)/2,1);
  data.steer=(data.steer||0)+(goal-(data.steer||0))*(1-Math.exp(-dt*13));
  const distance=dt*speed;
  data.roll=((data.roll||0)+distance/data.radius)%tau;
  for(const part of object.children){
    if(part.name==='Wheel'){
      if(part.isInstancedMesh)updateWheels(part,data.roll,data.steer);
      else{
        part.rotation.x=data.roll;
        part.rotation.y=part.position.z>0?data.steer:0;
      }
    }
    if(part.name==='Crank')part.rotation.x=(part.rotation.x+distance*1.62)%tau;
    if(part.name==='Wheel contact')part.visible=!airborne;
  }
}

export function createLandTransport({scene,world,guest=false,survey=false,openShop}){
  const fleet=new T.Group(),templates=new Map();
  fleet.name='Archipelago • dealerships & registered vehicles';scene.add(fleet);
  const actor=guest?'guest':'host',prices=new Map();
  function tag(v){
    if(survey||v.owned||typeof document==='undefined')return;
    if(!prices.has(v.id)){
      const canvas=document.createElement('canvas');canvas.width=256;canvas.height=88;
      const ctx=canvas.getContext('2d');if(!ctx)return;
      ctx.fillStyle='#15382de6';ctx.strokeStyle='#e7c68b';ctx.lineWidth=4;
      ctx.beginPath();if(ctx.roundRect)ctx.roundRect(4,4,248,80,22);else ctx.rect(4,4,248,80);ctx.fill();ctx.stroke();
      ctx.fillStyle='#ffdf99';ctx.font='bold 34px sans-serif';ctx.textAlign='center';
      ctx.fillText(types[v.id].cost+' ден.',128,56);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      prices.set(v.id,new T.SpriteMaterial({map,depthWrite:false,transparent:true,toneMapped:false}));
    }
    const label=v.tag=new T.Sprite(prices.get(v.id));label.position.y=types[v.id].track?2.12:1.75;
    label.scale.set(1.43,.49,1);v.obj.add(label);
  }
  let current=null,reserved=-1,parked=null;
  const models=parking.map(([id,x,z,yaw,owned],slot)=>({
    id,slot,x,z,yaw,owned:!!owned,active:!owned,obj:null,key:null,grounded:{x,z,yaw},seen:'',tuned:false,skin:''
  }));
  function mount(v,edition,far=false){
    const sig=(far?'parking:':'')+v.id+':'+(edition?.paint||0)+':'+(edition?.trim?1:0);
    if(v.obj&&v.skin===sig)return;
    const pos=v.obj?.position.clone(),rot=v.obj?.rotation.clone();
    if(v.obj){v.obj.traverse(releaseInstances);v.obj.removeFromParent();}
    if(!templates.has(sig)){
      // An owned vehicle is the only user of its paint. Retire the former
      // exclusive template on a repaint instead of caching every hue forever.
      if(v.skin&&!v.skin.endsWith(':0:0')&&templates.has(v.skin)){
        const old=templates.get(v.skin);release(old);templates.delete(v.skin);
      }
      if(far){
        const parked=createParkingVisual(v.id,types[v.id]);
        parked.add(contact(v.id));templates.set(sig,parked);
      }else templates.set(sig,createLandVehicle(v.id,edition));
    }
    const obj=templates.get(sig).clone();
    if(pos){obj.position.copy(pos);obj.rotation.copy(rot);}
    else{obj.position.set(v.x,world.height(v.x,v.z)+.035,v.z);obj.rotation.y=v.yaw;}
    v.obj=obj;v.skin=sig;obj.visible=false;fleet.add(obj);if(v.tag)obj.add(v.tag);else tag(v);
  }
  // Cloned wheels share template geometry and material, but each clone
  // owns its own instance matrix buffer and must retire that separately.
  function releaseInstances(o){if(o.isInstancedMesh)o.dispose();}
  function release(obj){
    const assets=new Set();
    obj.traverse(o=>{if(o.isMesh){assets.add(o.geometry);assets.add(o.material);}});
    for(const asset of assets)asset.dispose();
  }
  const closest=p=>{
    if(!p||!Number.isFinite(p.x+p.z))return null;
    let best=null,range=2.8;
    for(const v of models){
      if(!v.active||v.slot===reserved)continue;
      if(!v.obj){if(abs(v.x-p.x)>3||abs(v.z-p.z)>3)continue;mount(v,v.edition);}
      const o=v.obj.position;
      if(Number.isFinite(p.y)&&abs(p.y-o.y)>1.65)continue;
      const d=Math.hypot(p.x-o.x,p.z-o.z);
      if(d<range){best=v;range=d;}
    }
    return best;
  };
  function label(v){
    if(!v)return null;
    const def=types[v.id];
    if(current===v)return 'Сойти · '+def.name;
    if(!v.owned&&!survey)return (v.showcaseOwned?'Вызвать · ':'Магазин · ')+def.name+(v.showcaseOwned?'':' · '+def.cost+' ден.');
    if(v.locked)return 'Только владелец · '+def.name;
    return 'Сесть · '+def.name;
  }
  function near(p){return label(current||closest(p));}
  function snapshotPark(p,yaw){
    if(!current?.owned)return null;
    if(!p||world.height(p.x,p.z)<=.06||!Number.isFinite(p.x+p.z+yaw)){p=current.grounded;yaw=p.yaw;}
    return [current.slot,Math.round(p.x*100)/100,Math.round(p.z*100)/100,Math.round(Math.atan2(sin(yaw),cos(yaw))*1000)/1000];
  }
  // Clear a rider-sized exit without teleporting the game controller. Fall
  // back to the last walkable spot if the rider entered water or boarded.
  function park(){
    if(!current)return;
    const {obj,id,grounded:{x,z,yaw}}=current;
    const clearance=types[id].track?1.56:.99;
    let at=null;
    for(const offset of [Math.PI/2,-Math.PI/2,Math.PI,0]){
      const d=clearance+(abs(sin(offset))<.5?.92:0);
      const a=x+sin(yaw+offset)*d,b=z+cos(yaw+offset)*d,h=world.height(a,b);
      if(h<.13||abs(h-world.height(x,z))>.43||world.solid?.(a,b,types[id].track?.89:.49))continue;
      if(models.some(v=>v!==current&&v.active&&Math.hypot((v.obj?.position.x??v.x)-a,(v.obj?.position.z??v.z)-b)<1.9))continue;
      at={x:a,z:b};break;
    }
    const p=at||{x,z};
    obj.position.set(p.x,world.height(p.x,p.z)+.035,p.z);
    obj.rotation.set(0,yaw,0,'YXZ');
    obj.getObjectByName('Wheel contact').visible=true;
    current.x=p.x;current.z=p.z;
    parked=snapshotPark(p,yaw);
    current=null;
  }
  function toggle(position){
    if(current){const name=types[current.id].name;park();return name+' · На стоянке';}
    const candidate=closest(position);
    if(!candidate)return null;
    if(!candidate.owned&&!survey){openShop?.(candidate.id);return 'Салон транспорта';}
    if(candidate.locked)return 'За рулём только владелец. Сядь пассажиром, когда напарник будет за рулём.';
    mount(candidate,candidate.edition); // survey can mount a distant display via a camera jump
    current=candidate;
    const {id,obj}=current;
    current.key=ridePrefix+(++rideNumber%0x100000000).toString(16).padStart(8,'0');
    current.yaw=obj.rotation.y;
    const crank=obj.getObjectByName('Crank');if(crank)crank.rotation.x=0;
    current.grounded={x:position.x,z:position.z,yaw:current.yaw};
    obj.visible=true;
    return types[id].name+' · '+Math.round(types[id].speed*(current.tuned?1.1:1)*3.6)+' км/ч';
  }
  function update(dt,{position:p,yaw=0,state={},active=true,garage,distance=72,camera,quality=distance<50?'low':'medium'}){
    if(guest&&current&&reserved===current.slot){current=null;parked=null;}
    for(const v of models){
      const e=v.owned?garage?.fleet?.[v.id]:null;
      v.active=!v.owned||!!e?.hub;v.edition=e;
      v.locked=v.owned&&!survey&&!canDrive(garage,v.id,actor);
      if(v===current&&(!v.active||v.locked)){current=null;parked=null;}
      if(!v.active){if(v.obj)v.obj.visible=false;v.seen='';continue;}
      // Fixed shop models are a preview, never a second driveable copy. A
      // delivery occupies that display bay until the owner actually leaves.
      if(!v.owned&&!survey){
        const owner=garage?.fleet?.[v.id],slot=rideSlot(v.id);
        v.showcaseOwned=!!owner;
        if(owner){
          const pos=models[slot]===current?current.obj.position:null;
          const [x,z]=pos?[pos.x,pos.z]:garage.parked?.[slot]??hubLocation(v.id,owner.hub);
          if(Math.hypot(x-v.x,z-v.z)<3.15||reserved===slot&&Math.hypot(p.x-v.x,p.z-v.z)<3.2){
            v.active=false;if(v.obj)v.obj.visible=false;continue;
          }
        }
      }
      v.tuned=e?.speed===true;
      const saved=garage?.parked?.[v.slot],sig=saved?saved.join(':'):v.owned?e.hub+':'+e.call:'';
      if(v!==current&&v.seen!==sig){
       v.seen=sig;
       const [x,z,r]=saved??(v.owned?hubLocation(v.id,e.hub):parking[v.slot].slice(1,4));
       v.x=x;v.z=z;v.yaw=r;
       if(v.obj){v.obj.position.set(x,world.height(x,z)+.035,z);v.obj.rotation.set(0,r,0,'YXZ');}
      }
    }
    if(current&&(!active||state.swimming||state.climbing||!p||Math.hypot(p.x-current.obj.position.x,p.z-current.obj.position.z)>11))park();
    if(current){
      const {id,obj}=current;
      const h=world.height(p.x,p.z), sy=sin(yaw),cy=cos(yaw);
      if(h<.04&&!state.airborne)park();
      else {
        if(h>.13&&!state.airborne)Object.assign(current.grounded,{x:p.x,z:p.z,yaw});
        const lift=types[id].track?.9:.63, pitch=Math.atan2(world.height(p.x-lift*sy,p.z-lift*cy)-world.height(p.x+lift*sy,p.z+lift*cy),2*lift);
        const speed=Number.isFinite(state.speed)?state.speed:0,turn=yaw-current.yaw;
        const bank=types[id].track?
          Math.atan2(world.height(p.x+.62*cy,p.z-.62*sy)-world.height(p.x-.62*cy,p.z+.62*sy),1.24):
          -clamp(Math.atan2(sin(turn),cos(turn))/Math.max(.001,dt),-3,3)*Math.min(abs(speed)/8,1)*.056;
        const t=1-Math.exp(-dt*11);
        obj.position.set(p.x,(Number.isFinite(p.y)?p.y:h)+.035,p.z);
        obj.rotation.set(T.MathUtils.lerp(obj.rotation.x,clamp(pitch,-.32,.32),t),yaw,T.MathUtils.lerp(obj.rotation.z,clamp(bank,-.28,.28),t),'YXZ');
        current.yaw=yaw;
        animateLandVehicle(obj,dt,speed,state.airborne);
      }
    }
    if(!p)return;
    for(const v of models){
      if(!v.active)continue;
      const visible=v===current||v.slot!==reserved&&((v.obj?.position.x??v.x)-p.x)**2+((v.obj?.position.z??v.z)-p.z)**2<distance*distance;
      if(!visible){if(v.obj)v.obj.visible=false;continue;}
      mount(v,v.edition,!v.owned&&v!==current&&distantDisplay(v,camera,p,quality));
      const o=v.obj.position;
      v.obj.visible=true;
      if(v.tag)v.tag.visible=!v.showcaseOwned&&Math.hypot(o.x-p.x,o.z-p.z)<15;
      // Decks are streamed after the terrain. Never leave a parked model
      // below a quay when it comes into view for the first time.
      if(v!==current&&v.obj.visible)o.y=world.height(o.x,o.z)+.035;
    }
  }
  function dispose(){
    scene.remove(fleet);fleet.traverse(releaseInstances);
    for(const t of templates.values())release(t);templates.clear();
    for(const t of prices.values()){t.map.dispose();t.dispose();}prices.clear();
    current=null;
  }
  return {
    toggle,near,update,dispose,snapshotPark,
    consumePark(){const r=parked;parked=null;return r;},
    interaction(p){const v=closest(p);return v?{kind:'land',vehicle:v.id,x:v.obj.position.x,z:v.obj.position.z,label:label(v)+' · E / V'}:null;},
    reserve(slot){reserved=Number.isInteger(slot)&&parking[slot]?slot:-1;},
    get mounted(){return !!current;},
    get id(){return current?.id??null;},
    get speed(){return current?types[current.id].speed*(current.tuned?1.1:1):0;},
    get vehicle(){return current?.obj??null;},
    get seat(){
      if(!current)return null;
      const {slot,id,key,obj}=current;
      return {role:'driver',key,type:id,slot,pitch:obj.rotation.x,bank:obj.rotation.z};
    }
  };
}
