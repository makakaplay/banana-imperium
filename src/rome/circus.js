import {PI,H,TAU,trav,ivory,bright,base,scarlet,saffron,bronze,gold,teal,cedar,terracotta} from './kit.js';
import {Relief} from './infra-mesh.js';
import {audience} from './spectators.js';

// A 10 m driving radius around each meta. The old Island Adventures
// hypogeum (368,93) predates the circus: its portal faces the aqueduct,
// so the short west straight stops beyond the portal, never across it.
export function circus(k,a,s){
  const front=90,back=110,left=385,right=436,x=(left+right)*.5,z=(front+back)*.5;
  const {ground,low,detail}=k;
  k.cell('Circus • via triumphalis',x,z,53,low?198:256);
  const c=ground(x,z);
  s.road(355.02,70.25,358.59,76.68,4.963,.046);
  s.road(358.59,76.65,358.59,100,4.94,.04);
  s.road(358.59,100,372.03,100,4.94,.036);
  s.road(358.59,84,387,84,3.575,.035);
  s.road(386,67,386,87,4.72,.037);
  s.road(389,68,431,68,4.43,.04);
  s.road(450.08,100,469.2,100,4.79,.035);
  // A continuous ochre course, cart ruts, gilded lane seams and end caps.
  const path=new Relief(k,'Circus • harena',x,z,223);
  const width=right-left;
  const lanes=[[0,5.6,0xc49b67],[5.6,5.93,0xeed3a0],[5.93,7.88,0xd19c62],
               [7.88,8.17,0xc59052],[8.17,10.97,0xd6ac6c],[10.97,11.31,0xc7975c],
               [11.31,13.48,0xd1a166],[13.48,13.88,0xf3d89e],[13.88,14.4,0xad6d43]];
  for(const [inner,outer,col] of lanes){
    for(const dir of [-1,1]){
      const edge=dir*width*.5;
      path.quad(c,[-width*.5,.062,inner*dir],[-width*.5,.062,outer*dir],
        [width*.5,.062,outer*dir],[width*.5,.062,inner*dir],col);
      const n=low?20:32;
      for(let j=0;j<n;j++){
        const point=(i,r)=>[edge+dir*r*Math.sin(i*PI/n),.062,r*Math.cos(i*PI/n)];
        path.quad(c,point(j,inner),point(j,outer),point(j+1,outer),point(j+1,inner),col,1-.022*(j%3));
      }
    }
  }
  for(let i=0;i<10;i++)for(let j=0;j<2;j++)c.box(387-x+(j-.5)*.51,.074,-13.6+.8*i,.513,.015,.803,(i+j)%2?ivory:0x443636);
  // Sunken channel down the spina, obelisk, paired turning posts and
  // bronze lap counters. No gameplay collision is attached to the lanes.
  const island=ground(x,z);
  island.piece('masonry',0,.444,0,width-1.6,.781,4.651,base);
  island.block(0,0,width-1.62,4.689,1.1);
  island.box(0,.847,0,width-1.043,.171,4.844,ivory);
  island.box(0,.957,0,width-1.221,.056,4.343,0x45928e);
  for(const dir of [-1,1]){
    island.box(0,.986,dir*2.365,width-.874,.203,.256,trav);
    const meta=ground(dir<0?left:right,z);
    meta.cyl(0,.553,0,2.483,.924,terracotta);
    meta.cyl(0,1.053,0,2.511,.185,ivory);
    meta.solid(0,0,2.47,3.71);
    for(let i=0;i<3;i++){
      const u=i*TAU/3,post=meta.at(dir*1.231*Math.cos(u),1.147,1.231*Math.sin(u));
      post.cyl(0,.172,0,.512,.344,bronze);
      post.piece('spire',0,1.38,0,.453,2.314,.453,scarlet);
      post.piece('leaf',0,2.594,0,.253,.313,.253,gold);
    }
    const rail=island.at(13.71*dir,1.02,0);
    for(const sign of [-1,1])a.column(rail.at(sign*4.113,0,0),2.387,.225,ivory,false,'doric');
    rail.box(0,2.443,0,9.353,.327,.73,base);
    rail.box(0,2.633,0,9.555,.136,.91,bright);
    for(let d=-3;d<=3;d++)rail.piece('ball',1.272*d,3.17,0,.36,.53,.36,dir>0?gold:0x44877c);
    detail(()=>{
      for(let j=0;j<15;j++){
        const f=island.at((j-7)*3.217,.491,dir*2.325);
        f.piece('coffer',0,0,0,2.364,.527,1.225,terracotta,dir>0?0:PI);
      }
    });
  }
  island.box(0,1.301,0,4,.8,4,0x892f2c);
  island.box(0,1.73,0,4.141,.267,4.141,bright);
  island.block(0,0,4.053,4.053,13);
  // A true tapered, four-sided porphyry monolith with bronze inscriptions.
  // Bake its faces into the track batch, retaining the original central block.
  for(let j=0;j<4;j++){
    const face=island.at(0,0,0,j*H);
    const pt=(x,t,d=0)=>[x*(1.117-.438*t),1.861+8.988*t,1.117-.438*t+d];
    path.quad(face,pt(-1,0),pt(1,0),pt(1,1),pt(-1,1),j%2?0xa0563c:0xb26246);
    path.tri(face,pt(-1,1),pt(1,1),[0,12.612,0],j%2?0xc48740:gold);
    for(const dir of [-1,1]){
      const x=dir*.786,X=dir*.867;
      path.quad(face,pt(x,0,.012),pt(X,0,.012),pt(X,1,.012),pt(x,1,.012),0xefba71);
    }
    for(let i=0;i<7;i++){
      const h=.116+i*.126;
      for(const [w,r,d,color] of [[.435,.051,.016,bronze],[.355,.038,.023,gold],[.169,.021,.029,0x732f24]])
        path.quad(face,pt(-w,h,d),pt(0,h-r,d),pt(w,h,d),pt(0,h+r,d),color);
    }
  }
  path.finish();
  island.box(0,2.104,0,2.567,.441,2.567,bronze);
  island.box(0,2.377,0,2.45,.137,2.45,gold);
  island.box(0,10.856,0,1.477,.116,1.477,gold);
  for(const dir of [-1,1]){
    const f=ground(dir<0?362.2:450.72,z,dir*H);
    for(const d of [-1,1]){
      const p=f.at(3.721*d,0,0);
      a.column(p,6.021,.577,trav,true,'regal');
      a.flag(p.at(0,4.389,.872),1.021,2.651,dir<0?teal:scarlet);
      a.brazier(p.at(0,0,.917),1.09);
    }
    a.arch(f,6.557,3.547,6.187,1.451,trav);
    f.box(0,6.342,0,9.48,.312,1.864,ivory);
    f.piece('tri',0,6.483,0,9.632,1.337,1.641,terracotta);
    a.inscription(f.at(0,6.266,1.013),'CIRCVS',5.175,.743,scarlet);
  }
  // A second, narrower finish line signals the return slalom lane.
  for(let j=0;j<13;j++)c.box(409-x,.073,6.39+j*.604,.286,.016,.594,j%2?teal:bright);
  // Clipped grove behind each curved turn. The west bank intentionally
  // has no plantings at x=364..372,z=88..97 around the old vaulted ruin.
  for(const [x,z,h] of [[376,86,8.2],[385,116,7.2],[378,115,8.8],[372,112,7.4],
                         [443,86,8.2],[448,90,7.8],[448,110,7.2],[443,114,8.8],[440,118,7.3]]){
    a.cypress(ground(x,z),h,1.119);
  }
  for(const x of [381,392,407,422,437]){
    const f=ground(x,119.58);
    a.pine(f,7.449+1.732*Math.sin(x),3.774);
  }
  const stands=audience(k,x,z,low?66:109);
  // No spectator can spawn in a racing lane or at the northern entrance.
  for(const dir of [-1,1]){
    const p=ground(dir<0?413:410,z+dir*14.63,dir<0?0:PI),n=dir<0?10:12;
    const span=n*4.637;
    p.block(0,-1.944,span,4.178,2.93);
    for(let i=0;i<6;i++)p.piece('masonry',0,.215+i*.399,-i*.665,span,.439,.736,i%2?trav:ivory);
    p.box(0,1.158,-3.744,span,2.778,.575,base);
    for(let j=0;j<=n;j++){
      const f=p.at((j-n*.5)*4.637,2.486,-3.716);
      a.column(f,3.047,.209,ivory,false,'doric');
      if(j%2===0)a.flag(f.at(0,1.972,.277),.935,1.966,j%4?scarlet:teal);
      if(j===0||j===n||j===n/2){
        const dye=dir===1?scarlet:teal;
        f.box(0,4.212,0,.119,3.257,.13,bronze);
        f.piece('drape',.839,4.989,0,1.675,1.337,1,dye);
        f.box(.746,5.641,0,1.862,.117,.123,bronze);
      }
      if(j===n)continue;
      const frame=f.at(2.319,0,0);
      if(j%4!==1){
        frame.piece('roofing',0,3.11,.987,4.708,.128,3.161,j%2?scarlet:teal,0,.095);
        frame.box(0,2.961,2.532,4.711,.179,.172,ivory);
      }
      frame.box(0,2.944,0,4.684,.283,.541,trav);
      const count=low?1:3;
      for(let i=0;i<count;i++){
        const row=1+((2*j+i)%4),x=i===0?0:i%2?-1.233:1.415;
        stands.sit(frame.at(x,.436+row*.399-2.486,3.716-row*.665),j*7+i+dir+3);
      }
    }
  }
  stands.finish();
  k.register('circus','view',366,100,'Узнать о гонках',2.24,
    {text:'Гонки на колесницах начинаются у клетчатой линии на северной прямой. Въезжай с этой арки и поверни налево, огибая красные столбики.'});
}
