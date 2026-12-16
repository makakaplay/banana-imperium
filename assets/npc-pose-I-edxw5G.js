import{P as B,H as z,S as F,L as w,B as P,a as j,E as U}from"./npc-sculpt-cy3079mJ.js";import{cX as H,a9 as q,L as K,ab as V,em as G,eh as W,D as X,dz as J,d7 as O}from"./three-core-N3QHc8-h.js";const{sin:y,cos:k,PI:C}=Math,g=[-1,1],D=2694689,m=13933379,L=5583648,_=16770758,Q={livia:[16177330,10824508,14258278,3940637],severa:[9681840,1336675,12151879,5781290],legate:[15982018,6304086,13600866,5587003],court:[15390646,9449292,12812890,8811107],guard:[10038565,12883541,12416335,4268829],dock:[3699577,14922069,10310710,3415580],potter:[12150588,15907693,12020037,4728355],citizen:[15127728,3362661,13666136,6371880],matron:[14259047,7749960,12218696,4072478]},N={kapo:[8863527,13911341,15380602],skipper:[8213817,1474689,14064756],farmer:[6043692,6324292,12749666],gatherer:[10970677,15838519,15905402]};function I(e,t,o,f){const n=e.near?16:9;if(e.use(w,1),e.loft(0,t,0,[[-.03,.01,.01,0,0,.54],[-.043,o,o*.91,0,0,.75],[.013,o*.84,o*.78],[.03,o*.58,o*.5],[.12,o*.48,o*.44,-.014],[.146,.001,.001,-.012]],13869147,n,0,-.071),e.loft(0,t,0,[[.031,o*.586,o*.522],[.071,o*.55,o*.5,-.006]],f,n,0,-.071),e.near)for(const i of[.72,.88,.98]){const c=o*i*.91;e.loft(0,t+.016-(i-.72)*.209,0,[[0,i*o,c],[.007,i*o,c]],i>.9?10446130:15318132,n,0,-.071)}}function E(e,t,o,f,n,i,c,r=!1){const a=Math.sign(t);if(e.use(U,2),!e.near){e.oval(t,o,f,n,i,n*.41,D,5);return}e.loft(t,o,f,[[-i,.11*n,.04*n],[-i*.73,.73*n,.26*n],[0,n,.44*n],[i*.76,.69*n,.25*n],[i,.11*n,.04*n]],r?4398866:16308660,10,0,-.07*a),e.oval(t-.022*n*a,o,f+n*.31,n*(r?.79:.49),i*.91,n*.25,r?8931874:6501407,r?11:8),e.oval(t-.022*n*a,o+.07*i,f+n*.51,n*(r?.64:.32),i*.73,n*.11,1971994,r?10:8),e.oval(t-.23*n,o+i*.38,f+n*.62,n*.157,i*.16,n*.08,16776414,5),e.use(z),e.line([[t-n*a,o+.04*i,f,.001],[t-n*.44*a,o+.93*i,f+.24*n],[t+n*.31*a,o+1.02*i,f+.195*n],[t+n*a,o+.08*i,f-.03*n,.001]],i*.2,c,4)}function Y(e,t,o,f){const n=e.near?15:8,i=t==="livia"||t==="severa"||t==="matron",c=t==="guard",r=t==="dock"||t==="potter"?9520430:12020820;if(e.use(F,1),e.loft(0,0,.005,e.near?[[1.459,.034,.042,0,.041,.72],[1.481,.07,.07,0,.043,.93],[1.518,i?.092:.111,.097,0,.023],[1.556,.117,.117,0,.013],[1.583,.124,.12,0,.008,1.05],[1.607,.121,.113,0,.011,.79],[1.626,.125,.122,0,.007],[1.686,.122,.119,0,-.001],[1.739,.103,.101,0,-.009],[1.777,.016,.018]]:[[1.46,.049,.043,0,.051,.77],[1.523,.112,.102,0,.026],[1.626,.126,.126],[1.755,.085,.098]],o,n),e.loft(0,0,.142,[[1.546,.009,.009],[1.555,.024,.016,0,.005],[1.564,.016,.02,0,.007],[1.622,.01,.009,0,-.014]],o,e.near?7:4),e.near){for(const a of g)e.use(F,1),e.oval(a*.119,1.583,.001,.022,.042,.026,o,6),e.oval(a*.132,1.584,.019,.011,.025,.009,r,5),e.oval(a*.014,1.553,.154,.005,.003,.004,8207147,4),E(e,.047*a,1.599,.122,.0235,.0116,f),e.line([[.018*a,1.62,.133,.003],[.045*a,1.632,.129,.006],[.07*a,1.631,.114,.005],[.088*a,1.625,.101,.001]],.006,f,4),i&&(e.use(P,1),e.line([[a*.129,1.556,.016],[a*.135,1.524,.022],[a*.13,1.504,.022,.001]],.006,m,5),e.oval(a*.13,1.513,.025,.012,.017,.011,t==="severa"?3714985:15184717,5));e.use(F,1),e.oval(0,1.514,.127,.029,.008,.006,i?13195593:r,6),e.line([[-.036,1.522,.12,.001],[-.016,1.519,.131],[0,1.521,.133],[.019,1.519,.131],[.036,1.523,.12,.001]],.0033,7352106,4)}else{for(const a of g)e.face([.025*a,1.61,.135],[.068*a,1.606,.125],[.047*a,1.585,.13],f);e.face([-.029,1.524,.13],[0,1.516,.134],[.029,1.524,.13],7813938)}if(e.use(z,1),e.loft(0,0,-.018,[[1.524,.062,.048,0,-.07],[1.612,.136,.107,0,-.032],[1.675,.137,.151],[1.738,.124,.139],[1.782,.093,.113,-.012],[1.799,.001,.001]],f,n),e.near&&!c){const a=i?9:t==="citizen"?6:8;for(let s=0;s<a;s++){const l=(s/(a-1)-.5)*2.86,p=y(l)*.126,d=k(l)*.13,h=t==="citizen"||t==="legate",x=1.675-.049*Math.pow(Math.abs(p)/.127,3)+.008*y(s*2.35)+(i?.012:0);if(h)e.line([[p-.018,x,d,.003],[p+.013,x+.033,d,.026],[p*.9+.021,1.735,d*.8,.032],[p*.69+.027,1.776,d*.36,.036],[p*.57,1.747,-.109,.011]],.032,f,6);else if(i){const u=l<0?-1:1;e.line([[p*.77,x-.006,d,.013],[p+.012*u,x+.032,d,.031],[p*.97+.024*u,1.739,d*.7,.032],[p*.71+.02*u,1.783,d*.11,.028],[p*.49,1.767,-.092,.014]],.026,f,6)}else e.line([[p,x,d,.014],[p,x+.038,d-.002,.031],[p*.86,1.744,d*.79,.036],[p*.63-.015,1.775,d*.16,.029],[p*.49,1.756,-.092,.015]],.026,f,6)}}if(i){if(e.oval(0,1.7,-.167,.106,.092,.091,f,e.near?10:6),t!=="livia"){const a=t==="severa"?2321253:12743235;e.use(w),e.loft(0,0,-.034,[[1.642,.161,.136,0,-.064],[1.726,.164,.178],[1.8,.119,.13,-.014],[1.831,.019,.016,-.025],[1.835,.001,.001,-.025]],a,e.near?14:8),e.loft(0,0,-.156,[[1.435,.169,.054,.03],[1.543,.146,.069],[1.704,.146,.092]],a,e.near?12:6,.104)}if(e.use(P),e.loft(0,0,-.01,[[1.697,.155,.169],[1.71,.155,.171]],t==="matron"?15778961:m,n),e.near)for(const a of g)e.line([[.12*a,1.689,.073],[.147*a,1.706,-.06],[.093*a,1.679,-.154],[0,1.697,-.23]],.011,m,5)}else if(t==="court"||t==="dock"||t==="potter"){const a=t==="court"?1.39:t==="dock"?1.449:1.425;if(e.loft(0,0,.044,[[a,.018,.018,0,.06,.65],[1.468,.081,.085,0,.012],[1.488,.102,.099],[1.505,.106,.093,0,-.006]],f,e.near?12:7,.055),e.near)for(const s of g)e.line([[s*.032,1.471,.121,.014],[s*.079,1.501,.106,.024],[s*.1,1.532,.078,.026],[s*.116,1.604,.026,.008]],.019,f,5),e.line([[0,1.54,.137,.006],[s*.027,1.535,.137,.011],[s*.051,1.506,.116,.005]],.009,f,5)}if(t==="dock"&&I(e,1.747,.272,6897707),c){if(e.use(P,1),e.loft(0,0,0,[[1.639,.149,.158],[1.692,.155,.16],[1.777,.129,.131],[1.819,.079,.095],[1.833,.001,.001]],9728322,n),e.loft(0,0,0,[[1.64,.163,.184],[1.651,.167,.187],[1.675,.16,.173]],13214306,n),e.near)for(const a of g)e.loft(a*.118,0,.049,[[1.496,.01,.024,-.027*a,.037],[1.533,.017,.043,-.004*a,.031],[1.642,.017,.056,.012*a,.004]],11503951,7),e.oval(a*.128,1.621,.101,.016,.018,.011,m,5);e.use(z),e.patch(e.near?18:8,5,10758692,(a,s,l,p)=>{const d=(a-.5)*2.35,h=[.144,.243,.278,.279,.243,.144][p];return[[-.021,-.039,-.033,.033,.039,.021][p],1.687+k(d)*h,y(d)*h*1.104,.72+.26*(l%2)+.08*(p%2)]})}if((t==="court"||t==="legate")&&(e.use(P,1),e.loft(0,0,0,[[1.69,.15,.158],[1.71,.15,.158]],m,n),e.near))for(const a of g)for(let s=0;s<8;s++){const l=.15+s*.305,p=.147*a*y(l),d=.157*k(l);e.line([[p,1.69,d,.002],[p+a*.015*k(l),1.713,d-.014*y(l),.014],[p+a*.029*k(l),1.74,d-.031*y(l),.001]],.011,m,4)}}function Z(e,t){const[o,f,n,i]=Q[t],c=t==="guard",r=t==="livia"||t==="severa"||t==="matron",a=t==="court"||t==="legate",s=t==="dock"||t==="potter",l=r?.13:a?.285:t==="dock"?.652:.565,p=r?.302:a?.316:.275,d=e.near?20:10;e.use(F),e.loft(0,0,.002,[[1.355,.083,.086],[1.468,.066,.074,0,0,.76],[1.509,.082,.08]],n,e.near?10:6),e.use(w,4),e.loft(0,0,0,e.near?[[l,.03,.03,0,0,.55],[l,p,.205,0,0,.65],[l+.05,p-.004,.202,0,0,.88],[.76,.251,.193],[.916,.22,.173,0,0,.93],[1.012,.186,.148,0,0,.64],[1.054,.227,.162,0,0,.83],[1.146,.212,.158],[1.269,.247,r?.192:.168,0,.008],[1.366,.249,.159],[1.417,.209,.118],[1.429,.073,.08,0,0,.86]]:[[l,p,.214],[1.026,.19,.15],[1.28,.25,.176],[1.394,.24,.14],[1.439,.064,.071]],o,d,.073);const h=c?5515810:f;if(e.loft(0,0,0,[[l+.022,p+.006,.219],[l+.059,p+.003,.216]],h,d,.07),e.near&&(e.loft(0,0,0,[[l+.031,p+.01,.221],[l+.039,p+.009,.221]],16304499,d,.065),e.loft(0,0,0,[[l+.074,p+.005,.212],[l+.081,p+.005,.212]],h,d,.064)),e.use(j,0),e.loft(0,0,0,[[.986,.21,.163],[1.036,.218,.167]],c?L:f,d),e.near&&(e.use(P),e.oval(0,1.01,.167,.041,.032,.011,m,7),e.oval(0,1.01,.181,.019,.017,.007,f,6)),c){if(e.use(P),e.loft(0,0,0,[[1.039,.225,.161],[1.221,.253,.18],[1.342,.262,.188],[1.425,.173,.123],[1.435,.095,.103]],7893608,d),e.near){for(let x=0;x<4;x++)e.loft(0,0,0,[[1.041+x*.047,.236+x*.008,.18+x*.005,0,0,.56],[1.049+x*.047,.237+x*.008,.181+x*.005],[1.071+x*.047,.233+x*.008,.177+x*.005]],10851961,12);for(const x of g){e.line([[.161*x,1.412,.104],[.134*x,1.306,.167],[.117*x,1.07,.162]],.017,m,5);for(let u=0;u<4;u++){const v=(u+.5)*.352;e.patch(1,2,L,(b,M)=>[x*(.25+.039*M)*y(v+(b-.5)*.285),.988-.235*M,.205*k(v+(b-.5)*.285)+.012*M,.75+.25*M]),e.oval(x*.289*y(v),.778,.205*k(v)+.018,.011,.012,.007,m,4)}}}e.oval(0,1.304,.19,.056,.053,.019,m,e.near?9:5),e.use(w,4),e.loft(0,0,-.159,[[.565,.32,.106],[1.035,.243,.081],[1.38,.242,.067]],8987935,e.near?16:8,.143)}else if(s)e.use(j),t==="potter"&&e.patch(e.near?6:3,4,7422253,(x,u)=>[(x-.5)*(.31+.118*u),1.365-u*.706,.177+.047*u-.05*(2*x-1)**2+.012*y(13*u),1-.25*u]),e.line([[-.184,1.416,.079],[-.121,1.306,.161],[.104,1.126,.196],[.193,1.031,.126]],.026,L,5),e.loft(.19,0,.136,[[.864,.024,.018],[.899,.085,.067],[.984,.078,.061],[1.022,.028,.022]],7947049,e.near?10:5),e.near&&(e.use(P),e.oval(.19,.966,.201,.015,.015,.009,m,6),t==="dock"&&e.line([[-.144,1.402,.106],[.005,1.335,.173],[.14,1.396,.118]],.018,_));else{e.use(w,0);for(const x of g){const u=(v,b)=>{const M=-.219+.404*v+.067*(b-.5),A=1.054+.326*v-.091*y(v*C)+(.16+.075*y(v*C))*(b-.5),S=x*(.116+.094*y(v*C)+.011*y(b*C*3.6+v*1.6)+.012*b);return[M,A,S,.77+.15*b+.14*y(b*C*3.6+v*1.6)]};if(e.patch(e.near?11:5,e.near?9:2,f,u),e.near)for(const v of[.052,.11,.921])e.patch(10,1,a||r?m:_,(b,M)=>{const[A,S,T]=u(b,v+M*.035);return[A,S,T+x*.004]})}e.loft(.169,0,0,[[1.338,.093,.149],[1.423,.082,.135],[1.452,.064,.089],[1.46,.001,.001]],f,e.near?10:6),(r||a)&&e.loft(.176,0,-.15,[[l+.066,.106,.075,.07,-.039],[.936,.093,.07,.044],[1.4,.08,.063,0,.052]],f,e.near?12:6,.122),e.use(P),e.oval(.166,1.371,.17,.044,.042,.016,m,e.near?8:5),e.near&&(e.oval(.166,1.371,.186,.025,.024,.01,t==="livia"?1213308:8926001,7),e.line([[-.102,1.418,.102],[-.077,1.364,.164],[-.014,1.331,.19],[.063,1.37,.166],[.107,1.42,.09]],.005,m,4))}Y(e,t,n,i),R(e,n,o,f,!1,c)}function $(e,t){const[o,f,n]=N[t],i=e.near?14:8;e.use(z),e.loft(0,0,-.029,[[.381,.065,.071],[.469,.181,.155],[.556,.191,.167],[.676,.163,.163,0,.014],[.804,.221,.173,0,.031],[.909,.157,.129,0,.035],[.958,.078,.078]],o,i),e.loft(0,0,.066,[[.472,.021,.042],[.517,.083,.086],[.602,.119,.097],[.705,.134,.087,0,.014],[.803,.127,.072,0,.041],[.839,.072,.062,0,.024]],n,i),e.use(z,1),e.loft(0,0,.056,[[.847,.093,.112,0,.038,.72],[.933,.198,.171,0,.018],[1.047,.231,.202],[1.132,.216,.188],[1.218,.16,.154,0,-.024],[1.274,.073,.079,0,-.032],[1.284,.001,.001,0,-.035]],o,i);for(const c of g)if(e.use(z,1),e.oval(c*.214,1.034,.051,.081,.088,.045,o,e.near?9:6),e.use(F),e.oval(c*.234,1.04,.086,.049,.059,.022,13733234,e.near?8:5),e.near&&e.oval(c*.232,1.033,.103,.028,.035,.01,10114629,6),e.loft(c*.078,0,.192,[[.937,.044,.035,0,.007],[.991,.111,.066],[1.077,.106,.077],[1.135,.091,.064],[1.164,.061,.041],[1.176,.013,.014,0,-.012]],n,e.near?10:6),E(e,c*.079,1.068,.26,.034,.039,3940634,!0),e.near){e.use(z,1),e.line([[.036*c,1.122,.254,.002],[c*.075,1.133,.262],[c*.111,1.128,.256],[c*.133,1.119,.241,.001]],.006,o,4);for(let r=0;r<6;r++){const a=r*.34+.58,s=.193*y(a),l=1.038+.14*k(a);e.line([[c*s,l,.165,.032],[c*(s+.032),l-.036,.142,.019],[c*(s+.031),l-.075,.115,.001]],.024,o,5)}}if(e.use(F,1),e.oval(0,.981,.243,.127,.082,.082,n,i),e.loft(0,0,.315,[[.999,.011,.007],[1.017,.037,.014],[1.031,.016,.009]],6897716,8),e.near){for(const c of g)e.oval(c*.014,1.013,.328,.006,.004,.003,D,5);e.line([[-.056,.978,.314,.001],[-.027,.968,.322],[0,.965,.325],[.031,.968,.322],[.057,.981,.313,.001]],.004,7747369,5)}else e.line([[-.055,.978,.314],[0,.965,.325],[.057,.981,.313]],.006,7747369,4);if(e.use(w,0),e.loft(0,0,.039,[[.804,.182,.151],[.85,.236,.186],[.876,.23,.187],[.919,.183,.148]],f,i,.052),e.near&&e.loft(0,0,.039,[[.84,.234,.186],[.85,.241,.193]],16309672,i,.044),e.line([[.135,.863,.196],[.177,.786,.165],[.174,.682,.145,.013]],.044,f,6),e.use(P),e.oval(.132,.853,.205,.034,.033,.014,m,6),e.use(z,3),e.line([[0,.493,-.142,.043],[0,.446,-.287,.038],[.018,.414,-.444,.033],[.078,.448,-.592,.028],[.146,.554,-.662,.025],[.173,.688,-.646,.023],[.155,.753,-.576,.021],[.129,.751,-.521,.01],[.101,.73,-.505,.002]],.028,o,e.near?8:5),t==="farmer"||t==="kapo")I(e,1.224,t==="kapo"?.349:.312,f);else if(t==="skipper")e.use(w,1),e.loft(0,0,.042,[[1.146,.23,.196],[1.23,.219,.182],[1.279,.152,.147,0,-.027],[1.302,.039,.052,.045,-.032],[1.312,.001,.001,.043,-.032]],f,i),e.loft(0,0,.042,[[1.151,.231,.201],[1.174,.232,.202]],_,i),e.line([[-.2,1.164,-.045],[-.285,1.105,-.099],[-.292,1.029,-.094,.008]],.037,f);else if(e.use(z,1),e.line([[-.067,1.222,.087,.069],[.011,1.292,.028,.048],[.109,1.304,-.014,.002]],.045,o,7),e.near)for(const c of g)e.line([[.05*c,1.213,.085,.043],[.054*c,1.277,.044,.032],[.074+.042*c,1.301,.014,.001]],.029,o,6);R(e,o,n,f,!0)}function R(e,t,o,f,n,i=!1){const c=e.near?8:5;for(const r of g){const a=r*(n?.102:.112),s=n?.466:.779;if(e.use(n?z:F,6*r),e.loft(a,0,0,e.near?[[.055,.043,.045,0,.002,.67],[s*.27,.048,.048,0,-.013],[s*.4,.067,.069,0,-.012],[s*.51,.062,.063,0,.021],[s*.72,.081,.082,0,.005],[s,.09,.092,0,0,.78]]:[[.053,.042,.044],[s*.5,.063,.065,0,.021],[s,.09,.084]],t,c),e.use(j),e.loft(a,0,.063,[[.001,.064,.125,0,0,.48],[.033,.069,.132],[.061,.059,.096,0,-.021],[.087,.041,.046,0,-.059]],n?7355950:5714210,c),e.near){if(!n){for(const x of[.119,.166])e.loft(a,x,-.01,[[0,.054,.056],[.024,.055,.057]],6895904,8);e.line([[a-r*.06,.047,.099],[a,.076,.094],[a+r*.065,.046,.09]],.017,9982002,5)}e.use(F);for(let x=0;x<4;x++){const u=a+r*(x-1.6)*.026;e.line([[u,.045,.112,.018],[u,.044,.18-x*.008,.013],[u,.035,.194-x*.008,.001]],.014,n?o:t,4)}}const l=n?.21:.246,p=n?.816:1.352,d=n?.493:.586;e.use(n?z:F,5*r),e.loft(r*l,p,0,e.near?[[-d+.038,.037,.039,0,.081,.84],[-d*.73,.053,.054,0,.026],[-d*.56,.045,.05,0,-.008],[-d*.42,.067,.067],[-d*.13,.081,.077],[.004,.073,.073],[.057,.039,.037],[.064,.008,.01]]:[[-d+.036,.038,.041,0,.081],[-d*.54,.054,.054],[.01,.078,.073],[.061,.014,.017]],t,c),n||(e.use(i?P:w),e.loft(l*r,p,0,[[-.176,.091,.092,0,0,.71],[-.045,.098,.101],[.048,.081,.083,-.021*r],[.076,.016,.02,-.036*r]],i?9273442:o,c),e.near&&e.loft(l*r,p,0,[[-.164,.095,.095],[-.14,.097,.101]],f,c)),e.use(F);const h=n?o:t;if(e.loft(l*r,p-d,.088,[[-.057,.024,.044,0,.008],[.002,.039,.052],[.051,.032,.036,0,-.01]],h,e.near?7:5),e.near){for(let x=0;x<4;x++){const u=.128-x*.023,v=p-d-.044,b=.054+.023*k((x-1.25)*1.12);e.line([[l*r,v,u,.013],[(l-.007)*r,v-b*.55,u-.003,.012],[(l-.023)*r,v-b,u-.009,.009],[(l-.03)*r,v-b-.004,u-.014,.001]],.012,h,4)}e.line([[(l-.012)*r,p-d+.033,.129,.019],[(l-.026)*r,p-d-.006,.147,.015],[(l-.04)*r,p-d-.033,.144,.003]],.018,h,5),e.use(n||i?j:P),e.loft(l*r,p-d,.073,[[.051,.044,.042],[.083,.048,.047,0,-.012]],n||i?L:m,c)}}}function f0(e,t){const o=new B(t);return N[e]?$(o,e):Z(o,e),o.finishGeometry()}const e0=`
attribute vec2 npcPart;
attribute vec4 npcPose;
attribute vec4 npcLife;
attribute vec4 npcFace;
mat2 swivel(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void inhabitant(inout vec3 p,inout vec3 n){
  float j=abs(npcPart.x),side=sign(npcPart.x),t=npcLife.x;
  bool ape=npcFace.w<0.;
  float hip=ape?.466:.779;
  float stride=npcPose.x*side;
  if(j==6.){
    float lift=max(0.,npcPose.y*side);
    float thigh=-(ape?.271:.234)*stride*(1.+.21*stride*stride)-.30*lift;
    float shin=.56*lift*(1.-smoothstep(.42*hip,.56*hip,p.y));
    p.y-=.50*hip;
    p.yz=swivel(shin)*p.yz;
    p.y-=.50*hip;
    p.yz=swivel(thigh)*p.yz;
    p.y+=hip-.024*stride*stride+.034*lift;
    n.yz=swivel(shin+thigh)*n.yz;
    return;
  }
  if(j==5.){
    float h=ape?.816:1.352,l=ape?.493:.586;
    float wave=side>0.?npcPose.w:0.,carry=npcLife.y;
    float reach=side>0.?npcLife.z:0.,work=npcLife.w;
    float forearm=1.-smoothstep(h-l*.625,h-l*.43,p.y);
    float elbow=(-.18-.49*carry-.56*reach-.55*work-.27*wave)*forearm;
    float shoulder=(.06+stride*.25-.014*sin(3.2*t))*(1.-carry)
         -.55*carry-(.44+.146*sin(t*2.7))*reach-(.39+.32*sin(t*3.23+side*.29))*work;
    float abduction=side*(.10-.182*carry+.06*work+1.132*wave);
    float salute=wave*(1.34+.243*sin(t*9.5))*forearm;
    p.xy-=vec2(side*(ape?.21:.246),h-l*.51);
    p.yz=swivel(elbow)*p.yz;
    p.xy=swivel(salute)*p.xy;
    p.y-=l*.51;
    p.yz=swivel(shoulder)*p.yz;
    p.xy=swivel(abduction)*p.xy;
    p.xy+=vec2(side*(ape?.21:.246),h);
    n.yz=swivel(elbow)*n.yz;
    n.xy=swivel(salute)*n.xy;
    n.yz=swivel(shoulder)*n.yz;
    n.xy=swivel(abduction)*n.xy;
  }
  if(j==1.||j==2.){
    if(j==2.)p.y=mix(p.y,ape?1.068:1.599,npcFace.z*.97);
    if(npcFace.w>=2.){
      p.x*=.93+.14*fract(abs(npcFace.w));
      p.y+=smoothstep(1.48,1.73,p.y)*(.023-.046*fract(abs(npcFace.w)));
    }
    p.y-=ape?.9:1.46;
    p.xz=swivel(-npcFace.x)*p.xz;
    p.yz=swivel(npcFace.y)*p.yz;
    n.xz=swivel(-npcFace.x)*n.xz;
    n.yz=swivel(npcFace.y)*n.yz;
    p.y+=ape?.9:1.46;
  }
  if(j==3.){
    float f=smoothstep(.15,.55,-p.z);
    p.x+=f*(.084*sin(2.5*t-p.z*3.)+.055*npcPose.x);
    p.y+=f*(.032*sin(t*3.75)+.038*npcPose.y);
  }
  // Release the folds below the belt so a work bow bends the chest, not
  // the entire dress. The long hem follows the advancing shin.
  float bend=npcPose.z;
  if(j==4.){
    bend*=smoothstep(.70,1.19,p.y);
    p.z+=(1.-smoothstep(.11,.87,p.y))*(.165*npcPose.x*clamp(7.*p.x,-1.,1.)+.008*cos(t*3.7));
  }
  p.y-=hip;
  p.yz=swivel(bend)*p.yz;
  n.yz=swivel(bend)*n.yz;
  p.y+=hip;
}
`,t0=`
  // Clothes and pelts vary independently of complexion, including a few
  // faded, sun-bleached mantles. No random calls in the update loop.
  float dye=fract(abs(npcFace.w));
  // The cut of a tunic, bronze and skin stay intact while city dyers
  // exchange indigo, rust and myrtle. Named traders keep their signature.
  if(npcPart.y==1.&&abs(npcFace.w)>=2.&&abs(npcFace.w)<3.){
    if(dye<.33)vColor.rgb=vColor.bgr*vec3(1.,.84,.77);
    else if(dye>.66)vColor.rgb=vColor.rbg*vec3(.86,.95,.79);
  }
  if(npcPart.y==1.&&npcFace.w>=3.)vColor.rgb*=mix(vec3(.82,.88,.79),vec3(1.,1.43,1.26),dye);
  if(npcPart.y==3.&&npcFace.w>=2.&&npcPart.x==1.)vColor.rgb=mix(vColor.rgb,vec3(.27,.22,.19),.8*smoothstep(.86,.96,dye));

  if (npcPart.y==1.) vColor.rgb*=mix(vec3(.77,.91,1.06),vec3(1.11,.90,.72),dye);
  if (npcPart.y==3.) vColor.rgb*=.72+.57*dye;
`,n0=`
  vPigment=vec3(position.x*1.76+position.z*1.29,position.y*1.57+position.z*.45,npcPart.y);
`,a0=`
  vec3 fiber=texture2D(npcAtlas,vPigment.xy).rgb-.5;
  float grain=0.;
  if(vPigment.z>.5&&vPigment.z<1.5)grain=fiber.r*.57+fiber.b*.34;
  if(vPigment.z>2.5&&vPigment.z<3.5)grain=fiber.g*.72+fiber.b*.27;
  if(vPigment.z>3.5&&vPigment.z<4.5)grain=fiber.r*.22+fiber.b*.38;
  diffuseColor.rgb*=1.+grain;
`;function o0(){const t=new Uint8Array(65536);let o=9397;const f=()=>(o=Math.imul(o,1664525)+1013904223>>>0)/4294967296-.5,n=Array.from({length:128},f);for(let c=0;c<128;c++)for(let r=0;r<128;r++){const a=(r+128*c)*4,s=r*Math.PI/64,l=c*Math.PI/64;t[a]=128+29*(r%2?1:-1)+25*(c%2?1:-1)+70*f(),t[a+1]=128+153*n[r+Math.round(2*Math.sin(l*2+s))&127]+39*f(),t[a+2]=128+38*Math.sin(5*s+3*l)+26*Math.cos(9*l-s)+32*Math.sin(13*s+11*l)+27*f(),t[a+3]=255}const i=new H(t,128,128);return i.name="Красильня · лён, ворс, пигмент",i.wrapS=i.wrapT=q,i.generateMipmaps=!0,i.minFilter=K,i.magFilter=V,i.needsUpdate=!0,i}function l0(){const e=o0();function t(n){const i=n?G:W,c=new i({vertexColors:!0,side:X});return c.name=n?"Портреты · крашеный лён":"Горожане · силуэты",c.customProgramCacheKey=()=>n?"resident-portrait-2":"resident-street-2",c.onBeforeCompile=r=>{r.vertexShader=e0+r.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
          vec3 residentPosition=position;
          inhabitant(residentPosition,objectNormal);`).replace("#include <begin_vertex>","vec3 transformed = residentPosition;").replace("#include <color_vertex>",`#include <color_vertex>
`+t0+(n?n0:"")),n&&(r.uniforms.npcAtlas={value:e},r.vertexShader=`varying vec3 vPigment;
`+r.vertexShader,r.fragmentShader=`varying vec3 vPigment; uniform sampler2D npcAtlas;
`+r.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
`+a0).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
            roughnessFactor=vPigment.z>4.5?.24:vPigment.z>1.5&&vPigment.z<2.5?.395:.84+grain*.19;`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
            metalnessFactor=vPigment.z>1.5&&vPigment.z<2.5?.38:.0;`))},c}const o=t(!1),f=t(!0);return{street:o,portrait:f,dispose(){o.dispose(),f.dispose(),e.dispose()}}}const i0=["npcPose","npcLife","npcFace"];function p0(e,t){for(const o of i0)e.setAttribute(o,new J(new Float32Array(4*t),4).setUsage(O));return e}export{p0 as a,f0 as b,i0 as p,l0 as r};
