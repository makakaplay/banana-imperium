import {Relief} from './infra-mesh.js';
import {bronze, scarlet, ivory, saffron, teal, ink, cedar, blue} from './kit.js';

// Small, seated background audience, not independent pathfinding actors.
// Their local frames are placed on the actual risers; the entire crowd is
// one indexed draw per stadium, no ticks, lights or actor/texture clones.
export function audience(k,x,z,range){
  const crowd=new Relief(k,'Spectatores • gradus',x,z,range);
  const tunics=[ivory,0xd39847,teal,0x714954,scarlet,0x6a927b,blue,0xbc4d39,0xe6bf7d];
  const skins=[0xc27b50,0x8c4f34,0xeeb584,0xba7446,0x693c2c];
  function sit(f,key){
    const skin=skins[key%skins.length],cloth=tunics[(key*7)%tunics.length];
    const hair=[ink,cedar,0x77452c,0x4c3025,0xd5c4a0][(key*3)%5];
    const h=.98+.05*(key%4),N=k.low?5:7;
    // Tunic, sash, knee fold, jaw and cap use the same low-cost lathe.
    crowd.pot(f,[[.02,.24],[.24,.23],[.28,.222,bronze],[.47*h,.246,cloth],[.54*h,.08,cloth]],cloth,N);
    crowd.pot(f,[[.51*h,.08],[.65*h,.163],[.75*h,.147,hair],[.826*h,.044,hair]],skin,N);
    crowd.rod(f,[-.164,.415*h,.119],[.143,.165,.174],.045,key%2?saffron:ivory,4);
    for(const dir of [-1,1]){
      const arm=dir===1&&key%3===0;
      crowd.rod(f,[.194*dir,.435*h,0],[.309*dir,arm?.733:.222,arm?.202:.31],.064,skin,5,.05);
      crowd.rod(f,[.11*dir,.125,.043],[.13*dir,.053,.364],.126,cloth,4,.09);
      if(!k.low)crowd.rod(f,[.13*dir,.046,.362],[.13*dir,-.258,.43],.08,skin,4,.055);
    }
  }
  return {sit,finish:()=>crowd.finish()};
}
