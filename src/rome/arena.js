import {cavea} from './cavea.js';
import {CAVEA} from './arena-deck.js';
import {PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './kit.js';

// Each vaulted bay follows an exact chord of the ellipse. The four main
// axes have completely open passages, not dark decals on a closed drum.
export function arena(k,a,s){
  const {ground,register,cell,one,detail,low}=k;
  const {arch,brazier,flag,inscription,cypress,statue}=a;
  const {x:X,z:Z,rx,rz,bays:N}=CAVEA,step=TAU/N;
  cell('Amphitheatrum • cavea',X,Z,43);
  const c=ground(X,Z);
  cavea(k,c,rx,rz,N);
  s.road(335,-4.36,335,-41.8,6.11,.031);
  s.road(295,-57,315,-57,5.25,.04);
  const point=(angle,q=1)=>[rx*q*Math.sin(angle),rz*q*Math.cos(angle)];
  function bay(i,q=1){
    const [x,z]=point((i-.5)*step,q),[x2,z2]=point((i+.5)*step,q);
    return [c.at((x+x2)/2,0,(z+z2)/2,Math.atan2(z-z2,x2-x)),Math.hypot(x2-x,z2-z)];
  }
  c.piece('round',0,-.038,0,rx*1.12,.144,rz*1.12,0xcfb891);
  c.piece('round',0,.024,0,rx*.569,.061,rz*.569,0xd4ac70);
  for(let i=0;i<N;i++){
    const [f,w]=bay(i),[px,pz]=point((i+.5)*step),
      az=Math.atan2(px/(rx*rx),pz/(rz*rz)),post=c.at(px,0,pz,az);
    const portal=i%(N/4)===0;
    post.piece('masonry',0,8.409,0,1.591,16.91,2.1,one([trav,0xd4b68e,0xefd8b5]));
    post.box(0,.387,0,1.956,.771,2.451,base);
    post.box(0,.912,0,1.811,.324,2.347,ivory);
    post.solid(0,0,1.101,20.51);
    // Outer arches are hollow at every storey, including the entrances.
    for(let j=0;j<3;j++){
      const y=j*5.451;
      const col=post.at(0,y,1.021);
      col.piece('shaft',0,.589,0,.398-j*.024,4.174,.398-j*.024,j===1?trav:ivory);
      col.box(0,4.87,0,.871,.341,.871,bright);
      col.box(0,.423,0,.913,.467,.914,base);
      arch(f.at(0,y,0),w-1.339,j===0?2.994:2.759,5.003,2.008,j%2?0xd9be98:trav,ivory);
      f.box(0,y+5.086,0,w+.341,.431,2.576,base);
      f.box(0,y+5.371,0,w+.389,.241,2.829,ivory);
      if(!low)detail(()=>{
        for(let l=0;l<4;l++)f.box((l-1.5)*w/4,y+4.839,1.152,.279,.382,.363,bright);
      });
    }
    if(i%4===0&&!low)detail(()=>{
      // Bronze dedication figures inside the upper arch, never on a path.
      statue(f.at(0,10.891,.088),.916,true,false);
    });
    const top=one([trav,0xe1c8a4,0xd8bc90]);
    f.piece('masonry',0,17.793,0,w+.216,2.809,1.964,top);
    f.box(0,17.901,1.012,1.602,1.493,.19,base);
    f.piece('aperture',0,17.947,1.126,1.394,1.185,1,bright);
    if(!low)detail(()=>{
      for(const d of [-1,1]){
        f.piece('coffer',d*(w*.329),17.869,1.004,1.31,1.702,1.132,0xcea579);
        f.piece('low',d*(w*.329),17.869,1.122,.347,.147,.347,bronze,0,H);
      }
    });
    f.box(0,17.232,1.169,1.885,.182,.231,ivory);
    f.box(0,19.079,0,w+.273,.361,2.518,ivory);
    f.box(0,19.384,0,w+.329,.26,2.782,base);
    post.box(0,17.984,1.016,.583,2.938,.604,ivory);
    if(i%2===0)flag(post.at(0,14.419,1.527),1.436,3.519,i%4?scarlet:teal);
    post.cyl(0,20.66,0,.087,4.889,cedar,'low');
    post.cyl(0,23.116,0,.123,.157,bronze,'low');
    if(!low)detail(()=>{
      const [bx,bz]=point((i+.5)*step,.609);
      c.beam([px,23.168,pz],[bx,18.375,bz],.039,timber);
      c.beam([px,23.168,pz],[px*1.048,19.442,pz*1.048],.043,bronze);
    });
    if(!portal){
      const [r,span]=bay(i,.508);
      if(!low)detail(()=>{
        const [back,breadth]=bay(i,.838);
        for(let l=0;l<=1;l++){
          const level=l*5.45;
          back.piece('masonry',0,level+2.202,.068,breadth+.044,4.291,.181,0x92745f);
          back.box(0,level+1.092,.166,breadth+.026,.146,.204,0xc39872);
          back.box(breadth*.5,level+2.24,.167,.368,4.41,.303,0xb38a67);
          if((i+l)%3===0){
            back.piece('aperture',0,level+2.674,.188,1.186,1.627,.67,0xd3beaa);
          }
        }
        if(i%4===2){
          const [inner]=bay(i,.947);
          flag(inner.at(0,14.801,0,PI),1.33,4.145,i%8===2?scarlet:teal);
        }
      });
      // The bowl's height is sampled from the same risers as cavea.js.
      // Thin rails keep the outer arcade free; no radial exclusion volumes.
      if(i%4){
        r.piece('masonry',0,1.106,0,span+.257,2.134,.633,0xb08359);
        r.box(0,.248,-.292,span+.3,.317,.302,base);
        if(i%2!==0){
          r.piece('coffer',0,1.218,-.301,span*.827,1.274,.906,0xefd2a8,PI);
          r.piece('low',0,1.219,-.396,.342,.102,.342,bronze,0,H);
        }
        r.box(0,2.209,0,span+.22,.133,.82,ivory);
      }
      const [rail,width]=bay(i,CAVEA.rear);
      rail.box(0,12.31,0,width+.05,.16,.29,ivory);
      rail.block(0,.035,width+.035,.18,12.45);
      // Preserve the v1 district colour stream (subsequent seeded villas).
      for(let j=0;j<(low?7:11);j++)k.random();
    }else{
      const [inner,span]=bay(i,.799);
      arch(inner,span-.49,3.114,5.682,2.508,trav,ivory);
      for(const dx of [-1,1]){
        inner.box(dx*(span*.5-.154),1.691,0,.577,3.432,2.577,base);
        inner.solid(dx*(span*.5-.154),0,.543,11.31);
      }
      f.piece('masonry',0,4.99,-3.761,w-.423,.352,5.606,0x98765b);
      for(const sign of [-1,1]){
        const edge=inner.at(sign*(span*.5-.154),0,0);
        edge.piece('shaft',0,.143,.938,.352,3.396,.352,ivory);
        edge.piece('shaft',0,.143,-.938,.352,3.396,.352,ivory);
      }
      f.box(0,5.485,1.376,w*.839,.876,.269,0x833e2e);
      inscription(f.at(0,5.485,1.605),'ROMA',w*.74,.876,0x833e2e);
      f.box(0,17.69,1.488,w*.86,2.107,.306,base);
      // A crimson entrance spine and bronze roundels separate the actual
      // four walk-through gates from the blind bays at pedestrian height.
      f.box(0,11.021,1.425,w*.949,.473,.186,scarlet);
      for(const sign of [-1,1]){
        const u=sign*(w*.5-.026);
        f.box(u,5.483,1.412,.988,.927,.144,scarlet);
        f.box(u,5.483,1.508,.526,.526,.087,gold,0,0,PI/4);
        f.box(u,5.483,1.567,.278,.278,.073,bronze,0,0,PI/4);
        flag(f.at(sign*w*.394,8.597,1.59),.952,3.911,scarlet);
      }
      inscription(f.at(0,17.721,1.68),'ARENA',w*.83,1.14,scarlet);
      for(const dir of [-1,1]){
        brazier(f.at(dir*(w*.5+.277),0,3.714),1.187);
        cypress(f.at(dir*(w*.5+3.46),0,4.216),7.865,.883);
      }
    }
  }
  register('arena','view',322,-28,'Узнать о Колизее',2,{text:'В центре арены начинаются игры. Четыре светлые лестницы ведут с песка на трибуны. Императорская ложа наверху, к юго-востоку от арены.'});
}
