import {ISLANDS} from '../adventure-world.js';
import {ISLETS} from './islets.js';
import {getHull} from './vessels.js';
import {clamp} from './kit.js';
import {marineRate,marineTurn} from '../adventure-garage.js';

// Fixed moorings adjacent to the two ports. Dynamic colliders may be supplied as
// an extra predicate. Coordinates match the two regional scene builders.
const coasts=[...ISLETS,...ISLANDS];
const moorings=[
 // x, z, half length (X), half beam (Z)
 [-165.5,-7.8,3.2,1.04],[-165.5,7.8,3.2,1.04],
 [150,-13.5,4.87,1.7],[146,13,6.35,2.01],[152,25,3.4,1.16],
 [155.5,-19,10.5,2],[155.5,19,10.5,2],[168.5,0,4.5,29],
 [158,0,11,4.7],[-177,0,13,4.7]
];
const probeRows=[[-.5,.04],[-.365,.355],[-.195,.47],[0,.5],[.195,.47],[.365,.315],[.503,.045]];
const weatherEffects={
 clear:[0,1],calm:[0,1],sunny:[0,1],wind:[.47,1.06],windy:[.47,1.06],
 cloud:[.2,1],cloudy:[.2,1],overcast:[.28,1],fog:[.12,.96],mist:[.12,.96],
 rain:[.61,.91],rainy:[.61,.91],thunder:[.83,.87],storm:[1,.8],tempest:[1,.8]
};
// Survey and v2.6.0 rooms still supply their original weather keys.
// Normal mode samples the same front for navigation, billowing and waves.
export function conditions(weather){
  if(Number.isFinite(weather?.squall)&&Number.isFinite(weather?.cruise))
    return [clamp(weather.squall,0,1),clamp(weather.cruise,.8,1)];
  const id=weather?.id??weather?.legacy??weather?.name??weather;
  return Object.hasOwn(weatherEffects,id)?weatherEffects[id]:weatherEffects.clear;
}
export function navigation(height,extraSolid){
  const blocked=(x,z)=>{
    if(Math.abs(x)>825||Math.abs(z)>440 || height(x,z)>-.17) return true;
    if((x< -161&&x> -193&&Math.abs(z)<11)||(x>138&&x<174&&Math.abs(z)<30)){
      for(const [a,b,w,d] of moorings)if(Math.abs(a-x)<w+.12&&Math.abs(b-z)<d+.12)return true;
    }
    return !!extraSolid?.(x,z,.14);
  };
  // Seven stations approximate the waterline better than a circumscribed ball:
  // the player can turn in a channel without the boom touching the shore.
  function valid(x,z,yaw,h) {
    if(!Number.isFinite(x+z+yaw))return false;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for(const [u,w] of probeRows){
      const a=x+h.length*u*s,b=z+h.length*u*c,r=h.beam*(h.id==='raft'||h.id==='balsa'?.5:w);
      if(blocked(a,b)||blocked(a+c*r,b-s*r)||blocked(a-c*r,b+s*r))return false;
    }
    return true;
  }
  function stepBoat(dt,state,input={}){
    if(!state.aboard||!(dt>0)||!Number.isFinite(dt))return;
    if(!Number.isFinite(state.x+state.z+state.yaw)){
      state.x=-155;state.z=0;state.yaw=Math.PI/2;state.speed=0;
    }
    const h=getHull(state.vessel), direction=clamp(Number(input.forward)||0,-1,1);
    const right=clamp(Number(input.right)||0,-1,1), effect=state.garage?.fleet?.[h.id],topSpeed=Math.min(29.75,h.speed*conditions(state.climate??state.weather)[1]*(effect?.speed?1.10:1));
    const target=direction*topSpeed*(direction<0?.345:input.sprint?1:.875);
    const elapsed=Math.min(dt,.5),count=Math.ceil(elapsed*60),t=elapsed/count;
    let speed=clamp(Number(state.speed)||0,-h.speed*.44,h.speed*1.12);
    let atShore=false;
    for(let i=0;i<count;i++){
      const drag=target*speed<0?2.5/(1+h.length*.036):Math.abs(target)<.001?1.32/(1+h.length*.036):marineRate(h.length);
      speed+=(target-speed)*(-Math.expm1(-t*drag));
      if(Math.abs(speed)<.018&&target===0)speed=0;
      const yaw=state.yaw-right*t*marineTurn(h.length,effect?.turn)*(.77+.27*Math.abs(speed)/topSpeed);
      if(right&&valid(state.x,state.z,yaw,h))state.yaw=yaw;
      const dx=Math.sin(state.yaw)*t*speed,dz=Math.cos(state.yaw)*t*speed;
      if(speed&&valid(state.x+dx,state.z+dz,state.yaw,h)) {
        state.x+=dx; state.z+=dz;
      }else if(speed){
        // No bounce or burst of acceleration on contact. Backing out is
        // possible immediately; turn-in-place remains available near docks.
        speed=0;atShore=true;
      }
    }
    state.speed=speed;
    state.grounded=atShore;
    if(Math.abs(state.yaw)>Math.PI*2)state.yaw%=Math.PI*2;
    return !atShore;
  }
  // Ship-to-islet transfer. Ports have their own boarding & docking interactions.
  function findLanding(state,limit=13){
    const {x,z}=state;
    for(const {x:cx,z:cz,rx,rz} of coasts){
      if(Math.abs(x-cx)>rx+limit||Math.abs(z-cz)>rz+limit)continue;
      const angle=Math.atan2(cz-z,cx-x);
      for(let d=Math.max(1,getHull(state.vessel).beam*.55);d<=limit;d+=.47){
        for(const a of [0,.16,-.16,.33,-.33,.58,-.58,.81,-.81]){
          const tx=x+Math.cos(angle+a)*d,tz=z+Math.sin(angle+a)*d,y=height(tx,tz);
          if(y>.23&&y<2.35&&height(tx+.29,tz)>0&&height(tx-.29,tz)>0&&height(tx,tz+.29)>0&&height(tx,tz-.29)>0&&!extraSolid?.(tx,tz,.42))
            return {x:tx,y,z:tz};
        }
      }
    }
    return null;
  }
  return {stepBoat,findLanding,valid};
}
