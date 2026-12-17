import {PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './kit.js';

export function city(k,a,s){
  const {ground,cell,one,random,detail,low,register,high}=k;
  // A separate deterministic palette; changing the decoration cannot move a
  // tree collider later in the build (the main layout uses a shared seed).
  const tone=(f,i=0)=>Math.sin(7.46*f.x+11.59*f.z+i*4.156)*.5+.5;
  function gardenBox(f,w=1){
    f.piece('timber',0,0,0,w,.278,.303,0x765034);
    f.box(0,.134,0,w+.041,.055,.342,0x9f7753);
    for(let i=0;i<5;i++){
      const x=w*(i-2)*.191;
      f.piece('leaf',x,.216+.043*Math.sin(i),.085,.211,.125,.178,i%2?0x69813e:0x3e6139,i);
      if(i%2)f.piece('leaf',x,.324,.083,.086,.091,.088,i===1?0xce4739:0xecaa52,i*.9);
      if(i%3===0)f.piece('leaf',x,.058,.222,.134,.316,.083,0x567439,0,.172,.143);
    }
  }
  const {column,arch,flag,inscription,brazier,cypress,pine,statue,hedge,roof,fountain,amphora,crate}=a;
  function house(f,w,d,floors,variant=0){
    const deck=3.234,h=deck*floors+.302;
    const hue=one([0xeed6aa,0xe7b77d,0xdc9669,0xc88460,0xe8c599,0xc9664d,0xefd9b7]);
    const accent=one([scarlet,0x30665f,0x687d70,0x854632,0x447378]);
    const wall=variant===1?ivory:hue;
    f.piece('wall',0,h*.5-.084,0,w,h+.16,d,wall);
    const front=f.at(0,0,d*.5);
    // Basalt shopfront plinth, painted dado and terracotta sill. The real
    // door/pad and the walking surface stay at the original datum.
    f.piece('masonry',0,-.196,0,w+.164,1.964,d+.149,base);
    front.box(0,1.002,.048,w+.175,.135,.117,accent);
    for(const dir of [-1,1]){
      front.piece('masonry',dir*(w*.5-.162),h*.482,.032,.417,h*.955,.194,trav);
      if(floors>1&&variant%2===0)front.box(dir*(w*.5-.162),2.872,.149,.596,.276,.345,ivory);
    }
    const foot=d*.5+.865;
    f.piece('masonry',0,.007,foot,w+.082,.128,1.784,0xbda381);
    if(!low)detail(()=>{
      for(let j=0;j<Math.ceil(w/2);j++){
        const count=Math.ceil(w/2);
        f.box(((j+.5)/count-.5)*w,.068,foot+.827,w/count-.033,.101,.157,trav);
      }
    });
    f.block(0,0,w+.124,d+.137,h+1.492);

    f.box(0,.851,0,w+.256,.184,d+.251,trav);
    f.box(0,h-.196,0,w+.438,.412,d+.535,trav);
    f.box(0,h-.5,0,w+.217,.211,d+.223,accent);
    for(let i=1;i<floors;i++){
      f.box(0,i*deck,0,w+.361,.26,d+.347,i===1?ivory:trav);
      f.box(0,i*deck-.185,0,w+.184,.12,d+.181,base);
    }
    const panels=(face,width,side=0)=>{
      const num=Math.max(2,Math.round(width/3.19));
      for(let j=0;j<floors;j++){
        for(let i=0;i<num;i++){
          const x=(i+.5-num*.5)*width/num,at=face.at(x,deck*j,0);
          if(side===0&&j===0&&i===Math.floor(num*.5)){
            at.box(0,1.248,.021,1.916,2.498,.276,base);
            at.piece('timber',0,1.173,.14,1.63,2.344,.188,cedar);
            if(variant%2===0){
              at.piece('fan',0,2.478,.058,1.951,.633,.248,ink);
              at.piece('rim',0,2.474,.21,2.169,.731,.154,trav);
              for(const dir of [-1,1])at.beam([0,2.468,.205],[dir*.731,2.847,.202],.035,bronze);
            }
            at.box(0,2.493,.253,2.264,.262,.737,ivory);
            at.box(0,.09,.311,2.081,.167,.866,trav);
            detail(()=>{
              at.box(0,1.185,.25,.085,2.28,.071,timber);
              for(const dir of [-1,1]){
                at.piece('low',dir*.18,1.153,.314,.067,.088,.067,bronze,0,H);
                at.box(dir*.818,1.227,.153,.177,2.412,.296,trav);
                for(const y of [.467,1.94])at.box(dir*.429,y,.269,.664,.076,.065,timber);
              }
              if(variant%2)at.box(0,2.76,.116,2.048,.25,.257,accent);
            });
          }else{
            const wh=(j===0?.973:1.074)+(variant===3?.19:0), ww=1.316;
            at.piece('aperture',0,1.784,.033,wh,ww,1,0xe8ddca);
            // Upper shutter boards are hinged asymmetrically into the street.
            if(j>0&&(side===0||(!low&&tone(at,j)>.7))){
              for(const dir of [-1,1]){
                const yaw=dir*(.14+.62*tone(at,dir));
                const left=.508*wh+.245*Math.cos(yaw);
                const leaf=at.at(dir*left,1.811,.153+.228*Math.abs(Math.sin(yaw)),-yaw);
                leaf.piece('timber',0,0,0,.441,1.236,.066,accent);
                if(!low)detail(()=>{
                  for(const y of [-.426,.426])leaf.box(0,y,.041,.448,.065,.044,0x654738);
                });
              }
              if(!low&&tone(at,j)>.725)detail(()=>gardenBox(at.at(0,1.037,.275),1.136));
            }
            if(side===0&&j===0&&variant%2===1){
              at.piece('fan',0,2.397,.081,wh*1.059,.347,.121,ink);
              at.piece('rim',0,2.39,.172,wh*1.273,.452,.151,trav);
            }
          }
        }
      }
    };
    panels(f.at(0,0,d*.5),w);
    if(variant%2===0)panels(f.at(0,0,-d*.5,PI),w,1);
    for(const side of [-1,1])panels(f.at(side*w*.5,0,0,side*H),d,1);
    if(variant%2===1){
      f.box(0,h+.172,0,w+.723,.41,d+.735,terracotta);
      for(const dir of [-1,1]){
        f.box(0,h+.581,dir*(d*.5-.116),w,.476,.282,ivory);
        f.box(dir*(w*.5-.131),h+.581,0,.276,.476,d,ivory);
      }
      f.piece('wall',w*.186,h+1.328,-d*.148,w*.46,1.947,d*.61,hue);
      const pergola=f.at(-w*.24,h+.367,d*.23);
      for(const dir of [-1,1])for(const end of [-1,1])pergola.box(dir*w*.142,.971,end*1.191,.125,1.986,.126,timber);
      pergola.box(0,1.985,0,w*.339,.12,2.824,variant===3?0xc68a50:0x567843);
      if(!low)detail(()=>{
        for(let i=-2;i<=2;i++)pergola.box(i*w*.076,1.894,0,.11,.134,2.942,cedar);
        for(const i of [-1,1])pergola.piece('leaf',i*w*.154,1.85,1.174,.378,.415,.375,0x628042);
      });
      roof(f.at(w*.186,h+2.301,-d*.148),w*.483,d*.635,1.584,roofRed,false);
    }else roof(f.at(0,h,0,H),d+.546,w+.48,1.531+random()*.926,one([rust,roofRed,terracotta]),false);
    if(floors>1){
      const balcony=f.at((variant%2?1:-1)*w*.159,deck,d*.5+.758),W=w*.512;
      balcony.piece('timber',0,.126,0,W,.233,1.685,variant===1?trav:cedar);
      if(variant===3||variant===4){
        for(const sign of [-1,1])balcony.box(sign*W*.456,1.342,.617,.118,2.555,.133,wood);
        balcony.piece('roofing',0,2.584,.005,W+.4,.133,2.172,roofRed,0,.134);
      }
      balcony.box(0,1.178,.729,W+.191,.165,.141,wood);
      balcony.box(0,.189,.877,W+.09,.107,.116,accent);
      balcony.box(0,1.272,.729,W+.232,.044,.162,bronze);
      for(const dir of [-1,1]){
        balcony.box(dir*W*.456,1.176,0,.149,.174,1.55,wood);
        balcony.beam([dir*W*.411,-1.022,-.623],[dir*W*.411,.14,.515],.112,timber);
      }
      const n=Math.ceil(W/.59);
      detail(()=>{
        for(let j=0;j<=n;j++)balcony.box(W*(j/n-.5),.695,.732,.103,.971,.113,cedar);
        if(variant%3===0)gardenBox(balcony.at(.55,.853,.919),1.797);
        if(variant%3===1){
          balcony.piece('drape',-.61,.465,.838,1.443,1.387,.669,accent);
        }
      });
    }
    if(variant===2||variant===4){
      const awning=f.at(-w*.26,2.783,d*.5+.91);
      for(let j=-2;j<=2;j++){
        awning.box(j*w*.08,0,0,w*.081,.11,2.094,j%2?ivory:accent,0,.236);
        awning.box(j*w*.08,-.344,.971,w*.081,.229,.109,j%2?ivory:accent);
      }
      crate(f.at(-w*.304,0,d*.5+.795),1.031);
      amphora(f.at(-w*.181,0,d*.5+1.214),1.217);
    }
  }
  function domus(f,W=26,D=17){
    // U-shaped villa around an open impluvium and peristyle.
    const wing=5.644;
    for(const dx of [-1,1]){
      const wall=f.at(dx*(W-wing)/2,0,0);
      wall.piece('wall',0,2.092,0,wing,4.236,D,0xdaa274);
      wall.piece('masonry',0,.521,0,wing+.14,1.162,D+.168,base);
      wall.box(0,3.8,0,wing+.281,.277,D+.351,ivory);
      const side=wall.at(-dx*wing*.5,0,0,-dx*H);
      for(const j of [-3.34,.5,4.34])side.piece('aperture',j,2.532,.052,1.348,1.603,1,0xf2e5d7);
      wall.block(0,0,wing,D,5.517);
      wall.box(0,1.329,0,wing+.127,.133,D+.127,scarlet);
      roof(wall.at(0,4.313,0),wing+.256,D+.121,1.739,roofRed,false);
      wall.piece('aperture',0,2.245,D*.5+.055,1.469,1.499,1.413,0xffefe0);
      wall.piece('rim',0,2.932,D*.5+.285,1.774,.712,.231,ivory);
      wall.piece('fan',0,2.932,D*.5+.167,1.522,.607,.123,ink);
      wall.box(0,1.531,D*.5+.263,1.794,.181,.421,ivory);
    }
    const mid=W-wing*2;
    f.box(0,2.374,-D*.5+2.156,mid,4.815,4.362,ivory);
    f.block(0,-D*.5+2.156,mid,4.363,5.719);
    f.box(0,1.516,-D*.5+4.365,2.78,3.124,.184,cedar);
    roof(f.at(0,4.862,-D*.5+2.136,H),4.817,mid-.376,1.546,rust,false);
    s.plaza(f.at(0,0,1.933),mid,D-4.38);
    for(const t of [-1,1])for(const u of [-1,1]){
      const x=t*(mid*.5-1.117),z=u*4.227+2.142;
      column(f.at(x,0,z),4.237,.304);
      amphora(f.at(t*(mid*.5-2.067),0,z),1.06);
    }
    for(const t of [-1,1])f.box(t*(mid*.5-1.114),4.277,.925,2.936,.368,D-.735,terracotta);
    const pool=f.at(0,0,1.319);
    pool.box(0,.148,0,4.374,.223,5.231,trav);
    pool.box(0,.256,0,3.863,.042,4.643,0x3faba6);
    for(const dir of [-1,1]){
      pool.box(dir*2.045,.281,0,.293,.177,5.232,ivory);
      pool.box(0,.279,dir*2.481,3.842,.167,.257,ivory);
      if(!low)detail(()=>gardenBox(pool.at(dir*2.551,.104,0,dir*H),2.648));
    }
    for(const sign of [-1,1])cypress(f.at(sign*(W*.5+.993),0,D*.34),6.785,.843);
  }
  cell('Subura • insulae',242,-36,65);
  s.road(217,-4.372,217,-71,5.516,.035);
  s.road(206,-43,291,-43,5.295,.034);
  s.road(266,-4.417,266,-75.5,5.314,.038);
  for(const [x,z,r,w,d,j,t] of [
    [211,-21.051,0,7.393,9.521,2,1],[212,-32.977,H,8.524,7.046,3,2],
    [227,-31.922,PI,11.316,10.43,3,0],[240,-32.51,PI,11.245,9.776,2,2],
    [255,-33.49,PI,12.833,10.192,3,1],[276,-32.72,PI,11.98,9.46,2,3],
    [291,-32.816,PI,10.535,8.421,2,0],
    [211,-52,H,9.242,7.918,2,0],[229,-54,0,13.174,12.374,3,4],
    [246,-54.181,0,14.437,11.553,3,1],[258,-52.343,-H,10.606,8.371,2,3],
    [277,-52,0,13.845,8.328,2,2],[227,-69.616,H,9.873,11.176,2,1],
    [256,-69.58,-H,10.13,11.369,3,0]
  ]){
    if(x===211&&z===-21.051)cell('Subura • vicus summus',247,-32,45);
    if(x===211&&z===-52)cell('Subura • vicus imus',247,-59,46);
    house(ground(x,z,r),w,d,j,t);
  }
  domus(ground(284,-74,0),24.477,16.344);
  for(const [x,z] of [[212,-11],[222,-19],[241,-69],[249,-66],[225,-82],[285,-51],[299,-41],[295,-63],[201,-26],[202,-36],[203,-51],[270,-64]]){
    pine(ground(x,z),8.1+random()*2);
  }
  cell('Aventinus • domus',279,45,91);
  s.road(205,44,367,44,6.135,.031);
  s.road(217,4.366,217,77,5.556,.029);
  s.road(266,4.365,266,77,5.377,.046);
  s.road(310,24.514,310,80.518,4.861,.021);
  s.road(355.021,5.83,355.021,82.238,5.35,.035);
  for(const [x,z,r,w,d,j,t] of [
    [211,23,H,10.025,7.147,2,0],[211,34,H,9.181,7.58,2,4],
    [226,32,0,9.55,10.83,2,3],[240,32,0,11.935,10.328,2,0],[255,32,0,12.521,10.74,2,1],
    [227,55,PI,10.955,9.57,2,2],[258,55,PI,9.31,9.89,2,3],
    [319.517,13.038,0,10.848,9.989,2,1],[345.485,13.246,0,10.656,9.928,2,2],
    [347,32.367,0,8.411,11.629,2,4],[322,-16.156,0,11.988,12.807,3,0],
    [347,-16.834,0,10.233,11.632,3,2],[365,-18.462,0,14.375,10.381,2,3]
  ]){
    if(x===211&&z===23)cell('Aventinus • porticus',237,39,43);
    if(x===319.517)cell('Aventinus • macellum',339,9,38);
    house(ground(x,z,r),w,d,j,t);
  }
  cell('Aventinus • peristylium',331,55,61);
  domus(ground(288.355,58.991,PI),24.754,16.482);
  domus(ground(330.922,58.476,PI),26.72,16.513);
  domus(ground(375.876,57.572,PI),26.39,16.817);
  cell('Aventinus • aedes',332,29,13);
  s.plaza(ground(332,29),18.731,21.413);
  const rotunda=ground(332,29);
  rotunda.cyl(0,.139,0,7.625,.235,base);
  rotunda.cyl(0,.256,0,7.411,.164,ivory);
  rotunda.deck(0,0,.319,10.304,10.304);
  for(let i=0;i<12;i++){
    const u=(i+.5)*TAU/12;
    column(rotunda.at(6.309*Math.sin(u),.303,6.309*Math.cos(u)),6.433,.524);
  }
  rotunda.cyl(0,6.863,0,7.367,.577,trav);
  rotunda.cyl(0,7.239,0,7.593,.228,ivory);
  rotunda.piece('dome',0,7.311,0,7.003,4.22,7.003,0x3b7271);
  rotunda.cyl(0,11.537,0,1.459,.461,bronze);
  rotunda.piece('ball',0,12.118,0,.718,.746,.718,gold);
  statue(rotunda.at(0,.291,0,PI),1.19);
  for(let i=0;i<12;i++){
    const u=i*TAU/12,e=rotunda.at(0,7.311,0,u);
    const pt=t=>[0,4.275*Math.sin(t),7.044*Math.cos(t)];
    if(!low)detail(()=>{for(let j=0;j<4;j++)e.beam(pt(j*H/4),pt((j+1)*H/4),.072,bronze);});
    e.piece('low',0,-.422,7.4,.136,.146,.136,gold,0,H);
  }
  cell('Aventinus • nemus',295,33,96);
  for(const x of [214,236.76,244.73,272.381,304.194,315.631,350.723,358,365,376.23]){
    for(const z of [38.4,49.29,67.182]){
      const f=ground(x,z);
      if(z===49.29||x===358)cypress(f,5.7+random()*2.9,.75);
      else pine(f,7.517+random()*3.24,2.662+random()*.829);
    }
  }
  for(const x of [316.862,330.235,339.568,355.517])for(const t of [-1,1]){
    cypress(ground(x,t*5.777),6.218+random()*2.5);
  }
  cell('Aventinus • fons',240,58,14);
  const courtyard=ground(239.937,57.819);
  s.plaza(courtyard,10.82,13.52);
  fountain(courtyard,2.011);
  for(const dx of [-1,1])hedge(courtyard.at(4.87*dx,0,0),.97,10.992);
  register('rotunda','view',332,25.907,'Осмотреть храм путников',2.388,{text:'Круглый храм путников. Моряки оставляют здесь крошечные глиняные копии своих судов.'});
  return {house,domus};
}
