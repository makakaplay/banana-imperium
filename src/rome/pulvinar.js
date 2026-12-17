import {CAVEA} from './arena-deck.js';
import {audience} from './spectators.js';
import {PI,TAU,trav,ivory,bright,base,scarlet,bronze,gold,teal,cedar} from './kit.js';

// The private box is part of the eastern upper ring. The middle of its
// landing and the four broad radial staircases are kept free for walking.
export function pulvinar(k,a) {
  const {x,z,rx,rz,bays,lower,upper,rows,ground,podium,landing}=CAVEA;
  const crowd=audience(k,x,z,k.low?47:81);
  const step=TAU/bays, c=k.ground(x,z,0,ground);
  k.cell('Amphitheatrum • pulvinar',x,z,34,k.low?115:177);
  function face(i,q,y){
    const t=i*step;
    return c.at(rx*q*Math.sin(t),y,rz*q*Math.cos(t),PI+Math.atan2(rz*Math.sin(t),rx*Math.cos(t)));
  }
  for(let i=1;i<bays;i++)if(i%4){
    for(let n=0;n<(k.low?1:2);n++){
      const row=(i*11+n*9)%17+2;
      const t=i+(n===0?-.182:.19);
      const q=lower+(upper-lower)*(row+.52)/rows;
      const rise=podium+(landing-podium)*(row+1)/rows;
      const seat=face(t,q*Math.cos(.5*step)/Math.cos((t-i)*step),rise);
      crowd.sit(seat,i*11+n*7);
      // The adjacent stair and the upper promenade always remain clear.
      seat.solid(0,0,.207,.82);
    }
  }
  crowd.finish();
  // Marble end posts, paired bronze rails and amber lamps mark the
  // edge above each vaulted entrance. The upper aisles lead to the
  // box, not over an unmarked vertical drop into a corridor.
  for(let i=0;i<bays;i+=8){
    for(const dir of [-1,1]){
      const t=step*(i+.524*dir),sin=rx*Math.sin(t),cos=rz*Math.cos(t);
      const posts=[.769,.798,.829];
      for(const q of posts){
        const p=c.at(q*sin,landing,q*cos);
        p.cyl(0,.554,0,.079,1.068,bronze,'low');
        p.solid(0,0,.092,1.06);
        if(q===posts[0])k.glow(()=>p.piece('leaf',0,1.247,0,.154,.241,.154,0xffbc53));
      }
      for(const h of [.448,1.092])c.beam([sin*.768,landing+h,cos*.768],[sin*.831,landing+h,cos*.831],.059,gold);
    }
    for(const sign of [-1,1]){
      const p=face(i+4+sign*.632,.47,0);
      a.brazier(p,1.169);
    }
  }
  const box=face(2,.793,landing);
  box.box(0,.019,0,4,.034,1.22,scarlet);
  for(const x of [-1.89,1.89]){
    a.column(box.at(x,0,-.517),3.7,.175,ivory,false,'regal');
    box.box(x,.044,0,.088,.035,1.22,gold);
    a.flag(box.at(x,2.573,.778),.626,1.762,scarlet);
    box.cyl(x,.641,.721,.079,1.31,bronze);
    k.glow(()=>box.piece('leaf',x,1.375,.721,.13,.23,.13,0xffcb72));
  }
  box.box(0,3.717,0,4.78,.184,2.247,base);
  a.roof(box.at(0,3.835,0),4.8,2.261,.778,scarlet,false);
  a.inscription(box.at(0,3.586,1.191),'CAESAR',3.24,.645,scarlet,gold);
  for(const offset of [-.786,.786]){
    const seat=box.at(offset,.051,-.416);
    seat.box(0,.185,0,.639,.325,.425,bronze);
    seat.box(0,.363,0,.688,.122,.441,scarlet);
    seat.box(0,.738,-.203,.659,.789,.103,bronze);
    seat.box(0,.776,-.139,.544,.636,.097,scarlet);
    seat.piece('fan',0,1.12,-.183,.644,.292,.11,gold);
    seat.solid(0,0,.232,1.225);
  }
  const [bx,bz]=box.pos(0,.275);
  k.register('pulvinar','view',bx,bz,'Осмотреть императорскую ложу',1.45,
    {text:'Отсюда видны все четыре выхода арены. Спуститься можно по широкой лестнице с золотистыми ступенями.'});

  // Enterable changing portico and fruit counter flank the main gate.
  for(const west of [true,false]){
    const p=k.ground(west?322:348,-28), tint=west?scarlet:teal;
    p.piece('masonry',0,1.755,-2.16,7.19,3.568,.34,trav);
    p.block(0,-2.16,7.2,.34,3.55);
    p.piece('masonry',0,.024,0,7.31,.088,4.842,ivory);
    p.box(0,.084,.404,4.111,.048,2.81,tint);
    for(const dir of [-1,1]){
      a.column(p.at(dir*3.411,0,1.951),3.53,.24);
      p.box(dir*3.404,.405,-.048,.204,.854,4.352,base);
      p.block(dir*3.404,-.048,.204,4.352,.9);
      a.brazier(p.at(dir*2.868,0,-1.52),.783);
    }
    a.roof(p.at(0,3.512,0),7.92,4.817,1.372,tint,false);
    a.inscription(p.at(0,3.389,2.342),west?'LVDI':'FRVCTA',4.221,.741,tint,gold);
    if(west){
      p.piece('timber',0,.419,-1.278,4.59,.204,.962,cedar);
      p.block(0,-1.278,4.59,.95,.545);
      for(let i=-2;i<=2;i++){
        p.box(i*.98,.207,-1.278,.16,.454,.696,bronze);
        a.flag(p.at(i*.98,2.176,-1.918),.731,1.616,i%2?teal:scarlet);
      }
    }else{
      p.piece('timber',0,.514,-.906,4.83,1.032,1.378,cedar);
      p.block(0,-.906,4.83,1.4,1.22);
      for(let i=-2;i<=2;i++){
        const f=p.at(i*.899,1.033,-.859);
        f.piece('basket',0,0,0,.413,.303,.413,bronze);
        for(let j=0;j<5;j++)f.piece('leaf',.19*Math.sin(j*1.257),.349,.19*Math.cos(j*1.257),.155,.145,.154,i%2?0xa9ac32:0xf89731);
      }
    }
  }
}
