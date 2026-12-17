import {pi,turn,s,c,pm,wood,oak,dark,bronze,gold,linen,cream,leaf,green,litLantern} from './studio.js';
const blush=0xc6737e, cor=0xeaa08f;
function blossom(k,x,y,z,w,hue){
 for(let j=0;j<5;j++){
  const a=j*turn/5;k.soft([x+s(a)*w*.56,y+c(a)*w*.45,z],w*.68,w*.59,w*.39,j===2?cream:hue,.71,a,8,4);
 }
 k.soft([x,y,z+w*.15],w*.44,w*.39,w*.4,gold,.8,0,8,4);
}
export function togetherFurniture(id,k,g,glass,hue){
 switch(id){
 case 'tfArch': {
  for(const a of pm){k.box([a*1.14,.074,0],.49,.148,.64,dark);for(const z of [-.18,.18])k.rod([a*1.14,.14,z],[a*1.14,1.96,z],.05,wood,.04,7);}
  const arc=Array.from({length:15},(_,j)=>{const a=pi*j/14;return [1.14*c(a),1.96+.77*s(a),0];});
  for(const z of [-.18,.18])k.path(arc.map(([x,y])=>[x,y,z]),.048,wood,7);
  for(let i=0;i<arc.length;i++){
   const [x,y]=arc[i];k.rod([x,y,-.18],[x,y,.18],.023,bronze,.019,6);
   for(const a of pm){k.soft([x+a*.074,y+a*.051,.2],.171,.082,.135,i%3===0?green:leaf,.6,i*.82,7,3);}
   if(i%2!==0)blossom(k,x,y,.246,.115,i%4===0?blush:hue);
  }
  for(const a of pm){
   const path=Array.from({length:9},(_,j)=>[a*(.98+.11*j/8),2.18-j*.117,.19+.04*s(j*.7)]);
   k.path(path,.022,linen,7);
   for(let j=0;j<path.length-1;j++){
    const [x,y,z]=path[j];const [xx,yy,zz]=path[j+1];
    k.quad([x-.135,y,z],[x+.123,y,z-.03],[xx+.084,yy,zz],[xx-.076,yy,zz+.05],hue,.9,1,.87,.94);
   }
  }
  break;
 }
 case 'tfFlowers':
  k.soft([0,.17,0],.52,.34,.45,0xac7251,.45,.07,10,5);
  k.ring(0,.31,0,.26,.23,.018,gold,15);
  for(let j=0;j<11;j++){const a=j*2.39,x=s(a)*.292,z=c(a)*.2,y=.46+.142*s(j*3.1)**2;k.rod([0,.28,0],[x,y,z],.014,leaf,.008,5);
   k.soft([x*.57,y-.103,z*.65],.14,.079,.13,green,.72,a,6,3);blossom(k,x,y,z,.11,j%3===0?blush:hue);}
  break;
 case 'tfChairs':
  k.legs(.47,.45,.43,.042,dark);
  k.soft([0,.46,0],.59,.094,.55,hue,.28,0,11,5);
  for(const a of pm)k.rod([a*.225,.44,-.21],[a*.221,.94,-.264],.029,wood,.027,6);
  k.path(Array.from({length:9},(_,i)=>[-.23+i*.0575,.91+.109*s(pi*i/8),-.26]),.023,wood);
  k.soft([0,.75,-.252],.39,.38,.032,linen,.49,0,10,5);
  k.soft([0,.685,-.278],.29,.104,.04,blush,.64,.14,9,5);
  break;
 case 'tfCandles':
  for(let i=0;i<3;i++){const x=(i-1)*.164,z=(i%2-.5)*.167,y=.26+i*.11;
   k.ring(x,.047,z,.072,.077,.015,bronze);k.rod([x,.07,z],[x,y-.08,z],.048,bronze,.025,7);
   k.rod([x,y-.09,z],[x,y+.032,z],.044,linen,.039,9);
   g.soft([x,y+.077,z],.048,.095,.044,0xffde8a,.72,.03,8,5);}
  break;
 case 'tfLantern':
  for(const a of pm){k.rod([a*.49,.04,0],[a*.49,1.74,0],.047,wood,.032,7);k.box([a*.49,.075,0],.33,.15,.4,dark);}
  k.path(Array.from({length:11},(_,i)=>[-.49+i*.098,1.74-.13*s(pi*i/10),0]),.017,bronze,6);
  for(let i=0;i<3;i++)litLantern(k,g,(i-1)*.29,1.41-.069*(i%2),0,.41);
  break;
 case 'tfRunner':
  k.box([0,.02,0],1.02,.04,2.38,hue);k.box([0,.044,0],.83,.012,2.18,linen);
  for(const a of pm)for(let i=0;i<9;i++){
   const z=(i-4)*.243;k.soft([a*.404,.062,z],.075,.025,.192,i%2?blush:bronze,.57,i*.78,6,3);
  }
  for(let i=0;i<6;i++)k.soft([0,.069,(i-2.5)*.32],.16,.025,.16,bronze,.58,pi/4,6,3);
  break;
 case 'tfGifts':{
  for(const [x,z,n,color] of [[-.26,.04,.32,hue],[.12,.06,.37,blush],[.19,-.24,.27,0x679080]]){
   k.box([x,n*.50,z],n,n,n,color);k.box([x,n*.98,z],n+.034,.058,n+.034,color);
   k.box([x,n*.53,z],.045,n+.08,n+.05,linen);k.box([x,n*.53,z],n+.05,n+.08,.042,linen);
   for(const a of pm)k.path([[x,n*1.1,z],[x+a*.096,n*1.25,z-.008],[x+a*.10,n*1.12,z+.047],[x,n*1.1,z]],.014,gold);
  }
  break;
 }
 case 'tfCertificate':
  k.box([0,.155,.05],.67,.026,.188,dark);k.rod([0,.039,-.2],[0,.418,.04],.029,wood,.023,6);
  k.box([0,.4,.072],.72,.54,.055,bronze);k.box([0,.4,.107],.632,.456,.013,cream);
  for(let i=0;i<5;i++)k.box([0,.52-i*.046,.118],.45-(i%3)*.033,.008,.018,i===0?dark:0xb49874);
  k.soft([.198,.248,.12],.11,.102,.016,blush,.7,0,9,4);
  break;
 case 'tfDanceCup':
  k.soft([0,.085,0],.54,.168,.52,dark,.31,0,10,5);
  k.rod([0,.161,0],[0,.37,0],.09,bronze,.05,12);
  for(let i=0;i<6;i++)k.ring(0,.35+i*.038,0,.057+.024*i,.057+.024*i,.024,gold,14);
  for(const a of pm)k.path([[a*.102,.368,0],[a*.258,.419,0],[a*.244,.534,0],[a*.167,.556,0]],.027,bronze,8);
  k.ring(0,.549,0,.183,.183,.024,cream,16);
  break;
 case 'tfBand':
  k.legs(1.63,.88,.37,.075,dark);
  k.box([0,.364,0],1.79,.16,1.05,wood);k.box([0,.46,0],1.82,.076,1.09,oak);
  for(let i=0;i<5;i++){
   const x=(i-2)*.28;k.rod([x,.52,-.217],[x,.56,.317-i*.034],.067,i%2?gold:bronze,.054,10);
  }
  for(const a of pm){k.rod([a*.66,.485,-.32],[a*.66,.83,-.32],.044,wood,.038,7);
   k.soft([a*.66,.72,-.31],.34,.22,.33,hue,.45,0,11,5);
   k.ring(a*.66,.833,-.31,.153,.144,.012,linen,12);}
  break;
 case 'tfBoard':
 case 'tfTable':{
  k.legs(id==='tfBoard'?1.04:1.55,.65,.59,.056,dark);
  const w=id==='tfBoard'?1.31:1.77;k.soft([0,.668,0],w,.141,.87,wood,.33,0,12,5);
  k.box([0,.751,0],w*.86,.019,.75,hue);
  if(id==='tfBoard'){
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    k.box([i*.147,.768,j*.147],.136,.012,.136,(i+j)%2===0?cream:0xcfa77a);
    if((i+j)%2!==0)k.rod([i*.147,.778,j*.147],[i*.147,.802,j*.147],.048,i*j===0?bronze:blush,.042,10);
   }
  }else{
   k.rod([0,.763,0],[0,.903,0],.196,0xb98973,.185,16);
   k.rod([0,.901,0],[0,.964,0],.192,cream,.184,16);
   for(let i=0;i<6;i++){const a=i*turn/6,x=s(a)*.124,z=c(a)*.124;k.rod([x,.963,z],[x,1.04,z],.013,bronze,.009,5);g.soft([x,1.057,z],.024,.047,.024,0xffdda1,.72,0,7,4);}
  }
  break;
 }
 }
}
