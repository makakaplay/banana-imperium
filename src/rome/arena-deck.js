// Shared by the walkable surface and the (lazy) cavea mesh.  Project onto
// the chord, not the ellipse, or the actor interpenetrates the step at the
// middle of a bay.  All four axial corridors must stay at ground level.
export const CAVEA=Object.freeze({
  x:335, z:-57, rx:29.4, rz:23.2, ground:2.35, bays:32,
  stairFoot:.455, lower:.522, upper:.766, rear:.838, podium:2.208,
  landing:11.528, stairs:7, rows:24
});
const step=Math.PI*2/CAVEA.bays, chord=Math.cos(step*.5);
function rise(u,lo,hi,n,h){
  return Math.min(n,Math.floor((u-lo)*n/(hi-lo))+1)*h/n;
}
export function arenaDeck(x,z){
  const c=CAVEA, u=(x-c.x)/c.rx,v=(z-c.z)/c.rz,q2=u*u+v*v;
  if(q2<.2||q2>.704)return -Infinity;
  const angle=Math.atan2(u,v), bay=Math.round(angle/step);
  if(bay%8===0)return -Infinity;
  const q=Math.sqrt(q2)*Math.cos(angle-bay*step)/chord;
  if(q<c.stairFoot||q>c.rear)return -Infinity;
  if(q<c.lower){
    if(bay%4!==0)return -Infinity;
    return c.ground+rise(q,c.stairFoot,c.lower,c.stairs,c.podium);
  }
  return c.ground+c.podium+rise(q,c.lower,c.upper,c.rows,c.landing-c.podium);
}
