import {PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './kit.js';

export function civic(k,a,s){
  const {cell,ground,register,detail,low}=k;
  const {column,arch,flag,inscription,brazier,cypress,pine,statue,hedge,roof,fountain}=a;
  function stairs(f,w,depth,count,step=.167){
    for(let i=0;i<count;i++){
      const d=(count-i)*depth;
      f.piece('masonry',0,step*(i+.48),d*.5,w-i*.152,step*1.1,d,i%2?trav:ivory);
      f.box(0,step*(i+.844),d-.006,w-i*.152,.035,.045,bright);
      if(w>26){
        const z=d-depth*.5;
        f.box(0,step*(i+1.031)+.004,z,3.822,.006,depth,scarlet);
        for(const dir of [-1,1])f.box(dir*1.764,step*(i+1.031)+.009,z,.091,.006,depth,gold);
      }
      f.deck(0,d-depth/2,step*(i+1),w-i*.152,depth);
    }
    return count*step;
  }
  function entablature(f,w,d,col=rust){
    f.box(0,.122,0,w,.29,d,base);
    f.box(0,.347,0,w+.511,.228,d+.393,ivory);
    f.box(0,.747,0,w+.181,.626,d+.166,col);
    f.box(0,1.116,0,w+.616,.173,d+.434,bright);
    f.box(0,1.296,0,w+.981,.205,d+.841,trav);
    detail(()=>{
      const cnt=Math.round(w/1.501);
      for(let i=0;i<cnt;i++){
        const dx=w*((i+.5)/cnt-.5);
        f.box(dx,1.396,d*.5+.317,.337,.271,.394,bright);
      }
    });
  }
  function tympanum(f,w,rise,royal=false){
    f.piece('tri',0,0,0,w,rise,.327,ivory);
    f.piece('tri',0,.211,.153,w*.881,rise*.866,.24,royal?0x743733:0x26625f);
    f.piece('victory',0,.158,.325,w,rise*.93,.847,0xf1ba62);
    f.box(0,.14,.395,w+.263,.219,.37,trav);
    f.box(0,.267,.411,w*.923,.101,.317,bronze);
    for(const dir of [-1,1]){
      const angle=Math.atan2(rise,w*.5);
      f.box(w*.252*dir,rise*.509,.303,Math.hypot(w*.5,rise)+.211,.222,.33,bright,0,0,-dir*angle);
      f.box(w*.243*dir,rise*.447,.353,Math.hypot(w*.462,rise),.099,.203,bronze,0,0,-dir*angle);
      f.box(w*.465*dir,.422,.024,.944,.386,.847,trav);
      f.piece('amphora',w*.465*dir,.577,0,.333,1.175,.333,bronze);
      // Curved bronzework breaking up the ends of the gable.
      f.box(w*.465*dir,.394,.508,.614,.254,.177,royal?scarlet:teal);
      for(let i=-1;i<=1;i++)f.piece('leaf',w*.465*dir+i*.212,1.94-.12*Math.abs(i),0,.136,.511,.142,gold,0,0,-.466*i);
      if(!low)detail(()=>{
        for(let i=1;i<=13;i++){
          const t=i/14.42;
          f.box(dir*w*.5*t,rise*(1-t)-.193,.334,.171,.189,.155,gold,0,0,-dir*angle);
        }
      });
    }
    const crest=f.at(0,rise-.078,0);
    if(royal)crest.piece('low',0,.741,.217,.483,.152,.483,gold,0,H);
    crest.box(0,.141,0,1.283,.355,.887,trav);
    for(let i=-2;i<=2;i++)crest.piece('leaf',i*.254,.842-.091*Math.abs(i),0,.193,.821-.162*Math.abs(i),.168,bronze,0,0,-.344*i);
  }
  // Hinged timber panels with stepped bronze escutcheons. Local XY on wall.
  function door(f,w,h){
    f.piece('timber',0,h*.5,0,w,h,.221,0x71412c);
    f.box(0,h*.5,.13,.059,h,.114,bronze);
    for(const sign of [-1,1]){
      f.box(sign*w*.488,h*.5,.119,.149,h,.169,bronze);
      f.piece('low',sign*.087*w,h*.469,.19,.048*w,.137,.048*w,gold,0,H);
      if(!low)detail(()=>{
        for(let i=0;i<3;i++){
          const y=(i+.5)*h/3;
          f.piece('coffer',sign*.244*w,y,.193,w*.378,h*.27,.591,0x9c5c37);
          if(sign>0)f.box(0,(i+.932)*h/3,.148,w*.927,.055,.067,bronze);
        }
      });
    }
  }
  function garden(f,width){
    if(low)return;
    detail(()=>{
      for(let j=0;j<12;j++){
        const dx=(j-5.5)*width/12,dy=.078*Math.sin(j),z=.392*Math.cos(3.41*j);
        f.piece('leaf',dx,.975+dy,z,.381,.251,.334,0x578044,j);
        f.piece('leaf',dx,1.19+dy,z,.171,.136,.17,[0xd25349,0xebd2b2,0xdf9145][j%3],j);
      }
    });
  }
  function temple(f,w=19,d=13,h=8.719){
    const floor=stairs(f.at(0,0,d*.5),w+1.246,.49,5);
    f.box(0,floor*.52,0,w,floor,d,base);f.deck(0,0,floor,w,d);
    const top=f.at(0,floor,0);
    top.piece('masonry',0,h*.5,-d*.184,w-.976,h,d*.631,trav);
    top.block(0,-d*.184,w-.976,d*.631,h+3);
    const z=d*.134;
    top.box(0,2.966,z,4.14,6.035,.243,ink);
    door(top.at(0,0,z+.148),3.825,5.742);
    top.box(0,6.127,z+.242,4.876,.427,.741,ivory);
    top.piece('shell',0,6.282,z+.205,4.33,1.433,.816,bright);
    top.piece('rim',0,6.282,z+.333,4.679,1.612,.243,bronze);
    for(const sign of [-1,1])top.piece('shaft',sign*2.293,.038,z+.16,.286,6.044,.286,trav);
    for(const dir of [-1,1])for(const dy of [1.052,3.997])top.box(dir*.978,dy,z+.298,1.699,.146,.11,bronze);
    for(let i=0;i<6;i++)column(top.at((i-2.5)*(w-2.7)/5,0,d*.5-.64),h,.689);
    for(const dir of [-1,1]){
      flag(top.at(dir*w*.352,h*.569,z+.14),1.81,5.412);
      top.box(dir*(w*.5-.437),h*.457,-.429,.374,h*.94,.682,bright);
    }
    entablature(top.at(0,h,0),w+.35,d+.46,teal);
    roof(top.at(0,h+1.414,0),w+1.495,d+.942,3.742);
    tympanum(top.at(0,h+1.349,d*.5+.74),w+1.498,3.787);
  }
  cell('Forum • via sacra',292,1,55);
  s.plaza(ground(291,1.9),47,43);
  s.road(269,0,321,0,8.73,.049);
  // Municipal basilica with a covered, navigable arcade on the northern side.
  const court=ground(290,-17.5);
  for(let i=-4;i<=4;i++)column(court.at(i*4.302,0,0),7.427,.517);
  for(let i=-4;i<4;i++){
    const f=court.at((i+.5)*4.302,0,0);
    arch(f,3.791,4.62,7.53,1.261,trav);
    f.piece('wall',0,3.928,-5.793,4.41,7.932,.355,0xcc9467);
    f.piece('masonry',0,.547,-5.672,4.369,1.143,.219,base);
    f.piece('masonry',2.147,3.681,-5.501,.569,7.392,.408,trav);
    for(const dir of [-1,1])f.piece('shaft',dir*1.378,.061,-5.259,.187,3.637,.187,ivory);
    f.box(0,1.814,-5.567,2.464,3.68,.251,ink);
    door(f.at(0,0,-5.401),2.217,3.546);
    f.piece('shell',0,3.652,-5.484,2.466,1.293,.403,bright);
    f.piece('rim',0,3.659,-5.446,2.799,1.473,.357,ivory);
    f.box(0,5.966,-5.512,2.924,.81,.231,teal);
    if(!low)detail(()=>{
      for(const dir of [-1,0,1])f.piece('coffer',dir*.738,5.966,-5.356,.641,.621,.628,gold);
      for(const z of [-1.503,-3.77])f.piece('coffer',0,7.013,z,3.587,2.19,1.147,0xbb905e,0,H);
    });
  }
  court.block(0,-5.793,34.925,.71,12.41);
  court.box(0,7.381,-2.588,35.764,.387,5.896,trav);
  entablature(court.at(0,7.482,-2.747),35.707,6.629,0x96402e);
  court.piece('masonry',0,10.359,-3.769,32.86,3.264,5.002,ivory);
  court.box(0,9.149,-3.769,33.27,.291,5.453,trav);
  court.box(0,11.632,-3.769,33.54,.252,5.495,trav);
  for(let i=-5;i<=5;i++){
    const g=court.at(i*2.821,0,-1.187);
    g.piece('aperture',0,10.096,.036,1.177,1.519,1,bright);
    g.piece('fan',0,10.832,-.018,1.173,.533,.132,ink);
    g.piece('rim',0,10.832,.159,1.475,.691,.235,trav);
    g.piece('shaft',1.411,9.038,.063,.274,2.77,.274,ivory);
    if(i===-4||i===4)statue(g.at(0,8.925,1.016),.71,true,false);
  }
  roof(court.at(0,12.023,-3.552,H),7.27,34.55,2.134,roofRed);
  inscription(court.at(0,8.25,.936),'FORVM',9.587,1.269,teal);
  a.crest(court.at(0,14.234,-3.527),1.948,teal);
  for(const d of [-1,1]){
    a.crest(court.at(16.876*d,14.184,-3.527),1.179,teal);
    court.box(d*9.504,8.247,.769,7.753,.094,.084,gold);
  }
  for(const x of [-17.225,-8.599,8.599,17.225])flag(court.at(x,5.551,.93),1.43,3.677,Math.abs(x)>9?scarlet:teal);
  for(const x of [-14.04,-9.873,9.873,14.04])court.piece('low',x,8.173,.679,.231,.265,.231,gold,0,H);
  const t=ground(290.03,27.61,PI);
  temple(t,20.382,13.4,8.555);
  for(const x of [273.49,306.52]){
    for(const z of [-8.249,13.125])statue(ground(x,z,z>0?PI:0),1.282,z<0);
    for(const z of [-12.472,19.561])cypress(ground(x,z),8.56,.992);
  }
  fountain(ground(290,12.449),3.583);
  s.mosaic(ground(289.936,-8.746),5.381);
  for(const x of [279.115,300.38])for(const z of [-6.324,6.336])brazier(ground(x,z),1.178);
  for(const x of [268.997,312.785]){
    for(const z of [-14.519,21.904])pine(ground(x,z),7.771,3.335);
  }
  register('forum','view',290,7,'Прочитать надпись на форуме',3.551,{text:'Форум. Здесь встречаются хозяева судов, сборщики пошлин и заказчики императорского двора.'});

  // Palatine gardens. The spectator walks from the twin fountains up to
  // a court hall with a central aisle, a coloured floor and a gilded cupola.
  cell('Palatium • aula regia',394,17,58);
  s.road(321,0,361,0,8.73,.049);
  s.road(361,0,462,0,5.673,.043);
  s.road(361,0,361,17,7.53,.022);
  s.road(361,17,389,17,7.53,.049);
  s.plaza(ground(375,17),30,36,0xcbbb99);
  const f=ground(403.61,17,-H);
  for(const sign of [-1,1]){
    const center=ground(375.44,17+10.363*sign);
    fountain(center,2.423);
    for(const x of [364.947,384.666]){
      statue(ground(x,17+6.093*sign,sign>0?PI:0),1.157);
      cypress(ground(x,17+14.416*sign),8.84,1.113);
    }
    const border=ground(375.421,(sign>0 ? 32.612 : -6.914));
    hedge(border,15.243,1.233);
    garden(border,15.231);
    for(const dx of [-5.633,5.633]){
      hedge(center.at(dx,0,0),2.945,6.53,1.018);
      garden(center.at(dx,.137,0,H),6.348);
    }
    for(const x of [365.791,369.821,373.851,377.881,381.911,385.941]){
      column(ground(x,(sign>0 ? 34.375 : -4.792)),5.535,.419);
    }
    entablature(ground(375.867,(sign>0 ? 34.375 : -4.792),0,7.893),22.994,1.421,teal);
    for(const x of [368.689,382.01])brazier(ground(x,17+4.301*sign),1.155);
  }
  const floor=stairs(f.at(0,0,13.46),28.875,.594,5,.155);
  f.box(0,floor*.5,0,28.164,floor,26.922,base);
  f.deck(0,0,floor,28.164,26.922);
  const hall=f.at(0,floor,0);
  s.plaza(hall,28.159,26.913,0xe6d6b3);
  hall.box(0,.052,0,4,.038,26.75,scarlet);
  for(const sx of [-1,1])hall.box(1.717*sx,.079,0,.113,.021,26.73,gold);
  for(const dx of [-5.89,5.89])s.mosaic(hall.at(dx,0,-1.72),3.401);
  for(const dir of [-1,1]){
    const wall=hall.at(dir*13.657,0,0,-dir*H);
    wall.piece('masonry',0,5.149,0,26.6,10.398,.828,trav);
    wall.block(0,0,26.6,.828,11.331);
    wall.box(0,.469,0,26.762,.957,.961,0x96623e);
    wall.box(0,8.087,0,26.725,.271,1.21,bright);
    for(const i of [-2,-1,0,1,2]){
      const g=wall.at(i*4.555,0,.454);
      g.box(0,3.803,0,3.911,4.998,.343,i%2?scarlet:teal);
      g.piece('fan',0,6.295,0,3.922,1.281,.343,i%2?scarlet:teal);
      g.piece('rim',0,6.285,.213,4.105,1.431,.248,ivory);
      for(const sx of [-1,1])g.box(sx*1.824,3.824,.215,.131,5.005,.193,ivory);
      flag(g.at(0,4.993,.291),1.404,2.622,i%2?teal:scarlet);
      g.piece('aperture',0,9.254,.02,1.73,1.175,1.234,bright);
      g.box(0,1.189,.23,4.303,.193,.412,bronze);
      g.piece('shell',0,6.297,.213,3.529,1.14,.42,bright);
      g.piece('shaft',2.226,1.01,.22,.262,7.113,.262,ivory);
    }
    for(const z of [-9.827,-4.455,1.217,6.717])column(hall.at(dir*9.926,0,z),10.635,.64,ivory,true,'regal');
    entablature(hall.at(dir*11.727,10.571,-.5,H),24.582,5.132,0x794739);
    for(const z of [-7.591,6.257])brazier(hall.at(dir*4.427,0,z),1.267);
    // Outer pavilions with their own roofs and vertical rhythm.
    const villa=hall.at(dir*17.273,0,-.116);
    if(dir>0) {
      villa.piece('wall',0,5.931,0,6.451,13.351,25.729,0xce9661);
      villa.block(0,0,6.451,25.729,15.11);
      for(const u of [-2.197,0,2.197])column(villa.at(u,-floor,13.495),10.717,.48);
      const side=villa.at(3.237,0,0,H);
      for(const i of [-2,-1,0,1,2]){
        side.piece('aperture',i*4.631,6.218,.041,1.61,2.23,1.345,bright);
        side.piece('shaft',i*4.631+2.18,-floor,.083,.423,10.614,.423,ivory);
      }
      side.piece('masonry',0,.297,0,25.788,2.152,.251,base);
      side.box(0,3.174,.047,25.921,.29,.611,trav);
    }else{
      // The palace bridges the via towards the country. Open the entire
      // carriageway below the north wing and retain the city sightline.
      villa.piece('masonry',0,9.982,0,6.447,5.316,25.729,0xce9661);
      for(const u of [-2.897,2.897])for(const z of [-12.357,-7.261,-2.165,2.931,8.027,13.123])
        column(villa.at(u,-floor,z),8.36,.452);
      for(const z of [-12.273,12.273])arch(villa.at(0,0,z),5.584,4.496,8.07,1.22,trav,ivory);
    }
    villa.box(0,12.436,0,6.852,.457,26.712,ivory);
    entablature(villa.at(0,9.927,13.222),7.143,1.894);
    for(const u of [-2.067,0,2.067]){
      villa.piece('coffer',u,11.828,12.987,1.682,1.058,.945,0xdab172);
      villa.piece('low',u,11.842,13.098,.273,.227,.273,bronze,0,H);
    }
    flag(villa.at(0,8.012,14.206),1.81,3.449,teal);
    roof(villa.at(0,12.737,0),7.654,27.112,2.011,roofRed);
    villa.piece('tri',0,12.729,13.603,7.421,2.08,.216,trav);
    villa.piece('shell',0,12.853,13.738,4.168,1.175,.331,ivory);
    villa.piece('rim',0,12.826,13.742,4.466,1.28,.148,bronze);
    a.crest(villa.at(0,14.782,13.434),1.625,scarlet);
    for(const u of [-2.939,2.939])villa.piece('drape',u,9.145,14.293,.895,4.916,.878,scarlet);
  }
  hall.piece('masonry',0,5.76,-13.338,27.95,11.852,.923,trav);
  hall.block(0,-13.347,27.95,.772,13);
  hall.box(0,4.141,-12.855,10.231,8.421,.416,0x4e384b);
  hall.piece('fan',0,7.78,-12.902,10.221,3.216,.347,0x4e384b);
  hall.piece('rim',0,7.699,-12.603,10.621,3.721,.292,gold);
  hall.piece('shell',0,7.671,-12.553,9.354,3.198,.489,bright);
  hall.box(0,.713,-12.808,26.575,1.321,.541,0x532d24);
  hall.box(0,1.467,-12.754,26.673,.241,.614,0xc7995b);
  for(const dir of [-1,1]){
    column(hall.at(dir*5.061,0,-12.511),7.81,.573,ivory,true,'regal');
    const apse=hall.at(dir*7.921,0,-12.776);
    apse.piece('wall',0,5.141,.193,4.527,7.277,.212,0x29716c);
    apse.piece('shell',0,8.603,.267,4.537,1.832,.513,ivory);
    apse.piece('rim',0,8.624,.296,4.807,1.976,.247,bright);
    for(const t of [-1,1])apse.box(t*2.252,5.248,.327,.175,6.913,.26,bright);
    if(!low)detail(()=>apse.piece('coffer',0,6.815,.496,3.738,3.008,1.114,0xe3b272));
    hall.piece('drape',dir*3.085,4.207,-12.47,2.99,6.474,1.078,0x772233);
    statue(hall.at(dir*7.891,0,-11.381),1.129);
    flag(hall.at(dir*3.1,5.735,-12.032),1.667,4.416);
  }
  const throne=hall.at(0,0,-10.711);
  throne.box(0,.181,0,5.11,.295,3.665,ivory);
  throne.box(0,.506,0,3.683,.396,2.813,0xdeb772);
  throne.box(0,1.016,0,1.661,.648,1.52,scarlet);
  throne.box(0,2.006,-.741,1.78,2.631,.315,bronze);
  throne.box(0,2.124,-.551,1.516,2.121,.208,scarlet);
  for(const dx of [-.957,.957]){
    throne.cyl(dx,2.497,-.746,.11,2.116,gold);
    throne.cyl(dx,1.136,.406,.139,1.092,gold);
    throne.box(dx,1.62,-.064,.329,.15,1.265,bronze);
    throne.piece('ball',dx,3.697,-.737,.17,.17,.17,gold);
  }
  throne.piece('shell',0,3.252,-.65,1.752,.757,.578,bright);
  throne.piece('rim',0,3.246,-.57,2.069,.914,.209,bronze);
  throne.piece('coffer',0,2.497,-.443,1.011,.805,.489,gold);
  throne.piece('victory',0,4.181,-1.623,6.979,1.911,.755,gold);
  for(const dir of [-1,1]){
    throne.piece('cup',dir*1.467,.67,.637,.364,.527,.364,bronze);
    throne.piece('ball',dir*1.467,1.162,.637,.276,.277,.276,gold);
    throne.piece('leaf',dir*.957,1.652,.593,.228,.268,.194,gold);
  }
  throne.block(0,0,4.449,3.016,3.686);
  inscription(throne.at(0,8.217,-1.628),'SPQR',5.568,1.466,0x4e384b);
  // Raised portico and the gilded rotunda roof. The 6.8m opening is never blocked.
  for(const dx of [-12.391,-9.352,-6.313,-3.274,3.274,6.313,9.352,12.391]){
    column(hall.at(dx,0,12.338),10.454,.78,ivory,true,'regal');
  }
  entablature(hall.at(0,10.472,12.295),27.562,2.219,scarlet);
  hall.box(0,11.854,-.143,27.764,.876,25.576,ivory);
  // A timber roof with recessed gilt coffers and suspended oil bowls. All
  // overhead pieces stay above the highest gameplay camera and cast no volumes.
  hall.piece('timber',0,11.367,-.143,18.164,.157,23.584,0x663425);
  detail(()=>{
    const size=low?3.982:2.832,n=low?4:6,m=low?5:8;
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const dx=(i+.5-n*.5)*size,dz=(j+.5-m*.5)*size-.281;
      hall.piece('coffer',dx,11.116,dz,size-.056,size-.056,1.427,(i+j)%2?0xb9844b:0xd9aa67,0,H);
    }
    for(const z of [-5.269,3.814]){
      hall.beam([0,8.47,z],[0,11.182,z],.05,bronze);
      for(let j=0;j<4;j++){
        const rail=hall.at(0,0,z,j*H);
        rail.beam([0,9.541,0],[1.389,8.388,0],.033,bronze);
        rail.piece('cup',1.437,8.261,0,.249,.257,.249,bronze);
        k.glow(()=>rail.piece('spire',1.437,8.661,0,.14,.323,.138,0xffdb83));
      }
      hall.cyl(0,8.079,z,1.396,.389,bronze,'cup');
      hall.cyl(0,8.436,z,1.481,.105,gold);
    }
  });
  hall.box(0,12.436,-.354,28.202,.417,26.266,teal);
  hall.cyl(0,13.181,-.772,11.34,1.294,trav);
  hall.cyl(0,13.872,-.772,11.701,.281,bronze);
  hall.piece('dome',0,13.997,-.772,11.453,8.103,11.453,0x39847c);
  for(let i=0;i<16;i++){
    const dome=hall.at(0,13.997,-.772,TAU*i/16);
    for(let j=0;j<6;j++){
      const point=b=>[0,8.149*Math.sin(b),11.53*Math.cos(b)];
      dome.beam(point(H*j/6),point(H*(j+1)/6),.082,bronze);
    }
  }
  hall.cyl(0,22.036,-.772,1.332,.562,gold);
  hall.piece('ball',0,22.815,-.772,.751,.751,.751,gold);
  hall.cyl(0,24.07,-.772,.296,1.586,gold,'spire');
  tympanum(hall.at(0,11.911,13.766),28.553,4.939,true);
  inscription(hall.at(0,11.25,13.589),'PALATIVM',12.718,1.071);
  for(const dir of [-1,1]){
    flag(hall.at(dir*6.306,7.714,13.398),1.617,4.682,0x932729);
    flag(hall.at(dir*12.335,7.714,13.398),1.617,4.682,0x196563);
    if(!low)detail(()=>{
      for(let i=0;i<6;i++)hall.piece('low',dir*(7.24+i*1.09),11.223,13.495,.186,.166,.186,gold,0,H);
    });
  }
  register('court','palace',404,17,'Аудиенция у представителя дворца',4.2);
  register('purveyor','merchant',400,11,'Предложить товар двору',3.18,{merchant:'court'});
}
