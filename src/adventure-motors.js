// Banana Coast Works. Mesh construction takes place once per visible model;
// repeated fittings are baked into a single vertex-colour draw per chassis.
const sides=[-1,1], brass=0xd4a551, ivory=0xffefcb, iron=0x253137, leather=0x643a2c, cream=0xf2d295,
 silver=0x9fafac, bronze=0x91572b, ink=0x0b2433,red=0xb43e2d;
const {sin,cos,PI}=Math;
export function coach(m,id,{shell,lamp,saddle,steering,pillionSaddle,fender},paint){
 const shade=paint??({dune:0xeb6329,jeep:0x27664c,chariot:0x9c2021,quad:0xeaad27})[id];
 const pair=(x1,y1,z1,x2,y2,z2,r,c,segments=7)=>{for(const d of sides)m.rod([x1*d,y1,z1],[x2*d,y2,z2],r,c,r,segments);};
 const line=(arr,r,c)=>{for(let i=1;i<arr.length;i++)m.rod(arr[i-1],arr[i],r,c,r,7,false);};
 const arc=(fn,n,r,c)=>{for(let i=0;i<n;i++)m.rod(fn(i/n),fn((i+1)/n),r,c,r,6,false);};
 if(id==='quad'){
  shell(m,0,[[-1.137,.566,.01,.01],[-1.066,.537,.402,.132],[-.743,.459,.492,.183],[-.431,.392,.317,.123],[.234,.403,.329,.152],[.661,.548,.423,.172],[1.042,.503,.375,.145],[1.063,.469,.015,.018]],shade,.48,16);
  shell(m,0,[[-.073,.612,.005,.006],[.212,.647,.217,.132],[.483,.692,.235,.133],[.764,.604,.211,.116],[.823,.584,.01,.01]],shade,.62,14);
  for(const z of [-.7,.76]){
   m.rod([-.531,.329,z],[.531,.329,z],.05,iron);
   for(const d of sides){
    fender(m,d*.521,.347,z,.193,shade);
    for(let i=0;i<5;i++)m.rod([d*(.383+i*.024),.535-i*.035,z],[d*(.41+i*.024),.51-i*.035,z],.036,i%2?brass:silver,.034,6);
    m.rod([d*.268,.232,z-.123],[d*.527,.331,z],.026,iron);
    m.rod([d*.294,.228,z+.123],[d*.527,.331,z],.026,iron);
   }
  }
  for(const d of sides){
   m.box(.392*d,.268,0,.331,.049,.696,iron);
   for(let j=0;j<5;j++)m.box(.417*d,.299,(j-2)*.123,.246,.027,.039,silver);
   m.rod([.224*d,.413,-.808],[.205*d,.407,.127],.038,bronze);
   m.rod([.404*d,.443,.97],[.422*d,.621,1.128],.025,ink);
   m.rod([.217*d,.428,-.801],[.249*d,.498,-1.207],.078,iron,.06,8);
   lamp(m,d*.235,.607,1.013,.09);lamp(m,d*.331,.589,-1.061,.048,-1);
  }
  for(const y of [.425,.572])m.rod([-.44,y,1.122],[.44,y,1.122],.023,iron);
  for(let n=-2;n<=2;n++)m.box(.058*n,.492,1.056,.024,.133,.035,ink);
  // The headstock bridges both handlebars and the steering column.
  m.rod([0,.664,.64],[0,.973,.532],.056,iron,.039,9);
  m.rod([-.07,.974,.54],[.07,.974,.54],.035,brass,.035,8);
  m.rod([0,.81,.598],[0,.846,.585],.062,silver,.064,8);
  for(const d of sides){
   m.rod([.315*d,.33,-.15],[.457*d,.343,.315],.018,brass);
   m.rod([.317*d,.388,-.26],[.484*d,.613,-.314],.025,iron);
   m.rod([.446*d,.605,-.314],[.687*d,.605,-.314],.027,iron,.027,7);
   m.rod([.664*d,.605,-.314],[.695*d,.605,-.314],.031,brass,.031,7);
   m.rod([.152*d,.783,.292],[.116*d,.749,.701],.018,ivory);
   m.rod([.327*d,.637,-1.08],[.337*d,.746,-1.08],.019,iron);
  }
  m.rod([-.35,.75,-1.08],[.35,.75,-1.08],.023,iron);
  saddle(m,true);steering(m,true);pillionSaddle(m,true);
  return;
 }
 if(id==='chariot'){
  // Gilded quadriga coach. The twin bronze seahorses are sculpted prow
  // figures, not static living animals, so no frozen gallop in motion.
  m.rod([-1,.536,0],[1,.536,0],.068,bronze,.068,10);
  const F=(t,y,r=1)=>[.783*sin(t)*r,y,.672*cos(t)*r];
  for(let i=0;i<22;i++){
   const a=(i/22-.5)*4.41,b=((i+1)/22-.5)*4.41,y=t=>1.001+.082*cos(t*3);
   m.tri([0,.361,0],F(a,.36),F(b,.36),i%3?bronze:leather);
   m.quad(F(a,.35),F(b,.35),F(b,y(b)),F(a,y(a)),i%2?shade:red,.85+.12*cos(a));
   for(const k of [.395,.467,.873])m.rod(F(a,k),F(b,k),.022,brass,.022,6,false);
   m.rod(F(a,y(a)),F(b,y(b)),.043,brass,.043,7,false);
   if(i%2===0)m.rod(F(a,.433,1.009),F(a,y(a),1.009),.021,brass,.021,6);
   const v=(a+b)*.5;
   m.quad(F(a,.634,1.02),F(v,.777,1.02),F(b,.634,1.02),F(v,.536,1.02),i%2?brass:ivory);
  }
  m.box(0,.328,-.217,1.36,.096,.787,bronze);
  m.box(0,.581,-.076,1.347,.142,.354,leather);
  // A leather rein bar is within reach of both seated figures. The outer
  // ends sit just inside the gilded shell, not out on the horse ornaments.
  for(const d of sides){
   const z=d<0?.41:.465;
   m.rod([.115*d,1,z],[.648*d,1,z],.026,leather,.026,8);
   for(const x of [.122,.364,.637]){
    m.rod([(x-.015)*d,1,z],[(x+.015)*d,1,z],.032,brass,.032,7);
   }
   m.rod([.384*d,.853,.582],[.364*d,1,z],.026,bronze,.019,7);
  }
  for(const d of sides){
   const x=d*.552;
   m.rod([x,.392,.33],[x,.496,1.242],.047,brass,.035,7);
   shell(m,x,[[.632,.569,.01,.005],[.855,.58,.127,.123],[1.113,.671,.12,.19],[1.231,.74,.048,.045]],bronze);
   m.rod([x,.514,.999],[x,.932,1.137],.116,brass,.089,8);
   m.rod([x,.945,1.117],[x,.903,1.396],.105,brass,.057,8);
   m.rod([x,.945,1.097],[x,.998,1.026],.045,ivory,.015,8);
   for(let j=0;j<6;j++)m.rod([x,.69+j*.055,1.01+j*.018],[x,.729+j*.055,.875+j*.022],.034,shade,.011,5);
   for(const f of sides)m.rod([x+f*.092,.958,1.174],[x+f*.114,.958,1.174],.023,ink,.016,7);
   m.rope([x,.908,1.221],[.364*d,1,d<0?.41:.465],.012,leather,.082);
   for(let j=0;j<4;j++)m.rod([d*.681,.532,.314],[d*(.822+j*.055),.671+j*.098,.312],.047,brass,.012,6);
  }
  return;
 }
 const jeep=id==='jeep',xw=jeep?.911:.829,axles=jeep?[-1.017,1.041]:[-.915,.943],r=jeep?.42:.372;
 for(const z of axles){
  m.rod([-xw,r,z],[xw,r,z],.052,iron);
  for(const d of sides){
   fender(m,d*xw,r+.015,z,.181,jeep?iron:shade);
   for(const j of sides) m.rod([d*.432,.279,z+j*.276],[d*xw,r,z],.035,silver);
   m.rod([d*.56,.731,z],[d*xw,r,z],.039,iron);
   for(let n=0;n<6;n++)m.rod([d*(.59+n*.043),.684-n*.044,z],[d*(.625+n*.043),.662-n*.044,z],.059,n%2?red:brass,.052,6,false);
  }
 }
 shell(m,0,[[-1.371,.402,.094,.018],[-1.306,.448,.564,.174],[-.823,.482,.68,.197],[-.442,.379,.651,.129],[.482,.366,.665,.12],[1.074,.385,.516,.127],[1.397,.386,.371,.086],[1.435,.391,.015,.015]],iron,.39,16);
 shell(m,0,[[.413,.582,.034,.027],[.489,.604,.619,.209],[.72,.628,.643,.222],[1.173,.58,.586,.182],[1.359,.531,.535,.146],[1.396,.498,.019,.016]],shade,jeep?.32:.56,16);
 for(const d of sides){
  const x=.376*d;
  shell(m,x,[[-.3,.603,.009,.01],[-.219,.629,.265,.089],[.118,.606,.254,.078],[.191,.586,.003,.008]],leather,.62);
  for(const q of sides){
   m.rod([x+q*.206,.619,-.191],[x+q*.184,1.03,-.264],.084,leather,.072,7);
   m.rod([x+q*.086,.635,-.209],[x+q*.102,.912,-.235],.078,leather,.077,7);
  }
  // Clear a head and folded brim on both seats, including when turning.
  line([[d*.693,.431,.461],[d*.691,.88,.57],[d*.807,1.945,.58],[d*.811,1.945,-.587],[d*.694,.611,-1.193]],.037,jeep?iron:shade);
  line([[.661*d,.395,-.623],[.811*d,1.942,-.587],[.785*d,1.769,-.39]],.036,iron);
  line([[.683*d,.886,.555],[.782*d,1.731,.561],[.807*d,1.941,.398]],.019,brass);
  m.rod([.807*d,1.736,.507],[.807*d,1.784,.552],.044,iron,.044,7);
  // A pair of narrow, fitted bonnet stripes follows the sculpted profile.
  const stripe=(y,z,n)=>[(.095+n*(jeep?.029:.073))*d,y,z];
  const hood=[[.819,.505],[.856,.72],[.765,1.173],[.683,1.352]];
  for(let i=1;i<hood.length;i++){
   const [y,z]=hood[i-1],[u,v]=hood[i];
   m.quad(stripe(y,z,0),stripe(y,z,1),stripe(u,v,1),stripe(u,v,0),jeep?cream:ink);
  }
  m.rod([.682*d,.426,-.571],[.684*d,.744,.509],.027,brass);
  m.rod([.682*d,.653,-.536],[.688*d,.41,.534],.027,iron);
  m.rod([.669*d,.64,-.534],[.669*d,.754,.514],.035,shade);
  for(const z of [-1.174,-.959,-.744])m.rod([.522*d,.562,z],[.517*d,.727,z+.104],.056,silver);
  m.rod([.664*d,.937,.522],[.762*d,1.019,.48],.022,silver);
  m.rod([.772*d,1.027,.511],[.772*d,1.029,.441],.067,iron,.056,8);
  m.rod([.771*d,1.029,.441],[.771*d,1.029,.429],.055,0xacc7c3,.054,8);
  lamp(m,.398*d,.655,1.305,.098);
  lamp(m,.476*d,jeep?.783:.573,jeep?-1.423:-1.358,.057,-1);
  m.rod([.426*d,.749,1.266],[.426*d,.386,1.488],.025,silver);
 }
 for(const z of [.58,-.587])m.rod([-.812,1.945,z],[.812,1.945,z],.035,iron);
 m.rod([-.629,.372,1.473],[.629,.372,1.473],.046,silver,.046,9);
 m.rod([-.612,.338,-1.418],[.612,.338,-1.418],.04,iron);
 m.box(0,.586,1.389,.538,.219,.034,ink);
 for(let j=-3;j<=3;j++)m.box(j*.063,.586,1.414,.027,.207,.036,jeep?cream:silver);
 const rim=t=>[-.376+.262*sin(2*PI*t),.996+.138*cos(2*PI*t),.397+.128*cos(2*PI*t)];
 m.rod([-.376,.766,.561],[-.376,.994,.393],.033,iron);
 arc(rim,18,.022,leather);
 for(let n=0;n<3;n++)m.rod([-.376,.996,.397],rim(n/3),.015,brass);
 m.rod([.132,.992,.466],[.609,.992,.466],.029,iron);
 for(const x of [.14,.605])m.rod([x,.793,.589],[x,.992,.466],.024,silver);
 m.rod([-.376,.965,.373],[-.376,1.013,.42],.053,brass,.053,9);
 if(jeep){
  for(const d of sides){
   m.box(.688*d,.534,-.013,.047,.399,1.12,shade);
   m.box(.718*d,.661,-.283,.028,.054,.21,brass);
   m.box(.736*d,.291,0,.173,.045,1.17,iron);
   m.box(.614*d,.742,-.943,.114,.382,.871,shade);
   m.box(.424*d,1.989,-.901,.096,.061,.784,bronze);
   m.rod([.576*d,.606,-1.376],[.614*d,1.935,-1.222],.032,iron);
   m.rod([.614*d,1.943,-1.223],[.811*d,1.945,-.587],.03,iron);
   m.rod([.786*d,1.956,-.52],[.786*d,1.956,-1.295],.023,cream);
   m.rod([.721*d,.681,.484],[.721*d,.681,-.507],.012,cream);
  }
  m.box(0,.811,-1.362,1.231,.483,.072,shade);
  for(let i=0;i<10;i++){
   const top=(j,z)=>[-.784+j*.1568,1.953+.05*cos((j-5)*.291),z];
   m.quad(top(i,-1.298),top(i+1,-1.298),top(i+1,-.492),top(i,-.492),i%2?0xd4b583:0xc2a171);
  }
  m.rod([0,.764,-1.383],[0,.764,-1.577],.367,iron,.367,18);
  m.rod([0,.764,-1.581],[0,.764,-1.599],.226,cream,.226,16);
  m.rod([0,.764,-1.599],[0,.764,-1.624],.086,shade,.086,10);
  for(let i=0;i<6;i++){
   const x=.136*sin(PI*i/3),y=.764+.136*cos(PI*i/3);
   m.rod([x,y,-1.598],[x,y,-1.622],.027,bronze,.018,6,false);
  }
  for(let n=-2;n<=2;n++)m.rod([-.621,2.035,n*.154-.904],[.621,2.035,n*.154-.904],.028,iron);
  m.rod([-.433,2.164,-.917],[.433,2.164,-.917],.136,0x916140,.136,9);
  for(const s of sides)m.rod([.25*s,2.164,-.917],[.25*s+.038,2.164,-.917],.144,brass,.144,8);
 }else{
  pair(.273,.648,-.732,.58,.788,-1.361,.063,iron);
  pair(.271,.653,-.742,.617,.786,-1.367,.034,silver);
  pair(.574,.757,-1.309,.664,.846,-1.396,.09,iron);
  for(const x of [-.377,-.119,.119,.377])lamp(m,x,1.981,.64,.075);
  m.box(0,.749,-.951,.839,.051,.568,shade);
  for(const x of [-.284,0,.284])m.box(x,.791,-.966,.16,.031,.467,iron);
  m.rod([.517,.573,-1.125],[.61,2.088,-1.159],.016,iron,.011,6);
  m.tri([.61,2.088,-1.159],[.611,1.803,-1.159],[.66,1.989,-1.72],shade);
 }
}
export function cartWheel(m,x,r){
 for(let j=0;j<24;j++){
  const p=(u,a)=>[x+u,r*cos(a),r*sin(a)];
  const a=j*PI/12,b=a+PI/12;
  m.rod(p(0,a),p(0,b),.046,bronze,.046,6,false);
  m.rod(p(.034,a),p(.034,b),.019,brass,.019,6,false);
  if(j%2===0)m.rod([x,0,0],p(0,a),.031,j%4?brass:bronze,.021,6);
 }
 m.rod([x-.104,0,0],[x+.104,0,0],.108,brass,.112,10);
}
