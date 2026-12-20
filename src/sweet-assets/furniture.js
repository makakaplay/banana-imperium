import { batch,pm,pi,s,c,turn,tint,wood,cedar,oak,dark,rope,gold,bronze,coal,ink,linen,cream,teal,red,green,clay,yellow,sea,leaf,banana,litLantern,vase,flowers } from './studio.js';
import { pet } from './living.js';
import { togetherFurniture } from './together-furniture.js';
import { romanFurniture } from './roman-furniture.js';

function sleeping(k,velvet,canopy){
 k.legs(2.08,2.3,.4,.086,dark);
 k.box([0,.36,0],2.31,.24,2.5,wood);
 k.box([0,.48,0],2.33,.047,2.52,oak);
 k.soft([0,.58,.035],2.21,.26,2.37,cream,.23,0,20);
 k.soft([0,.91,-1.153],2.24,1.12,.16,cedar,.35);
 k.soft([0,1.02,-1.047],2.11,.76,.14,velvet,.29);
 for(let i=-4;i<=4;i++)k.oval(i*.21,1.12,-.97,.047,.047,.039,gold,6,4);
 for(const a of pm){
  // Two offset pillow shells leave a soft linen welt around the seam.
  k.soft([.503*a,.793,-.744],.981,.198,.583,linen,.55,.073*a,14,5,-a*.056);
  k.soft([.497*a,.829,-.709],.949,.281,.524,cream,.64,.073*a,16,6,-a*.069);
  k.soft([.52*a,.98,-.923],.452,.454,.249,velvet,.5,.122*a,12,5,-a*.27);
  k.oval(.521*a,.994,-.791,.076,.063,.029,gold,7,4);
  for(const z of [-1.15,1.15]){
   const h=canopy?2.45:z<0?1.52:.73;
   k.post([1.116*a,0,z],h,.068,wood,9,.057);
   for(const y of [.23,h-.14,h-.06])k.post([1.116*a,y,z],.05,.08,gold,9);
   k.oval(a*1.116,h,z,.15,.197,.15,oak);
  }
  if(canopy){
   k.box([a*1.116,2.38,0],.1,.13,2.4,cedar);
   k.box([0,2.38,a*1.15],2.3,.13,.1,cedar);
   for(let j=0;j<7;j++){
    const u=j/6,x=a*(1.025-.35*u),z=1.145;
    k.quad([x,2.46,z],[x-a*.072,2.46,z],[a*(1.016-.16*u),1.27,z-.1],[a*(1.04-.16*u),1.25,z-.11],linen,j%2?.87:1);
    k.quad([a*(1.04-.16*u),1.25,z-.11],[a*(1.016-.16*u),1.27,z-.1],[x-a*.065,.39,z-.05],[x,.38,z-.05],linen,j%2?1:.8);
   }
   k.box([a*.956,1.26,1.07],.26,.094,.1,gold);
  }
 }
 if(canopy)for(let i=0;i<20;i++){
  const p=u=>[2.26*(u-.5),2.404-.172*s(pi*u),1.197];
  const a=p(i/20),b=p((i+1)/20);
  k.quad(a,b,[b[0],2.469,1.2],[a[0],2.469,1.2],velvet);
  k.rod(a,b,.02,gold,.02,4,false);
 }
 // Turned-down duvet with a rolled edge, centre quilting and a woven border.
 const p=(i,j)=>{
  const u=i*.1-1,v=j===13?.972:j/14;
  const flank=Math.max(0,Math.abs(u)-.909),toe=Math.max(0,v-.972);
  const loft=.043*c(u*1.439)+.022*c(u*15+v*1.68)*s(3.12*v)+.013*s(u*8+v*13);
  return [1.169*u+flank*.051*s(v*22),.769+loft-1.65*flank-6.04*toe,-.426+1.697*v+.014*c(u*9)];
 };
 for(let i=0;i<20;i++)for(let j=0;j<14;j++){
  const edge=Math.min(i,19-i),color=edge===1||j===11?linen:edge===2||j===12?gold:velvet;
  // Sew each quarter-diamond into a panel, so a curved duvet never
  // clips through its embroidery, even from a low camera angle.
  const x=i+(i%2),z=j+(j%2);
  if((x===6||x===10||x===14)&&(z===4||z===8)){
   const dx=i===x?1:-1,dz=j===z?1:-1;
   const a=t=>p(x+t*dx,z),b=t=>p(x,z+t*dz);
   k.tri(a(1),p(x+dx,z+dz),b(1),velvet);
   k.quad(a(1),b(1),b(.714),a(.714),gold);
   k.quad(a(.714),b(.714),b(.34),a(.34),velvet);
   k.tri(a(.34),b(.34),p(x,z),cream);
  }else k.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),color,.92+(i%3)*.035,1);
 }
 k.soft([0,.784,-.389],2.264,.126,.226,linen,.47,-.014,14);
 k.soft([0,.788,-.288],2.252,.082,.054,gold,.46,-.014,12,4);
}
function seat(k,id,color){
 const single=id==='armchair',w=single?1.05:2.33,part=single?.73:.979;
 k.legs(w-.23,.683,.29,.059,dark);
 k.soft([0,.25,0],w,.227,.95,color,.274);
 k.soft([0,.657,-.365],w-.041,.808,.251,color,.3);
 for(const side of single?[0]:pm){
  const x=side*.51;
  k.soft([x,.387,.085],part,.225,.721,color,.39,0,16);
  k.soft([x,.766,-.264],part,.68,.281,color,.483,0,16);
  // Piping across the front seam and gently gathered backrest.
  k.rod([x-.437*part,.404,.443],[x+.437*part,.404,.443],.009,rope,.009,5,false);
  for(const a of pm)k.oval(x+a*part*.19,.84,-.131,.046,.048,.03,rope,6,4);
 }
 for(const a of pm){
  const x=a*(w*.5-.076);
  k.soft([x,.488,.018],.152,.49,.947,color,.42);
  k.box([x,.732,.055],.136,.045,.704,oak);
  if(!single){
   k.soft([a*.897,.739,-.024],.347,.4,.174,linen,.45,a*.4,12,6,-a*.27);
   k.oval(.89*a,.75,.068,.084,.085,.044,gold,8,4);
  }
 }
}
function cabinet(k,id,col){
 const tall=id==='wardrobe',short=id==='nightstand',w=short?.65:tall?1.51:1.425,h=short?.7:tall?2.125:1.034,d=short?.481:.577;
 k.legs(w-.129,d-.108,.18,.047,dark,0,0,.012);
 k.box([0,.119,0],w,.085,d,dark);
 k.box([0,(h+.145)*.5,0],w-.056,h-.145,d-.061,col);
 k.box([0,h,0],w+.03,.075,d+.049,oak);
 for(let i=0;i<(tall?2:short?2:3);i++){
  const x=tall?(i-.5)*w*.471:0,m=tall?w*.445:w-.104,dh=tall?h-.265:(h-.21)/(short?2:3)-.033,y=tall?h/2+.065:.159+(i+.5)*(dh+.033);
  k.box([x,y,d*.5-.013],m,dh,.062,wood);
  k.box([x,y,d*.5+.011],m-.082,dh-.071,.036,col);
  if(tall){
   for(const a of pm)k.box([x+a*.208,y,d*.5+.028],.023,dh-.19,.015,oak);
   k.box([x-Math.sign(x)*.246,y,d*.5+.038],.038,.248,.041,gold);
   k.box([x,y,d*.5+.04],.085,.106,.016,oak,0,1.18);
  }else for(const a of short?[0]:pm)k.oval(a*.39,y,d*.5+.031,.077,.068,.051,gold,8,4);
 }
 if(short){k.post([-.15,h+.035,.07],.142,.05,linen,9);k.post([-.15,h+.178,.07],.055,.019,yellow,6,.001);}
}
function bookshelf(k,col,dishes){
 const w=dishes?1.47:1.51,d=dishes?.58:.476;
 k.box([0,1,-d*.5+.023],w,2,.046,dark);
 for(const side of pm)k.box([side*(w*.5-.034),1,0],.068,2,d,col);
 for(let i=0;i<=5;i++){
  const y=.112+i*.371;
  k.box([0,y,0],w+.03,.061,d,cedar);
  k.box([0,y,d*.5],w+.023,.031,.023,oak);
  if(i===5)continue;
  if(dishes){
   if(i%2===0)for(let j=-1;j<2;j++)vase(k,j*.419,y+.035,-.005,.287,j?linen:col,j?clay:cream);
   else for(let j=-1;j<2;j++)for(let l=0;l<=j+3;l++){
    k.post([j*.43,y+.035+l*.042,0],.042,.118,linen,12,.17);
    k.post([j*.43,y+.07+l*.042,0],.008,.173,col,12);
   }
  }else{
   for(let j=0;j<13;j++){
    const x=(j-6)*.099,h=.188+.12*(s(i*17+j*4)+1)*.5;
    k.box([x,y+.035+h*.5,.014],.091,h,.286,[red,teal,gold,linen,col,ink,clay][(i*9+j*5)%7]);
    for(const dy of [.049,h-.028])k.box([x,y+.035+dy,.164],.089,.014,.017,rope);
   }
  }
 }
 k.box([0,2.023,0],w+.024,.052,d+.028,oak);
}
function table(k,id,col){
 const round=id==='bistro',coffee=id==='coffee',chess=id==='chess',desk=id==='desk';
 const w=round||chess?.96:coffee?1.36:desk?1.56:1.84,d=round||chess?.96:coffee||desk?.76:1.04,h=coffee?.445:.787;
 if(round||chess){
  k.post([0,0,0],.096,.338,dark,10,.276);k.post([0,.094,0],.14,.239,wood,10,.076);
  k.post([0,.18,0],.482,.089,col,10,.063);k.post([0,.607,0],.12,.073,gold,10,.242);
 }else k.legs(w-.248,d-.22,h-.052,.06,dark);
 if(round){
  k.post([0,h-.065,0],.065,.47,col,24);
  k.post([0,h,0],.019,.419,linen,24);
  k.post([0,h+.02,0],.011,.36,col,24);
  vase(k,0,h+.031,0,.23,teal,rope,false);flowers(k,0,h+.22,0,.39);
 }else{
  k.box([0,h-.054,0],w,.09,d,dark);
  for(let i=0;i<5;i++)k.box([0,h-.015,(i-2)*d/5],w,.044,d/5-.009,col,0,.92+.054*(i%3));
  if(chess)for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const x=(i-3.5)*.107,z=(j-3.5)*.107;
   k.box([x,h+.01,z],.106,.013,.106,(i+j)%2?ink:linen);
   if(j===0||j===7||((j===1||j===6)&&i%2)){
    k.post([x,h+.017,z],i===3?.101:.081,.034,j<3?gold:red,7,.018);
    k.oval(x,h+(i===3?.127:.106),z,.054,.051,.054,j<3?gold:red,6,4);
   }
  }
  if(coffee){
   k.box([0,.186,0],w-.233,.045,d-.208,oak);
   for(let i=0;i<3;i++)k.box([-.346,h+.04+.057*i,.061],.321,.056,.234,[red,teal,rope][i],.091*i);
   vase(k,.327,h+.008,-.032,.267,teal,linen,false);
  }
  if(desk){
   k.box([-.029,h+.013,.083],.553,.014,.369,linen,.16);
   for(let i=0;i<5;i++)k.box([-.019,h+.021,i*.037],.277,.004,.008,wood,.16);
   k.post([.47,h+.007,.021],.104,.064,ink,8,.052);k.rod([.47,h+.104,.021],[.57,h+.439,-.063],.009,bronze);
   k.blade([.51,h+.223,0],1.9,.127,.059,.322,cream,.037);
   for(let i=0;i<3;i++)k.box([-.58,h+.03+i*.05,-.135],.241,.045,.289,[teal,red,rope][i],i*.129);
  }
  if(id==='dining'){
   k.box([0,h+.017,0],.376,.019,d,teal);
   for(const a of pm)for(const b of pm){
    k.post([.518*a,h+.009,.284*b],.033,.149,cream,14,.18);
    k.post([.518*a,h+.042,.284*b],.008,.133,sea,14);
    k.post([.746*a,h+.009,.251*b],.148,.061,clay,10,.079);
   }
   vase(k,0,h+.03,0,.244,linen,teal);flowers(k,0,h+.247,0,.49);
  }
 }
}
function foliage(k,x,y,z,sz,accent,palm){
 const h=sz*.44;
 k.loft([x,y,z],[[0,.163*sz],[h*.76,.24*sz],[h,.234*sz]],12,accent);
 k.post([x,y+h-.062*sz,z],.058*sz,.253*sz,linen,12);
 k.post([x,y+h,z],.015*sz,.219*sz,dark,12);
 if(palm)k.rod([x,y+h,z],[x+.038,y+sz*1.414,z],.087*sz,wood,.046*sz,9);
 for(let i=0;i<12;i++){
  const a=i*2.39,b=y+h+(palm?.93*sz:0),l=(palm?.605:.518)*sz;
  const root=[x,b,z],rise=sz*(palm?.16*s(i):.392+.399*(1+s(i*11)));
  k.blade(root,a,l*(.803+.136*c(i)),(palm?.084:.113)*sz,rise,[green,leaf,0x679343,0x38906b][i%4],(palm?.303:.116)*sz);
  if(palm)for(let j=0;j<5;j++){
   const t=.24+.129*j,len=t*l*(.803+.136*c(i));
   for(const m of pm)k.blade([x+s(a)*len,b+t*rise+.303*sz*s(pi*t),z+c(a)*len],a+m*.832,.161*sz,.035*sz,-.117*sz,green,.031*sz);
  }
 }
}
function woven(k,col,picnic){
 const w=2.436,d=picnic?1.91:1.427,sz=20;
 k.box([0,.011,0],w,.022,d,wood);
 for(let i=0;i<sz;i++)for(let j=0;j<14;j++){
  const x=i*w/sz-w*.5,z=j*d/14-d*.5;
  const edge=Math.min(i,sz-1-i,j,13-j),motif=Math.abs(i-9.5)+Math.abs(j-6.5);
  const color=picnic?((i+j)%2?cream:col):edge===0?linen:edge===1?ink:motif===4?rope:motif<3?linen:col;
  k.quad([x,.024,z],[x,.024,z+d/14],[x+w/sz,.024,z+d/14],[x+w/sz,.024,z],color,.89+.064*(i%3));
 }
 for(let i=0;i<30;i++)for(const a of pm){
  const x=(i-14.5)*w/30;k.rod([x,.019,d*.5*a],[x+.017,.01,(d*.5+.071)*a],.011,linen,.009,4,false);
 }
 if(picnic){basket(k,.36,.025,-.534,.82,oak);vase(k,-.34,.025,-.634,.394,teal,gold);}
}
function basket(k,x,y,z,sz,col){
 k.post([x,y,z],sz*.302,sz*.25,col,14,sz*.353);
 for(let i=0;i<5;i++)k.post([x,y+sz*(.024+i*.066),z],.031*sz,sz*(.277+i*.023),rope,14);
 const path=Array.from({length:13},(_,i)=>[x+.319*c(i*pi/12)*sz,y+sz*(.275+.417*s(i*pi/12)),z]);
 k.path(path,.022*sz,wood);
 for(let i=0;i<8;i++){
  const a=i*2.43,r=.25-.022*i;k.oval(x+r*s(a)*sz,y+sz*(.341+.014*i),z+r*c(a)*sz,.16*sz,.17*sz,.16*sz,[red,green,yellow][i%3],8,5);
 }
 banana(k,x,y+.52*sz,z,.819*sz,-.193);
}
function cooktop(k,glow,col){
 k.box([0,.412,-.034],1.322,.824,.813,col);
 k.box([0,.071,.392],1.341,.111,.145,dark);
 k.box([0,.692,.409],.781,.104,.116,bronze);
 for(let j=0;j<3;j++)for(const as of pm)k.box([.511*as,.147+j*.233,.407],.303,.215,.062,cedar,0,.83+.14*j);
 k.box([0,.363,.389],.665,.573,.093,coal);
 for(let i=-2;i<=2;i++){
  k.rod([-.242,.174,.444+i*.005],[.242,.17,.444-i*.005],.041,wood);
  glow.loft([i*.096,.185,.468],[[0,.061,.027],[.09,.041,.018,.02],[.208+.076*s(i*2),.004,.003,-.036]],6,i%2?0xff8125:0xffcb54);
 }
 k.box([0,.808,0],1.374,.107,.949,coal);
 for(const a of pm){k.post([a*.342,.866,.023],.036,.268,bronze,14);k.post([a*.342,.903,.023],.022,.231,coal,14);}
 k.loft([-.34,.922,.023],[[0,.152],[.086,.242],[.312,.226],[.339,.261]],14,ink);
 k.post([-.34,1.26,.023],.059,.279,bronze,14,.089);k.post([-.34,1.32,.023],.059,.054,gold,8);
 for(const a of pm)k.box([-.34+a*.251,1.17,.023],.135,.059,.081,bronze);
 k.post([.331,.925,.022],.055,.192,coal,12,.212);
 k.post([.331,.981,.022],.012,.179,0xc57836,12);
 for(let i=0;i<5;i++){
  const angle=i*turn/5;
  k.oval(.331+.099*s(angle),.993,.022+.099*c(angle),.089,.046,.069,i%2?0xdf6243:0xf4ca6b,6,4);
 }
 for(const a of pm)k.box([.449*a,.708,.461],.396,.042,.044,bronze);
 k.rod([.342,.952,.121],[.461,.98,.449],.03,wood,.039);
}
function kitchen(k,id,col){
 const sink=id==='sink',w=sink?1.34:1.439;
 k.legs(w-.2,.524,.227,.051,dark);
 k.box([0,.488,0],w-.053,.751,.663,col);k.box([0,.861,0],w,.088,.745,linen);
 for(const a of pm){
  k.box([a*w*.235,.484,.336],w*.438,.628,.038,wood);
  k.box([a*w*.235,.484,.351],w*.369,.547,.029,col);
  k.oval(a*.121,.64,.367,.066,.056,.053,gold,6,4);
 }
 // A folded tea cloth carried over the worktop lip, with alternating woven
 // checks on both faces. All pieces bake into the same opaque furniture mesh.
 const tx=sink?.392:-.421;
 const cloth=(u,v)=>[tx+.323*u,.921+.009*c(22*u)-.335*Math.max(0,v-.375),.181+.538*Math.min(v,.375)+.011*c(u*19)];
 for(let i=0;i<6;i++)for(let j=0;j<8;j++){
  const l=i/6-.5,t=j/8,col=[cream,0xeccba9,sink?teal:red][(i%2)+(j%2)];
  k.quad(cloth(l,t),cloth(l,t+.125),cloth(l+1/6,t+.125),cloth(l+1/6,t),col,.93,1);
 }
 if(sink){
  k.post([-.169,.906,.036],.139,.246,teal,16,.289);k.post([-.169,1.045,.036],.006,.255,sea,16);
  k.path([[-.169,.905,-.283],[-.169,1.288,-.283],[-.169,1.327,-.24],[-.169,1.328,-.029],[-.169,1.258,.007]],.024,bronze);
  vase(k,.39,.906,-.074,.523,clay,cream);
 }else{
  k.box([-.186,.944,.011],.586,.067,.392,oak,.122);
  banana(k,-.23,1.043,.036,.72,.095);vase(k,.477,.905,-.112,.298,clay,linen);
  k.rod([.475,1.149,-.111],[.538,1.434,-.155],.025,wood,.037);
  k.oval(.546,1.47,-.158,.089,.129,.054,oak,8,4);
  for(let i=0;i<5;i++)k.blade([.464,1.151,-.122],1.51*i,.153,.037,.179-.02*i,i%2?leaf:green,.066);
 }
}
function seatSlats(k,id,col){
 const swing=id==='swing',chair=id==='chair',w=chair?.599:2.08,d=chair?.553:.735;
 if(swing){
  for(const a of pm){
   for(const b of pm)k.rod([1.252*a,0,.653*b],[1.252*a,2.24,0],.064,wood,.056);
   k.box([1.252*a,.586,0],.079,.077,1.093,oak);
   for(const b of pm)k.rod([.956*a,.468,.321*b],[.956*a,2.234,0],.021,rope);
  }
  k.box([0,2.244,0],2.698,.136,.185,cedar);
 }else k.legs(w-.168,d-.183,.463,.047,dark,0,0,.034);
 for(let i=0;i<5;i++)k.box([0,.443,(i-2)*d/5],w,.071,d/5-.013,i%2?col:cedar);
 for(const a of pm)k.rod([a*(w*.5-.087),.392,-d*.391],[a*(w*.5-.087),1.141,-d*.521],.047,wood);
 for(let i=0;i<3;i++)k.box([0,.7+.166*i,-d*(.389+.044*i)],w,.133,.071,i%2?col:oak);
 if(!chair)for(const a of pm){
  const x=a*(w*.5-.038);k.post([x,.451,.201],.291,.032,wood,7);k.box([x,.731,-.033],.091,.066,.632,col);
 }
}
function hammock(k,col){
 for(const a of pm){
  k.rod([1.139*a,.041,0],[1.61*a,1.492,0],.068,cedar,.055,9);
  k.box([1.164*a,.058,0],.186,.099,1.245,dark);
  k.box([1.157*a,1.037,0],.059,.063,1.447,oak);
  for(let i=-5;i<=5;i++)k.rod([1.159*a,1.037,.139*i],[1.571*a,1.396,0],.012,rope,.012,4,false);
 }
 k.box([0,.087,0],2.46,.079,.153,wood);
 const p=(u,v)=>[1.16*u,.612+.414*u*u+.135*v*v*(1-u*u),.69*v];
 for(let i=0;i<18;i++)for(let j=0;j<14;j++){
  const u=i/9-1,v=j/7-1;
  k.quad(p(u,v),p(u,v+1/7),p(u+1/9,v+1/7),p(u+1/9,v),j===0||j===13?gold:j%3===0?cream:col,.85+.093*(i%2));
 }
}
function lounger(k,col){
 k.legs(.621,1.223,.313,.045,dark);
 const p=(u,v)=>[u,.363+Math.max(0,-v-.141)*.935,v];
 for(const a of pm)k.path([p(.39*a,.92),p(.39*a,-.14),p(.39*a,-.918)],.046,cedar);
 for(let i=0;i<9;i++){
  const x=i*.085-.382;
  for(const [a,b] of [[.915,-.14],[-.14,-.915]])k.quad(p(x,a),p(x+.085,a),p(x+.085,b),p(x,b),i%2?col:linen);
 }
 k.soft([0,.967,-.681],.664,.202,.176,linen,.511);
}
function parasol(k,col){
 k.post([0,0,0],.111,.371,wood,12,.266);k.post([0,.11,0],2.167,.035,oak,10);
 const p=(a,r)=>[1.145*r*s(a),2.254-.35*r*r-.016*r*c(12*a),1.145*r*c(a)];
 for(let i=0;i<12;i++){
  const a=i*turn/12,b=a+turn/12,tone=i%2?col:linen;
  k.rod(p(a,0),p(a,1),.019,wood,.011,4);
  k.quad(p(a,0),p(a,.6),p(b,.6),p(b,0),tone);
  k.quad(p(a,.6),p(a,1),p(b,1),p(b,.6),tone);
  const x=p(a,1),z=p(b,1),mid=p(.5*(a+b),.988);mid[1]-=.185;
  k.tri(x,mid,z,tone,.83);
 }
 k.oval(0,2.313,0,.113,.154,.113,gold);
}
function painting(k,col){
 for(const a of pm)k.rod([a*.438,0,.196],[a*.223,1.867,.016],.039,oak,.037);
 k.rod([0,0,-.309],[0,1.611,.029],.04,wood);
 k.box([0,.663,.135],1.251,.065,.201,cedar);
 k.box([0,1.156,.128],1.17,.958,.082,wood);
 k.box([0,1.157,.171],1.087,.879,.019,linen);
 k.box([0,1.157,.185],1,.81,.019,col);
 k.oval(.188,1.274,.208,.299,.299,.031,0xffcf6d,16,6);
 k.box([0,.943,.217],1,.38,.012,sea);
 for(const sign of pm){
  const p=(x,y)=>[sign*x,y,.232];
  k.tri(p(.5,1.313),p(.5,1.014),p(.073,1.075),teal);
  k.tri(p(.5,1.248),p(.5,.953),p(.184,1.04),ink);
  for(let i=0;i<6;i++)k.box([sign*.129*c(i*2.7),.793+i*.046,.24],.116,.012,.007,cream);
 }
}
function greenhouse(k,glass,col){
 for(const side of pm){
  for(const z of [-1,0,1])k.post([side*1.35,0,z],1.71,.046,wood,6);
  k.box([side*1.35,.122,0],.094,.235,2.034,col);
  k.box([side*1.35,1.712,0],.093,.097,2.088,cedar);
  k.box([0,.082,side*1.015],2.717,.155,.087,col);
  for(const z of [-1,0,1])k.rod([1.35*side,1.71,z],[0,2.393,z],.05,cedar,.048);
  glass.quad([1.35*side,.23,-1],[1.35*side,.23,1],[1.35*side,1.71,1],[1.35*side,1.71,-1],sea);
  glass.quad([1.35*side,1.71,-1],[1.35*side,1.71,1],[0,2.39,1],[0,2.39,-1],0xb8e6e1);
  k.post([side*.789,0,1],1.973,.038,oak,6);
  for(const x of [-1.207,1.207])for(let i=-1;i<=1;i++)foliage(k,x,.151,i*.446,.246,col,false);
 }
 k.box([0,2.386,0],.092,.101,2.075,wood);
 k.box([0,.072,0],2.656,.144,1.966,dark);
 glass.quad([-1.35,.19,-1],[-1.35,1.71,-1],[1.35,1.71,-1],[1.35,.19,-1],sea);
}
function largeChest(k,col){
 k.box([0,.262,0],1.182,.476,.676,col);
 k.soft([0,.499,0],1.211,.334,.693,col,.413);
 for(const a of pm){
  k.box([0,.302,.341*a],1.182,.427,.019,wood);
  for(let i=0;i<3;i++)k.box([0,.153+.138*i,.353*a],1.17,.122,.016,col);
  k.soft([.372*a,.52,0],.086,.352,.731,bronze,.434);
  k.box([a*.372,.26,0],.086,.478,.735,bronze);
  k.box([0,a*.218+.281,0],1.203,.049,.731,dark);
 }
 k.box([0,.431,.365],.151,.185,.021,gold);k.oval(0,.451,.377,.035,.038,.015,coal,6,4);
}
function barrel(k,col){
 k.loft([0,0,0],[[0,.326],[.129,.351],[.459,.407],[.807,.347],[.913,.321]],16,col);
 for(const y of [.093,.343,.656,.847])k.post([0,y,0],.056,y>.67||y<.168?.367:.415,bronze,16);
 for(let i=0;i<14;i++){
  const a=i*turn/14,p=(y,r)=>[s(a)*r,y,c(a)*r];
  k.path([p(0,.321),p(.123,.345),p(.46,.399),p(.81,.344),p(.916,.323)],.009,dark,4);
 }
 k.post([0,.915,0],.022,.296,oak,16);
}
export function furniture(id,accent){
 const hue=def=>tint(accent,def);
 return batch(id,(k,glow,glass)=>{
  switch(id){
   case 'bed':case 'canopy':sleeping(k,hue(teal),id==='canopy');break;
   case 'loveseat':case 'armchair':seat(k,id,hue(teal));break;
   case 'nightstand':case 'wardrobe':case 'dresser':cabinet(k,id,hue(cedar));break;
   case 'trunk':largeChest(k,hue(cedar));break;
   case 'mirror':
    for(const a of pm)k.box([a*.253,.039,0],.114,.078,.494,wood);
    k.soft([0,.969,0],.849,1.821,.107,hue(oak),.391);
    k.soft([0,.977,.057],.756,1.711,.063,0xa0c9cd,.39);
    for(const a of [.04,.15])k.rod([-.255,1.217+a,.095],[.264,1.489+a,.095],.024,cream,.012,5);
    break;
   case 'lamp':
    k.post([0,0,0],.086,.244,bronze,12,.18); k.post([0,.072,0],1.543,.03,wood,9);
    glow.post([0,1.286,0],.413,.302,0xffdb94,14,.191);
    for(let i=0;i<12;i++){const a=i*turn/12;k.rod([.306*s(a),1.287,.306*c(a)],[.197*s(a),1.692,.197*c(a)],.016,hue(cedar),.012,4);}
    k.post([0,1.273,0],.035,.312,hue(cedar),14);k.post([0,1.689,0],.042,.206,hue(cedar),14);break;
   case 'bookcase':case 'cupboard':bookshelf(k,hue(cedar),id==='cupboard');break;
   case 'coffee':case 'bistro':case 'dining':case 'desk':case 'chess':table(k,id,hue(oak));break;
   case 'rug':case 'picnic':woven(k,hue(id==='rug'?teal:red),id==='picnic');break;
   case 'monstera':case 'palm':foliage(k,0,0,0,id==='palm'?1.042:1,hue(clay),id==='palm');break;
   case 'ottoman':
    k.post([0,0,0],.194,.331,cedar,14,.367);for(let i=0;i<4;i++)k.post([0,.042*i+.032,0],.019,.37,rope,14);
    k.soft([0,.288,0],.785,.357,.785,hue(clay),.637,0,16);k.oval(0,.467,0,.111,.023,.111,gold);break;
   case 'stove':cooktop(k,glow,hue(clay));break;
   case 'counter':case 'sink':kitchen(k,id,hue(cedar));break;
   case 'fruit':basket(k,0,0,0,1,hue(cedar));break;
   case 'barrel':barrel(k,hue(wood));break;
   case 'dishes':
    k.legs(.714,.444,.744,.028,bronze,0,0,0);
    for(const x of pm)for(const z of pm)k.oval(.351*x,.064,.224*z,.095,.123,.123,dark,7,5);
    for(const y of [.197,.642]){
     k.box([0,y,0],.843,.057,.597,hue(wood));vase(k,-.216,y+.029,.023,.314,sea,cream);
     for(let i=0;i<4;i++)k.post([.182,y+.029+.043*i,-.039],.041,.124,linen,12,.162);
    }
    break;
   case 'bench':case 'chair':case 'swing':seatSlats(k,id,hue(wood));break;
   case 'hammock':hammock(k,hue(teal));break;
   case 'lounger':lounger(k,hue(teal));break;
   case 'lantern':
    k.post([0,0,0],.163,.233,wood,9,.162); k.post([0,.141,0],1.579,.052,hue(wood),8);
    litLantern(k,glow,0,1.672,0,1.223,hue(bronze));break;
   case 'parasol':parasol(k,hue(teal));break;
   case 'firepit':
    k.post([0,0,0],.196,.366,hue(bronze),14,.245);k.post([0,.174,0],.232,.244,hue(bronze),14,.574);
    k.post([0,.401,0],.021,.535,coal,14);
    for(let i=0;i<8;i++){
     const a=i*turn/8;k.rod([.448*s(a),.432,.448*c(a)],[0,.524,0],.061,dark);
     glow.loft([.163*s(a),.493,.163*c(a)],[[0,.078],[.10,.118],[.244+.139*c(17*i),.012,.013,-.086]],6,i%2?0xff8031:0xffbc47);
    }break;
   case 'painting':painting(k,hue(0xf07355));break;
   case 'flowers':vase(k,0,0,0,.514,hue(teal),gold);flowers(k,0,.478,0,.977,red);break;
   case 'statue':k.post([0,0,0],.168,.314,dark,12,.269);k.post([0,.159,0],.054,.29,gold,12);pet(k,'macaque',.69,.211,hue(bronze));break;
   case 'trophyIdol':
    k.post([0,0,0],.086,.278,dark,12,.305);k.post([0,.086,0],.052,.268,bronze,12);
    k.post([0,.137,0],.071,.235,0x214341,12,.213);
    pet(k,'macaque',.66,.195,hue(0x489eaa));
    for(let i=0;i<10;i++){const a=i*turn/10;k.oval(.261*s(a),.105,.261*c(a),.021,.015,.021,gold,6,4);}
    break;
   case 'trophyOpal':
    k.post([0,0,0],.103,.274,coal,8,.302);
    k.post([0,.103,0],.058,.253,gold,8);
    k.loft([0,.16,0],[[0,.087],[.132,.208],[.353,.181],[.479,.067],[.54,.008]],7,hue(0xf17e41));
    glow.loft([-.024,.237,.08],[[0,.018],[.09,.025],[.161,.015],[.204,.002]],5,0xffd183);
    k.oval(.12,.174,.149,.072,.034,.053,0x5b4341,7,5);break;
   case 'trophyNature':case 'trophySky':{
    const sky=id==='trophySky',tone=sky?0x275474:0x347457;
    k.post([0,0,0],.115,.28,dark,14,.32);
    k.post([0,.115,0],.047,.25,gold,14);
    k.rod([0,.16,0],[0,.47,0],.035,bronze,.031,7);
    for(let i=0;i<24;i++){
     const a=i*turn/24,b=(i+1)*turn/24,r=sky?.261:.209;
     const P=t=>[r*c(t),.51+r*s(t),0];
     k.rod(P(a),P(b),.016,i%6===0?cream:gold,.016,5);
    }
    if(sky){
     k.rod([-.162,.351,0],[.159,.665,0],.009,bronze);
     k.rod([-.185,.632,0],[.181,.382,0],.009,bronze);
     k.oval(0,.51,0,.108,.107,.049,hue(tone),12,8);
     for(const i of [-1,1])k.oval(i*.146,.52,0,.019,.019,.027,cream);
    }else{
     k.oval(0,.51,0,.192,.191,.043,hue(tone),18,10);
     k.rod([-.08,.435,.048],[.092,.599,.048],.01,gold);
     for(const i of [-1,1])k.oval(i*.049,.522+i*.038,.051,.035,.063,.012,0xaab66f,7,5);
    }
    break;
   }
   case 'trophyCompass':
    k.post([0,0,0],.080,.283,dark,10,.325);
    k.post([0,.079,0],.050,.263,oak,10);
    k.post([0,.13,0],.134,.233,hue(bronze),24,.247);
    k.post([0,.264,0],.008,.218,cream,24);
    for(let i=0;i<16;i++){const a=i*turn/16,r=i%4?.174:.153;k.rod([r*s(a),.274,r*c(a)],[.199*s(a),.274,.199*c(a)],i%4?.009:.016,dark,.009,5);}
    k.rod([0,.288,0],[-.105,.289,.132],.012,red,.002,5);
    k.rod([0,.288,0],[.105,.289,-.132],.011,sea,.002,5);
    k.oval(0,.29,0,.022,.017,.022,gold,8,6);break;
   case 'cushion':
    for(let i=0;i<3;i++)k.soft([0,.097+.154*i,0],.712-.038*i,.216,.531,i===1?linen:hue(teal),.431,(i-1)*.349);
    k.oval(0,.509,0,.081,.017,.081,gold);break;
   case 'banana':
    k.box([0,.058,0],.788,.112,.462,wood);k.box([0,.122,0],.683,.026,.354,gold);
    k.post([0,.134,0],.184,.053,bronze,9);banana(k,0,.361,0,1.166,0,hue(yellow));break;
   case 'amphora':vase(k,0,0,0,.907,hue(clay),linen);break;
   case 'birdbath':
    k.post([0,0,0],.169,.272,hue(rope),12,.13);k.post([0,.15,0],.604,.117,hue(rope),12,.087);
    k.post([0,.751,0],.132,.144,hue(rope),16,.482);k.post([0,.879,0],.012,.441,sea,16);
    for(const a of pm){k.oval(.325*a,.953,.136,.134,.139,.224,a<0?teal:red);k.oval(.325*a,1.025,.201,.105,.112,.109,ink);
     k.rod([.325*a,1.023,.241],[.325*a,1.011,.314],.029,yellow,.004);}
    break;
   case 'screen':
    for(let i=-1;i<=1;i++){
     for(let j=-4;j<=4;j++)k.post([i*.598+j*.063,0,i*i*.117-j*.024*i],1.728,.035,j%3?hue(rope):cedar,7);
     for(const y of [.116,.64,1.451,1.668])k.box([i*.598,y,i*i*.117],.635,.043,.097,wood,.356*i);
    }break;
   case 'plot':
    k.box([0,.072,0],1.146,.144,1.146,dark);
    for(const a of pm){k.box([0,.094,a*.568],1.2,.187,.063,hue(wood));k.box([a*.568,.094,0],.063,.187,1.067,hue(wood));}
    break;
   case 'greenhouse':greenhouse(k,glass,hue(teal));break;
   case 'wateringCan':
    k.post([-.078,0,0],.331,.192,hue(teal),14,.174);k.post([-.078,.329,0],.009,.122,ink,12);
    k.rod([.036,.073,0],[.387,.349,0],.062,hue(teal),.03);
    k.rod([.334,.317,0],[.374,.353,0],.032,gold,.067);
    k.path([[-.212,.049,0],[-.357,.118,0],[-.372,.288,0],[-.206,.389,0],[.012,.389,0],[.069,.316,0]],.022,bronze);break;
   case 'planter':
    k.box([0,.14,0],1.54,.28,.59,hue(cedar));k.box([0,.281,0],1.439,.018,.5,dark);
    for(const a of pm)k.box([0,.214,.289*a],1.568,.061,.041,oak);
    for(let i=-2;i<=2;i++)flowers(k,.278*i,.283,0,.503,i%2?yellow:red);
    break;
   case 'wheelbarrow':
    k.rod([-.061,.171,.654],[.061,.171,.654],.169,dark,.169,12);
    for(const a of pm){
     k.rod([.165*a,.168,.656],[.309*a,.668,-.787],.042,wood);
     k.rod([.267*a,.014,-.338],[.233*a,.403,-.293],.046,wood);
    }
    k.loft([0,.318,.034],[[0,.271,.341],[.313,.424,.556]],8,hue(teal));
    for(let i=0;i<7;i++)k.oval(.217*s(i*2.47),.672,.311*c(i*2.47),.216,.179,.213,i%2?yellow:red);
    break;
   default:
    if(/^tf[A-Z]/.test(id)){togetherFurniture(id,k,glow,glass,hue);break;}
    if(/^r[A-Z]/.test(id)){romanFurniture(id,k,glow,glass,hue,sleeping);break;}
    throw new Error('Unknown furnishing: '+id);
  }
 });
}

