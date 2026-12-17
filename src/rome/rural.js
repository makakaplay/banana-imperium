import {PI,TAU,cedar,timber,wood,base,ivory,bronze} from './kit.js';
import {Relief} from './infra-mesh.js';

const sin=Math.sin,cos=Math.cos,clay=0x9b4432;
const straw=[0xc09248,0xb87e3c,0xe2b55a,0xe6c268,0xcba04e,0xe0bd6d];
const greens=[0x51682b,0x809533,0x546d33,0x748637,0x617c37,0x8c973c];
// This sequence deliberately does not consume any numbers from the world
// stream. More ears of corn at higher settings must not relocate an olive.
function generator(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function castra(k){
  const fabric=new Relief(k,'Castra · canvas and ties',420,-54,k.low?112:186,'cloth',true);
  const relief=new Relief(k,'Castra · trestles',420,-54,k.low?52:92);
  const shadow=new Relief(k,'Castra · ground',420,-54,k.low?51:89,'penumbra');
  function pavilion(f,sigil){
    const cloth=sigil>0?0xe1bd82:0xf1d49e;
    const stripe=sigil>0?clay:0x7d3529;
    const n=k.low?8:16;
    const zAt=i=>i/n*7.39-3.695;
    const fold=i=>.044*sin(i*3.1)+.032*sin(i*5.7)-.175*sin(i*PI/n);
    shadow.shadow(f.at(0,.024,0),7.3,9.3,.51);
    // Shared eave/ridge coordinates keep lapped sections from separating in wind.
    for(const dir of [-1,1]){
      const x=dir*2.761;
      let prev;
      for(let j=0;j<=n;j++){
        const w=zAt(j),d=fold(j);
        const row=[
          [0,3.588+d*.22,w],[x*.49,2.371+d*.88,w],
          [x*.917,1.421+d*.43,w],[x*1.014,1.212+d*.36,w],
          [x*1.021,1.067+d*.43,w],[x,.987+d*.4,w],[x,.18,w],[x*.986,-.077,w]
        ];
        if(prev)for(let i=0;i<row.length-1;i++){
          const tint=i===2||i===4||i===6?stripe:(j===1||j===n)&&i<3?0xb67945:cloth;
          const shade=(i===5?.79:i>5?.54:1)*(1+.053*sin(j*3.7));
          const v=(p,m)=>fabric.vertex(f,p,tint,shade,cos(PI*p[2]/7.39)*(m===1?.59:m===3||m===4?.31:0));
          fabric.strip(v(prev[i],i),v(row[i],i),v(row[i+1],i+1),v(prev[i+1],i+1));
        }
        prev=row;
      }
      for(const z of [-3.6,0,3.6]){
        relief.rod(f,[x,1.2,z],[x*1.239,.084,z],.019,0x986842,4);
        relief.rod(f,[x*1.235,-.05,z],[x*1.283,.21,z],.054,wood,5);
      }
      for(const sign of [-1,1]){
        const end=3.693*sign,edge=[x,1.186,end],crest=[0,3.609,end];
        const foot=sign===1?1.07*dir:0;
        fabric.tri(f,crest,edge,[foot,.021,end],cloth,.94);
        fabric.tri(f,edge,[x,.021,end],[foot,.021,end],cloth,.87);
        relief.rod(f,[x,-.078,end],[x,1.32,end],.064,wood);
        relief.rod(f,[x,1.206,end],crest,.045,timber);
        if(sign>0){
          // Recessed entrance, gathered curtains and piping.
          fabric.tri(f,crest,[foot,.022,end],[0,.022,end-.47],0x281e17,.55);
          fabric.tri(f,crest,[foot,.022,end+.018],[dir*1.97,.022,end+.025],stripe,.85);
          relief.rod(f,[0,3.552,end+.022],[foot,.021,end+.047],.027,0xe3af5e,4);
          relief.rod(f,[dir*.79,1.283,end+.042],[dir*1.21,1.283,end+.042],.043,0xba8e51);
        }
      }
    }
    f.beam([0,3.58,-3.96],[0,3.58,3.96],.069,wood);
  }
  function quarters(f){
    f.piece('wall',0,1.83,0,15.4,3.891,6.129,0xd4a16d);
    f.piece('masonry',0,.23,0,15.63,.66,6.285,base);
    f.box(0,3.436,0,15.56,.227,6.263,cedar);
    for(const dir of [-1,1]){
      for(const side of [-1,1]){
        f.piece('timber',7.54*dir,1.968,3.064*side,.23,3.458,.259,timber);
        const x=dir*(side>0?6.311:3.022);
        f.piece('aperture',x,2.028,-3.075,1.386,1.261,.57,ivory,PI);
      }
      for(const v of [-1,1]){
        f.piece('aperture',7.71*dir,1.97,v*1.476,1.3,1.506,.55,ivory,dir*PI/2);
      }
      f.piece('aperture',2.52*dir,2.162,3.081,1.438,1.233,.52,ivory);
    }
    for(const x of [-5,0,5]){
      const g=f.at(x,0,3.141);
      g.piece('timber',0,1.35,0,1.9,2.82,.198,0x744829);
      g.box(0,2.868,.062,2.399,.224,.364,cedar);
      g.box(0,.075,.27,2.111,.131,.772,base);
      g.box(0,1.42,.101,.038,2.667,.018,cedar);
      for(const y of [.417,2.451])g.box(0,y,.121,1.94,.101,.065,bronze);
      for(const side of [-1,1]){
        g.box(side*1.024,1.416,.041,.161,2.89,.322,cedar);
        for(const y of [.417,2.451])relief.rod(g,[side*.685,y,.151],[side*.685,y,.187],.037,0xd5a45e,4);
      }
    }
  }
  function finish(){fabric.finish();relief.finish();shadow.finish();}
  return {pavilion,quarters,finish};
}

export function farms(k){
  const {ground,ctx,low,one}=k;
  const rnd=generator(8732);
  const canopy=new Relief(k,'Ager · trellises',500,23,low?121:223,'cloth',true);
  const garlands=new Relief(k,'Ager · vineyard bower',500,23,low?114:171,'harvest');
  const foot=new Relief(k,'Ager · vineyard contact',500,23,low?53:83,'penumbra');
  const nodes=new Relief(k,'Ager · fruit and vine leaves',500,23,low?39:73,'cloth');
  const field=new Relief(k,'Ager · furrows and sheaves',484,68,low?133:219,'cloth');
  const foliage=new Relief(k,'Ager · palmate leaves',500,23,low?47:79,'harvest');
  const ears=new Relief(k,'Ager · ripe wheat',484,68,low?62:87,'harvest');

  function vine(x,z,i,j){
    const f=ground(x,z);
    const color=one([0x628137,0x637c33,0x88983d,0x547b45]);
    const dy=(dx,dz=0)=>ctx.height(x+dx,z+dz)-f.y;
    const Y=(dx,dz=0)=>1.434+dy(dx,dz)+.061*sin((x+dx)*1.734+z);
    const xt=(rnd()-.5)*.371;
    const postY=Y(xt)+.432;
    canopy.rod(f,[xt,-.2,0],[xt+.067,postY,.063],.088,cedar,5,.057);
    canopy.rod(f,[xt,postY,.056],[xt+.005,postY+.082,.055],.06,0x9f7243,5,.012);
    const trellis=[[ -2.502,Y(-2.502)+.18,0],[2.502,Y(2.502)+.18,0]];
    canopy.rod(f,...trellis,.043,wood,4);
    // Dark inner leaves below, yellow green tips on top. The seven rows fit
    // the actual hillside and maintain the original clear walking lanes.
    const n=low?4:7;
    let last=null,edges=null;
    for(let b=0;b<=n;b++){
      const delta=-2.5+5*b/n,y=Y(delta),wide=.545+.215*rnd(),h=.306+.165*rnd();
      const p=[[-wide*.39,-.218,.29],[-wide*.552,.047,.31],[-wide*.174,h*.446,.47],[wide*.52,.056,.39],[wide*.41,-.264,.35]];
      const margin=[[-wide*.86,-.472],[-wide,.074],[wide*.015,h*1.234],[wide,.04],[wide*.775,-.446]].map(([u,a])=>[delta,y+a,u]);
      if(edges){
        for(let l=0;l<4;l++){
          const b=l<2?l:l+1,t=l<2?l+1:l;
          garlands.blade(f,[edges[b],margin[b],margin[t],edges[t]],color,2,.542);
        }
      }
      edges=margin;
      const band=p.map(([dz,a,v])=>canopy.vertex(f,[delta,y+a,dz],color,v*(.8+.28*rnd()),a>0?.36:0));
      if(last)for(let p=0;p<band.length;p++){
        const q=(p+1)%band.length;canopy.strip(last[p],band[p],band[q],last[q]);
      }
      if(b===0||b===n)for(let l=1;l<band.length-1;l++)canopy.tris.push(band[0],band[l],band[l+1]);
      last=band;
    }
    for(const side of [-1,1]){
      const branch=side*(.83+rnd()*.82);
      nodes.rod(f,[xt,.72,.025],[branch,Y(branch)-.237,.19*side],.047,0x684d29,4,.021);
      const fruit=side*(.64+rnd());
      const g=f.at(fruit,Y(fruit)-.39,.492*side);
      const grape=(i+j)%3?0x713e67:0x95ab42;
      nodes.rod(g,[0,-.071,0],[.045,.286,-.16*side],.023,wood,4);
      nodes.pot(g,[[-.342,.015],[-.172,.081],[-.03,.139],[.091,.081]],grape,5);
      if(!low)for(let l=0;l<4;l++){
        const d=(l%2?1:-1)*.059;
        nodes.pot(g.at(d,-.129*(l>1)-.022,.094*side),[[-.064,.01],[0,.077],[.072,.013]],l%2?grape:0x735272,4);
      }
    }
    for(let l=0;l<(low?20:39);l++){
      const u=rnd()*4.95-2.475,side=l%2?-1:1,span=.228+rnd()*.183;
      const dz=(.214+rnd()*.202)*side,base=Y(u)+.183+.172*rnd();
      const c=greens[Math.floor(rnd()*greens.length)];
      const a=[u-span,base+.04,dz*.083],b=[u+span,base,dz*.093];
      const c1=[u+span+.138,base-span*.51,dz+side*span*1.1];
      const d=[u-span+.114,base-span*.82,dz+side*span];
      foliage.blade(f,[a,b,c1,d],c,1,.39);
      if(!low&&l%3===0){
        foliage.blade(f,[[u-span,base-.456,d[2]],[u+span,base-.372,c1[2]],[u+span*.85,base,dz*.624],[u-span*.719,base+.063,dz]],c,1,.33);
      }
    }
    for(const dir of [-1,1]){
      const shadow=(x,z,a)=>foot.vertex(f,[x,dy(x,z)+.034,z],0x302319,a);
      foot.strip(shadow(-2.499,0,.49),shadow(-2.499,1.176*dir,.019),shadow(2.499,1.176*dir,.019),shadow(2.499,0,.49));
    }
    garlands.section(f,5.39,3.271,2.38);
    canopy.section(f,5.25,2.95,2.16);nodes.section(f,5.3,2.77,2.16);
    foliage.section(f,5.97,2.95,2.29);
  }

  function grain(x,z,i,j){
    const f=ground(x,z),dx=3.568,dz=2.078;
    // Inexpensive, irregular swathes form a continuous distant field.
    function h(u,v){return ctx.height(x+u,z+v)-f.y;}
    const rows=low?4:6;
    for(let r=0;r<rows;r++){
      const v=-dz+(2*dz/rows)*(r+.5);
      const tint=straw[(i*3+j+r)%straw.length];
      let prev,blades;
      for(let s=0;s<=4;s++){
        const u=(s/2-1)*dx,base=h(u,v),height=.132+.087*rnd();
        const b=[field.vertex(f,[u,base-.097,v-.274],0x845924,.72),
          field.vertex(f,[u,base+height,v+.056],tint,1.08,.46),
          field.vertex(f,[u,base-.097,v+.283],0x866029,.77)];
        if(prev)for(let p=0;p<2;p++)field.strip(prev[p],b[p],b[p+1],prev[p+1]);
        prev=b;
        const bend=(rnd()-.5)*.367,hi=.71+.321*rnd();
        const pair=[[u,base-.046,v+bend],[u+.023,base+hi,v+bend+.126]];
        if(blades)ears.blade(f,[blades[0],pair[0],pair[1],blades[1]],tint,0,1.17);
        blades=pair;
      }
    }
    // A second, sparser cross-grain direction prevents a striped profile
    // when sighting down a furrow.
    for(let l=0;l<(low?7:16);l++){
      const u=(rnd()*2-1)*(dx-.25),v=(rnd()*2-1)*(dz-.62);
      const c=straw[Math.floor(rnd()*straw.length)],a=h(u,v-.61),b=h(u+.21,v+.62);
      ears.blade(f,[[u,a-.063,v-.61],[u+.21,b-.063,v+.62],[u+.22,b+.872,v+.72],[u+.015,a+.81,v-.59]],c,0,.93);
    }
    ears.section(f,7.88,2.58,5.07);
    if(i===2||i===4){
      const offset=(rnd()-.5)*.692;
      const p=f.at(offset,h(offset,0),0);
      const r=.65+rnd()*.21;
      field.pot(p,[[-.045,r,0x90672b],[.74,r*.632],[.796,r*.642,0x6f4a27],
        [.864,r*.633,0x82572d],[1.359,r*.928],[1.439,r*.704],[1.487,.004]],0xe4b456,low?7:10);
      for(let a=0;a<15;a++){
        const angle=(a+rnd()*.38)*TAU/15;
        const t=cos(angle)*r,q=sin(angle)*r,h=1.392+rnd()*.341;
        const from=field.vertex(p,[t*.532,.83,q*.532],0xa87a3d);
        const to=field.vertex(p,[t,h,q],0xf3cb67,1.09,.49);
        const end=field.vertex(p,[t*.526+q*.449,1.411,q*.546-t*.445],0xe8c666,1.14,.47);
        field.tris.push(from,to,end);
      }
    }
    field.section(f,7.88,2.58,5.07);
  }
  return {vine,grain,finish(){canopy.finish();garlands.finish();nodes.finish();foot.finish();foliage.finish();field.finish();ears.finish();}};
}

export function olive(k,t,h,r){
  const tint=k.one([0x647d51,0x728d5d,0x7b925a,0x46694b]),yaw=k.random()*3;
  const f=t.at(0,0,0,yaw);
  // Angled trunk, a forked habit and offset canopies instead of a ball on a pole.
  const crotch=[.134,h*.373,.073];
  f.beam([-.067,-.152,-.102],crotch,.262,0x624732);
  f.beam(crotch,[-r*.37,h*.721,.134],.174,0x745a3c);
  if(!k.low)f.beam(crotch,[r*.479,h*.618,-.54],.147,0x674832);
  f.piece('pinus',-.14*r,h*.782,.021,r*.986,h*.319,r*.849,tint,0,.048,.125);
  if(!k.low)f.piece('pinus',r*.421,h*.671,-.261,r*.706,h*.253,r*.661,0x7f9054,.086,0,-.165);
}
