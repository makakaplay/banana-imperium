// Graded provincial terraces. Both terrain vertices and collision sampling must
// use the same height, even when the district's render group has streamed out.
// Keep the original port, aqueduct piers, market and existing allotments intact.
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const grade=(base,y,d,falloff)=>d<=0?y:d>=falloff?base:base+(y-base)*ease(1-d/falloff);

export function smoothRomanLand(x,z,h){
  if(x<192||x>609||z<-166||z>155)return h;
  if(x<288&&z>75){
    // Leave a small tidal inlet behind the mole. The long masonry quay
    // meets the natural beach, rather than forming an extra dry peninsula.
    const inset=Math.min(14,Math.max(0,z-110)*1.25);
    return grade(h,2.35,Math.max(204+inset-x,x-269,88-z,z-130),10+7*ease((x-211)/17));
  }
  if(x<439)return h;
  if(z<-26){
    // Ease the road up to Capua rather than crossing the 20m-high ridge.
    // The blend is wide enough for a two-seat vehicle on Low terrain.
    if(x>446&&x<524){
      const roadZ=Math.max(-104,-80-(x-460)*(24/31));
      const d=Math.max(460-x,x-514,Math.abs(z-roadZ)-7);
      h=grade(h,2.35+5.6*ease((x-460)/47),d,14);
    }
    const field=Math.max(509-x,x-574,-123-z,z+81);
    const estate=Math.max(528-x,x-550,-142-z,z+113);
    return grade(h,7.95,Math.min(field,estate),21);
  }
  if(z<24)return h;
  if(x>543&&x<609&&z<97){
    // Dormant, eroded tuff cone beyond the Pompeian garden. No activity,
    // timers or destructive effects; the rim itself is a walkable overlook.
    const u=x-576,v=z-58,r=Math.hypot(u,v*.92);
    const angle=Math.atan2(v,u);
    const flank=ease((32-r)/25);
    h+=flank*(18.5+Math.sin(5*angle)*ease(r/15)*1.25-5.2*ease((9-r)/6));
  }
  if(x<501&&x>442){
    const roadZ=80+(x-454)*(25/42);
    const d=Math.max(454-x,x-496,Math.abs(z-roadZ)-6);
    h=grade(h,2.35+3.45*ease((x-457)/36),d,10);
    // Both sides of the short Circus approach share the same crossfall.
    // Otherwise the Low mesh can poke through between the last two kerbs.
    if(x>452&&x<479&&z>90&&z<110){
      h=grade(h,2.35+.108*Math.max(0,x-459),Math.max(458-x,x-473,Math.abs(z-100)-4.5),5.5);
    }
  }
  const main=Math.max(495-x,x-555,85-z,z-136);
  const garden=Math.max(543-x,x-569,83-z,z-104);
  return grade(h,5.8,Math.min(main,garden),14);
}

// Only the random decorative orchard is filtered. Do not blanket-disable
// collision around a new structure: the rest of the old map is still solid.
export function reservedRomanGround(x,z){
  return x>203&&x<326&&z>82&&z<132 ||               // Ostia, south plots, access
    x>354&&x<457&&z>80&&z<121 ||                   // Circus
    x>300&&x<370&&z>-85&&z< -27 ||                 // Colosseum
    x>365&&x<395&&z>-82&&z<-26 ||                  // Pantheon
    x>394&&x<440&&z>43&&z<68 ||                    // Roman town houses
    x>496&&x<509&&z>-106&&z<-3 ||                   // Orchard bypass
    x>508&&x<524&&z>43&&z<84 ||                    // Pompeian fork
    x>448&&x<461&&z>-88&&z<-3 ||                   // Via Capuana
    x>457&&x<477&&z>87&&z<103 ||                   // Circus east road and rest area
    x>448&&x<508&&z>73&&z<116&&Math.abs(z-80-(x-454)*25/42)<5 ||
    x>492&&x<573&&z>80&&z<139 ||
    x>455&&x<581&&z>-144&&z<-79&&
      (x>505||Math.abs(z-Math.max(-104,-80-(x-460)*24/31))<5);
}
