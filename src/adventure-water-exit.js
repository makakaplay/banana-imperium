// Pick a point outside the moving hull, never drop players through a shallow
// deck, reef or dock. A stopped ship stays available to climb aboard again.
export function findSwimExit(boat,hull,height,solid){
 const {x,z,yaw,speed}=boat;
 if(![x,z,yaw,speed].every(Number.isFinite)||Math.abs(speed)>2)return null;
 const beam=Math.max(1,Math.min(12,hull?.beam||2)),nX=Math.cos(yaw),nZ=-Math.sin(yaw);
 const ax=Math.sin(yaw),az=Math.cos(yaw);
 for(const offset of [0,1.35,-1.35])for(const side of [1,-1]){
  const dist=side*(beam*.5+1.18),px=x+nX*dist+ax*offset,pz=z+nZ*dist+az*offset;
  if(height(px,pz)<-1.6&&!solid(px,pz,.36,-.9))return {x:px,z:pz};
 }
 return null;
}
