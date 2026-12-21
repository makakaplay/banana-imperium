import {t} from './i18n.js';
// A market, an open workshop, small ports and market gardens built like the
// existing shipyards: one merged relief per layer, no mesh per nail or bottle.
import * as T from 'three';
import {Model,prng} from './marine/kit.js';
import {CROPS,total,TOURISM} from './tycoon-catalog.js';
import {width,depth,siteFloor,face,dockSpot,machineSpot,tillSpot,shelfSpot,plotSpot} from './tycoon-fixtures.js';

const {PI,sin,cos}=Math,turn=2*PI,sides=[-1,1];
const oak=0xa36336,cedar=0x6a3926,bark=0x412d26,wood=0xb47c49,pale=0xe7bd80,ivory=0xffe6b7,
 brass=0xe7a342,copper=0xb2572b,gold=0xffcd5a,marble=0xdec8a3,rust=0x904933,
 green=0x1e644f,leaf=0x81a84b,navy=0x174747,ink=0x1b2c2d,pewter=0x7d8f8b;
const hues={banana:0xffcb37,mini:0xadcc40,red:0xd54d29,gold:0xffda49,mango:0xf28d25,strawberry:0xde4834,
 pineapple:0xf4ba37,cane:0x91c784,coffee:0x863e2a,cocoa:0x743c1f,coconut:0xab6137,watermelon:0x3d9962,
 juice:0xffb629,smoothie:0xffcf90,chips:0xf3b732,dried:0xd27126,jam:0xc93339,oil:0xe9ce63,milk:0xf2eed9,
 brew:0x644438,hot:0x923b28,salad:0xa6c046,nectar:0xe27530,cooler:0x6bb4a4,ice:0xf8a6a1,chocolate:0x68351b,
 grape:0x772c6e,olive:0x84922f,flowers:0xda4f69,wheat:0xe9a239,flax:0x6694cf,clay:0xbc5a31,cream:0xffe6bf,
 block:0xd9d3be,silver:0xc2dedf,oliveOil:0xbdc539,grapeJuice:0xa62c71,cheese:0xffc448,loaf:0xcb7733,honey:0xf2a226,
 pottery:0xc85937,cloth:0x4397ac,jewel:0x31a289,souvenir:0x2466a5,marble:0xf2ead0,furnishing:0x9b3733,hamper:0xc1873b};
const tone=k=>hues[k]??0xc37d40;
const lathe=(m,x,y,z,h,r,c,q=r,n=8)=>m.rod([x,y,z],[x,y+h,z],r,c,q,n);
const bar=(m,a,b,r,c)=>m.rod(a,b,r,c,r,5,false);
function crate(m,x,y,z,w=.87,h=.71,d=.69,trim=brass){
 m.box(x,y+h*.49,z,w-.058,h*.93,d-.062,cedar);
 for(let i=0;i<4;i++)m.box(x,y+(i+.5)*h/4,z,w,h*.221,d,i%2?oak:wood);
 for(const side of sides){
  for(const end of sides)m.box(x+side*(w*.5-.064),y+h*.51,z+end*(d*.5-.02),.088,h,.079,cedar);
  m.box(x,y+h*(.5+.43*side),z,w+.024,.049,d+.025,bark);
  m.box(x,y+h*.56,z+side*(d*.5+.013),w*.39,h*.287,.03,trim);
  m.box(x,y+h*.56,z+side*(d*.5+.035),w*.28,.033,.02,bark);
 }
}
function column(m,x,z,h,roman){
 const paint=roman?marble:oak;
 lathe(m,x,0,z,.21,.206,roman?0xb58a5d:bark,.192);
 lathe(m,x,.16,z,h-.28,.136,paint,.105,roman?10:7);
 for(const y of [.23,.37,h-.43,h-.24])lathe(m,x,y,z,.056,.152,y===.37?brass:roman?ivory:cedar);
 lathe(m,x,h-.18,z,.14,.124,paint,.228);
 m.box(x,h-.048,z,.413,.116,.398,roman?marble:wood);
}
function pennant(m,x,y,z,c){
 const l=[x-.25,y,z],r=[x+.25,y,z],u=[x+.25,y-.57,z+.015],v=[x-.25,y-.57,z+.015];
 m.quad(l,r,u,v,c);m.tri(v,u,[x,y-.85,z+.095],c);
 m.quad([x-.135,y-.24,z+.013],[x,y-.121,z+.013],[x+.135,y-.24,z+.013],[x,y-.447,z+.025],gold);
}
function lantern(m,x,y,z){
 bar(m,[x,y+.39,z],[x,y+.075,z],.017,cedar);
 lathe(m,x,y-.245,z,.28,.069,0xffcb63,.136,6);
 lathe(m,x,y+.035,z,.11,.162,copper,.035,6);
 lathe(m,x,y-.26,z,.045,.112,bark,.097,6);
 for(let a=0;a<turn;a+=turn/6)bar(m,[x+.07*sin(a),y-.23,z+.07*cos(a)],[x+.135*sin(a),y+.034,z+.135*cos(a)],.011,bark);
}
function sign(root,top,sub,color,x,y,z,w,h,angle=0){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=148;
 const g=canvas.getContext('2d');if(!g)return;
 const shade=new T.Color(color);const bright=shade.r*.2126+shade.g*.7152+shade.b*.0722>.32;
 const fg=bright?'#182f25':'#ffedc8';
 g.fillStyle='#'+shade.getHexString();g.fillRect(0,0,640,148);
 g.lineWidth=3;g.strokeStyle=fg;g.strokeRect(7,7,626,134);
 g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
 g.font='bold 49px Georgia, serif';g.fillText(t(top),320,54,578);
 g.font='bold 28px sans-serif';g.fillText(t(sub).toUpperCase(),320,107,586);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
 sign.position.set(x,y,z);sign.rotation.y=angle;sign.name='Вывеска · '+top;root.add(sign);return sign;
}
function counter(m,x,z,w,d,y,c){
 m.box(x,y*.49,z,w-.073,y*.94,d-.048,cedar);
 for(let j=0;j<8;j++)m.box(x+(j-3.5)*w/8,y*.49,z,w*.119,y*.86,d,j%2?c:wood);
 m.box(x,y,z,w+.117,.105,d+.122,pale);
 m.box(x,y*.11,z,w+.04,.133,d+.047,oak);
 for(let j=0;j<3;j++)m.box(x+(j-1)*w*.284,y*.55,z+d*.52,.112,.112,.041,brass,PI/4);
}
function shop(m,site,c){
 const [x,z]=tillSpot,[rx,rz]=shelfSpot(site?.layout);
 counter(m,x,z,1.98,.762,.888,c);
 // Curved hand-cranked till, bronze handles, rows of ivory keys, coin dish.
 m.box(x+.37,1.01,z,.57,.122,.412,navy);
 m.box(x+.37,1.139,z-.088,.536,.196,.24,green);
 m.rod([x+.112,1.23,z-.07],[x+.627,1.23,z-.07],.126,green,.126,10);
 m.box(x+.37,1.217,z+.05,.399,.083,.061,bark);
 for(let j=0;j<5;j++)lathe(m,x+.221+j*.077,1.082,z+.131,.023,.024,pale);
 lathe(m,x-.452,.952,z,.058,.087,brass,.151);
 lathe(m,x-.452,1.011,z,.009,.118,cedar);
 for(const k of sides)for(const l of sides)m.box(rx+k*.919,.841,rz+l*.315,.068,1.685,.068,cedar);
 for(let i=0;i<3;i++){
  const y=.274+.511*i;
  m.box(rx,y,rz,1.98,.066,.759,wood);
  m.box(rx,y+.053,rz+.349,1.98,.099,.056,c);
  for(let j=0;j<3;j++)m.box(rx+(j-1)*.612,y+.053,rz+.39,.244,.064,.021,ivory);
 }
 m.box(rx,1.74,rz,2.1,.123,.825,c);
 for(let i=0;i<6;i++)m.box(rx+(i-2.5)*.338,1.673,rz+.384,.333,.125,.11,i%2?c:ivory);
 if(site?.level>=2){
  // Extra rear display and delivery bins outside the central walking aisle.
  for(let i=0;i<3;i++)m.box(2.84,.579+i*.48,-2.899,1.97,.075,.424,oak);
  if(site.level>=3)for(const sign of sides)lathe(m,2.84+sign*.958,0,-2.93,2.06,.051,brass);
 }
}
function press(m,site,s,c){
 const [,z]=machineSpot;
 m.box(0,.676,z,6.11,.245,1.18,navy);
 m.box(0,.81,z,5.91,.039,.962,ink);
 for(let i=0;i<23;i++){
  const x=(i-11)*.259;
  m.rod([x,.807,z-.534],[x,.807,z+.534],.112,i%2?pewter:0x51605a,.112,7);
 }
 for(const i of [-2.81,-1.15,.84,2.81]){
  for(const side of sides)m.box(i,.294,z+side*.434,.13,.588,.156,green);
  m.box(i,.068,z,.34,.134,1.15,cedar);
 }
 for(const side of sides)m.box(0,.714,z+side*.587,6.18,.134,.093,brass);
 // A riveted juice hopper, drying oven and pressure pipe. A bakery has
 // an enclosed terracotta dome instead of the large copper fruit tank.
 if(s.id==='bakery'||s.id==='capuaWorks'){
  lathe(m,-2.15,.929,z,.45,.754,rust,.544,12);
  lathe(m,-2.15,1.379,z,.19,.544,copper,.25,12);
  m.box(-2.15,1.087,z+.637,.65,.319,.22,bark);
  m.box(-2.15,1.082,z+.754,.48,.19,.022,0xd66a25);
 }else{
  lathe(m,-2.245,.949,z,.53,.152,copper,.617,10);
  lathe(m,-2.245,1.479,z,.43,.617,copper,.604,10);
  for(const h of [1.476,1.87])lathe(m,-2.245,h,z,.064,.64,brass,.637,10);
  lathe(m,-2.245,1.907,z,.014,.58,bark,.58,10);
 }
 for(let i=0;i<(site?.level||1);i++){
  lathe(m,-2.3+i*.55,0,z-.69,2.53,.115,copper,.115);
  lathe(m,-2.3+i*.55,2.504,z-.69,.134,.16,brass,.141);
 }
 for(const side of sides)m.box(.07,.999,z+side*.531,.322,2,.128,green);
 m.box(.07,1.912,z,.732,.431,1.36,c);
 m.box(.07,1.919,z+.699,.58,.324,.049,bark);
 for(let j=0;j<4;j++)m.box(-.122+j*.124,1.916,z+.727,.054,.142,.019,j===0?0xc2ec9b:pale);
 for(const side of sides)m.box(1.59,1.296,z+side*.563,.263,.93,.107,brass);
 m.box(1.59,1.775,z,.51,.29,1.248,green);
 if(site?.equipment?.packing)m.box(2.214,1.593,z,.44,.112,1.41,brass);
 if(site?.equipment?.sorter)for(let i=0;i<4;i++)m.box(-1.06,1.099,z+(i-1.5)*.23,.71,.029,.035,brass);
}
// One camera-facing, fading plume. Only an owned, running factory pays for
// the two triangles. Keep it attached to the roof for automatic cutaway,
// streaming, and disposal with the other site meshes.
function kettleVapour(roof){
 const phase={value:0},gust={value:.21},day={value:1};
 const plume=new T.Mesh(new T.PlaneGeometry(3.2,2.52),new T.ShaderMaterial({
  uniforms:{phase,gust,day},transparent:true,depthWrite:false,
  vertexShader:`
    varying vec2 local;varying float fade;uniform float gust;
    void main(){
      vec4 view=modelViewMatrix*vec4(0.,0.,0.,1.);
      fade=1.-smoothstep(16.,24.,-view.z);
      local=uv;
      view.xy+=position.xy+vec2(0.,1.26);
      view.x+=uv.y*uv.y*gust*viewMatrix[0].x*1.1;
      gl_Position=projectionMatrix*view;
    }`,
  fragmentShader:`
    varying vec2 local;varying float fade;uniform float phase,day;
    void main(){
      float y=local.y;
      float t=phase*2.7;
      float x=(local.x-.5)+y*.105*sin(y*5.7-t)+.014*cos(y*13.8-1.42*t);
      float r=x/(.043+.23*y);
      float curl=.73+.18*cos(y*12.-t*1.9)+.09*sin(28.*y-5.*x-1.6*t);
      float opacity=exp(-r*r*1.77)*smoothstep(.0,.08,y)*(1.-smoothstep(.09,.92,y));
      gl_FragColor=vec4(vec3(.77,.796,.81)*(.18+.82*day),.48*opacity*curl*fade);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 }));
 plume.name='Пар работающего цеха';plume.visible=false;
 plume.position.set(-2.3,5.08,machineSpot[1]-.69);
 let sky;
 plume.onBeforeRender=(renderer,scene)=>{
  sky??=scene.getObjectByName('Небо • Mare incognitum')?.material?.uniforms;
  if(sky){gust.value=sky.uWeather.value.x;day.value=sky.uTime.value.z;}
 };
 roof.add(plume);
 return job=>{
  plume.visible=!!job&&job.remaining>0;
  if(plume.visible)phase.value=job.duration-job.remaining;
 };
}
function motion(s,c,mat,root,roof){
 const steam=kettleVapour(roof);
 const wheel=new Model(),piston=new Model(),carton=new Model(),[,z]=machineSpot;
 wheel.rod([0,0,-.074],[0,0,.097],.093,brass,.093,8);
 for(let j=0;j<16;j++){
  const pt=i=>[.369*cos(i*PI/8),.369*sin(i*PI/8),0];
  bar(wheel,pt(j),pt(j+1),.04,copper);if(j%2===0)bar(wheel,[0,0,0],pt(j),.024,brass);
 }
 piston.box(0,0,0,.382,.121,.717,brass);lathe(piston,0,0,0,.322,.059,pewter);
 crate(carton,0,0,0,.52,.409,.445,c);
 const w=wheel.mesh('Маховик пресса',mat),h=piston.mesh('Штамп',mat),b=carton.mesh('Упаковка',mat);
 w.position.set(-1.61,.71,z+.651);h.position.set(.07,1.54,z);b.position.set(-1.25,.941,z);
 root.add(w,h,b);
 return site=>{
  const job=site?.job;b.visible=!!job;steam(job);
  const t=job?Math.max(0,job.duration-job.remaining):0;
  w.rotation.z=-3.6*t;h.position.y=1.498+.127*cos(t*5.1);
  b.position.x=-1.349+4.03*((t*.251)%1);
 };
}
function roof(m,s,w,d,c,h){
 const striped=s.type==='shop'&&s.id!=='pompeiHotel',roman=s.region==='rome';
 const strips=striped?15:11;
 for(const side of sides)for(let j=0;j<strips;j++){
  const a=(j/strips-.5)*(2*w+.53),b=a+(2*w+.53)/strips;
  const pigment=striped?(j%2?ivory:c):roman?j%2?0xa8492b:0xbd5937:j%2?wood:0xc39355;
  const pt=(x,k)=>[x,h+.928-.954*k-.158*sin(PI*k)+(striped?.031*sin(k*2):0),side*k*(d+.378)];
  for(let k=0;k<4;k++){
   const p=k/4,q=(k+1)/4;
   if(side>0)m.quad(pt(a,p),pt(a,q),pt(b,q),pt(b,p),pigment);
   else m.quad(pt(a,q),pt(a,p),pt(b,p),pt(b,q),pigment);
   bar(m,pt(a,p),pt(a,q),striped?.013:.043,striped?ivory:roman?rust:pale);
  }
  if(striped){
   for(let k=0;k<4;k++){
    const u=a+(b-a)*k/4,v=a+(b-a)*(k+1)/4;
    const edge=(x,t)=>[x,h-.15-.129*sin(PI*t),side*(d+.38)];
    m.quad(pt(u,1),pt(v,1),edge(v,(k+1)/4),edge(u,k/4),pigment);
   }
  }
 }
 m.box(0,h+.871,0,w*2+.824,.171,.194,roman?rust:cedar);
 for(const side of sides){
  bar(m,[side*(w+.252),h+.905,0],[side*(w+.252),h-.048,d+.37],.081,cedar);
  bar(m,[side*(w+.252),h+.905,0],[side*(w+.252),h-.048,-d-.37],.081,cedar);
 }
}
function yard(m,s,site,c){
 const w=width(s),d=depth(s);
 for(const side of sides){
  for(let i=0;i<5;i++){
   const z=(i-2)*1.489;
   lathe(m,side*(w-.094),0,z,1.037,.091,wood,.066,6);
  }
  for(const y of [.344,.78])m.box(side*(w-.094),y,0,.087,.119,d*2,oak);
  m.box(0,.565+side*.227,-d+.083,w*2,.128,.09,oak);
  column(m,side*1.728,d-.011,2.74,false);
 }
 m.box(0,2.735,d-.011,3.98,.201,.27,cedar);
 for(let i=0;i<6;i++){
  const [x,z]=plotSpot(i),ready=i<(site?.level||0)*2;
  m.box(x,.044,z,2.547,.079,1.227,ready?0x66371c:0x976e42);
  for(const side of sides)m.box(x,.089,z+.581*side,2.551,.108,.073,ready?wood:oak);
  for(let a=-2;a<3;a++)m.box(x+a*.471,.083,z,.274,.062,1.081,ready?0x885230:0x866444);
 }
 if(site?.equipment?.irrigation){
  for(const sign of sides){
   const x=sign*3.481;
   m.rod([x,.179,-2.842],[x,.179,2.366],.044,pewter);
   for(const z of [-1.6,0,1.6]){
    lathe(m,x,.179,z,.388,.031,copper);
    bar(m,[x,.567,z],[x-.329*sign,.567,z],.042,brass);
   }
  }
 }
 if(site?.equipment?.tractor){
  m.box(2.19,.359,-2.72,1.679,.429,.868,c);
  m.box(2.553,.642,-2.72,.776,.181,.819,navy);
  lathe(m,2.6,.697,-2.793,.364,.051,pewter);
  m.box(1.715,.763,-2.748,.174,.525,.444,cedar);
  for(const a of sides)for(const b of sides)m.rod([2.19+a*.501,.25,-2.72+b*.405],[2.19+a*.501,.25,-2.72+b*.605],.24,ink,.24,11);
 }
}
function stores(m,s,c){
 if(s.type==='port'){
  // Winch and suspended unloading rig, outside the pier's through-lane.
  for(const x of [-1.97,1.97])lathe(m,x,0,-1.344,2.51,.107,oak);
  m.box(0,2.522,-1.344,4.351,.18,.164,cedar);
  m.rod([.81,2.46,-1.344],[1.183,2.46,-1.344],.218,brass,.218,10);
  m.rope([1,2.48,-1.113],[1,.836,-1.113],.024,cedar);
  lathe(m,1,.792,-1.113,.13,.13,pewter);
 }else for(const side of sides){
  for(let j=0;j<3;j++)m.box(side*2.75,.181+j*.869,-1.18,1.68,.083,2.83,oak);
  for(const a of sides)for(const b of sides)m.box(side*2.75+a*.753,1.34,-1.18+b*1.31,.102,2.67,.106,green);
  m.box(side*2.75,2.684,-1.18,1.68,.084,2.83,c);
 }
}

// Region-specific silhouettes are baked into the existing walls and cutaway
// meshes. No additional lights, draw calls or textures per enterprise.
function cityDetail(m,cap,s,w,d,h,c){
 if(s.id==='pompeiHotel'){
  // Guest balcony on the cutaway, bell and key cabinet at reception.
  cap.box(0,h+.053,0,w*2+.23,.16,d*2+.28,ivory);
  cap.box(0,h+1.288,0,w*2-.218,2.4,d*2-.35,0xe69d62);
  for(const end of sides){
   const z=end*(d-.11);
   cap.box(0,h+2.318,z,w*2,.183,.16,ivory);
   for(const x of [-2.56,0,2.56]){
    cap.box(x,h+1.14,z,1.08,1.81,.131,ink);
    cap.box(x,h+1.075,z+end*.08,.765,1.51,.06,0xffcb70);
    cap.box(x,h+1.055,z+end*.129,.075,1.491,.05,oak);
    cap.box(x,h+1.357,z+end*.132,.794,.084,.05,oak);
    cap.box(x,h+2.071,z+end*.042,1.39,.157,.21,ivory);
    for(const a of sides){
     cap.box(x+.74*a,h+1.13,z,.369,1.75,.194,0x296458);
     for(const y of [.53,1.724])cap.box(x+.74*a,h+y,z+end*.098,.403,.068,.096,green);
    }
    const l=z+end*.67;
    cap.box(x,h+.16,z+end*.399,2.134,.164,.836,marble);
    for(let i=-3;i<=3;i++)cap.box(x+i*.315,h+.616,l,.055,.793,.055,navy);
    cap.box(x,h+1.015,l,2.122,.096,.081,brass);
    cap.box(x,h+.389,l+end*.138,1.22,.31,.294,rust);
    for(let i=-2;i<=2;i++){
     cap.box(x+i*.236,h+.599,l+end*.162,.24,.207,.211,i%2?green:leaf,i*.07);
     cap.box(x+i*.228,h+.732+.068*sin(i*3),l+end*.184,.134,.145,.132,i%2?0xe24255:ivory,i*.34);
    }
   }
  }
  m.box(0,1.652,-d+.215,1.25,1.21,.112,cedar);
  for(const x of [-.39,0,.39])for(const y of [1.32,1.66,2.011]){
   lathe(m,x,y-.156,-d+.334,.195,.022,brass,.022,5);
   m.box(x,y+.051,-d+.331,.115,.106,.064,gold);
  }
  const [x,z]=tillSpot;lathe(m,x-.8,.945,z,.094,.111,brass,.061);lathe(m,x-.8,1.039,z,.06,.025,gold);
 }else if(s.id==='ostiaShop'){
  // Striped shade at the front and a brass compass rose behind the aisle.
  for(const end of sides){
   for(let j=0;j<5;j++){
    const x=end*(2.08+j*.45),col=j%2?0x20728a:ivory;
    cap.quad([x-.224,h,d],[x-.224,h-.333,d+.84],[x+.224,h-.333,d+.84],[x+.224,h,d],col);
    cap.tri([x-.224,h-.333,d+.84],[x,h-.539,d+.856],[x+.224,h-.333,d+.84],col);
   }
  }
  const z=-d+.23;
  for(let i=0;i<16;i++){
   const pt=(j,r)=>[sin(PI*j/8)*r,1.644+cos(PI*j/8)*r,z];
   bar(m,pt(i,.799),pt(i+1,.799),.031,brass);
   m.tri([0,1.644,z],pt(i,!(i%4)?.771:i%2?.241:.558),pt(i+1,!((i+1)%4)?.771:i%2?.558:.241),i%2?navy:brass);
  }
 }else if(s.id==='capuaWorks'){
  for(const end of sides){
   m.box(end*2.7,1.959,-d+.31,1.95,.094,.362,oak);
   for(let j=-1;j<=1;j++)fruit(m,end*2.7+j*.49,2.015,-d+.323,'pottery',.194);
  }
  for(const x of [-3.65,3.65])pennant(m,x,h-.14,d-.014,0xbc4e32);
 }else if(s.id==='capuaFarm'){
  for(const x of [-3.773,0,3.773])lathe(m,x,0,-d+.116,2.12,.071,cedar,.076,6);
  m.box(0,1.964,-d+.116,7.99,.148,.154,oak);
  for(let j=-7;j<=7;j++){
   const x=j*.515;
   m.box(x,2.055+.064*cos(j*2.8),-d+.188,.546,.269,.382,j%2?leaf:green,j*.4);
   if(j%2)fruit(m,x,1.569,-d+.292,'grape',.176);
  }
 }else if(s.id==='ostiaPort'){
  // Signal mast projects above the tiled pier; the through lane stays free.
  lathe(cap,0,h+.831,0,1.739,.066,oak,.037,7);
  for(const end of sides){
   const x=end*1.854;
   bar(cap,[x,h+.91,0],[0,h+2.303,0],.021,cedar);
   pennant(cap,x*.344,h+1.801,0,end<0?navy:rust);
   pennant(cap,x*.692,h+1.328,0,end<0?rust:navy);
  }
 }
}

export function atelier(s,site,org,mat){
 const root=new T.Group(),m=new Model(2100),cap=new Model(),y=siteFloor(s),w=width(s),d=depth(s),
  farm=s.type==='farm',port=s.type==='port',roman=s.region==='rome',h=port?2.89:s.type==='factory'?3.73:3.376;
 const c=site&&/^#[a-f0-9]{6}$/i.test(org.color)?parseInt(org.color.slice(1),16):s.id==='ostiaShop'?0x26718a:s.id==='capuaFarm'?0x53335a:roman?0x8e3b2c:green;
 root.name='Предприятие · '+s.name;root.position.set(s.x,y,s.z);root.rotation.y=face(s)<0?PI:0;
 const r=prng(614+Math.abs(s.x));
 m.box(0,-.489,0,w*2,.888,d*2,roman?0xb19572:cedar);
 if(!port)for(let i=1;i<=3;i++){
  m.box(0,-.21*i-.189,d+.36*i-.18,3.18,.373,.36,roman?marble:wood);
  m.box(0,-.21*i-.025,d+.36*i-.046,3.21,.065,.114,roman?ivory:pale);
 }
 for(let j=0;j<16;j++)m.box((j-7.5)*w/8,-.044,0,w/8-.017,.088,d*2,
   farm?j%2?0xb5905a:0xb88650:roman?j%2?marble:0xd1b793:j%2?wood:0xaf7245);
 if(!farm){
  for(const side of sides){
   for(const end of sides)column(m,(w-.255)*side,(d-.178)*end,h,roman);
   m.box(0,h-.096,side*(d-.178),w*2+.082,.186,.266,cedar);
   if(!port){
    m.box(side*(w-.08),.415,0,.161,.83,d*2,roman?marble:cedar);
    for(const z of [-1.44,.107,1.68])column(m,side*(w-.097),z,h,roman);
    for(let i=0;i<5;i++)m.box(side*(w-.068),.086+i*.147,0,.181,.092,d*2,i===4?c:roman?0xcba16f:wood);
    m.box(side*(w-.091),h-.167,0,.211,.292,d*2,cedar);
    pennant(m,side*(w-.655),h-.15,d-.017,c);
   }
   lantern(m,side*(w-.68),h-.424,d-.232);
  }
  for(let j=0;j<12;j++)m.box((j-5.5)*w/6,1.357,-d+.086,w/6-.017,2.714,.146,roman?j%2?marble:0xe7c99e:j%2?wood:oak);
  for(const h of [.236,1.068,2.51])m.box(0,h,-d+.164,2*w,.146,.066,h===1.068?c:cedar);
  roof(cap,s,w,d,c,h+(s.id==='pompeiHotel'?2.43:0));
 }else yard(m,s,site,c);
 if(s.type==='shop')shop(m,site,c);
 if(s.city)cityDetail(m,cap,s,w,d,h,c);
 if(s.type==='factory'){
  press(m,site,s,c);
  if(site){
   const z=machineSpot[1]-.69;
   lathe(cap,-2.3,2.62,z,2.39,.141,copper,.15,9);
   lathe(cap,-2.3,4.87,z,.21,.174,brass,.201,9);
   lathe(cap,-2.3,5.08,z,.004,.161,ink,.161,9);
  }
 }
 if(port||s.type==='warehouse')stores(m,s,c);
 const [tx,tz]=dockSpot(s);
 crate(m,tx,0,tz,port?.96:1.174,.8,.737,c);
 // A low brass-bound ledger stand is also the management affordance.
 if(!port){
  const px=2.977,pz=d-.437;
  lathe(m,px,0,pz,.98,.097,cedar,.064);
  m.box(px,.062,pz,.524,.116,.402,oak);
  m.box(px,.99,pz,.667,.107,.436,brass);
  m.box(px,1.07,pz,.522,.086,.323,navy);
  for(const side of sides)m.box(px+side*.131,1.117,pz,.234,.029,.307,ivory);
 }
 const shade=new Model();
 shade.box(0,.006,-d+.28,w*1.9,.012,.514,roman?0xbd9f78:0x905837);
 for(let j=0;j<(port?2:6);j++){
  const x=(r()-.5)*w*1.86;
  shade.box(x,.013,-d+.244,.071+r()*.181,.004,.046,roman?0xd4b089:0x965837);
 }
 const base=m.mesh('Цех · '+s.name,mat);root.add(base);
 let roofMesh=null;
 if(cap.used){roofMesh=cap.mesh('Кровля · '+s.name,mat);root.add(roofMesh);}
 root.add(shade.mesh('Контакт · '+s.name,mat));
 const brandName=site?(org.logo||'◆')+' '+(site.name||org.name||s.name):s.name;
 const subtitle=site?(TOURISM[site.offer]?.name||s.name)+'  ·  '+(site.level===3?'III':site.level===2?'II':'I'):'Продаётся  ·  '+s.price+' д.';
 // The farm gate's crossbeam reaches 2.836 m. Mount the whole
 // face above that beam, on two short posts tied back to the gate.
 const signH=farm?3.29:h-.633,signZ=d+(farm?.185:.11),signW=port?2.544:3.72;
 const board=new Model();board.box(0,signH,signZ-.049,signW+.108,signW*.232+.104,.07,brass);
 if(farm)for(const side of sides){
  board.box(side*1.728,2.952,d-.016,.137,.512,.14,cedar);
  board.box(side*1.728,3.008,d+.065,.11,.08,.23,brass);
 }
 const boardMesh=board.mesh('Доска · '+s.id,mat);
 root.add(boardMesh);
 const fascia=sign(root,brandName,subtitle,c,0,signH,signZ,signW,signW*.232);
 const animate=s.type==='factory'&&site?motion(s,c,mat,root,roofMesh):()=>{};
 return {root,roof:roofMesh,animate,c,boardMesh,fascia};
}

function plant(m,x,z,crop,k,ripe){
 const small=['strawberry','watermelon','pineapple','flowers'].includes(crop);
 const tree=['banana','mini','gold','red','coconut','mango','olive'].includes(crop);
 const h=(small?.429:tree?1.42:.896)*(.184+.816*k),y=.11;
 if(crop==='flax'||crop==='wheat'){
  for(let i=-2;i<=2;i++){
   const px=x+i*.075,pz=z+.114*cos(i*2.4),top=y+h*(1-.055*i*i);
   bar(m,[x+i*.047,y,z],[px,top,pz],.017,ripe?gold:leaf);
   if(ripe)lathe(m,px,top-.136,pz,.193,.054,tone(crop),.016,5);
  }
  return;
 }
 lathe(m,x,y,z,h,.029+h*.013,tree?0x977448:green,.027,6);
 for(let j=0;j<6;j++){
  const a=turn*j/6,l=h*(tree?.489:.514),t=h*(.74+.11*(j%3)),start=[x,y+t,z],
   pt=(u,v)=>[x+l*(sin(a)*u+cos(a)*v),y+t+l*(.44*sin(PI*u)-.122*u),z+l*(cos(a)*u-sin(a)*v)],
   c=j%2?green:leaf;
  m.tri(start,pt(.47,-.18),pt(.47,.1),c);m.tri(pt(.47,-.18),pt(1,0),pt(.47,.1),j%2?0x32804b:0x91bf53);
 }
 if(ripe)for(let j=0;j<4;j++){
  const a=j*PI*.5,d=small?.14:.109,px=x+sin(a)*d,pz=z+cos(a)*d;
  fruit(m,px,y+.522*h+(j%2)*.08,pz,crop,small?.071:.104);
 }
}
function fruit(m,x,y,z,id,l){
 const col=tone(id);
 if(['banana','mini','red','gold'].includes(id)){
  m.rod([x-l,y+l*.78,z],[x,y+l*.09,z],l*.234,col,l*.577,6);
  m.rod([x,y+l*.09,z],[x+l,y+l*.88,z],l*.577,col,l*.185,6);
 }else if(id==='grape'||id==='flowers'){
  for(let i=0;i<4;i++){
   const px=x+.528*l*sin(i*turn/3),pz=z+.382*l*cos(i*turn/3);
   lathe(m,i===3?x:px,y+(i===3?.116:.714)*l,i===3?z:pz,l*.868,l*.352,col,l*.489,5);
  }
  lathe(m,x,y+1.307*l,z,.47*l,.172*l,green,.295*l,5);
 }else if(id==='pottery'||id==='souvenir'){
  lathe(m,x,y,z,l*.985,.513*l,col,l,8);lathe(m,x,y+l*.96,z,l*.896,l,col,l*.411,8);
  lathe(m,x,y+l*.942,z,l*.15,l*1.03,ivory,l*.981);
  lathe(m,x,y+l*1.778,z,l*.296,l*.43,brass,l*.625);
  for(const side of sides)bar(m,[x+side*.923*l,y+l*1.096,z],[x+side*.603*l,y+l*1.815,z],l*.112,col);
 }else if(id==='loaf'||id==='cheese'){
  lathe(m,x,y,z,.54*l,l,col,l*.903,8);
  lathe(m,x,y+.54*l,z,.46*l,l*.903,col,l*(id==='loaf'?.575:.882),8);
  if(id==='loaf')for(const side of sides)m.box(x+side*.289*l,y+l,z,.082*l,.081*l,.773*l,pale,.188);
 }else if(id==='block'||id==='silver'||id==='cloth'||id==='hamper'||id==='clay'||id==='furnishing'){
  m.box(x,y+.688*l,z,1.62*l,1.373*l,1.34*l,col);
  if(id==='cloth'||id==='hamper'||id==='furnishing'){
   m.box(x,y+.69*l,z,.22*l,1.432*l,1.41*l,ivory);
   m.box(x,y+.693*l,z,1.713*l,.185*l,1.462*l,brass);
  }
 }else if(id==='marble'){
  m.box(x,y+.263*l,z,1.373*l,.536*l,1.136*l,marble);
  lathe(m,x,y+.529*l,z,.774*l,.844*l,col,.35*l,7);
  lathe(m,x,y+1.251*l,z,.835*l,.429*l,col,.572*l,8);
 }else if(CROPS[id]){
  lathe(m,x,y,z,l*.827,.452*l,col,l,7);lathe(m,x,y+l*.827,z,l*.772,l,col,l*.411,7);
  lathe(m,x,y+l*1.559,z,l*.203,l*.182,leaf);
 }else{
  lathe(m,x,y,z,l*1.772,.731*l,col);
  lathe(m,x,y+l*.42,z,l*.817,l*.754,ivory);
  lathe(m,x,y+l*1.766,z,l*.366,.731*l,col,.396*l);
  lathe(m,x,y+l*2.124,z,l*.312,.416*l,brass);
 }
}

export function goodsDisplay(s,site,mat,trim){
 if(!site)return null;
 const goods=new Model(),[tx,tz]=dockSpot(s),port=s.type==='port';
 const stock=Object.keys(site.stock).filter(key=>site.stock[key]>0);
 if(stock.length){
  const n=Math.min(5,total(site.stock));
  for(let i=0;i<n;i++)fruit(goods,tx+(i%3-1)*.263,.822+Math.floor(i/3)*.125,tz+(i%2?.089:-.087),stock[i%stock.length],.118);
 }
 if(s.type==='warehouse'||port){
  const n=Math.min(port?2:12,Math.ceil(total(site.stock)/5));
  for(let j=0;j<n;j++){
   if(port)crate(goods,(j-.5)*.849,.012,-.912,.77,.599,.604,trim);
   else crate(goods,(j%2?1:-1)*2.75,.221+Math.floor(j/4)*.869,-1.18+(j%4>1?.593:-.593),1.33,.684,1.09,trim);
  }
 }
 if(s.type==='shop'){
  const [rx,rz]=shelfSpot(site.layout);
  let i=0;
  for(const [item,count] of Object.entries(site.shelf||{})){
   for(let j=0;j<count&&i<36;j++,i++){
    const tier=Math.floor(i/6)%3,dx=(i%6-2.5)*.285;
    if(i<18)fruit(goods,rx+dx,.316+tier*.511,rz+.152,item,.135);
    else fruit(goods,2.827+dx,.624+tier*.48,-2.9,item,.115);
   }
  }
  const [x,z]=tillSpot;
  // A row of green/ruby place markers on the counter shows real occupancy.
  if(site.offer)for(let k=0;k<site.level;k++){
   const occupied=k<(site.bookings?.length||0);
   lathe(goods,x-.763+k*.191,.947,z+.273,.075,.069,occupied?0xc94837:0x53be86);
  }
  lathe(goods,x+.531,1.23,z-.217,.402,.022,brass);
  lathe(goods,x+.531,1.61,z-.217,.128,.095,site.open?0x77dd86:0xd04c36,.094);
 }
 if(s.type==='farm'){
  for(let i=0;i<site.level*2;i++){
   const plot=site.plots?.[i];if(!plot?.prepared&&!plot?.crop)continue;
   const [x,z]=plotSpot(i);
   goods.box(x,.126,z,2.477,.051,1.041,plot.watered?0x472b1a:0x744429);
   const item=CROPS[plot.crop];
   if(!item)continue;
   const k=Math.min(1,plot.elapsed/item.time);
   for(const side of sides)plant(goods,x+side*.525,z,item.id,k,k>=1);
  }
 }
 if(!goods.used)return null;
 return goods.mesh('Запасы · '+s.name,mat);
}
