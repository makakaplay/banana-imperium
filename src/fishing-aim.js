// The narrow freshwater ribbon follows the exact centreline of landmarks.bank.
// The host derives the aiming point from the player's validated pose. Clients
// send only a rod identifier, never their own coordinates or a fish species.
const {sin,cos,hypot,PI}=Math;
export function streamPoint(t){
 return {x:-444.82+t*26.7,z:-103.06+1.12*sin(t*10)+3.24*t};
}
export function streamAt(x,z,margin=0){
 if(x< -445-margin||x> -418.12+margin||Math.abs(z+102)>6+margin)return false;
 const t=Math.max(0,Math.min(1,(x+444.82)/26.7));
 return Math.abs(z-streamPoint(t).z)<1.15+.31*sin(t*19)+.41*(1-t)+margin;
}
export function fishingTarget(p,water,height,who='host'){
 const side=who==='guest'?-1:1;
 if(water==='fresh'){
  const t=(p.x+444.82)/26.7;
  const dir=t<.29||t<=.71&&sin(p.yaw||0)>0?1:-1;
  const q=streamPoint(Math.max(.055,Math.min(.952,t+.193*dir)));
  q.z+=.28*side;
  return q;
 }
 const jungle=hypot(p.x+166,p.z-2.4)<8,rome=hypot(p.x-151,p.z+2.1)<8;
 const deep=water==='deep';
 const facing=Number.isFinite(p.yaw)?p.yaw:0;
 const aim=deep?facing+side*1.04:jungle?1.12+.09*side:rome?-2.13+.1*side:facing+.16*side;
 const reach=deep?7.8:6.5;
 const at=(a,len)=>({x:p.x+sin(a)*len,z:p.z+cos(a)*len});
 const fallback=at(aim,reach);
 if(!height)return fallback;
 // A bounded fan avoids casting into beach, dock decking or a second island.
 // Only sampled once at the moment of casting; never in the render loop.
 for(const len of [reach,8.4,10.8]){
  for(let i=0;i<24;i++){
   const a=aim+(i%2?1:-1)*Math.ceil(i*.5)*PI/12,q=at(a,len);
   if(height(q.x,q.z)>-.24)continue;
   if(jungle&&Math.abs(q.x+165.5)<3.7&&Math.abs(Math.abs(q.z)-7.8)<1.6)continue;
   if(rome&&q.x>144&&Math.abs(q.z)<5.4)continue;
   return q;
  }
 }
 return fallback;
}
