// Roman household: meter-scale lathe profiles, curved upholstery and individual
// tesserae. Baked by Sweet Home's Piece builder, never a renderer per object.
import {pm,pi,s,c,turn,oak,wood,dark,gold,bronze,ink,linen,cream,teal,red,green,clay,sea,leaf,
 litLantern,vase,flowers} from './studio.js';
const marble=0xeedbbd,vein=0xb99d73,pool=0x44b7bc,wine=0x9d3450,night=0x24465f;
function base(k,x,z,y,w=.23,tone=marble){
 k.loft([x,0,z],[[0,w],[.05,w],[.105,w*.72],[.14,w*.48],[y-.14,w*.38],[y-.07,w*.6],[y,w*.91]],12,tone);
 for(const h of [.09,y-.085])k.post([x,h,z],.024,w*.74,gold,12);
}
function scroll(k,x,y,z,r,side){
 k.path(Array.from({length:15},(_,j)=>{
  const t=-pi/2+j*.64,m=r*(1-j/17);
  return [x+side*m*c(t),y+m*s(t),z];
 }),r*.13,bronze,5);
}
function grapes(k,x,y,z,n=1){
 for(let j=0;j<4;j++)for(let i=0;i<4-j;i++)
  k.oval(x+(i-(3-j)/2)*.087*n,y-.079*n*j,z+.031*n*(i%2),.097*n,.104*n,.091*n,i%2?0x8c4974:0x5e3453,6,4);
 k.blade([x,y+.05*n,z],1.3,.16*n,.07*n,.044*n,green,.027*n);
 k.blade([x,y+.07*n,z],-1.6,.19*n,.08*n,.034*n,leaf,.056*n);
}
function stoneSeat(k,id,col){
 const bench=id==='rBench',daybed=id==='rRecline',w=bench?2.16:2.24,frame=bench?marble:wood;
 for(const i of pm){
  const x=i*(w*.5-.25);
  k.box([x,.07,0],.28,.14,.72,frame);
  k.box([x,.245,0],.17,.23,.62,frame);
  for(const z of [-.26,.26])k.post([x,.13,z],.223,.074,gold,7,.046);
  if(!daybed||i<0){
   k.path([[i*(w/2-.16),.31,0],[i*(w/2-.09),.55,0],[i*w/2,.67,0]],.064,frame);
   k.rod([i*(w*.5-.043),.66,-.339],[i*(w*.5-.043),.66,.339],.096,frame,.096,10);
   scroll(k,i*(w*.5-.043),.66,.351,.089,i);
  }
 }
 k.soft([0,.36,0],w,.141,.789,frame,.24);
 k.soft([0,.45,.012],w-.278,.151,.727,col,.394);
 k.rod([-.858,.45,.377],[.858,.45,.377],.009,gold,.009,5,false);
 if(!bench){
  // Woven runner turned over the foot of the chaise.
  const pt=(u,v)=>[.41+.528*u,.531-.268*Math.max(0,v-.54),-.16+Math.min(v,.54)+.009*s(u*23)];
  for(let j=0;j<9;j++)for(const [a,b] of [[0,.54],[.54,1]]){
   const u=j/9-.5,v=(j+1)/9-.5;
   k.quad(pt(u,a),pt(u,b),pt(v,b),pt(v,a),j%4===0?gold:j%2?linen:wine);
  }
 }
 if(!daybed&&!bench){
  k.soft([0,.695,-.399],2.198,.672,.238,frame,.27);
  k.soft([0,.781,-.316],2,.56,.18,col,.42);
  for(let i=-3;i<=3;i++)k.oval(.246*i,.84,-.23,.061,.061,.032,gold,6,4);
 }
 if(!bench)for(const i of daybed?[-1]:pm)
  k.soft([.813*i,.623,-.119],.343,.388,.444,linen,.49,.25*i,10,5,-.344*i);
}
function floorWork(k,id,col){
 if(id==='rStar'){
  k.post([0,.006,0],.009,1,night,32);
  for(const r of [.22,.77,.96])k.ring(0,.019,0,r,r,.021,r<.4?cream:gold,32);
  for(let i=0;i<12;i++){
   const a=turn*i/12,p=(t,r)=>[r*s(a+t),.022,r*c(a+t)];
   k.quad(p(0,.11),p(-.131,.39),p(0,.733),p(.131,.39),i%2?col:marble);
   k.quad(p(0,.81),p(.17,.81),p(.17,.91),p(0,.91),marble);
  }
  return;
 }
 const rug=id==='rRug';
 k.box([0,.014,0],2.38,.023,rug?1.52:1.8,rug?col:marble);
 for(const side of pm){
  for(let j=-10;j<=10;j++){
   const x=j*.101;
   if(rug)k.rod([x,.015,.724*side],[x,.015,.827*side],.016,linen,.014,4);
   k.box([x,.032,(rug?.643:.72)*side],.084,.008,.088,j%2?gold:night,pi/4);
  }
  for(const i of [-1,1])k.box([i*1.086,.034,(rug?.58:.742)*side],.164,.01,.164,rug?cream:col,pi/4);
 }
 if(rug)for(let i=-2;i<=2;i++){
  const half=i%2?.28:.4;
  k.box([i*.397,.039,0],half,.009,half,linen,pi/4);
  k.box([i*.397,.045,0],half*.67,.01,half*.67,night,pi/4);
 }else{
  const outline=['         xx           ','       xxxx           ','     xxxxxxxxx        ','xx xxxxxxxxxxxxxxx    ','  xxxxxxxxxxxxxxxxxx  ','xx    xxx        xxxx ','         xx           '];
  for(const [j,row] of outline.entries())for(let i=0;i<row.length;i++)
   if(row[i]==='x')k.box([(i-10)*.087,.031,(j-3)*.116],.081,.011,.11,i===14&&j===3?ink:j>3?sea:col);
 }
}
export function romanFurniture(id,k,g,glass,hue,sleeping){
 const col=hue(wine);
 switch(id){
  case 'rBed':
   sleeping(k,col,false);
   for(const side of pm){
    k.post([1.116*side,1.565,-1.15],.283,.048,gold,8,.014);
    k.oval(1.116*side,1.85,-1.15,.111,.166,.111,gold);
    k.rod([0,1.82,-1.157],[1.1*side,1.468,-1.157],.056,gold);
   }
   k.tri([-1.079,1.43,-1.156],[1.079,1.43,-1.156],[0,1.825,-1.156],col);
   k.oval(0,1.575,-1.102,.22,.21,.122,gold);
   for(const a of pm)for(let j=0;j<5;j++){
    const u=.176+j*.134,v=1.529-.043*j;
    k.quad([a*u,v,-1.109],[a*(u+.067),v+.088,-1.104],[a*(u+.128),v+.069,-1.102],[a*(u+.079),v,-1.107],linen);
   }
   break;
  case 'rLamp':case 'rTorch':case 'rBrazier':{
   const candle=id==='rTorch',fire=id==='rBrazier',h=fire?.674:1.31;
   if(candle){
    base(k,0,0,h,.285,col);
    for(const i of [-1,0,1]){
     const x=.287*i,y=h+.412-.23*Math.abs(i);
     k.path([[0,h-.1,0],[x,h+.044,0],[x,y,0]],.034,bronze);
     k.post([x,y,0],.064,.061,gold,10,.123);k.post([x,y+.062,0],.23,.057,linen,8);
     g.oval(x,y+.329,0,.066,.148,.066,0xffc258,8,5);
    }
   }else{
    for(let i=0;i<3;i++){
     const a=turn*i/3,r=fire?.342:.29;
     k.rod([r*s(a),0,r*c(a)],[.081*s(a),h,.081*c(a)],.029,bronze,.038);
     k.oval(r*s(a),.042,r*c(a),.069,.082,.069,gold,7,5);
    }
    k.ring(0,h*.46,0,.19,.19,.017,gold);
    if(fire){
     k.loft([0,h-.14,0],[[0,.118],[.082,.27],[.207,.378],[.241,.402]],14,col);
     k.ring(0,h+.1,0,.392,.392,.022,gold);
     for(let i=0;i<7;i++)g.oval(.223*s(i*2),h+.164,.223*c(i*2),.119,.32+.12*c(i),.113,0xffb741,7,4);
    }else litLantern(k,g,0,h,0,1.25,col);
   }break;
  }
  case 'rScroll':
   k.box([0,1,-.267],1.48,1.98,.058,dark);
   for(const i of pm)k.box([.699*i,1,0],.11,2,.56,col);
   for(let j=0;j<5;j++){
    const y=.08+j*.458;
    k.box([0,y,0],1.54,.069,.612,col);k.box([0,y,.307],1.481,.021,.017,gold);
    if(j===4)break;
    for(let i=0;i<6;i++){
     const x=(i-2.5)*.198,z=.18+.035*s(i+j);
     k.rod([x,y+.145,-.191],[x,y+.145,z],.082,linen,.088,7);
     k.rod([x,y+.145,z],[x,y+.145,z+.038],.03,wood,.03,7);
     k.rod([x,y+.145,.066],[x,y+.145,.104],.089,i%2?red:teal,.089,7);
    }
   }break;
  case 'rLinen':
   k.box([0,.326,0],1.387,.598,.64,col);
   k.soft([0,.661,0],1.464,.175,.704,wood,.42);
   for(const a of pm)for(const x of [.265,.593])k.box([a*x,.346,0],.059,.658,.701,bronze);
   k.oval(0,.407,.323,.29,.264,.07,gold);
   for(let i=0;i<7;i++)k.oval(.096*s(turn*i/7),.407+.096*c(turn*i/7),.356,.054,.054,.032,clay,6,4);
   break;
  case 'rCurtain':
   k.rod([-1.06,2.38,0],[1.06,2.38,0],.042,bronze);
   for(const a of pm){
    k.post([a*.94,0,0],2.426,.037,gold,7);
    k.box([a*.94,.033,0],.249,.063,.409,bronze);
    for(let i=0;i<11;i++){
     const p=(j,y)=>[a*(.925-(.29+.688*s(pi*Math.abs(y-.4)*.83))*j/11),.045+y*2.347,.074*(j%2?1:-1)];
     for(let j=0;j<9;j++)
      k.quad(p(i,j/9),p(i+1,j/9),p(i+1,(j+1)/9),p(i,(j+1)/9),i===10?gold:col,i%2?.62:.87,i%2?.81:1);
    }
    k.box([a*.758,1.023,0],.492,.071,.168,gold);
   }break;
  case 'rScreen':
   for(let i=-1;i<=1;i++){
    const x=i*.653,z=i*i*.119,a=i*.325;
    k.box([x,1,z],.668,1.911,.142,bronze,a);
    k.box([x,1,z],.619,1.81,.16,col,a);
    for(let j=0;j<8;j++){
     const t=j*turn/8;
     k.oval(x+.167*s(t),.98+.325*c(t),z+.109-.054*s(t)*i,.096,.226,.059,j%2?linen:gold,7,5,-t*.7);
    }
    k.oval(x,.981,z+.109,.13,.256,.052,red,8,6);
    k.box([x,.062,z],.592,.124,.422,wood,a);
   }break;
  case 'rCouch':case 'rBench':case 'rRecline':stoneSeat(k,id,col);break;
  case 'rChair':
   for(const a of pm)for(const b of pm){
    const p=(x,y)=>[a*x,y,b*.285];
    k.path([p(.379,.025),p(.194,.189),p(-.29,.466),p(-.403,.74)],.036,bronze);
    k.oval(...p(.379,.051),.123,.086,.099,gold);
    if(a<0)k.rod([0,.25,b*.31],[0,.25,b*.39],.063,gold);
   }
   k.soft([0,.465,0],.702,.102,.724,col,.4);
   k.soft([0,.801,-.312],.744,.336,.124,col,.39);
   for(const side of pm)k.rod([side*.403,.74,-.339],[side*.403,.74,.34],.047,gold);
   break;
  case 'rTable':
   base(k,0,0,.717,.409,hue(vein));
   k.post([0,.705,0],.075,.757,marble,24,.784);
   k.ring(0,.781,0,.711,.711,.014,gold,24);
   for(let i=0;i<8;i++){
    const a=turn*i/8;k.box([.547*s(a),.782,.547*c(a)],.081,.006,.178,col,a+pi/4);
   }break;
  case 'rFeast':case 'rConsole':case 'rDesk':{
   const wide=id==='rFeast',desk=id==='rDesk',w=wide?2.432:1.742,d=wide?1.211:desk?.881:.745;
   for(const a of pm)base(k,a*(w*.5-.281),0,.714,.242,desk?wood:vein);
   k.box([0,.689,0],w-.107,.09,d-.042,gold);k.box([0,.754,0],w,.078,d,desk?oak:marble);
   k.box([0,.801,0],.356,.014,d,col);
   if(wide){
    for(const a of pm)for(const b of pm){
     k.post([.746*a,.802,.282*b],.042,.206,linen,12);
     k.ring(.746*a,.846,.282*b,.154,.154,.009,gold);
    }
    vase(k,0,.807,0,.402,clay,gold);
   }else if(desk){
    k.box([-.286,.802,.053],.723,.014,.401,linen,.136);
    for(let j=0;j<5;j++)k.box([-.29,.812,(j-1)*.056],.388+.113*c(j),.007,.012,ink,.136);
    vase(k,.544,.802,.019,.182,ink,gold,false);
    k.rod([.544,.951,.019],[.724,1.351,.079],.009,bronze);
    k.oval(.702,1.259,.079,.081,.303,.025,linen,9,5,-.471);
   }else for(const a of pm)vase(k,.597*a,.8,.019,.449,col,gold);
   break;
  }
  case 'rStar':case 'rMosaic':case 'rRug':floorWork(k,id,col);break;
  case 'rAmphorae':
   for(const side of pm){
    k.box([0,.325,.28*side],1.57,.087,.09,col);
    for(const i of pm)k.box([.714*i,.239,.28*side],.08,.476,.084,wood);
   }
   for(let j=-1;j<2;j++)vase(k,j*.524,.013,0,j?.683:.799,j?clay:cream,j?cream:teal);
   break;
  case 'rBread':case 'rBowl':
   base(k,0,0,.464,.233,col);
   k.loft([0,.459,0],[[0,.158],[.151,.379],[.181,.399]],16,id==='rBowl'?bronze:oak);
   k.ring(0,.639,0,.386,.386,.013,gold,16);
   if(id==='rBread')for(let j=-1;j<2;j++){
    k.oval(j*.19,.68,0,.193,.162,.52,0xd18a44);
    for(let i=-1;i<2;i++)k.rod([j*.19-.05,.759,.093*i],[j*.19+.05,.759,.093*i+.042],.013,linen);
   }else for(let j=-1;j<2;j++)grapes(k,j*.159,.838,j*.112,.86);
   break;
  case 'rColumn':case 'rPillar':{
   const tall=id==='rColumn',h=tall?2.48:.893;
   k.box([0,.072,0],.713,.144,.713,vein);
   k.post([0,.128,0],.115,.338,col,16,.255);
   k.post([0,.236,0],h-.233,.238,marble,12,.206);
   for(let i=0;i<12;i++){
    const a=i*turn/12;
    k.rod([.235*s(a),.235,.235*c(a)],[.204*s(a),h,.204*c(a)],.027,cream,.021,5);
   }
   k.post([0,h-.071,0],.156,.22,col,12,.338);
   k.box([0,h+.119,0],.675,.075,.675,marble);
   if(tall)for(const a of pm)for(const b of pm)scroll(k,.201*a,h,.279*b,.139,a);
   else for(let j=0;j<10;j++)k.blade([0,h+.15,0],turn*j/10,.328,.085,.425+.094*s(j),green,.151);
   break;
  }
  case 'rFountain':
   k.loft([0,0,0],[[0,.841],[.078,.874],[.212,.852],[.29,.896]],20,marble);
   k.ring(0,.242,0,.863,.863,.018,col,20);k.post([0,.288,0],.009,.798,pool,24);
   k.post([0,.295,0],.693,.133,vein,14,.118);
   k.post([0,.891,0],.18,.16,marble,18,.396);
   k.post([0,1.074,0],.009,.369,pool,20);
   for(let i=0;i<6;i++){
    const a=i*turn/6,p=(r,y)=>[r*s(a),y,r*c(a)];
    k.path([p(.224,1.07),p(.38,1.077),p(.476,.984),p(.589,.762),p(.689,.304)],.02,0x93d8dd,5);
    k.ring(...p(.689,.305),.064,.059,.009,cream,8);
   }
   k.oval(0,1.163,0,.19,.259,.19,gold);
   break;
  case 'rBasin':
   k.loft([0,0,0],[[0,.854,.631],[.206,.87,.641],[.281,.892,.66]],18,col);
   k.loft([0,.28,0],[[0,.783,.55],[.012,.783,.55]],18,teal);
   for(let j=0;j<5;j++){
    const x=.449*s(j*3),z=.354*c(j*3);
    k.post([x,.299,z],.012,.141,green,8);
    for(let i=0;i<5;i++)k.blade([x,.313,z],turn*i/5,.128,.045,.086,j%2?linen:0xf78697,.037);
   }
   break;
  case 'rBust':
   base(k,0,0,.704,.303,col);
   k.loft([0,.699,0],[[0,.151],[.233,.326,.168],[.301,.269,.168],[.392,.103]],10,marble);
   k.oval(0,1.204,0,.362,.436,.342,marble,12,8);
   k.oval(0,1.186,.127,.158,.09,.135,vein);
   k.oval(0,1.344,-.059,.389,.297,.341,vein);
   for(const a of pm){k.oval(a*.068,1.238,.146,.039,.037,.021,bronze);k.oval(a*.182,1.239,-.019,.098,.132,.068,vein);}
   for(let i=-4;i<=4;i++)k.oval(i*.038,1.39-.006*i*i,.131,.044,.127,.063,gold,7,5,.3*i);
   break;
  case 'rLaurel':
   k.box([0,.057,0],.697,.114,.438,col);k.post([0,.104,0],.191,.029,gold,8);
   for(const side of pm)for(let j=0;j<11;j++){
    const a=2.743*j/10,x=side*.273*s(a),y=.551-.267*c(a);
    k.oval(x,y,0,.124,.055,.05,j%2?gold:vein,7,5,side*(a+.522));
    if(j<10)k.rod([x,y,0],[side*.273*s(a+.274),.551-.267*c(a+.274),0],.012,bronze);
   }break;
  case 'rPanel':
   for(const a of pm)k.box([.652*a,.069,0],.091,.139,.515,wood);
   k.box([0,.848,0],1.643,1.496,.152,bronze);
   k.box([0,.849,.084],1.524,1.365,.04,linen);
   k.box([0,.855,.112],1.427,1.264,.022,hue(0x58acab));
   k.oval(.414,1.192,.127,.287,.287,.019,0xffb550,18,8);
   k.quad([-.695,.485,.14],[-.253,1.118,.14],[.03,1.114,.14],[.625,.485,.14],night);
   k.box([0,.39,.148],1.409,.304,.017,sea);
   for(let i=-3;i<=3;i++)k.box([i*.156,.389+.047*c(i),.166],.094,.019,.009,cream);
   break;
  case 'rHarp':
   k.soft([0,.139,0],.782,.281,.331,col,.51);
   for(const a of pm)k.path([[a*.243,.168,0],[a*.376,.361,0],[a*.291,.74,0],[a*.355,1.135,0]],.052,bronze);
   k.rod([-.394,.962,0],[.394,.962,0],.037,gold);
   for(let i=-3;i<=3;i++)k.rod([i*.068,.239,0],[i*.075,.96,0],.008,linen,.008,4);
   break;
  case 'rSail':
   k.box([0,.048,0],1.168,.097,.482,bronze);
   k.loft([0,.081,0],[[0,.426,.089],[.154,.58,.161],[.245,.649,.178]],12,wood);
   k.post([0,.304,0],.722,.022,bronze);
   k.rod([-.478,.961,0],[.485,.961,0],.019,gold);
   for(let i=0;i<7;i++){
    const x=(i-3)*.122;
    k.quad([x-.061,.453,.093],[x+.061,.453,.093],[x+.061,.953,.017],[x-.061,.953,.017],i%2?cream:col);
    for(const side of pm)k.rod([x,.239,.116*side],[x+.081,.138,.311*side],.012,oak);
   }break;
  case 'rRose':case 'rCypress':case 'rOlive':{
   const tree=id==='rOlive',fir=id==='rCypress',radius=tree?.317:.274;
   k.loft([0,0,0],[[0,radius*.691],[.437,radius],[.496,radius*1.1]],12,hue(clay));
   k.ring(0,.444,0,radius,radius,.017,gold,12);
   k.post([0,.497,0],.012,radius,dark,10);
   if(tree){
    k.path([[0,.49,0],[-.073,.906,0],[.094,1.26,.006]],.063,wood);
    for(let j=0;j<7;j++){
     const a=turn*j/7,x=.377*s(a),y=1.316+.24*c(2*a),z=.358*c(a);
     k.rod([0,.951,0],[x,y,z],.043,wood,.017);
     k.oval(x,y,z,.534,.474,.509,j%2?0x829c55:0x637b42,9,5);
     for(let i=0;i<6;i++)k.blade([x,y,z],i*turn/6,.27,.078,.179+.117*s(i),leaf,.098);
    }
   }else if(fir){
    k.post([0,.489,0],.314,.059,wood);
    k.loft([0,.647,0],[[0,.211],[.123,.321],[.525,.367],[1.095,.291],[1.502,.197],[1.861,.021]],12,leaf);
    for(let i=0;i<15;i++)k.blade([0,.789+i*.063,0],i*2.39,.386-i*.006,.124,.536,i%2?green:leaf,.108);
   }else{flowers(k,0,.496,0,1,red);flowers(k,.097,.507,.032,.777,linen);}
   break;
  }
  case 'rVine':
   for(const a of pm){k.box([a*.721,.127,0],.256,.254,.661,col);k.post([a*.721,.157,0],1.87,.052,oak,8);}
   for(let i=0;i<5;i++)k.box([0,.434+i*.353,0],1.586,.043,.063,wood);
   for(let j=0;j<10;j++){
    const x=-.721+.153*j,y=1.723+.088*c(j);
    k.blade([x,y,.02],j,.176,.088,.192,j%2?green:leaf,.087);
    if(j%2)grapes(k,x-.087,y-.014,.113,.875);
   }
   break;
  default:throw Error('Unknown Roman furnishing: '+id);
 }
}
