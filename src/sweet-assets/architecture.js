import {raisedLoggia,loggiaSteps,loggiaLanding} from './roman-estates.js';
import { Group } from 'three';
import {finish} from './finishes.js';
import { batch,pm,pi,s,c,turn,tint,wood,cedar,oak,dark,rope,gold,bronze,coal,ink,linen,cream,teal,red,green,clay,yellow,sea,leaf,banana,litLantern,vase,flowers,seed } from './studio.js';

const height=2.85;
const styles={
 marina:{wall:0xe9e5d7,floor:0xcebc94,frame:0xfff8df,edge:0x21736f,accent:0xb99564,roof:0x467c79,rise:.2},
 veranda:{wall:0xc79568,floor:0xb2774b,frame:0x74492d,edge:0x3a6659,accent:0xdeaa62,roof:0x6a4832,rise:1.55},
 hut:{wall:0xc38d5a,floor:0xb47744,frame:0x79432b,edge:0x195352,accent:0xe9a947,roof:0xba7636,rise:1.88},
 cottage:{wall:0xc58b57,floor:0xb38458,frame:0x593a2a,edge:0x4f704c,accent:0xd29150,roof:0x624840,rise:2.023},
 treehouse:{wall:0xcca06a,floor:0xb37c47,frame:0x694429,edge:0x626e34,accent:0xf9ad47,roof:0x50724c,rise:1.454},
 villa:{wall:0xe7d2ac,floor:0xd8bb96,frame:0xf4deba,edge:0x984338,accent:0xd6aa6a,roof:0xb95535,rise:1.21},
 bungalow:{wall:0xe2c391,floor:0xb38a5d,frame:0xffe6bb,edge:0x236e76,accent:0xf6b65b,roof:0x438587,rise:.87}
};
export function construction(id,accent){
 const hue=def=>tint(accent,def);
 return batch(id,(k,glow,glass)=>{
  if(id==='foundation'||id==='terrace'||id==='floor'){
   const stone=id==='foundation';
   k.box([0,-.076,0],1.998,.156,1.998,stone?0x84684e:dark);
   const count=stone?4:9;
   for(let j=0;j<count;j++){
    const d=2/count,z=(j+.5)*d-1;
    if(stone)for(let i=0;i<4;i++)k.box([i*.5-.75,.014,z],.49,.032,d-.011,hue(rope),0,.87+.08*((i+j)%3));
    else{k.box([0,.014,z],1.998,.032,d-.012,hue(cedar),0,.8+.074*(j%4));
     for(const a of pm)k.post([a*.872,.031,z],.002,.016,bronze,6);}
   }
  }else if(id==='roof'){
   for(let i=0;i<8;i++){
    const x=(i-3.5)*.25;
    k.box([x,height+.028,0],.25,.071,2,hue(clay),0,.8+.078*(i%4));
    k.rod([x-.087,height+.062,-1],[x-.087,height+.062,1],.042,hue(clay));
    for(let j=1;j<5;j++)k.box([x,height+.07,j*.4-1],.246,.029,.026,hue(clay),0,.63);
   }
   for(const a of pm)k.box([0,height-.014,a*.889],1.995,.137,.138,dark);
  }else if(id==='stairs'){
   for(let i=0;i<5;i++){
    const y=.1*(i+1),z=.8-.4*i;
    k.box([0,y/2,z],1.994,y,.398,hue(cedar),0,.87+.062*(i%3));
    k.box([0,y-.029,z+.169],1.998,.058,.056,oak);
   }
  }else if(id==='fence'){
   for(const x of [-.897,0,.897]){
    k.box([x,.531,0],.148,1.062,.137,hue(wood));
    k.post([x,1.062,0],.137,.098,oak,4,.008);
   }
   for(const y of [.271,.825])k.box([0,y,0],1.986,.118,.098,hue(cedar));
   for(const a of pm)k.rod([a*.078,.281,0],[a*.894,.831,0],.037,hue(cedar));
  }else{
   const window=id==='window',door=id==='door',gap=door?1.65:window?1.271:0;
   const body=(x,y,w,h)=>{
    const rows=Math.max(1,Math.ceil(h/.257));
    for(let i=0;i<rows;i++)k.box([x,y+(i+.5)*h/rows,0],w,h/rows-.004,.149,hue(cedar),0,.859+.083*(i%3));
   };
   if(!gap)body(0,0,1.995,height);
   else{
    for(const a of pm)body(a*(.5+gap*.25),0,1-gap*.5,height);
    if(window)body(0,0,gap,.904);
    body(0,2.4,gap,height-2.4);
    if(window){
     for(const y of [.908,1.644,2.406])k.box([0,y,0],gap+.092,.068,.186,wood);
     for(const x of [-gap/2,0,gap/2])k.box([x,1.651,0],.053,1.499,.178,wood);
     glass.box([0,1.647,0],gap,1.442,.011,sea);
    }else{
     for(const a of pm)k.box([a*.872,1.215,0],.094,2.43,.197,wood);
     k.box([0,2.43,0],1.833,.079,.186,oak);
    }
   }
   for(const a of pm)k.box([a*.963,height/2,0],.069,height,.194,wood);
   k.box([0,height-.077,0],1.982,.133,.188,oak);
  }
 });
}
function deck(k,style,id){
 const villa=id==='villa',rng=seed(23366);
 k.box([0,-.103,0],8,.155,6,villa?0x957856:dark);
 if(villa){
  // Only the tile tops are visible. Spend that geometry on corner
  // tesserae and an inlaid meander rather than buried faces.
  k.box([0,-.021,0],8,.032,6,0x92745d);
  for(let i=0;i<16;i++)for(let j=0;j<12;j++){
   const border=i===1||j===1||i===14||j===10;
   const p=(u,v,y=0)=>[i*.5-3.75+u,y,j*.5-2.75+v];
   const r=.247,t=border?(i+j)%2?style.edge:style.accent:style.floor;
   k.quad(p(-r,-r),p(-r,r),p(r,r),p(r,-r),t,rng(.915,1.064));
   if(border){
    k.quad(p(-.183,0,.002),p(0,.183,.002),p(.183,0,.002),p(0,-.183,.002),linen);
    k.quad(p(-.099,0,.004),p(0,.099,.004),p(.099,0,.004),p(0,-.099,.004),style.edge);
   }
  }
 }else{
  for(let i=0;i<22;i++){
   const w=8/22,x=(i+.5)*w-4,split=rng(-1.361,1.647);
   for(const a of pm){
    k.box([x,-.021,(split+3*a)/2],w-.008,.042,3-split*a-.008,style.floor,0,rng(.842,1.102));
    k.post([x,.001,split+a*.054],.003,.014,bronze,5);
   }
  }
 }
}
function walls(k,g,style,id,only=-1){
 const {frame,wall,edge,accent}=style,roman=id==='villa',hut=id==='hut',bungalow=id==='bungalow';
 const post=(x,z)=>{
  if(roman){
   k.box([x,.078,z],.325,.156,.318,frame);
   k.post([x,.154,z],.149,.171,accent,12,.128);
   k.post([x,.297,z],2.273,.129,frame,14,.095);
   k.post([x,2.562,z],.105,.098,accent,12,.171);
   k.box([x,2.716,z],.334,.124,.312,frame);
   k.box([x,.152,z],.349,.044,.351,edge);
   k.box([x,2.701,z],.374,.041,.354,gold);
   k.box([x,2.789,z],.455,.066,.421,frame);
  }else{
   k.post([x,0,z],height,.106,frame,8,.099);
   for(const y of [.156,.257,2.434,2.545])k.post([x,y,z],.049,.116,y<1?edge:rope,8);
  }
 };
 for(const a of pm)for(const b of pm)if(only<0||only===(b>0?0:2))post(3.903*a,2.897*b);
 // All four sides have actual cutaways. Inside faces carry a woven dado.
 for(let face=0;face<4;face++){
  if(only>=0&&face!==only)continue;
  const front=face===0,side=face%2!==0,w=side?2.894:3.895;
  const to=(x,y,d=0)=>face===0?[x,y,2.9+d]:face===1?[3.9+d,y,-x]:face===2?[-x,y,-2.9-d]:[-3.9-d,y,x];
  const box=(x,y,d,sx,sy,sz,col,shade=1)=>k.box(to(x,y,d),side?sz:sx,sy,side?sx:sz,col,0,shade);
  const panel=(from,to,start,end)=>{
   const w=to-from,h=end-start;if(w<.001||h<.001)return;
   if(roman)box((from+to)/2,(start+end)/2,0,w,h,.173,wall);
   else{
    const n=Math.max(1,Math.ceil((hut?w:h)/(hut?.198:.271)));
    for(let i=0;i<n;i++)box(hut?from+(i+.5)*w/n:(from+to)/2,hut?(start+end)/2:start+(i+.5)*h/n,0,hut?w/n-.004:w,hut?h:h/n-.005,hut?.139:.161,wall,.848+.07*(i%4));
   }
   if(start===0){
    box((from+to)/2,.135,0,w,.226,.194,frame);
    box((from+to)/2,.747,0,w,.093,.194,edge);
    box((from+to)/2,.816,0,w,.029,.189,accent);
    if(roman)box((from+to)/2,.437,-.084,w,.451,.021,edge);
   }
  };
  const aperture=front?.729:side?.887:1.09;
  const centers=front?[-2.617,2.617]:side?[-1.435,1.435]:[-2.21,2.21];
  for(const x of centers){
   panel(x-aperture,x+aperture,0,.953);panel(x-aperture,x+aperture,2.25,height);
   for(const a of pm)box(x+aperture*a,1.588,0,.086,1.526,.205,frame);
   for(const y of [.96,2.237])box(x,y,0,2*aperture+.172,.097,.238,frame);
   if(!roman&&!hut){
    box(x,1.601,0,.052,1.247,.097,frame);
    box(x,1.591,0,2*aperture,.047,.097,frame);
   }
   // Shutters, planter sills, or canvas shades, depending on house.
   if(bungalow){
    for(let j=0;j<9;j++){
     const l=x-aperture+j*(2*aperture/9),r=l+2*aperture/9;
     k.quad(to(l,2.286,.102),to(l,1.996,.45),to(r,1.996,.45),to(r,2.286,.102),j%2?edge:cream);
     k.tri(to(l,1.996,.45),to((l+r)/2,1.893,.45),to(r,1.996,.45),j%2?edge:cream);
    }
   }else if(roman){
    for(let i=-4;i<=4;i++)box(x+i*aperture*.209,1.136,0,.061,.313,.094,frame);
    box(x,1.292,0,2*aperture,.057,.134,accent);
    box(x,.918,.072,2*aperture+.274,.119,.306,frame);
    box(x,2.326,.086,2*aperture+.323,.111,.276,edge);
    box(x,2.401,.092,2*aperture+.456,.066,.315,accent);
    // Drapes stop short of the working sill and follow each wall cutaway.
    if(front||!side)for(const d of pm){
     const u=x+d*(aperture-.119);
     for(let j=0;j<5;j++){
      const pt=(t,y,h)=>to(u+d*(t-.5)*h,y,-.132+.045*c(t*pi*5));
      const a=j/5,b=(j+1)/5;
      k.quad(pt(a,2.226,.385),pt(a,1.555,.136),pt(b,1.555,.136),pt(b,2.226,.385),edge,j%2?.66:.99);
      k.quad(pt(a,1.555,.136),pt(a,1.285,.268),pt(b,1.285,.268),pt(b,1.555,.136),edge,j%2?.67:.96);
     }
     box(u,1.555,-.126,.165,.053,.122,gold);
    }
   }else if(hut){
    for(let i=0;i<4;i++)k.rod(to(x-aperture,2.216-i*.047,.072),to(x+aperture,2.216-i*.047,.072),.031,rope);
    for(const a of pm)box(x+aperture*a*.735,2.149,.086,.073,.254,.05,edge);
    if(front)for(let i=0;i<15;i++){
     const l=x-aperture+.086+i*.087;
     k.tri(to(l,2.061,.132),to(l+.046,1.948+.037*s(i*4),.117),to(l+.085,2.061,.132),i%2?edge:rope);
    }
   }else{
    for(const a of pm)for(let i=0;i<6;i++)box(x+a*(aperture+.172),1.054+.205*i,.096,.242,.183,.09,edge,.911+.056*(i%3));
    if(front){
     box(x,2.368,.173,aperture*2.83,.106,.483,frame);
     for(const a of pm){
      k.rod(to(x+a*(aperture+.129),2.114,.144),to(x+a*(aperture+.129),2.361,.408),.027,oak,.037,5);
      box(x+a*(aperture+.161),1.612,.166,.055,1.259,.063,frame);
     }
     box(x,.87,.161,aperture*1.63,.199,.196,frame);
     for(let i=-1;i<=1;i++)flowers(k,x+i*.299,.966,3.088,.431,i?red:yellow);
    }
   }
  }
  panel(-w,centers[0]-aperture,0,height);panel(centers[1]+aperture,w,0,height);
  if(front){
   for(const a of pm){
    const t=centers[1]-aperture;
    panel(a<0?-t:1.2,a<0?-1.2:t,0,height);post(1.34*a,2.904);
    litLantern(k,g,1.564*a,1.641,3.068,.703,bronze);
    box(a*1.564,1.62,.159,.299,.051,.23,frame);
   }
   panel(-1.2,1.2,2.439,height);
   box(0,2.477,0,2.673,.129,.211,edge);
   for(let i=-5;i<=5;i++)box(i*.19,2.633,.102,.069,.073,.039,accent);
   if(roman){
    box(0,2.566,.148,2.781,.052,.247,accent);
    box(0,2.735,.137,2.883,.083,.281,frame);
   }else{
    for(const a of pm){
     k.rod(to(a*1.328,2.064,.027),to(a*.918,2.494,.035),.069,frame,.061,6);
     for(const y of [2.068,2.147])box(a*1.331,y,.017,.24,.046,.248,rope);
    }
   }
  }else{
   panel(centers[0]+aperture,centers[1]-aperture,0,height);
   const tw=side?.82:1.728;
   box(0,1.652,-.097,tw,1.258,.037,edge);
   for(const y of [1.124,2.197])box(0,y,-.126,tw*.953,.042,.032,rope);
   const r=tw*.212;
   for(const dx of side?[0]:[-.468,0,.468]){
    const v=side?r:.172;
    k.quad(to(dx-v,1.641,-.132),to(dx,1.912,-.132),to(dx+v,1.641,-.132),to(dx,1.371,-.132),dx?accent:linen);
    k.quad(to(dx-.108,1.641,-.137),to(dx,1.802,-.137),to(dx+.108,1.641,-.137),to(dx,1.481,-.137),edge);
   }
  }
  box(0,height-.08,0,2*w,.146,.208,frame);
 }
}
export function shell(id,floor,wall,{roof:top,floorMat,wallMat,roofMat,cutaway,estate}={}){
 const defaults=styles[id],style={...defaults,floor:tint(floor,defaults.floor),wall:tint(wall,defaults.wall),roof:tint(top,defaults.roof),painted:top!=null};
 const kit=new Group();kit.name=id;
 const floorMesh=finish(batch('floor',k=>deck(k,style,id)),floorMat);
 floorMesh.position.y=.008;
 kit.add(floorMesh);
 if(cutaway){
  for(let face=0;face<4;face++){
   const section=finish(batch('walls',(k,g)=>walls(k,g,style,id,face)),wallMat);
   section.userData.face=face;kit.add(section);
  }
 }else kit.add(finish(batch('walls',(k,g)=>walls(k,g,style,id)),wallMat));
 kit.add(finish(batch('roof',(k,g)=>{roof(k,g,style,id);if(raisedLoggia(estate))loggia(k,g,estate,style);}),roofMat));
 return kit;
}
function roof(k,g,style,id){
 const {rise,frame,roof,accent,edge}=style;
 if(id==='marina'){
  // Flat roof, shallow overhang, turquoise fascia, shaded rooftop pergola.
  k.box([0,2.926,0],8.74,.23,6.64,frame);
  k.box([0,3.065,0],8.72,.071,6.62,roof);
  for(const a of pm){
   k.box([0,3.128,a*3.2],8.51,.19,.127,edge);
   k.box([a*4.201,3.128,0],.127,.19,6.31,edge);
   for(const b of pm)k.box([1.98+a*1.79,3.514,.94+b*1.742],.103,.94,.103,wood);
   k.box([1.98+a*1.79,3.97,.94],.1,.135,3.9,wood);
  }
  for(let i=0;i<17;i++)k.box([1.98,4.039,-.94+i*.234],3.936,.117,.127,accent,0,.82+.055*(i%4));
  for(let i=0;i<4;i++)k.box([-2.078,3.23,-1.62+i*.26],2.42,.24,.254,roof,0,.76+.085*(i%3));
  return;
 }
 if(id==='veranda'){
  for(const a of pm){
   const x=a*3.73;
   k.post([x,0,5.189],2.484,.095,frame,8);
   k.box([x,2.682,4.019],.14,.167,2.757,frame);
   k.rod([x,1.98,5.18],[x-a*.59,2.474,5.18],.055,style.edge);
   litLantern(k,g,x-a*.21,1.716,5.189,.612);
  }
  k.box([0,2.456,5.189],7.66,.15,.142,frame);
  for(let i=0;i<26;i++){
   const x=-3.9+i*.3;
   k.quad([x,3.05,2.8],[x+.298,3.05,2.8],[x+.298,2.525,5.46],[x,2.525,5.46],i%2?edge:linen);
   k.tri([x,2.522,5.46],[x+.15,2.37,5.46],[x+.298,2.522,5.46],i%2?edge:linen);
  }
 }
 const roman=id==='villa',woven=id==='hut',tree=id==='treehouse',beach=id==='bungalow',cottage=id==='cottage';
 const dx=beach?4.636:4.371,dz=beach?3.628:3.337,rand=seed(15153);
 const hip=woven?2.611:tree?1.652:beach?2.259:0;
 const point=(u,t,side,up=0)=>[side*t*dx,height+rise*Math.max(0,1-t)**(woven?1.279:1)+up,u*(dz-hip*(1-t))];
 const high=height+rise;
 for(const side of pm){
  const count=woven?23:roman?19:tree?17:14,rows=woven?7:tree?8:roman?9:10;
  for(let i=0;i<count;i++){
   const u=i/count*2-1,v=(i+1)/count*2-1;
   for(let j=0;j<rows;j++){
    const t=j/rows,b=(j+1)/rows;
    const A=point(u,t,side),B=point(v,t,side),C=point(v,b,side,.041),D=point(u,b,side,.041);
    const color=tree&&!style.painted?[0x426b4c,0x597847,0x3f6344,0x788543][(i+j*3)%4]:roof;
    k.quad(A,B,C,D,color,rand(.705,.934),rand(.932,1.19));
    if(woven||tree){
     const x=point((u+v)*.5,b,side,-rand(.043,.142));
     x[0]+=side*(tree?.156:.103);
     k.tri(C,D,x,tree?color:0xc79552,rand(.819,1.104));
     if(woven&&j===rows-1)k.rod(D,x,.024,0xc89448,.011,4);
    }else{
     const low=point(u,b,side,-.014);
     k.quad(D,C,point(v,b,side,-.014),low,color,.568,.741);
     if(roman){
      // Three exposed faces per rounded tile ridge; its underside is
      // already embedded in the roof. Flared ends catch the sun.
      const ridge=(a,q,r)=>point(u+r*c(a)/dz,q,side,.036+r*s(a));
      for(let m=0;m<3;m++){
       const a=pi*m/3,d=pi*(m+1)/3;
       k.quad(ridge(a,t,.053),ridge(d,t,.053),ridge(d,b,.072),ridge(a,b,.072),style.painted?roof:0xcc6642,.76,1.13);
      }
     }else if(beach)k.rod(point(u,t,side,.042),point(u,b,side,.069),.031,sea,.029,6,false);
    }
   }
  }
  if(woven||tree){
   // A narrow band of binding closes each course underneath the ragged
   // straw tips. No view of the sky through the seams from inside.
   for(let j=1;j<=rows;j++){
    const t=j/rows;
    k.quad(point(-1,t,side),point(1,t,side),point(1,t,side,.041),point(-1,t,side,.041),roof,.604,.783);
   }
  }
  k.rod(point(-1,1,side),point(1,1,side),.093,frame);
  for(const a of pm){
   if(woven){
    // Follow the thatch camber instead of spanning it with a floating beam.
    for(let i=0;i<6;i++)k.rod(point(a,i/6,side,.033),point(a,(i+1)/6,side,.033),.078,frame,.081,5,false);
   }else k.rod(point(a,0,side,.058),point(a,1,side,.058),.079,roman?0xd37046:frame);
   if(!hip){
    k.tri([0,height,dz*a],point(a,1,side),point(a,0,side),roman?0xe5b78e:style.wall);
    for(let i=1;i<=3;i++){
     const x=side*dx*i*.225;
     k.rod([x,height,(dz+.04)*a],[x,high-rise*i*.225,(dz+.04)*a],.044,frame);
    }
   }
  }
  if(hip){
   const z=side*dz;
   for(let j=0;j<rows;j++){
    const t=j/rows,b=(j+1)/rows,q=(u,t,h=0)=>[dx*t*u,height+rise*Math.max(0,1-t)**(woven?1.279:1)+h,side*(dz-hip*(1-t))];
    k.quad(q(-1,b),q(1,b),q(1,b,.041),q(-1,b,.041),roof,.604,.783);
    for(let m=-9;m<9;m++){
     const u=m/9,v=u+1/9,cl=tree&&!style.painted?[0x637c40,0x597847,0x52754a,0x48704c][(m+j*3+12)%4]:roof;
     k.quad(q(u,t),q(v,t),q(v,b,.041),q(u,b,.041),cl,rand(.74,.995),rand(.962,1.223));
     if(woven||tree)k.tri(q(v,b,.041),q(u,b,.041),q((u+v)/2,b+.023,-rand(.037,.087)),cl,.996);
    }
   }
   k.rod([-dx,height,z],[dx,height,z],.081,frame);
  }
  const front=dz*side;
  k.box([0,height+.026,front],dx*2,.128,.139,frame);
  if(roman){
   k.box([0,height-.1,front],8.335,.151,.21,style.wall);
   for(let i=-13;i<=13;i++)k.box([i*.29,height-.105,front+side*.112],.137,.124,.087,accent);
   const pediment=(x,y,d=.129)=>[x,height+y,front+side*d];
   k.tri(pediment(-3.48,.113),pediment(3.48,.113),pediment(0,1.064),edge);
   for(const a of pm){
    k.rod(pediment(3.587*a,.111),pediment(0,1.104),.037,gold,.037,6,false);
    for(let i=0;i<9;i++){
     const t=i/8,x=(.37+t*1.844)*a,y=.255+.206*s(2.784*t);
     k.quad(pediment(x,y,.147),pediment(x+.037*a,y+.101,.161),pediment(x+a*.211,y+.133,.16),
       pediment(x+.15*a,y+.036,.163),i%2?gold:linen);
     k.quad(pediment(x,y,.147),pediment(x+.092*a,y-.067,.161),pediment(x+a*.261,y-.041,.163),
       pediment(x+.159*a,y+.014,.16),accent);
    }
   }
   for(let i=0;i<20;i++){
    const p=(a,r,d)=>pediment(r*s(a),.524+r*c(a),d);
    const a=turn*i/20,b=turn*(i+1)/20;
    k.quad(p(a,.319,.17),p(b,.319,.17),p(b,.281,.178),p(a,.281,.178),gold);
    k.tri(p(a,.064,.198),p(a+.157,.248,.18),p(b,.064,.198),i%2?accent:linen);
   }
   k.oval(...pediment(0,.524,.179),.173,.173,.098,gold,9,4);
   k.box([0,height+.111,front+side*.139],7.177,.053,.074,accent);
   for(const a of pm)k.rod([a*4.226,height+.051,front+side*.061],[0,high+.023,front+side*.061],.065,linen);
  }else if(cottage){
   for(const a of pm)k.rod([a*2.483,height,front+side*.042],[0,high-.114,front+side*.042],.087,frame);
   const p=(a,r)=>[s(a)*r,height+.841+c(a)*r,front+side*.133];
   for(let i=0;i<16;i++){
    const a=turn*i/16,b=turn*(i+1)/16;
    k.rod(p(a,.409),p(b,.409),.051,oak,.049,6,false);
    k.rod(p(a,.504),p(b,.504),.039,edge,.039,5,false);
    g.tri(p(a,.4),p(b,.4),p(0,0),0xffcf84);
   }
   for(const a of [0,pi/2])k.rod(p(a,.391),p(a+pi,.391),.028,wood);
  }
 }
 k.rod(point(-1,0,1,.053),point(1,0,1,.053),.116,roman?0xcd7049:frame);
 for(let i=-2;i<=2;i++)for(const a of pm)k.rod([0,high-.13,i*.866],[a*3.938,height-.021,i*.866],.061,frame);
 if(cottage){
  k.box([-2.41,4.117,-1.47],.696,1.737,.621,0x997361);
  for(let i=0;i<7;i++)for(const a of pm)k.box([-2.41+a*.174,3.719+i*.192,-1.47],.336,.167,.646,i%2?0xc99a74:0xaf7459);
  k.box([-2.41,5.067,-1.47],.861,.167,.836,0x705543);
  k.box([-2.41,5.156,-1.47],.613,.034,.56,coal);
 }else if(tree){
  // The living trunk runs along the rear wall, preserving the walking plane.
  for(const side of pm){
   const x=side*3.58,z=-2.846;
   k.rod([x,0,z],[x+.182*side,2.966,z],.228,dark,.241,10);
   k.rod([x+.182*side,2.966,z],[x*.808,5.247,-2.116],.247,wood,.199,10);
   for(let i=0;i<7;i++){
    const a=i*2.398,base=[x*.808,5.188,-2.166],end=[base[0]+1.422*s(a),base[1]+.44+i*.158,base[2]+1.495*c(a)];
    k.rod(base,end,.114,wood,.049,7);
    for(let j=0;j<8;j++)k.blade(end,a+j*turn/8,.797+.161*s(i+j),.248,.033+.341*c(j*1.39),[green,leaf,0x6a913f,0x367c52][j%4],.281);
   }
  }
  for(const a of pm){
   const x=a*3.719;
   for(let i=0;i<9;i++){
    const u=i/9;
    k.rod([x,2.826,.153+u*2.836],[x-.027*a,2.593,.158+u*2.836],.018,leaf);
    k.blade([x,2.622,.186+u*2.836],i,.248,.085,-.224,green,.038);
   }
  }
  // Front tendrils hang outside the door aperture, a second silhouette
  // below the broad crown of leaves above the rear of the roof.
  for(const d of pm){
   let prev=[d*3.831,2.891,dz+.006];
   for(let i=1;i<=9;i++){
    const next=[d*(3.816+.082*s(.9*i)),2.898-.132*i,dz+.016+.093*s(.548*i)];
    k.rod(prev,next,.018,leaf,.016,4,false);
    k.blade(next,i%2?1.27:-1.254,.202,.084,-.174,i%2?0x5d843b:0x397852,.053);
    prev=next;
   }
  }
 }else if(woven){
  for(const a of pm){
   for(let j=0;j<84;j++){
    const x=(j/84-.5)*dx*2,l=.133+.084*s(j*7.26)+.04*c(j*9);
    const p=(u,y,v)=>[x+u,height+y,(dz+v)*a];
    k.tri(p(0,.061,.095),p(.032,-l,.21),p(.056,.041,.116),j%3?0xba8044:0xd19a58,.91);
    k.tri(p(.056,.041,.116),p(.032,-l,.21),p(.117,.061,.095),j%3?0xddad65:0xc38d4c,1.07);
   }
   const z=(dz-hip)*a;
   k.rod([0,high,z],[0,high+.536,z+.238*a],.09,wood,.027);
   for(let i=0;i<4;i++)k.post([0,high+.135+.051*i,z+(.062+.023*i)*a],.029,.099,rope,8);
  }
 }
 for(const x of [-1.6,1.6]){
  k.rod([x,height+.362,-.408],[x,2.642,-.408],.019,bronze);
  litLantern(k,g,x,2.222,-.408,.801,bronze);
 }
}


// The upper gallery is a permanent architectural annex. It is baked into the
// existing roof batch (cut away together in the editor), not a new draw call.
function loggia(k,g,id,style){
 const {frame,wall,accent,edge,roof}=style;
 const {x,y,z,w,d}=loggiaLanding;
 for(const a of loggiaSteps){
  k.box([a.x,a.y/2,a.z],a.w,a.y,a.d,wall);
  k.box([a.x,a.y-.035,a.z],a.w+.04,.07,a.d+.01,frame);
  k.post([-6.053,a.y,a.z],.72,.05,bronze,6);
 }
 k.rod([-6.053,1.034,2.368],[-6.053,3.86,-3.014],.055,gold);
 k.box([x,y/2-.066,z],w,y-.132,d,wall);
 k.box([x,y-.08,z],w+.03,.16,d+.05,frame);
 for(let i=0;i<8;i++){
  const tx=x+(i-3.5)*1.31;
  k.box([tx,1.42,-6.27],1.17,2.178,.08,accent);
  k.box([tx,1.41,-6.32],.97,1.99,.052,edge);
  k.box([tx,y+.001,z],1.281,.009,d-.16,i%2?wall:frame);
 }
 const rail=(a,b,c,d,n)=>{
  for(let i=0;i<=n;i++)k.post([a+(c-a)*i/n,y,b+(d-b)*i/n],.766,i%4?.036:.069,frame,6);
  k.rod([a,y+.766,b],[c,y+.766,d],.068,bronze);
 };
 rail(-6.105,-6.186,4.264,-6.186,32);
 rail(-6.105,-6.186,-6.105,-3.32,8);rail(4.264,-6.186,4.264,-3.52,8);
 rail(-4.128,-3.521,4.264,-3.521,24);
 if(id!=='rome-balcony'){
  const high=id==='rome-duplex';
  for(const a of [-2.4,.84,4.056])for(const b of [-6.098,-3.563]){
   k.post([a,y,b],2.42,.087,frame,8);
   k.post([a,y+2.28,b],.16,.145,accent,8);
  }
  if(high){
   k.box([.83,5.63,z],6.92,.17,3.09,roof);
   for(const a of [-2.4,.84,4.056])k.box([a,4.35,-6.09],.34,2.37,.19,edge);
   for(const a of [-.78,2.45])k.box([a,5.252,-6.09],2.964,.56,.14,edge);
   k.box([4.052,4.35,z],.17,2.367,2.64,wall);
  }else{
   for(let i=0;i<16;i++)k.box([-2.417+i*.431,5.611,z],.407,.096,2.989,i%2?edge:linen);
  }
 }
 for(const a of [.87,2.57])k.box([a,y+.18,-5.75],.182,.36,.534,frame);
 k.box([1.72,y+.402,-5.75],2.18,.096,.68,accent);
 k.box([1.72,y+.461,-5.75],2.12,.045,.597,edge);
 for(const a of [-5.59,3.57]){
  vase(k,a,y,-5.75,.65,edge,accent,false);
  flowers(k,a,y+.661,-5.75,.94,0x964f80);
 }
 litLantern(k,g,-6.053,.887,2.368,.473);
}
