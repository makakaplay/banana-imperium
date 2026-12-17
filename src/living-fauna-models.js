/** A single indexed mesh per species/LOD. Joint tags, pose + colour variations
 * are instance attributes; the number of faces does not grow with animation. */
import * as T from 'three';
import {Portrait,SKIN} from './npc-sculpt.js';
import {animal} from './npc-fauna.js';
const {sin,cos,PI}=Math,turn=PI*2,sides=[-1,1];
const ink=0x251d25,cream=0xffefc6,rose=0xffb79d,honey=0xf5b238,leaf=0x369355;
function eyes(s,x,y,z,r){
 for(const i of sides){
  s.oval(i*x,y,z,r,r*1.17,r,ink,6);
  if(s.near)s.oval(i*x-r*.3,y+r*.48,z+r*.72,r*.31,r*.31,r*.32,0xffffef,5);
 }
}
function macaque(s){
 const n=s.near?11:7,fur=0xa36538,dark=0x603824;
 s.oval(0,.37,-.04,.22,.295,.185,fur,n);
 s.oval(0,.38,.089,.147,.219,.087,0xe9b479,n);
 s.use(SKIN,5);
 s.oval(0,.724,.025,.25,.248,.225,fur,n);
 for(const i of sides){
  s.oval(i*.232,.695,.051,.096,.105,.052,dark,7);
  s.oval(i*.239,.695,.087,.063,.071,.034,rose,7);
  s.oval(i*.086,.717,.184,.129,.143,.081,0xf1ba86,n);
  if(s.near)s.line([[.041*i,.783,.267],[.085*i,.806,.263],[.133*i,.788,.254,.005]],.014,dark,5);
 }
 eyes(s,.088,.715,.257,.033);
 s.oval(0,.635,.224,.128,.081,.069,rose,n);
 for(const i of sides)s.oval(.021*i,.662,.288,.011,.007,.008,dark,5);
 s.line([[-.046,.619,.281],[0,.605,.29],[.047,.62,.281]],.005,dark,4);
 for(let j=0;j<3;j++)s.line([[(j-1)*.056,.914,.057],[(j-1)*.051,.985,.028,.032],[j*.049,.999,-.026,.001]],.052,fur,5);
 for(const i of sides){
  s.use(SKIN,i*8);
  s.line([[i*.145,.501,.031,.083],[i*.236,.344,.048,.068],[i*.226,.223,.181,.045]],.064,fur,7);
  s.oval(i*.222,.208,.185,.054,.074,.069,0xc88353,7);
  if(s.near)for(let f=0;f<3;f++)s.line([[i*.212+f*.018,.209,.198],[i*.212+f*.018,.164,.244,.009]],.015,rose,4);
  s.use(SKIN,i*7);
  s.oval(i*.149,.183,.017,.106,.145,.111,0x874c2a,8);
  s.oval(i*.139,.058,.099,.085,.057,.136,dark,7);
 }
 s.use(SKIN,4);
 s.line([[0,.219,-.153,.047],[.062,.137,-.308,.042],[.202,.124,-.419,.036],[.296,.196,-.463,.029],[.295,.289,-.465,.024],[.221,.321,-.396,.013]],.034,dark,6);
 s.use(SKIN,12);
 s.line([[-.174,.268,.209,.009],[-.123,.207,.245,.031],[.007,.17,.265,.049],[.131,.219,.236,.037],[.18,.268,.182,.008]],.038,honey,6);
}
function mammal(s,k){
 const deer=k==='deer',tapir=k==='tapir',sloth=k==='sloth',n=s.near?10:6;
 const coat=deer?0xb46a32:tapir?0x393844:sloth?0x817168:0xb37749;
 const height=deer?.84:sloth?.31:.50,chin=deer?1.18:sloth?.45:.639;
 s.oval(0,height,-.03,.31,.334,.493,coat,n);
 if(tapir)s.oval(0,height+.02,-.18,.333,.344,.344,0xe8e7d4,n);
 if(deer)s.line([[0,height,.207,.205],[0,chin,.387,.154]],.17,coat,n);
 for(const i of sides){
  s.use(SKIN,0); // Both spotted flanks stay on the coat during a stride.
  if(deer)for(let j=0;j<(s.near?7:3);j++)s.oval(.26*i,height+.112+(j%2)*.074,.167-j*.073,.027,.025,.023,cream,5);
  for(const a of sides){
   s.use(SKIN,(a===1?6:7)*i);
   if(sloth){
    s.line([[i*.169,.245,.18*a],[i*.301,.448,.23*a],[i*.235,.542,.23*a]],.059,coat,n);
    for(let j=0;j<3;j++)s.line([[i*.237,.553,.2*a+j*.032],[i*.142,.56,.23*a+j*.031,.014],[i*.121,.5,.24*a+j*.03,.005]],.019,cream,5);
   }else{
    s.line([[i*.15,height,.265*a,.123],[i*.181,height*.48,.278*a-.064,.067],[i*.176,.065,.273*a,.052]],.077,coat,n);
    s.oval(i*.176,.057,.273*a+.023,.064,.056,.099,ink,6);
   }
  }
 }
 s.use(SKIN,5);
 s.oval(0,chin,.398,.231,.213,.231,sloth?cream:coat,n);
 if(!sloth)s.oval(0,chin-.054,.583,deer?.141:.192,deer?.115:.138,.166,deer?0xe8b480:tapir?coat:0x805137,n);
 if(deer){
  s.oval(0,chin-.02,.735,.077,.041,.039,0x44332f,6);
  s.use(SKIN,3);
  s.line([[0,.902,-.396,.061],[0,.987,-.52,.071],[0,1.094,-.543,.005]],.041,cream,6);
  s.use(SKIN,5);
 }
 if(tapir&&s.near)for(const d of sides)s.oval(.031*d,chin-.229,.821,.016,.018,.012,ink,5);
 if(tapir)s.line([[0,chin-.034,.612,.134],[0,chin-.119,.746,.079],[0,chin-.24,.765,.068]],.091,coat,8);
 for(const i of sides){
  if(sloth)s.oval(.106*i,chin+.023,.572,.119,.065,.051,0x694736,8);
  else{
   s.line([[.13*i,chin+.109,.337,.071],[.206*i,chin+.218,.315,.065],[.229*i,chin+(deer?.33:.257),.292,.009]],.056,coat,7);
   s.oval(i*.196,chin+.217,.348,.036,.051,.026,rose,6);
  }
  if(deer)s.line([[i*.081,chin+.163,.391],[i*.131,chin+.417,.298],[i*.186,chin+.543,.216,.005]],.025,0xe0b68a,6);
  if(deer&&s.near)s.line([[i*.122,chin+.382,.315],[i*.202,chin+.438,.38,.006]],.019,0xe0b68a,5);
  if(!sloth&&!tapir)s.oval((deer?.04:.058)*i,chin-.022,deer?.764:.739,.018,.014,.017,ink,5);
 }
 eyes(s,sloth?.089:.159,chin+.041,sloth?.623:.561,.028);
 if(sloth)s.oval(0,chin-.022,.633,.041,.027,.023,ink,7);
}
function reptile(s,k){
 const turtle=k==='turtle'||k==='seaTurtle',frog=k==='frog',big=k==='iguana',swim=k==='seaTurtle',n=s.near?9:6;
 const back=turtle?0x796f38:frog?0x58ab35:big?0x3d935c:0x94a44a;
 const width=turtle?.283:frog?.112:.128,depth=frog?.158:.371;
 s.oval(0,turtle?.196:.147,0,width,turtle?.183:.118,depth,back,n);
 s.oval(0,turtle?.122:.134,depth,width*.71,.102,.136,0x9ca74e,n);
 eyes(s,width*.47,.193,depth+.079,frog?.03:.023);
 s.line([[-.061,.12,depth+.121],[0,.113,depth+.137],[.061,.12,depth+.121]],.005,ink,4);
 for(const i of sides)for(const a of sides){
  s.use(SKIN,(swim?(a>0?14:15):(a>0?6:7))*i);
  if(swim)s.line([[i*.169,.136,a*.223,.065,.113],[i*.382,.11,a*.224,.041,.107],[i*(a>0?.597:.485),.074,a*.221-.174,.006,.02]],.088,0x588762,7);
  else s.line([[i*width*.61,.149,a*depth*.44],[i*(width+.077),.084,a*depth*.48-.061],[i*(width+.051),.029,a*depth*.68+.018,.025]],.048,back,6);
 }
 s.use(SKIN,0);
 if(turtle){
  s.oval(0,.13,.005,.311,.074,.399,0xc6a45f,n);
  for(let i=0;i<7;i++){
   const a=turn*i/6;
   s.oval(i?sin(a)*.162:0,i?.299:.363,i?cos(a)*.207:0,.085,.048,.113,i%2?0x4e582a:0x697637,6);
  }
 }else if(!frog){
  if(big)for(let j=0;j<7;j++){
   const z=.324-.106*j;
   s.face([0,.209,z],[0,.393-j*.01,z-.094],[0,.209,z-.123],0xc7df70);
  }
  s.use(SKIN,4);
  for(let i=0;i<6;i++)s.line([[.094*sin(i*.66),.116-i*.009,-.239-i*.113],[.094*sin((i+1)*.66),.107-i*.009,-.352-i*.113,.078-i*.015]],.096-i*.015,i%2?back:0x304c35,6);
 }
}
function crab(s){
 const shell=0xde4a28;
 s.oval(0,.104,0,.195,.09,.133,shell,9);eyes(s,.091,.18,.11,.029);
 for(const i of sides){
  for(let j=0;j<4;j++){
   s.use(SKIN, i*(6+j%2));
   s.line([[.108*i,.085,.068-.045*j],[.24*i,.135,.119-.093*j],[.353*i,.004,.141-.115*j,.003]],.021,0xdb733c,5);
  }
  s.use(SKIN,8*i);
  s.line([[.095*i,.091,.067],[.208*i,.167,.17],[.222*i,.216,.253]],.037,shell,5);
  s.oval(.219*i,.225,.261,.078,.054,.077,shell,6);
  for(const a of sides)s.line([[.209*i,.235+.025*a,.253],[.17*i,.225+.053*a,.389,.004]],.028,honey,5);
 }
}
function bird(s,k){
 const pink=k==='flamingo',dove=k==='pigeon',rare=k==='quetzal';
 const mantle=pink?0xf58d93:dove?0x74869c:rare?0x138558:0x222433;
 const belly=pink?0xffddd3:dove?0xa9bad0:rare?0xb63230:cream;
 const wing=pink?0xdf4e69:dove?0x52667d:rare?0x1aba89:0x24426a;
 const y=pink?.67:0,head=pink?1.196:.139,n=s.near?10:6;
 s.oval(0,y,-.021,.151,.152,.298,mantle,n);
 s.oval(0,y-.029,.099,.13,.126,.184,belly,n);
 for(const i of sides){
  s.line([[.063*i,y-.076,.014],[.07*i,pink?.33:-.146,-.036],[.063*i,pink?.017:-.153,.073,.014]],pink?.017:.012,0xd66d59,5);
  if(pink)s.line([[.07*i,.027,.063],[.09*i,.01,.159,.012]],.019,0xb45351,5);
 }
 if(pink)s.line([[0,.7,.13,.093],[0,.89,.23,.053],[0,1.083,.165,.044],[0,1.201,.239,.062]],.046,mantle,n);
 s.use(SKIN,5);
 s.oval(0,head,.214,.12,.128,.133,mantle,n);
 if(!dove&&!pink&&!rare)s.oval(0,head-.054,.252,.117,.095,.117,0xffd251,8);
 if(rare)for(let i=-1;i<=1;i++)s.line([[i*.042,.209,.221],[i*.061,.341,.144,.006]],.034,wing,6);
 eyes(s,.095,head+.031,.298,.019);
 const tip=dove||rare?.451:pink?.473:.626;
 s.line([[0,head,.29,.068],[0,head+.005,tip-.082,pink?.048:dove?.026:.067],[0,head-(pink?.104:.034),tip,.014]],.045,pink?ink:honey,8);
 if(!dove&&!pink&&!rare)s.line([[0,head+.004,.545,.064],[0,head-.034,.626,.015]],.05,0xca4e34,8);
 for(const i of sides){
  s.use(SKIN,3);
  s.line([[.027*i,y,-.187,.071],[.064*i,y-.02,-.397,.051],[.11*i,y-(rare?.181:.062),rare?-1.253:-.524,.007]],.035,wing,6);
  s.use(SKIN,i);
  s.patch(s.near?9:5,4,wing,(u,v)=>[i*(.087+.644*u),y+.096*sin(u*PI)-.021*v,.15-u*.24-(.372-.18*u)*v,1-v*.09,u>.73?ink:v>.62?mantle:wing]);
  for(let j=0;j<(s.near?7:3);j++){
   const u=(j+.5)/(s.near?7:3),x=.102+u*.591,z=-.153-.16*u;
   s.face([i*(x-.077),y+.045,z],[i*(x+.077),y+.053,z],[i*(x+.133*u),y-.03,z-.159],j%2?wing:ink);
  }
 }
}
function ocean(s,k){
 const whale=k==='whale',n=s.near?12:7,body=whale?0x344c60:0x508298;
 if(k==='dolphin'||whale){
  // The sleeve of the tail follows the flukes, not a rigid spindle.
  s.use(SKIN,10);
  // Continue the whale's crown with three narrowing loft stations. A
  // separate head oval left an artificial seam across its white throat.
  const profile=whale?[.031,.126,.184,.314,.402,.446,.423,.365,.298,.186,.018]:
    [.022,.088,.13,.235,.355,.38,.332,.196,.008];
  s.patch(n,profile.length-1,body,(u,v,j,i)=>{
   const a=turn*u,r=profile[i];
   const z=whale&&i>=8?[1.055,1.201,1.264][i-8]:-1.23+i*.29875;
   return [sin(a)*r*(whale?1.23:1),cos(a)*r,z,.9+.14*cos(a),cos(a)<-.434?0xc7e3df:body];
  },true);
  s.use(SKIN,0);
  if(!whale)s.oval(0,-.076,1.103,.14,.088,.294,body,n);
  s.line([[0,.177,.04,.067,.211],[0,.446,-.128,.044,.127],[0,.559,-.281,.002]],.051,body,8);
  eyes(s,whale?.503:.327,.048,.648,.034);
  for(const i of sides){
   s.use(SKIN,13*i);
   s.line([[.191*i,-.102,.282,.091,.157],[.467*i,-.206,.144,.071,.151],[(whale?.83:.671)*i,-.326,-.26,.004]],.11,body,n);
   s.use(SKIN,10);
   s.line([[0,0,-1.169,.067,.153],[i*.243,0,-1.227,.04,.172],[i*(whale?.639:.524),.051,-1.433,.003,.013]],.09,body,7);
  }
 }else if(k==='ray'){
  for(const i of sides){
   s.use(SKIN,i*2);
   s.patch(8,5,0x507987,(u,v)=>[i*.851*u,.081*sin(v*PI)*cos(u*2.2),.43-.462*u-(.973-.951*u)*v,1-v*.19,((v*30+u*32)|0)%3===1?0x93d1cd:0x3b686d]);
  }
  s.use(SKIN,4);s.line([[0,0,-.367,.041],[0,-.027,-.71,.016],[.089,0,-1.614,.002]],.019,0x24485b,6);
  s.use(SKIN,0);eyes(s,.101,.082,.258,.026);
 }else if(k==='seahorse'){
  s.line([[0,-.135,-.084,.018],[0,-.114,-.143,.021],[0,-.19,-.156,.027],[0,-.217,-.068,.034],[0,-.061,.062,.051],[0,.033,.026,.076],[0,.125,-.052,.049],[0,.206,.014,.062],[0,.187,.158,.019]],.04,honey,8);
  eyes(s,.055,.217,.022,.013);
  for(let j=0;j<5;j++)s.face([0,.194-j*.052,-.066],[0,.18-j*.051,-.131],[0,.146-j*.05,-.067],0xe88039);
 }else if(k==='angelfish'){
  s.oval(0,0,.038,.077,.232,.251,0x177db0,n);
  for(let j=0;j<3;j++)s.oval(0,0,(j-1)*.11,.083,.237-abs(j-1)*.039,.035,j===1?0xffdd42:cream,7);
  s.use(SKIN,4);
  for(const i of sides)s.line([[0,0,-.14,.046],[0,.14*i,-.34,.039,.08]],.03,honey,5);
  eyes(s,.055,.037,.216,.019);
 }else{
  const oct=k==='octopus',color=oct?0xbe5949:0xdfa1eb;
  s.oval(0,.103,0,oct?.192:.226,oct?.253:.145,oct?.19:.227,color,n);
  if(oct)eyes(s,.099,.06,.169,.034);
  for(let i=0;i<8;i++){
   const a=turn*i/8,r=oct?.49:.139;
   s.use(SKIN,11);
   const p=(u,v,w)=>[sin(a+u*.36)*r*u,v,cos(a+u*.36)*r*u,w];
   s.line([p(.19,.084,oct?.091:.022),p(.44,-.056,oct?.079:.017),p(.73,-.227,.019),p(1,oct?-.163:-.46-.11*sin(a),.004)],.031,oct?0xd77959:0xf9dced,5);
  }
 }
}
const abs=Math.abs;
function flower(s,k){
 const orchid=k==='orchid';
 for(let i=0;i<3;i++){
  const a=i*2.35,x=.18*sin(a),z=.18*cos(a),y=.54+i*.085;
  s.use(SKIN,0);
  s.line([[0,0,0],[x*.45,y*.63,z*.58],[x,y,z]],.015,leaf,5);
  s.oval(.13*sin(a+1.6),.128,.135*cos(a+1.6),.122,.053,.166,0x32854e,6);
  s.use(SKIN,9);
  for(let j=0;j<5;j++){
   const b=j*turn/5+a;
   s.oval(x+sin(b)*.073,y+.03*cos(b),z+cos(b)*.068,.072,.054,.067,orchid?j%2?0xd695f9:0x9c5ed5:j%2?0xff6a4e:0xe94342,6);
  }
  s.oval(x,y+.039,z,.048,.042,.044,honey,6);
  if(!orchid)s.line([[x,y,z],[x+.014,y+.114,z+.094,.015]],.009,0xffc526,5);
 }
}
function perch(s){
 const bark=0x705038;
 s.line([[-.91,0,.23,.123],[-.84,.39,.185,.11],[-.931,.77,.038,.094],[-.726,.956,0,.074],[.69,.998,0,.038]],.08,bark,8);
 for(const i of sides){
  s.line([[-.84,.743,.044,.071],[-1.02,1,i*.413,.044],[-1.18,1.17,.69*i,.01]],.053,bark,6);
  for(let j=0;j<6;j++){
   const a=j*turn/6,p=[-1.11,1.13,.636*i];
   s.line([p,[p[0]+sin(a)*.37,1.209,p[2]+cos(a)*.38,.118,.035],[p[0]+sin(a)*.73,1.117,p[2]+cos(a)*.71,.005]],.035,j%2?0x538733:0x49794a,5);
  }
 }
}
export function geometryFor(k,near,capacity){
 if(['parrot','gull','butterfly','shoal'].includes(k))return animal(k==='shoal'?'fish':k,near,capacity);
 const s=new Portrait(near);
 if(k==='macaque')macaque(s);
 else if(['deer','sloth','tapir','capybara'].includes(k))mammal(s,k);
 else if(['turtle','seaTurtle','frog','iguana','lizard'].includes(k))reptile(s,k);
 else if(['toucan','quetzal','pigeon','flamingo'].includes(k))bird(s,k);
 else if(k==='dragonfly'){
  s.line([[0,0,-.159,.006],[0,0,.042,.017],[0,0,.109,.013]],.011,0x29bdaa,5);
  for(const i of sides){
   s.use(SKIN,i);
   for(const a of sides)s.line([[0,0,.05*a,.022],[.146*i,.025,.072*a,.035,.009],[.208*i,.01,.092*a,.002]],.017,0x7dc5c6,6);
  }
 }else if(k==='crab')crab(s);
 else if(k==='perch')perch(s);
 else if(['orchid','hibiscus'].includes(k))flower(s,k);
 else ocean(s,k);
 const geom=s.finishGeometry();
 geom.setAttribute('npcPose',new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage));
 return geom;
}
export function faunaMaterial(){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 m.name='Сад Маринуса · единая палитра';
 m.customProgramCacheKey=()=> 'living-fauna-v2';
 m.onBeforeCompile=shader=>{
  shader.vertexShader=`
   attribute vec2 npcPart;
   attribute vec4 npcPose; // phase, stride, flight, local gesture
   mat2 lwRot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   void lwMove(inout vec3 p,inout vec3 n){
    float j=abs(npcPart.x),si=sign(npcPart.x),beat=sin(npcPose.x),stride=npcPose.y,gesture=npcPose.w;
    float flap=npcPose.z;
    if(j==1.){
     float py=gesture>3.5?.67:0.;
     p.y-=py;
     float a=si*mix(-1.24,.86*beat,flap);
     p.xy=lwRot(a)*p.xy;n.xy=lwRot(a)*n.xy;
     p.y*=mix(.24,1.,flap);p.z-=abs(p.x)*.18*(1.-flap);
     p.y+=py;
    }else if(j==2.){
     p.y+=.17*beat*abs(p.x);
    }else if(j==3.){
     p.x+=.056*beat*smoothstep(.15,.55,-p.z);
    }else if(j==4.){
     p.x+=beat*.12*smoothstep(.07,.55,-p.z);
    }else if(j==5.){
     float a=.088*beat;p.xz=lwRot(a)*p.xz;n.xz=lwRot(a)*n.xz;
    }else if(j==6.||j==7.){
     float d=si*(j==6.?1.:-1.)*stride*beat;
     p.z+=d*.084*(1.-smoothstep(.0,.44,p.y));
     p.y+=max(0.,d)*.048;
    }else if(j==8.){
     float a=gesture>1.5&&gesture<3.5&&si>0.?-1.94+.49*beat:.34*beat*stride*si;
     vec2 pivot=vec2(.5,.041); p.yz-=pivot;p.yz=lwRot(a)*p.yz;n.yz=lwRot(a)*n.yz;p.yz+=pivot;
    }else if(j==9.){
     p.xz*=mix(.42,1.,stride);p.y+=.015*beat;
    }else if(j==10.){
     float caudal=smoothstep(.26,1.43,-p.z);
     p.y+=.23*beat*caudal;
     n.yz=lwRot(.24*beat*caudal)*n.yz;
    }else if(j>=13.&&j<=15.){
     // Pectorals feather with the stroke. Fore and aft turtle flippers
     // paddle out of phase rather than borrowing a walking quadruped gait.
     float span=smoothstep(.15,.55,abs(p.x));
     float stroke=(j==13.?-.08*beat:j==14.?.142*beat:-.074*beat);
     p.y+=span*stroke;
     p.z+=span*(j==13.?.034:.081)*cos(npcPose.x);
     n.xy=lwRot(si*stroke*2.)*n.xy;
    }else if(j==11.){
     p.x+=.075*sin(npcPose.x+p.z*12.)*smoothstep(.0,.34,-p.y);
    }else if(j==12.&&gesture!=1.)p=vec3(0.);
   }
  `+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec3 lwPosition=position; lwMove(lwPosition,objectNormal);`)
   .replace('#include <begin_vertex>','vec3 transformed=lwPosition;');
 };
 return m;
}
