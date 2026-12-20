import {PI,H,TAU,trav,ivory,bright,rust,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './kit.js';
import {Relief} from './infra-mesh.js';

function velum(sheet,f,w,col,kind,index,low){
  // A sagging fabric ridge, bias-cut contrast edging, scalloped valance and
  // a slightly irregular stripe repeat. Shared seams receive identical wind.
  const bands=kind===1?9:7,steps=low?3:6,segs=bands*steps;
  const span=w*.5, amplitude=.22+.055*(index%3),drop=kind===1?.37:.25;
  const pale=[0xf1dfae,0xecc88a,0xf0dcba,0xe8cda0][index%4];
  const edge=[0x622934,0x522231,0x684329,0x234f50][kind];
  function corner(i,j){
    const t=i/segs,arc=Math.sin(PI*t),ripple=Math.sin(t*TAU*bands);
    const x=(t-.5)*w;
    const y=[3.03,3.55,4.27,3.75,3.32,3.075,3.03,2.95,2.90-drop*Math.sin(PI*(i%steps)/steps)][j];
    const z=[-1.6,-.84,0,.62,1.22,1.745,1.767,1.789,1.767][j];
    return [x,y-amplitude*arc + ripple*(j<5?.027:.04),z+(j>4?.06*ripple:.023*ripple)];
  }
  for(let i=0;i<segs;i++){
    const band=Math.floor(i/steps);
    const c=band%2===0?col:pale;
    for(let j=0;j<8;j++){
      const tone=j===5?edge:j===6?0xd9a85d:c;
      const weight=j=>j<4?0:j===4?.09:j===5?.26:j===8?1:.43;
      const light=(v,j)=>.88+.12*Math.cos(v*TAU/steps)+(j===2?.095:0)-(j===8?.13:0);
      const put=(v,j)=>sheet.vertex(f,corner(v,j),tone,light(v,j),weight(j));
      sheet.strip(put(i,j),put(i,j+1),put(i+1,j+1),put(i+1,j));
    }
  }
  // Narrow drapes on the rear rail frame the vendors instead of closing the stall.
  for(const s of [-1,1]){
    const x=span*s,frame=f.at(x*.67,0,-1.207);
    const broad=kind===3?.89:.51;
    const pattern=s<0?edge:col;
    for(let i=0;i<6;i++){
      const x0=(i/3-1)*broad,x1=((i+1)/3-1)*broad;
      const p=(n,y)=>[n,y+.044*Math.cos(8*n),.108*Math.sin(n*8+y*.34)];
      for(const [a,b,tint] of [[.27,.41,pattern],[.41,.47,gold],[.47,.66,col],[.66,.72,pale],[.72,2.8,pattern],[2.8,2.92,pale],[2.92,3.14,col]]){
        const shade=i%2?.6:.95;
        sheet.quad(frame,p(x0,a),p(x1,a),p(x1,b),p(x0,b),tint,shade);
      }
    }
  }
}
function rug(m,f,col,kind,low){
  const half=kind===1?1.12:.84;
  const y0=.108;
  const embroidered=kind===0||kind===1?0xefcc80:0xf6ecbf;
  const dark=[0x103f45,0x652429,0x7d4928,0x38283c][kind];
  const x=half;
  const band=(l,r,b,t,c,z)=>m.quad(f,[l,b,z],[r,b,z],[r,t,z],[l,t,z],c);
  band(-x,x,y0,1.046,col,0);
  for(const s of [-1,1]){
    const t=s===1?1:-1;
    band((x-.14)*t,(x-.043)*t,y0,1.03,dark,.004);
    band((x-.055)*t,(x-.026)*t,y0,1.03,embroidered,.01);
    band((x-.167)*t,(x-.136)*t,y0,1.03,embroidered,.01);
  }
  for(const y of [.15,.222,.898,.949])band(-x+.13,x-.13,y,y+.027,embroidered,.011);
  for(let i=-1;i<=1;i++){
    const u=i*.52*half,size=(i?.15:.265);
    for(const [r,z,c] of [[size,.012,embroidered],[size*.74,.015,dark],[size*.44,.018,col],[size*.22,.021,embroidered]]){
      m.quad(f,[u-r,.566,z],[u,.566-r,z],[u+r,.566,z],[u,.566+r,z],c);
    }
  }
  if(!low)for(let j=0;j<22;j++){
    const u=(j/21-.5)*1.89*half;
    m.tri(f,[u-.024,y0,0],[u+.023,y0,0],[u+.017,.038+.015*Math.sin(j),.02],j%3===0?dark:embroidered);
  }
}
function produce(m,f,hue,kind,low){
  const n=low?7:11;
  const edge=0xb97838,reed=0xe1b270;
  m.pot(f,[[0,.247,edge,.54],[.055,.282,edge],[.207,.363,reed],[.247,.367,edge],[.273,.381,reed],[.293,.367,reed],[.276,.311,0x90542c],[.242,0,0x754427]],edge,n);
  if(!low){
    for(let j=0;j<n;j++){
      const a=j*TAU/n+f.a,t=Math.sin(a),s=Math.cos(a);
      m.rod(f,[.283*t,.051,.283*s],[.366*t,.246,.366*s],.013,edge,3);
    }
  }
  const slots=low?5:7;
  for(let i=0;i<slots+1;i++){
    const a=TAU*i/slots,center=i===slots;
    const h=center?.424:.306+.017*Math.sin(i*2.7);
    const p=f.at(center?0:.225*Math.sin(a),h,center?0:.215*Math.cos(a),a);
    const r=(low?.146:.119)+.008*Math.cos(a*4),height=r*(kind===1?1.37:kind===2?.84:1);
    // Figs, apples and quinces: broad shoulder with a stem, not a scaled sphere.
    m.pot(p,[[-height*.75,.04,hue,.68],[0,r,hue,.93+.15*Math.sin(i)],[height*.73,r*.72,hue,1.09],[height*.9,.001,hue,.89]],hue,low?4:6);
    if(!low||center){
      m.rod(p,[0,height*.75,0],[0,height+.033,.019],.013,cedar,3,.008);
      if(i%2===0)m.tri(p,[0,height,.01],[.043,height+.043,.059],[-.016,height+.059,.137],0x526427);
    }
  }
}
function jug(m,f,s,col,low){
  const n=low?7:11;
  const profile=[[0,.152,col,.6],[.093,.165,col],[.292,.248,col],[.393,.287,col],
    [.471,.289,col],[.49,.288,bright],[.524,.284,bright],[.54,.274,ink],
    [.637,.16,col],[.748,.108,col],[.844,.131,ochre],[.866,.137,col],[.852,.088,ink],[.79,0,ink]];
  m.pot(f,profile.map(([y,r,c,q])=>[y*s,r*s,c,q]),col,n);
  for(const sign of [-1,1]){
    const arc=[[.12,.78],[.236,.779],[.283,.723],[.273,.622],[.237,.548]];
    for(let j=0;j<arc.length-1;j++){
      const point=k=>[sign*arc[k][0]*s,arc[k][1]*s,0];
      m.rod(f,point(j),point(j+1),s*.028,col,low?3:5);
    }
  }
}
const ochre=0xc28245;
function textiles(m,f,low){
  const bolts=[0xaf4031,0x2d7377,0xb28742,0x745377,0x3f5069];
  for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
    const col=bolts[(i+j*2)%bolts.length],g=f.at((i-.5*(3-j))*.416,.213+.324*j,0,0);
    const n=low?6:9;
    for(const [start,end,r,c] of [[-.467,.443,.201,col],[.449,.453,.178,bright],[.46,.468,.144,col],[.47,.48,.058,timber]]){
      m.rod(g,[0,0,start],[0,0,end],r,c,n);
      if(c!==col||end===.468)for(let q=0;q<n;q++){
        const point=t=>[r*Math.sin(TAU*t/n),r*Math.cos(TAU*t/n),end];
        m.tri(g,[0,0,end],point(q+1),point(q),c);
      }
    }
    for(const z of [-.244,.143])m.rod(g,[0,0,z],[0,0,z+.036],.204,ochre,n);
    for(let q=0;q<n;q++){
      const point=t=>[.201*Math.sin(TAU*t/n),.201*Math.cos(TAU*t/n),.444];
      m.tri(g,[0,0,.444],point(q+1),point(q),col);
    }
  }
}
function measure(m,f,low){
  m.pot(f,[[0,.245,0x77482d],[.061,.235,bronze],[.096,.117,gold],[.13,.052,bronze],[1.113,.036,gold],[1.192,0,bronze]],gold,low?6:11);
  m.rod(f,[-.585,1.048,0],[.585,1.092,0],.028,bronze,5);
  for(const s of [-1,1]){
    const p=f.at(s*.476,.501+s*.025,0);
    m.pot(p,[[0,.011,bronze],[.032,.155,bronze],[.091,.227,gold],[.123,.23,gold],[.117,.204,gold],[.034,0,bronze]],bronze,low?6:11);
    for(let i=0;i<3;i++)m.rod(p,[0,.57,0],[Math.cos(TAU*i/3)*.214,.118,Math.sin(TAU*i/3)*.214],.012,0xc0a469,3);
  }
}

export function bazaar(k,a,x,z,port=false){
  const low=k.low,near=low?34:k.high?63:48;
  const cloth=new Relief(k,'Via · stitched awnings',x,z,port?132:166,'cloth',true);
  const props=new Relief(k,'Via · terracotta, scales and bolts',x,z,near);
  const shade=new Relief(k,'Via · arcade contact',x,z,near+13,'penumbra');
  function stand(f,col,kind=0,sign='',n=0){
    const w=kind===1?6.24:5.52,dx=w*.5-.22,front=1.037;
    const lining=[0x204c51,0x78282d,0x6a4830,0x553751][kind];
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        f.box(dx*s,1.55,1.24*t,.141,3.12,.156,cedar);
        f.box(dx*s,.104,1.24*t,.265,.223,.275,bronze);
        f.solid(dx*s,t*1.24,.104,3.35);
        if(!low)for(const y of [2.91,3.013,3.096])props.pot(f.at(dx*s,y,1.24*t),[[0,.119],[.051,.119]],0xccad7c,6);
      }
      f.box(0,2.805,s*1.24,w-.247,.114,.132,timber);
      f.beam([s*dx,3.038,1.23],[s*dx,4.055,0],.074,wood);
      f.beam([s*dx,3.038,-1.23],[s*dx,4.055,0],.074,wood);
      f.beam([s*dx,2.418,1.24],[s*(dx-.723),2.806,1.24],.056,cedar);
    }
    velum(cloth,f,w,col,kind,n,low);
    f.box(0,3.837,0,w-.244,.121,.156,cedar);
    f.piece('timber',0,.496,front,w-.685,.923,.932,wood);
    f.piece('timber',0,.985,front,w-.521,.103,1.055,0xc09156);
    f.block(0,front,w-.66,.936,1.19);
    for(const y of [.137,.827])f.box(0,y,1.532,w-.651,.11,.08,cedar);
    for(let i=0;i<7;i++)f.box((i-3)*(w-.789)/6,.501,1.541,.055,.789,.068,timber);
    rug(props,f.at(0,0,1.603),col,kind,low);
    if(sign){
      const label=f.at(0,3.436,1.886);
      a.inscription(label,sign,w*.644,.641,lining,bright);
      for(const s of [-1,1]){
        props.rod(label,[s*w*.264,.341,0],[s*w*.264,.39,-1.886],.018,cedar,4);
        for(const y of [-.187,.187])props.rod(label,[s*w*.296,y,.07],[s*w*.296,y,.143],.04,gold,6,.019);
      }
    }
    // Reed-wrapped pillars and hammered enamel rosettes at the ends
    // of the counter; stay in the same near-only stall batch.
    for(const dir of [-1,1]){
      const pillar=f.at(dx*dir,0,1.24);
      props.pot(pillar,[[.961,.133,bronze],[1.021,.133,bronze],[1.055,.128,gold],
        [1.207,.126,lining],[1.246,.135,gold],[1.261,.113,bronze]],gold,6);
      const ox=dir*(dx-.433);
      for(const [r,z,c] of [[.265,1.603,lining],[.195,1.608,gold],[.133,1.613,col],[.055,1.618,bright]]){
        props.quad(f,[ox-r,.49,z],[ox,.49-r,z],[ox+r,.49,z],[ox,.49+r,z],c);
      }
    }
    const p=f.at(0,1.037,front);
    if(kind===1||kind===0){
      measure(props,p.at(-1.25,0,0),low);
      produce(props,p.at(.09,0,0),0xe68c27,2,low);
      produce(props,p.at(1.05,0,0),0xb93323,0,low);
      if(kind===1)produce(props,p.at(2.021,0,0),0x92a637,1,low);
    }else if(kind===2){
      for(let i=-2;i<=2;i++){
        const y=k.random();
        jug(props,p.at(.836*i,0,0,.123*i),.67+y*.634,
          [0xc17342,0x386f76,0x9e4228,0x48615b,0xcd9253][(i+2+n)%5],low);
      }
    }else{
      const sellCloth=n===1||n===5;
      for(let i=-2;i<=2;i++){
        const hue=k.one([0x96a64d,0xc74a2e,0xe8a63b,0x6a426d]);
        if(sellCloth&&Math.abs(i)<2)continue;
        produce(props,p.at(.91*i,0,0),hue,(i+2)%3,low);
      }
      if(sellCloth)textiles(props,p,low);
    }
    if(!low){
      a.crate(f.at(-dx+.49,0,-.862),.919);
      jug(props,f.at(dx-.451,0,-.647),1.124,terracotta,low);
    }
    if(!port){
      shade.shadow(f.at(0,.036,.52),w+1.12,4.28,.6);
      props.section(f,w+.21,4.28,4.45);
      cloth.section(f,w+.31,4.6,4.51);
    }
  }
  function finish(){cloth.finish();props.finish();shade.finish();}
  return {stand,finish,shade};
}
