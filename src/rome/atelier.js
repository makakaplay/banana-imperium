import {fountainWater} from './fontana.js';
import {PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './kit.js';

// Small stroke-cut inscription alphabet. The lettering is real geometry, not
// billboards, and still works when the game is launched from a local page.
const letters={
  A:'0620461404',B:'06003041330334453606',C:'40000646',D:'06003041453606',E:'400006460343',
  F:'0600400323',G:'400006464324',H:'060003434046',I:'004020260646',J:'4045360605',K:'0600400346',
  L:'000646',M:'0600234046',N:'06004640',O:'00104046460600',P:'0600404303',Q:'00064640002346',
  R:'06004043032346',S:'400003434606',T:'00402026',U:'00064640',V:'002640',X:'00464006'
};
// Explicit stroke breaks prevent accidental diagonal strokes between bars.
const strokes={
 A:['062046','1434'],B:['06003041423303','3334453606'],E:['40000646','0333'],F:['060040','0333'],
 G:['400006464323'],H:['0600','0343','4046'],I:['0040','2026','0646'],K:['0600','400346'],O:['0006464000'],
 Q:['0006464000','2346'],R:['0600404303','2346'],T:['0040','2026'],X:['0046','4006']
};
export function atelier(k){
  const {detail,one,random,low,high}=k;
  function text(f,word,w,h,col=gold){
    const dx=w/word.length,hx=dx*.659,thick=h*.143;
    detail(()=>{
      for(let i=0;i<word.length;i++){
        const origin=-w/2+i*dx+(dx-hx)/2;
        for(const str of strokes[word[i]]||[letters[word[i]]||'']){
          for(let j=2;j<str.length;j+=2){
            const x1=origin+Number(str[j-2])*hx*.25,y1=h*(.5-Number(str[j-1])/6);
            const x2=origin+Number(str[j])*hx*.25,y2=h*(.5-Number(str[j+1])/6);
            f.box((x1+x2)/2,(y1+y2)/2,0,Math.hypot(x1-x2,y1-y2)+thick*.7,thick,.042,col,0,0,Math.atan2(y2-y1,x2-x1));
          }
        }
      }
    });
  }
  function inscription(f,word,w,h,col=scarlet,trim=gold){
    f.box(0,0,0,w,h,.14,col);
    for(const j of [-1,1]){
      f.box(0,j*h*.46,.077,w+.06,.05,.06,trim);
      f.box(j*w*.484,0,.079,.049,h*.911,.047,trim);
    }
    text(f.at(0,0,.088),word,w*.84,h*.58,trim);
  }
  // Enamel-faced crest. All trim uses the district's regular box batch.
  function crest(f,size,col=teal){
    f.box(0,.082*size,0,1.37*size,.194*size,.577*size,trav);
    f.box(0,.238*size,0,1.157*size,.149*size,.457*size,bronze);
    f.box(0,.537*size,0,.701*size,.701*size,.302*size,gold,0,0,PI/4);
    f.box(0,.537*size,.044*size,.481*size,.481*size,.278*size,col,0,0,PI/4);
    f.box(0,.537*size,.168*size,.198*size,.198*size,.087*size,bright,0,0,PI/4);
    for(const dir of [-1,1])f.box(dir*.575*size,.439*size,0,.132*size,.664*size,.244*size,bronze,0,0,-dir*.662);
  }
  function column(f,h=6,r=.43,col=ivory,solid=true,order='ionic'){
    if(solid)f.solid(0,0,r*1.25,h);
    f.piece('masonry',0,h*.028,0,r*2.85,h*.056,r*2.85,base);
    f.piece('shaft',0,h*.044,0,r,h*.91,r,col);
    f.box(0,h*.968,0,r*2.762,h*.066,r*2.762,bright);
    if(order==='doric')return;
    if(low){
      // A restrained neck band hints at the Ionic/regal order even when
      // the sculpted volutes are omitted. Reuse the abacus box batch.
      if(order==='regal')f.box(0,h*.929,0,r*2.394,h*.028,r*2.394,bronze);
      return;
    }
    detail(()=>{
      f.cyl(0,h*.122,0,r*1.02,h*.015,bright,'low');
      f.cyl(0,h*.868,0,r*.91,h*.024,order==='regal'?bronze:base,'low');
      // Paired volutes on pilasters; a glazed inset between the two scrolls.
      for(const sign of [-1,1]){
        f.piece('low',r*.866*sign,h*.907,0,r*.373,2.369*r,r*.373,trav,0,H);
        f.piece('low',r*.866*sign,h*.907,1.18*r,r*.201,.083*r,r*.201,order==='regal'?bronze:base,0,H);
      }
      if(order==='regal'){
        for(let i=0;i<6;i++){
          const a=i*TAU/6;
          f.piece('leaf',r*.9*Math.sin(a),h*.885,r*.9*Math.cos(a),r*.284,r*.57,r*.185,gold,a,.244);
        }
      }
    });
  }
  function arch(f,w,spring,head,depth,color=trav,trim=ivory){
    const rise=(head-spring)*.79;
    f.piece('arch',0,spring,0,w,head-spring,depth,color);
    const edge=f.at(0,spring,depth*.5+.023);
    edge.piece('ashlar',0,0,0,w*1.167,rise*1.172,.281,trim);
    if(!low)detail(()=>{
      // Interior reveal is separate so it can disappear well before the bay.
      const rear=f.at(0,spring,-depth*.5-.025,PI);
      rear.piece('rim',0,0,0,w*1.134,rise*1.134,.148,trim);
    });
  }
  function flag(f,w=1.5,h=2.3,color=scarlet){
    f.piece('drape',0,0,.068,w,h,.887,color);
    f.box(0,h*.5,.02,w*1.24,.104,.128,bronze);
    if(!low)detail(()=>{
      for(const dir of [-1,1])f.piece('leaf',dir*w*.628,h*.5,.023,.082,.099,.085,gold);
    });
  }
  function roof(f,w,d,rise,col=roofRed,tile=true){
    const half=w*.5,angle=Math.atan2(rise,half);
    f.piece('tri',0,-.045,0,w,rise,d,trav);
    for(const s of [-1,1]){
      f.piece('roofing',half*.5*s,rise*.5+.04,0,Math.hypot(half,rise)+.45,.24,d+.5,col,0,0,-s*angle);
      f.box((half+.12)*s,-.11,0,.225,.32,d+.62,terracotta);
    }
    f.box(0,rise+.1,0,.34,.36,d+.72,terracotta);
    if(tile&&!low)detail(()=>{
      const cnt=Math.ceil(d/(high?.57:.95));
      for(let j=0;j<=cnt;j++)for(const s of [-1,1]){
        const dz=-(d+.5)*.5+(d+.5)*j/cnt;
        f.box(half*.5*s,rise*.5+.185,dz,Math.hypot(half,rise)+.29,.081,.099,one([0xd7774b,0xcd693e,0xbb5c3c]),0,0,-s*angle);
      }
    });
  }
  function amphora(f,size=1,color=terracotta){
    const r=.286*size;
    f.piece('amphora',0,0,0,r,size,r,color);
    f.cyl(0,size*.673,0,r*.999,size*.064,ivory);
    f.cyl(0,size*.951,0,r*.335,size*.02,ink);
    for(const s of [-1,1])f.piece('rim',.42*r*s,.767*size,0,.36*size,r*.7,r*.3,color,0,0,-s*H);
  }
  function crate(f,size=1){
    const w=1.1*size,h=.83*size;
    f.box(0,h*.5,0,w,h,size,wood);
    detail(()=>{
      for(const s of [-1,1]){
        f.box(0,h*.5,s*size*.505,1.17*w,.107*size,.075,cedar,0,0,Math.atan(h/w)*s);
        f.box(0,h*.5,s*size*.505,1.17*w,.108*size,.072,cedar,0,0,-Math.atan(h/w)*s);
        for(const t of [-1,1]){
          f.box(s*w*.456,h*.5,t*size*.5,.11*size,h,.11*size,timber);
          f.box(0,h*(.5+.45*s),t*size*.5,w,.09*size,.11*size,cedar);
        }
      }
    });
  }
  function cypress(f,h=7,r=.92){
    f.cyl(0,h*.157,0,r*.154,h*.385,cedar,'low');
    const col=one([0x46673a,0x325337,0x3f633e,0x4c6138]);
    f.piece('cupressus',0,0,0,r,h,r,col,random()*2);
    if(h>4.5)f.solid(0,0,.31,h);
  }
  function pine(f,h=8,r=3.3,solid=true){
    const l=.33*(random()-.5),t=h*.72;
    f.beam([0,-.5,0],[l,t,0],h*.041,0x634839);
    for(let i=0;i<4;i++){
      const a=i*H+random()*.23,x=r*.574*Math.cos(a),z=r*.574*Math.sin(a);
      f.beam([l,h*.515,0],[x,h*.817,z],.135,0x5c4231);
      f.piece('pinus',x,h*(.792+random()*.05),z,r*.689,h*.187,r*.727,
        one([0x617c3d,0x5c7935,0x566d3a,0x6a8347,0x536d37]),a);
    }
    f.piece('pinus',l,h*.927,0,r*.821,h*.169,r*.786,0x749044);
    if(solid)f.solid(0,0,h*.045,h*.91);
  }
  function hedge(f,w,d,h=.76){
    f.box(0,.1,0,w+.34,.27,d+.34,trav);
    f.box(0,h*.565,0,w,h,d,0x426644);
    const n=Math.ceil(Math.max(w,d)/1.45);
    detail(()=>{
      for(let i=0;i<n;i++){
        const k=(i+.5)/n-.5;
        f.piece('leaf',w>d?w*k:0,h*.956,d>w?d*k:0,Math.min(w*.62,1.2),h*.456,Math.min(d*.62,1.2),one([0x557c3d,0x739045,0x668d38]),random());
      }
    });
  }
  function statue(f,s=1,patina=false,collision=true){
    const c=patina?0x658778:ivory,edge=patina?0x7d9680:bright;
    f.box(0,.165*s,0,1.741*s,.33*s,1.741*s,trav);
    f.piece('masonry',0,.86*s,0,1.28*s,1.201*s,1.28*s,base);
    f.box(0,1.491*s,0,1.597*s,.225*s,1.597*s,bright);
    f.piece('statuary',0,1.576*s,0,s,s,s,c);
    f.beam([-.34*s,3.271*s,.02],[-.65*s,2.835*s,.18*s],.132*s,c);
    f.beam([-.65*s,2.835*s,.18*s],[-.06*s,3.031*s,.341*s],.113*s,c);
    f.beam([.39*s,3.31*s,.05],[.826*s,3.394*s,.31*s],.132*s,c);
    f.beam([.826*s,3.394*s,.31*s],[1.139*s,3.749*s,.33*s],.108*s,c);
    f.piece('leaf',1.14*s,3.776*s,.32*s,.124*s,.167*s,.134*s,c);
    if(!low)detail(()=>{
      f.piece('leaf',-.027*s,3.708*s,.222*s,.05*s,.08*s,.054*s,c);
      f.piece('leaf',-.06*s,3.033*s,.36*s,.145*s,.089*s,.091*s,edge,0,.12,.02);
      f.box(0,.882*s,.645*s,.922*s,.513*s,.072*s,bronze);
      for(const dy of [.768,.876,1.008])f.box(0,dy*s,.696*s,(dy===.876?.49:.699)*s,.032*s,.045*s,gold);
      for(const sign of [-1,1]){
        f.piece('leaf',sign*.087*s-.03*s,3.775*s,.209*s,.074*s,.016*s,.021*s,patina?0x4c6352:base);
        f.piece('leaf',sign*.162*s,3.876*s,.104*s,.139*s,.059*s,.119*s,bronze,0,0,sign*.314);
      }
    });
    if(collision)f.solid(0,0,.879*s,4*s);
  }
  function brazier(f,sz=1){
    f.cyl(0,.242*sz,0,.41*sz,.44*sz,base);
    f.cyl(0,.422*sz,0,.393*sz,.091*sz,trav,'low');
    if(!low)detail(()=>{
      f.cyl(0,1.463*sz,0,.239*sz,.117*sz,gold,'low');
      for(const dx of [-.267,.267])f.beam([0,1.227*sz,0],[dx*sz,1.865*sz,0],.039*sz,bronze);
    });
    f.cyl(0,1.047*sz,0,.184*sz,1.66*sz,bronze,'taper');
    f.cyl(0,1.855*sz,0,.41*sz,.31*sz,bronze,'cup');
    k.glow(()=>{
      // The scale and y of the ember are read by atmosphere's night pools.
      f.piece('leaf',0,2.191*sz,0,.251*sz,.451*sz,.228*sz,0xff8828);
      f.piece('spire',.064*sz,2.311*sz,0,.209*sz,.68*sz,.196*sz,0xff8024,0,.08,-.09);
      f.piece('spire',-.115*sz,2.108*sz,-.06*sz,.134*sz,.438*sz,.146*sz,0xffac49,.16,.22,.33);
      f.piece('leaf',.069*sz,2.082*sz,.104*sz,.218*sz,.248*sz,.21*sz,0xffdb60);
    });
    f.solid(0,0,.27*sz,2*sz);
  }
  // Reuse a single water surface across the five civic bowls.
  let water;
  function fountain(f,r=2.9){
    const s=r/2.9;
    f.cyl(0,.145*s,0,r,.28*s,base);
    f.cyl(0,.345*s,0,r*.956,.2*s,ivory);
    f.cyl(0,.488*s,0,r*.894,.145*s,0x319896);
    f.cyl(0,.31*s,0,r*.984,.065*s,bronze);
    for(let i=0;i<18;i++){
      const a=TAU*i/18;
      f.box(Math.sin(a)*r*.91,.517*s,Math.cos(a)*r*.91,r*.323,.352*s,r*.107,ivory,a);
    }
    for(let j=0;j<(low?4:8);j++){
      const a=TAU*j/(low?4:8),q=f.at(0,0,0,a);
      q.piece('low',0,.493*s,r*.971,.116*s,.119*s,.116*s,bronze,0,H);
      q.piece('rim',0,.628*s,r*.965,.319*s,.143*s,.112*s,trav);
    }
    f.cyl(0,1.378*s,0,.43*s,1.64*s,trav,'taper');
    f.cyl(0,1.77*s,0,1.458*s,.66*s,bright,'cup');
    f.cyl(0,2.139*s,0,1.402*s,.067*s,bronze);
    f.cyl(0,1.627*s,0,.603*s,.174*s,bronze,'taper');
    f.cyl(0,2.333*s,0,1.303*s,.108*s,0x4daaa4);
    f.cyl(0,2.354*s,0,1.473*s,.08*s,0x749691);
    f.cyl(0,2.404*s,0,1.352*s,.061*s,0x67c7c4);
    f.cyl(0,2.712*s,0,.26*s,.9*s,trav);
    f.cyl(0,3.053*s,0,.71*s,.4*s,ivory,'cup');
    f.cyl(0,3.405*s,0,.63*s,.045*s,0x73c7ca);
    f.cyl(0,3.496*s,0,.31*s,.175*s,bronze,'taper');
    f.piece('ball',0,3.713*s,0,.173*s,.241*s,.173*s,gold);
    f.solid(0,0,r,.83*s);
    water??=fountainWater(k);water(f,s);
  }
  function updateJets(time){k.animate(time);}
  return {text,inscription,crest,column,arch,flag,roof,amphora,crate,cypress,pine,hedge,statue,brazier,fountain,updateJets};
}
