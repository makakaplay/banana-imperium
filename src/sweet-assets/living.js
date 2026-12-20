import {batch,pm,s,c,turn,wood,cedar,oak,dark,rope,gold,coal,ink,linen,cream,teal,red,green,yellow,sea,leaf,banana} from './studio.js';

// Pet pivots at the feet. A repeated bronze version doubles as a garden sculpture.
export function pet(k,id,scale=1,y0=0,metal=undefined){
 const p=(x,y,z)=>[x*scale,y*scale+y0,z*scale];
 const oval=(x,y,z,w,h,d,m,n=10,r=0)=>k.oval(...p(x,y,z),w*scale,h*scale,d*scale,metal??m,n,6,r);
 const rod=(a,b,r,m,rt=r)=>k.rod(p(...a),p(...b),r*scale,metal??m,rt*scale,7);
 const eye=(x,y,z,w=.067)=>{
  const pos=x>0?1:-1;
  k.oval(...p(x,y,z),w*scale,w*1.096*scale,w*.641*scale,metal?dark:0x211d22,10,6);
  if(!metal)k.oval(...p(x-.117*w*pos,y+.195*w,z+.288*w),w*.259*scale,w*.253*scale,w*.105*scale,cream,6,4);
 };
 if(id==='turtle'){
  oval(0,.15,-.026,.536,.295,.636,0x75914c,12);
  oval(0,.135,-.023,.565,.103,.649,0xc0ad66,12);
  for(let j=0;j<7;j++){
   const a=j*turn/6;
   oval(j?.151*s(a):0,j?.255:.306,j?.176*c(a)-.036:-.037,.145,.081,.164,j%2?0xaaba63:0x577d54,8);
  }
  rod([0,.149,.124],[0,.232,.321],.074,0x7d9950);
  oval(0,.225,.346,.245,.201,.198,0xb4c870,10);
  for(const a of pm){
   eye(.07*a,.25,.416,.043);
   rod([0,.194,.446],[.038*a,.202,.443],.004,dark);
   for(const b of pm)oval(.163*a,.062,.17*b,.115,.128,.173,0x799254,8);
  }
 }else if(['cat','rabbit','dog'].includes(id)){
  const cat=id==='cat',rabbit=id==='rabbit',coat=cat?0xd18746:rabbit?0xf8ecd6:0xb26b42;
  const light=cat?0xffdb9b:rabbit?0xdbb796:0xffe6c6;
  oval(0,.272,-.059,.393,.354,.551,coat,12);
  oval(0,.299,.112,.29,.315,.239,light,10);
  if(rabbit)oval(0,.235,-.348,.174,.172,.158,cream);
  else{
   const arc=cat?[[0,.221,-.248],[.107,.23,-.388],[.21,.368,-.439],[.206,.531,-.406],[.16,.577,-.369]]:
    [[0,.241,-.251],[.067,.298,-.391],[.133,.399,-.461],[.174,.477,-.44]];
   for(let j=1;j<arc.length;j++)rod(arc[j-1],arc[j],.041,j===arc.length-1?light:coat,.039);
  }
  oval(0,.463,.179,.43,.392,.377,coat,14);
  oval(0,.402,.297,.326,.21,.164,light,12);
  for(const a of pm){
   for(const b of pm){
    oval(.129*a,.15,-.054+b*.151,.119,.262,.127,coat,9);
    oval(.127*a,.058,-.017+b*.162,.133,.119,.17,cream,8);
   }
   if(cat){
    rod([a*.13,.55,.192],[a*.164,.745,.138],.094,coat,.006);
    rod([a*.13,.597,.239],[a*.161,.697,.178],.049,0xde8f74,.004);
    for(let i=0;i<3;i++)rod([a*.052,.4,.362],[a*.263,.393+(i-1)*.045,.385],.005,dark,.002);
   }else if(rabbit){
    oval(a*.104,.752,.163,.141,.434,.112,coat,10,-.225*a);
    oval(a*.103,.765,.191,.083,.301,.073,0xf7b4a4,9,-.22*a);
   }else{
    oval(a*.189,.478,.139,.161,.312,.129,dark,10,-.32*a);
    oval(a*.196,.39,.189,.138,.121,.109,dark,8);
   }
   if(!rabbit&&!cat&&a>0)oval(a*.097,.488,.31,.169,.184,.071,dark,8);
   eye(.089*a,.481,.346,.056);
   oval(.049*a,.393,.349,.113,.082,.084,cream,8);
   rod([0,.394,.387],[.036*a,.375,.385],.005,dark,.003);
  }
  oval(0,.418,.388,.073,.048,.045,cat||rabbit?0xb16562:coal,8);
  if(!cat&&!rabbit)oval(0,.363,.369,.073,.089,.028,0xdf8d82,8);
  if(cat)for(let i=-1;i<=1;i++)rod([i*.059,.618,.244],[i*.047,.543,.331],.014,0x9e5228,.006);
 }else if(id==='macaque'){
  const fur=0xb46937,face=0xffc391;
  oval(0,.333,-.023,.391,.484,.342,fur,14);
  oval(0,.311,.094,.267,.336,.102,rope,12);
  for(const a of pm){
   oval(.154*a,.131,.039,.159,.246,.243,0x965132,10,.21*a);
   oval(.166*a,.054,.148,.142,.102,.187,dark);
   for(let j=0;j<3;j++)oval(.166*a+(j-1)*.032,.053,.219,.034,.037,.058,rope,6);
   rod([.129*a,.459,.018],[.236*a,.29,-.006],.081,fur,.061);
   rod([.236*a,.29,-.006],[.159*a,.228,.151],.057,fur,.044);
   oval(.153*a,.223,.159,.095,.091,.102,face);
   oval(.228*a,.64,.001,.169,.207,.095,fur,12,-.24*a);
   oval(.23*a,.64,.028,.112,.129,.072,0xe6875b,10,-.24*a);
  }
  oval(0,.647,.009,.489,.432,.401,fur,16);
  for(const a of pm){
   oval(.087*a,.651,.154,.218,.221,.103,face,12);
   eye(.094*a,.674,.207,.078);
   oval(.099*a,.591,.201,.059,.028,.012,0xe9997b,8);
  }
  oval(0,.564,.19,.228,.144,.129,face,12);
  oval(0,.587,.249,.063,.036,.027,dark);
  for(const a of pm)rod([0,.542,.252],[a*.044,.555,.244],.005,dark,.004);
  for(let i=0;i<4;i++)rod([-.057+i*.032,.824,0],[-.016+i*.032,.905-.008*i,.059],.038,fur,.002);
  const tail=[[0,.209,-.128],[.094,.157,-.269],[.271,.087,-.313],[.386,.105,-.235],[.403,.213,-.152],[.357,.294,-.126],[.298,.313,-.162],[.272,.258,-.202]];
  for(let i=1;i<tail.length;i++)rod(tail[i-1],tail[i],.039-.002*i,fur,.038-.002*i);
 }else if(id==='parrot'){
  oval(0,.304,0,.296,.409,.312,0xd94731,14);oval(0,.503,.046,.289,.28,.291,0xf14c37,14);
  oval(0,.267,.098,.198,.259,.109,yellow);
  for(const a of pm){
   rod([.055*a,.164,0],[.055*a,.028,.037],.024,coal);
   for(const dx of [-.038,0,.038])rod([.055*a,.023,.042],[.054*a+dx,.015,.145],.013,dark,.009);
   oval(.131*a,.318,-.021,.106,.251,.26,0x256681,10,.117*a);
   for(let j=0;j<4;j++)rod([.13*a,.333-j*.009,.046-j*.046],[a*(.176-j*.012),.202-.016*j,-.258-.033*j],.041,[yellow,green,0x228d97,0x2a608b][j],.005);
   oval(.08*a,.518,.141,.129,.129,.064,cream);
   eye(.077*a,.519,.172,.051);
   rod([.054*a,.186,-.094],[.087*a,.071,-.442],.047,0x28738b,.008);
  }
  rod([0,.221,-.08],[0,.049,-.513],.054,red,.006);
  oval(0,.455,.185,.126,.112,.132,linen);
  rod([0,.473,.226],[0,.392,.236],.044,coal,.007);
 }else{
  oval(0,.27,-.054,.459,.466,.731,0xac7041,14);
  oval(0,.401,.211,.413,.382,.387,0xbb8151,14);
  oval(0,.362,.36,.359,.244,.248,0x855338,12);
  oval(0,.362,.458,.274,.14,.075,dark);
  for(const a of pm){
   for(const b of pm){
    rod([a*.138,.222,-.023+b*.212],[.146*a,.048,-.019+b*.212],.082,wood,.052);
    oval(.148*a,.039,.026+b*.219,.124,.077,.176,dark);
   }
   oval(.141*a,.561,.154,.106,.114,.072,wood,10,-.464*a);
   oval(.143*a,.567,.183,.068,.071,.033,dark,8,-.464*a);
   eye(.132*a,.449,.334,.048);
   oval(.083*a,.378,.492,.039,.023,.012,coal,8);
   rod([0,.322,.482],[.051*a,.333,.486],.005,coal,.004);
  }
  // Tiny mandarin with a green leaf.
  oval(0,.642,.219,.147,.14,.145,0xe28921);
  k.blade(p(0,.699,.224),1.622,.105*scale,.033*scale,.029*scale,leaf,.011*scale);
 }
}
export function grow(kind,stage,wet){
 return batch('garden-'+(kind||'soil'),k=>{
  const soil=wet?0x49332b:0x8c5938;
  k.box([0,.016,0],1.061,.032,1.061,soil);
  for(let i=-2;i<=2;i++)k.soft([0,.024,i*.193],1.049,.075,.174,soil,.66,0,10,4);
  if(wet)for(let i=1;i<=13;i++)k.oval(.472*s(i*2.7),.059,.386*c(i*1.43),.052,.017,.024,0x82b9ad,6,4);
  if(!kind)return;
  const scale=[.16,.33,.62,.85,1][stage],fruit=stage>2,ripe=stage===4;
  if(kind==='banana'||kind==='coconut'||kind==='mango'){
   const palm=kind==='coconut',bananaTree=kind==='banana',h=(palm?1.493:bananaTree?.986:1.168)*scale;
   const head=[.057*scale,h+.04,.031*scale];
   k.rod([0,.015,0],head,.059*scale,bananaTree?green:wood,.041*scale,9);
   for(let i=0;i<6;i++)k.post([head[0]*i/6,h*i/6+.039,head[2]*i/6],.034*scale,.056*scale,palm?oak:leaf,7);
   for(let i=0;i<12;i++){
    const a=2.4*i,r=(.451+.033*c(i*3.2))*scale;
    const dy=(.011+.272*s(i*2.12))*scale;
    k.blade(head,a,r,(bananaTree?.12:.082)*scale,dy,i%2?green:leaf,.224*scale);
    if(palm)for(let j=1;j<=4;j++){
     const t=j/5;
     for(const m of pm)k.blade([head[0]+s(a)*r*t,head[1]+dy*t+.224*scale*s(Math.PI*t),head[2]+c(a)*r*t],a+.919*m,.136*scale,.024*scale,-.108*scale,green,.031*scale);
    }
    if(!palm&&!bananaTree&&i<7){
     const tip=[s(a)*.247*scale,h-.155*scale,c(a)*.247*scale];
     k.rod([0,h*.53,0],tip,.021*scale,wood,.013*scale,5);
     for(const b of [-.6,0,.6])k.blade(tip,a+b,.213*scale,.062*scale,.094*scale,green,.032*scale);
    }
   }
   if(fruit)for(let i=0;i<(bananaTree?8:5);i++){
    const a=i*2.4,r=palm?.113:bananaTree?.149:.289;
    if(bananaTree)banana(k,s(a)*r,h-.079-.054*i,c(a)*r,.47,a,ripe?yellow:green);
    else k.oval(s(a)*r,h-.155-.107*s(i*2.3),c(a)*r,.154,.188,.144,ripe?(palm?wood:0xf8942b):green,8,5);
   }
  }else if(kind==='pineapple'){
   for(let i=0;i<17;i++)k.blade([0,.041,0],i*2.4,.409*scale,.069*scale,(.307+.231*s(i))*scale,green,.129*scale);
   if(fruit){
    k.oval(0,.435,0,.312,.485,.301,ripe?yellow:green,12);
    for(let i=0;i<38;i++){
     const a=i*2.396,y=(i/37-.5)*.394,r=.151*Math.sqrt(1-y*y/.059);
     k.oval(s(a)*r,.435+y,c(a)*r,.049,.061,.041,ripe?oak:leaf,5,4);
    }
    for(let i=0;i<9;i++)k.blade([0,.635,0],i*2.4,.123,.039,.243+.067*s(i),leaf,.062);
   }
  }else{
   const melon=kind==='watermelon';
   for(let i=0;i<6;i++){
    const a=i*turn/6,tip=[s(a)*.318*scale,.083,c(a)*.318*scale];
    k.rod([0,.085,0],tip,.013*scale,leaf,.01*scale,5);
    for(let j=-1;j<2;j++)k.blade(tip,a+j,.173*scale,.084*scale,(.103+.098*s(i))*scale,green,.092*scale);
    if(fruit&&!melon)k.loft(tip,[[0,.013],[.111,.079],[.163,.044]],8,ripe?red:green);
   }
   if(melon&&fruit){
    k.oval(0,.271,0,.595,.437,.461,green,14);
    for(let i=0;i<9;i++){
     const a=i*turn/9,p=t=>[.297*s(t),.27+.218*c(a)*c(t),.231*s(a)*c(t)];
     k.path(Array.from({length:11},(_,j)=>p((j*.1-.5)*2.65)),.012,ripe?leaf:0x95b954,4);
    }
   }
  }
 });
}

