// All props are lofted into a single draw per style using the same dyes as the
// existing residents. No off-site textures, per-light shadows or menu preload.
import {Portrait} from './npc-sculpt.js'
const {sin,cos,PI}=Math
const TAU=2*PI,sides=[-1,1]
const walnut=0x663425,wood=0xb8723c,linen=0xffe6b3,gold=0xf9b735,ink=0x311e26,sea=0x147881,
 green=0x3e944e,berry=0xe15343,rose=0xb7364b,lavender=0x694482,blue=0x365eb4,white=0xfff5e1
export const festivalColours={
 bananaFest:[0x187052,0xfdbc34],romanFair:[0x9a293d,0xfadd97],oceanFest:[0x12466f,0x52d6ca],
 lanternFest:[0x642e6d,0xf89963],harvestFest:[0x934325,0xd3c645],shelter:[0x296365,0xffd69a]
}
function rod(s,a,b,r,c){s.line([a,b],r,c,5)}
function slab(s,x,y,z,w,h,d,c){
 const r=w*.5,v=d*.5
 for(const sign of sides){
  s.patch(1,1,c,(i,j)=>[x+sign*r,y+(j-.5)*h,z+(i-.5)*d,.77+j*.17])
  s.patch(1,1,c,(i,j)=>[x+(i-.5)*w,y+(j-.5)*h,z+sign*v,.79+j*.21])
  s.patch(1,1,c,(i,j)=>[x+(i-.5)*w,y+h*.5*sign,z+(j-.5)*d,sign>0?1:.6])
 }
}
function leaf(s,x,y,z,a,r,c){
 s.patch(2,3,c,(u,v)=>{
  const w=(u-.5)*sin(PI*v)*r*.62
  return [x+r*sin(a)*v+w*cos(a),y+r*(.7*v-.41*v*v+.13*sin(PI*u)),z+r*cos(a)*v-w*sin(a),.78+.22*v]
 })
}
function bloom(s,x,y,z,r,c){
 for(let i=0;i<5;i++){
  const a=TAU*i/5
  s.oval(x+sin(a)*r*.66,y+.02,z+cos(a)*r*.66,r*.56,r*.4,r*.56,c,5)
 }
 s.oval(x,y+.045,z,r*.5,r*.5,r*.5,gold,5)
}
function banana(s,x,y,z,n=5){
 for(let i=0;i<n;i++){
  const a=i*TAU/n
  s.line([[x,y+.05,z,.032],[x+cos(a)*.13,y+.11,z+sin(a)*.13,.061],
    [x+cos(a)*.207,y+.25,z+sin(a)*.207,.052],[x+cos(a)*.206,y+.32,z+sin(a)*.206,.012]],
    .04,i%2?gold:0xffe04f,6)
 }
 rod(s,[x,y,z],[x,y+.26,z],.04,green)
}
function fruit(s,x,y,z,type){
 if(type==='banana')return banana(s,x,y,z)
 for(let i=0;i<7;i++){
  const a=i*TAU/6,side=i<6
  const px=x+(side?.147:0)*cos(a),pz=z+(side?.147:0)*sin(a),py=y+(side?.055:.18)
  s.oval(px,py,pz,.085,.097,.083,type==='berry'?berry:i%2?0xfd942a:0xebd458,6)
  leaf(s,px,py+.07,pz,a,.087,green)
 }
}
function basket(s,x,y,z,type){
 s.loft(x,y,z,[[0,.184,.174],[.178,.269,.255],[.211,.286,.28],[.231,.25,.246]],wood,12,.028)
 for(let j=0;j<3;j++){
  const r=.21+j*.038
  s.loft(x,y+.045+.08*j,z,[[0,r,r-.007],[.015,r,r-.007]],0x774425,12)
 }
 if(type)fruit(s,x,y+.188,z,type)
}
function lantern(s,x,y,z,c){
 s.loft(x,y,z,[[-.229,.078,.079],[-.16,.155,.156],[0,.186,.188],[.16,.155,.156],[.22,.081,.082]],c,10,.031)
 s.loft(x,y,z,[[-.256,.08,.08],[-.216,.111,.111]],walnut,8)
 s.loft(x,y,z,[[.207,.101,.101],[.252,.081,.081]],walnut,8)
 rod(s,[x,y-.25,z],[x,y-.422,z],.014,gold)
}
function garland(s,x,y,z,w,a,b,n=9){
 const sag=i=>y-.245*sin(i*PI/n),X=i=>x-w/2+w*i/n
 s.line(Array.from({length:n+1},(_,i)=>[X(i),sag(i),z]),.017,linen,4)
 for(let i=0;i<n;i++){
  s.face([X(i+.08),sag(i+.08),z],[X(i+.92),sag(i+.92),z],[X(i+.5),sag(i+.5)-.27,z+.08],i%2?a:b)
 }
}
function marquee(s,style){
 const [a,b]=festivalColours[style]
 const small=style==='shelter',w=small?1.12:1.55,h=small?2.16:2.55,d=small?.78:1
 for(const i of sides){
  for(const k of sides){
   const x=i*w,z=k*d
   s.line([[x,-.4,z,.067],[x,.13,z,.096],[x,.23,z,.07],[x,h+.07,z,.057]],.057,wood,7)
   for(let j=0;j<3;j++)s.loft(x,h-.16+j*.05,z,[[0,.079,.079],[.027,.079,.079]],j===1?a:gold,6)
  }
  rod(s,[-w,h,d*i],[w,h,d*i],.052,walnut)
  rod(s,[w*i,h,d],[w*i,h,-d],.045,wood)
 }
 for(let i=0;i<8;i++){
  const x=-w+i*w/4
  const c=i%2?a:b
  s.patch(2,6,c,(u,v)=>[x+(w*.25)*u,h+.13+(1-Math.abs(2*v-1))*(small?.39:.67)-.055*sin(PI*u),d*(2*v-1)*1.13,.8+.2*sin(PI*u)])
  for(const k of sides)s.patch(3,1,c,(u,v)=>[x+w*.25*u,h+.13-v*(.17+.092*sin(PI*u)),k*d*1.13,.91+.09*u])
 }
 rod(s,[-w,h+(small?.53:.81),0],[w,h+(small?.53:.81),0],.044,wood)
 if(small)return
 garland(s,0,h-.05,1.14,w*2,b,a)
 for(const i of sides){
  lantern(s,w*i,h-.49,d+.012,b)
  for(let n=0;n<6;n++)leaf(s,w*i,.055,d*i,n*1.096,.42,green)
  bloom(s,w*i,.27,d*i,.144,b)
 }
 if(style==='romanFair'){
  for(const i of sides){
   s.loft(w*i,0,d,[[0,.191,.19],[.24,.177,.177],[.26,.108,.107],[2.14,.097,.097],[2.19,.175,.174],[2.33,.183,.182]],linen,12,.04)
   s.patch(2,2,a,(u,v)=>[w*i+(u-.5)*.49,2.52-v*(.84+.16*sin(PI*u)),d+.21,.84+.16*sin(PI*u)])
   for(let j=0;j<7;j++){
    const t=j*TAU/7
    s.oval(w*i+.139*cos(t),1.977+.149*sin(t),d+.226,.034,.057,.015,gold,5)
   }
  }
 }else if(style==='oceanFest'){
  for(const i of sides){
   rod(s,[i*w,2.5,-d],[i*w,3.8,-d],.032,walnut)
   s.face([i*w,3.79,-d],[i*w,3.4,-d],[i*(w+.55),3.51,-d],b)
   s.line([[i*w,2.37,d*1.17],[i*w*.7,1.97,d*1.17],[0,1.95,d*1.17]],.013,gold)
  }
 }else if(style==='lanternFest'){
  for(let j=-2;j<=2;j++)lantern(s,j*.48,h-.21-.06*cos(j),-.8,j%2?0xff9a5d:0xffdf8d)
 }else{
  for(const i of sides)basket(s,i*1.11,0,d,style==='bananaFest'?'banana':'berry')
 }
}
function counter(s,mode){
 slab(s,0,.62,0,1.32,.104,.64,wood)
 for(const i of sides){
  for(const k of sides)rod(s,[.52*i,-.12,.238*k],[.52*i,.62,.238*k],.048,walnut)
  rod(s,[-.54,.21,i*.238],[.54,.21,i*.238],.038,wood)
 }
 for(let i=0;i<7;i++)s.patch(2,1,i%2?linen:mode==='banquet'?green:sea,(u,v)=>[-.65+.186*(u+i),.63-.43*v,.329+.018*sin(u*PI)])
 if(mode!=='empty'){
  basket(s,-.31,.68,0,mode==='banquet'?'banana':'fruit')
  basket(s,.31,.68,0,mode==='banquet'?'berry':'banana')
 }
}
function trophyBase(s){
 s.loft(0,0,0,[[-.18,.212,.212],[.204,.22,.22],[.268,.165,.165],[.575,.172,.172],[.61,.326,.326],[.669,.326,.326],[.67,.008,.008]],wood,10,.024)
 for(const y of [.23,.57])s.loft(0,y,0,[[0,.19,.19],[.043,.193,.193]],walnut,10)
}
function barrel(s,drum=false){
 s.loft(0,0,0,[[-.04,.267,.267],[.19,.323,.32],[.41,.335,.335],[.742,.272,.272],[.749,.004,.004]],drum?rose:wood,12,.03)
 for(const y of [.12,.64])s.loft(0,y,0,[[0,.317,.317],[.041,.316,.316]],drum?gold:ink,12)
 if(drum){
  s.loft(0,0,0,[[.74,.289,.289],[.766,.288,.288],[.768,.001,.001]],linen,12)
  for(const i of sides)rod(s,[i*.312,.612,0],[i*.075,.815,0],.017,walnut)
  for(let i=0;i<10;i++)rod(s,[.308*sin(i*.628),.14,.308*cos(i*.628)],[.312*sin((i+1)*.628),.63,.312*cos((i+1)*.628)],.011,linen)
 }
}
function lyre(s,y){
 for(const i of sides)s.line([[0,y,0,.074],[.19*i,y+.062,0,.041],[.202*i,y+.26,0,.022],[.177*i,y+.405,0,.029],[.205*i,y+.462,0,.007]],.027,gold,6)
 rod(s,[-.2,y+.369,0],[.2,y+.369,0],.026,wood)
 for(let i=-3;i<=3;i++)rod(s,[.04*i,y+.051,0],[.04*i,y+.364,0],.005,linen)
}
function cartography(s,prop){
 trophyBase(s)
 const red=prop==='seal'||prop==='mail'
 s.patch(2,2,linen,(u,v)=>[(u-.5)*.53,.81+(v-.5)*.31,(v-.5)*.23,.84+.16*sin(PI*u)])
 for(const j of sides)rod(s,[.248*j,.649,-.12],[.248*j,.971,.12],.041,wood)
 if(red)s.oval(0,.841,-.041,.065,.069,.032,rose,8)
 else for(let j=-1;j<2;j++)rod(s,[-.127,.799+j*.062,.031+j*.045],[.104,.799+j*.062,.031+j*.045],.007,ink)
}
function headpiece(s,prop){
 if(prop==='coin'||prop==='blue'||prop==='seal'){
  const c=prop==='blue'?blue:gold
  for(let i=0;i<4;i++)s.loft((i%2)*.07-.035,.667+i*.036,0,[[0,.133,.133],[.031,.134,.134],[.033,.001,.001]],c,10)
 }else if(prop==='amphora'){
  s.loft(0,.675,0,[[0,.061,.061],[.15,.122,.123],[.331,.165,.165],[.398,.128,.129],[.465,.064,.064],[.565,.065,.065],[.593,.09,.09]],0xb74e31,10)
  for(const i of sides)s.line([[i*.129,1.05,0],[i*.186,1.169,0],[i*.128,1.205,0],[i*.061,1.18,0]],.02,ink)
  s.loft(0,.94,0,[[0,.171,.171],[.062,.172,.172]],ink,10)
 }else if(prop==='key'){
  rod(s,[-.17,.732,0],[.162,.76,0],.026,gold)
  s.line(Array.from({length:11},(_,i)=>[-.17+.07*sin(TAU*i/10),.737,.07*cos(TAU*i/10)]),.02,gold)
  for(let i=0;i<2;i++)rod(s,[.157-.064*i,.75,0],[.157-.064*i,.697,.065],.02,gold)
 }else if(prop==='shell'){
  for(let i=-4;i<=4;i++)s.line([[0,.672,-.06,.026],[.26*sin(i*.27),.71+.28*cos(i*.27),.08,.054]],.034,i%2?0xed9474:linen)
 }else if(prop==='fish'){
  s.oval(0,.848,0,.235,.133,.086,sea,8)
  s.face([-.16,.85,0],[-.34,1,0],[-.34,.707,0],0xe9a455)
  for(const i of sides)s.oval(.17,.89,i*.048,.02,.02,.021,ink,5)
 }else if(prop==='pastry'){
  s.loft(0,.667,0,[[0,.215,.215],[.04,.25,.25],[.121,.25,.25],[.143,.21,.21],[.145,.001,.001]],0xd68541,14)
  for(let i=-2;i<=2;i++)rod(s,[i*.072,.818,-.148],[i*.072,.818,.148],.018,linen)
 }else if(prop==='melon'){
  s.oval(0,.859,0,.258,.212,.239,green,10)
  for(let i=-2;i<3;i++)s.line([[i*.062,.75,.173],[i*.063,.837,.228],[i*.057,.993,.174],[i*.03,1.072,.009]],.013,0x9fca48)
 }else if(prop==='feather'){
  s.line([[-.14,.67,0],[.064,.941,.044],[.21,1.22,0]],.012,ink)
  for(let i=0;i<12;i++){
   const k=i/12
   for(const a of sides)rod(s,[-.083+.273*k,.748+k*.39,0],[-.083+.273*k+a*.086,.78+k*.39,.026],.021,i<7?berry:sea)
  }
 }else if(prop==='silk'){
  for(let i=0;i<3;i++)rod(s,[-.207,.746+i*.104,0],[.207,.746+i*.104,0],.072,[lavender,rose,linen][i])
 }else if(prop==='line'){
  rod(s,[0,.675,0],[0,1.01,0],.064,walnut)
  for(let i=0;i<7;i++)s.loft(0,.701+.038*i,0,[[0,.111,.111],[.032,.111,.111]],linen,8)
 }else if(prop==='lyre')lyre(s,.69)
 else if(prop==='bell')s.loft(0,.672,0,[[0,.149,.149],[.046,.151,.151],[.14,.081,.081],[.227,.077,.077],[.274,.019,.019]],gold,10)
}
function sail(s,prop){
 const mast=prop==='mast'
 rod(s,[0,-.17,0],[0,mast?2.36:1.75,0],.041,wood)
 if(mast){
  rod(s,[-.65,2.1,0],[.65,2.1,0],.037,walnut)
  s.patch(6,5,linen,(u,v)=>[1.12*(u-.5)*(1-.24*v),.907+1.173*v,.293*sin(PI*v),.82+.14*u])
  s.line([[-.81,.058,0],[0,2.37,0],[.812,.058,0]],.014,linen)
  s.loft(0,0,0,[[0,.44,.126],[.341,.854,.275],[.474,.97,.293],[.497,.96,.29]],wood,10)
  s.loft(0,.387,0,[[0,.952,.29],[.052,.955,.29]],lavender,10)
 }else{
  s.patch(6,2,prop==='purple'?lavender:sea,(u,v)=>[.71*u,1.235+v*(.43-.13*u),.086*sin(TAU*u)*u,1-.13*sin(PI*u)])
  s.face([.14,1.323,.03],[.14,1.603,.03],[.41,1.443,-.07],linen)
 }
}
function structure(s,prop){
 if(prop==='barrel'||prop==='drum'||prop==='troupe')barrel(s,prop!=='barrel')
 else if(prop==='flag'||prop==='purple'||prop==='mast')sail(s,prop)
 else if(prop==='gate'){
  for(const d of sides)rod(s,[d*.93,-.117,0],[d*.93,2.275,0],.046,wood)
  garland(s,0,2.231,0,1.86,gold,sea,7)
 }else if(prop==='kite'){
  for(const j of sides){
   s.face([0,.6,0],[0,.057,0],[j*.379,0,0],j<0?rose:gold)
   s.face([0,-.58,0],[0,.066,0],[j*.379,0,0],j<0?sea:rose)
  }
  rod(s,[0,.6,0],[0,-.59,0],.012,walnut)
  rod(s,[-.379,0,0],[.379,0,0],.011,walnut)
  s.line([[0,-.55,0],[-.136,-.821,0],[.072,-1.153,0],[-.131,-1.45,.14]],.014,linen)
 }else if(prop==='gong'){
  for(const i of sides)rod(s,[i*.506,-.08,0],[i*.506,1.653,0],.053,wood)
  rod(s,[-.649,1.576,0],[.649,1.576,0],.065,walnut)
  rod(s,[0,.977,0],[0,1.611,0],.021,linen)
  s.oval(0,.976,0,.416,.416,.053,gold,12)
  s.oval(0,.976,0,.132,.132,.088,wood,8)
 }else if(prop==='scope'||prop==='dolphin'){
  for(const i of [-1,0,1])rod(s,[.32*sin(i*2.09),-.073,.32*cos(i*2.09)],[0,.934,0],.027,wood)
  s.line([[.118,1.006,-.286,.046],[-.124,1.114,.356,.089]],.085,gold,8)
  rod(s,[-.125,1.114,.36],[-.128,1.124,.374],.087,sea)
 }else if(prop==='stove'){
  for(const i of sides)rod(s,[.283*i,.031,.239],[.269*i,.032,-.24],.064,walnut)
  for(let i=0;i<6;i++)s.loft(.12*cos(i),0,.1*sin(i),[[0,.083,.086],[.15,.048,.045],[.306,.001,.001]],i%2?berry:gold,5)
  s.loft(0,0,0,[[.193,.14,.14],[.237,.266,.266],[.47,.33,.33],[.488,.356,.356]],ink,11)
  s.loft(0,.46,0,[[0,.313,.313],[.015,.009,.009]],berry,10)
  rod(s,[-.18,.419,0],[.333,.925,0],.029,wood)
  for(const i of sides)s.line([[.291*i,.298,0],[.412*i,.346,0],[.413*i,.406,0],[.294*i,.417,0]],.025,ink)
 }else if(prop==='lamp'){
  rod(s,[0,-.21,0],[0,1.89,0],.042,walnut)
  rod(s,[-.09,1.86,0],[.476,1.86,0],.04,wood)
  lantern(s,.37,1.53,0,0xd18c66)
 }else if(prop==='freight'||prop==='chest'||prop==='open'){
  const crate=prop==='freight'
  slab(s,0,.249,0,.93,.474,.604,wood)
  if(!crate){
   const open=prop==='open'
   s.patch(2,7,walnut,(u,v)=>[(u-.5)*.933,.492+(open?.439:.212)*sin(v*PI),.307*cos(v*PI)-(open?.215:0),.7+.3*sin(PI*v)])
   if(open)for(let i=-2;i<3;i++)s.oval(.13*i,.521,.169,.103,.057,.127,gold,6)
  }
  for(const i of sides){
   slab(s,.309*i,.239,0,.047,.494,.62,crate?linen:gold)
   if(prop==='chest')s.line(Array.from({length:9},(_,j)=>[i*.309,.489+.213*sin(j*PI/8),.305*cos(j*PI/8)]),.02,gold,4)
  }
  if(!crate)slab(s,0,.415,.315,.094,.132,.022,gold)
 }else if(prop==='garden'||prop==='bloom'||prop==='sprout'||prop==='butterfly'||prop==='parrot'){
  for(let i=0;i<7;i++)leaf(s,0,.06,0,i*TAU/7,.513,i%2?green:0x5eaa4d)
  rod(s,[0,0,0],[.02,.58,0],.021,green)
  bloom(s,.02,.557,0,.163,prop==='sprout'?linen:rose)
 }else if(prop==='net'){
  for(const k of sides)rod(s,[k*.459,-.18,0],[k*.459,1.275,0],.045,wood)
  for(let i=0;i<8;i++){
   rod(s,[(i-3.5)*.13,.14,0],[(i-3.5)*.13,1.144,0],.009,linen)
   rod(s,[-.456,.14+i*.143,0],[.456,.14+i*.143,0],.009,linen)
  }
 }else if(prop==='mosaic'){
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)slab(s,.212*i,.019,.212*j,.209,.081,.209,Math.abs(i)+Math.abs(j)===2?gold:(i+j)%2?blue:linen)
 }else if(prop==='music')lyre(s,.012)
 else return false
 return true
}
export function townProp(id){
 const s=new Portrait(false)
 if(Object.hasOwn(festivalColours,id))marquee(s,id)
 else if(['market','banquet','empty'].includes(id))counter(s,id)
 else if(id==='banana'||id==='berry'||id==='basket')basket(s,0,0,0,id==='basket'?null:id)
 else if(['letter','mail','map'].includes(id))cartography(s,id)
 else if(id==='instrument')lyre(s,-.17)
 else if(id==='pole'){
  s.line([[0,-.075,0],[.04,.45,.52],[.08,.82,1.14]],.016,wood,5)
  rod(s,[.08,.82,1.14],[.08,-.32,1.22],.005,linen)
  s.oval(.08,-.299,1.23,.032,.049,.032,berry,6)
 }else if(id==='parcel')slab(s,0,0,0,.453,.265,.334,wood)
 else if(id==='halo'){
  for(let j=0;j<5;j++)s.oval((j-2)*.48,2.337-.07*cos(j-2),-.79,.145,.2,.149,white,6)
 }else if(id==='signal'){
  for(const d of sides){
   s.line([[0,.275,0],[.191*d,0,0],[0,-.28,0]],.031,white,5)
   s.line([[.163*d,-.171,0],[0,-.362,0]],.021,white,5)
  }
  s.oval(0,0,0,.068,.096,.065,white,5)
 }else if(id==='lampLight')s.oval(.37,1.528,0,.196,.231,.196,white,8)
 else if(id==='loop'){
  s.line(Array.from({length:33},(_,i)=>[.76*cos(PI*i/16),0,.76*sin(PI*i/16)]),.027,white,4)
 }else if(id==='fin'){
  s.line([[0,0,-.655,.028],[0,.122,-.395,.102],[0,.189,.04,.172],[0,.137,.26,.159],[0,.103,.411,.079],[0,.078,.561,.025]],.082,0x538da2,8)
  s.face([0,.288,-.236],[0,.272,.071],[0,.521,-.216],0x508292)
  for(const i of sides){
   s.face([0,0,-.674],[.288*i,-.039,-.784],[0,.028,-.489],0x51889c)
   s.oval(.103*i,.196,.307,.019,.019,.017,ink,5)
  }
 }else if(!structure(s,id)){
  trophyBase(s)
  headpiece(s,id)
 }
 return s.finishGeometry()
}
