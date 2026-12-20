export function closestInteraction(pos,...candidates){
 let best=null, distance=Infinity;
 for(const item of candidates){
  if(!item)continue;
  const d=(item.x-pos.x)**2+(item.z-pos.z)**2;
  if(d<distance){best=item;distance=d;}
 }
 return best;
}
