import * as T from 'three';
import {printRig} from './sails.js';
import {finishMarine} from './surfaces.js';
import {coastSkins,coastHull,pennant} from './adventure-hulls.js';
import {PAINTS} from '../adventure-garage.js';
import {VESSELS} from '../economy-config.js';
import {Model,lerp3,prng,clamp} from './kit.js';

const black=0x34241c,keel=0x592f25,oak=0x8b4e2c,teak=0xad6635,bark=0x704126;
const flax=0xcca875,rope=0x725031,gold=0xd8a45a,ivory=0xffefcf,red=0xaa392a;
const skins={
  ...coastSkins,
  raft:    {beam:2.08,deckY:.26,hue:0x9c5e28,cloth:0xefe1ba},
  fishing: {beam:2.18,deckY:.65,hue:0x166663,cloth:0xffe6be},
  trade:   {beam:3.24,deckY:.91,hue:0xa43d2d,cloth:0xf7deae},
  sail:    {beam:3.84,deckY:1.04,hue:0x185269,cloth:0xd06839},
  large:   {beam:4.92,deckY:1.46,hue:0x803336,cloth:0xf6daab}
};
// Mast station, height, yard span, lateen flag. The ocean shader reuses the
// main rig dimensions for a coarse projected glint instead of rendering twice.
const rigSpec={
  yacht:[[.172,9.21,6.17,1]],
  raft:[[.16,2.63,1.69,0]], fishing:[[.137,4.41,3.98,1]],
  trade:[[.13,6.42,5.86,0]], sail:[[.019,9.12,6.65,0],[.338,5.36,3.85,1]],
  large:[[-.025,10.75,8.52,0],[.294,7.36,5.55,0]]
};
export const mainRig=id=>rigSpec[id]?.[0]??[0,.01,.01,0];
export function getHull(id){
  const key=id==='freighter'?'large':Object.hasOwn(skins,id)?id:'fishing';
  const cfg=VESSELS[key];
  return {id:key,length:cfg.length,speed:cfg.speed,capacity:cfg.capacity,helmZ:-cfg.length*(key==='raft'?.23:.27),...skins[key]};
}

function raftHull(m,h) {
  const rand=prng(421);
  for(let i=0;i<9;i++){
    const x=(i-4)*.223, f=rand()*.16-2,b=2-rand()*.15;
    m.rod([x,.055,f],[x,.055,b],.124,[0x925332,0x854725,0xb57136][i%3],.116,9);
    for(const z of [f-.004,b+.004]){
      m.rod([x,.055,z],[x,.055,z+Math.sign(z)*.006],.095,flax,.095,9);
      m.rod([x,.055,z],[x,.055,z+Math.sign(z)*.01],.041,oak,.04,8);
    }
    for(const z of [-1.52,1.52]){
      m.rod([x,.055,z-.04],[x,.055,z+.04],.13,flax,.13,9,false);
    }
  }
  for(const z of [-1.52,1.52]){
    m.rod([-1.07,.2,z],[1.07,.2,z],.086,oak,.087,8);
    for(const s of [-1,1]) for(let i=0;i<3;i++)
      m.rod([s*(.845+.046*i),.2,z],[s*(.885+.046*i),.2,z],.097,flax,.097,8,false);
  }
  for(let i=0;i<11;i++)m.box(0,.224,(i-5)*.24,1.69,.072,.227,i%3===0?0xc8894b:0xcd9558);
  // A pair of forked paddle rests, and a long paddle.
  for(const s of [-1,1]){
    for(const z of [-.9,.9])m.rod([s*.93,.07,z],[s*.93,.52,z],.047,bark);
    m.rod([s*.94,.42,-1.23],[s*.94,.42,1.31],.038,flax);
    m.box(s*.94,.42,-1.35,.17,.052,.62,teak);
  }
}

function shipHull(m,h) {
  const {length:L,beam,deckY:D,hue,id}=h;
  const B=beam/2, z=u=>u*L/2, large=id==='large', simple=id==='fishing';
  const sample=u=>B*(.032+.966*Math.pow(Math.max(0,1-Math.pow(Math.abs(u),2.5)),.67))*(1-.085*u);
  const lip=u=>D+.15+.024*L+Math.pow(Math.abs(u),3.7)*(.065*L+.18);
  const N=simple?18:24, layers=[
    [-D*.77,.12,keel],[-D*.32,.7,keel],[-.015,.82,0x873f2a],
    [D*.15,.9,0xc2763f],[D*.41,.966,0x7f3f25],[D*.69,1,0x9d542d],[D*.98,1.004,teak]
  ];
  const pt=(s,u,y,scale)=>[s*sample(u)*scale,y+Math.pow(Math.abs(u),6)*(.58*D),z(u)];
  for(let i=0;i<N;i++){
    const u=i*2/N-1,v=(i+1)*2/N-1;
    for(const s of [-1,1]){
      // Carvel planking with broad tumblehome at the waterline.
      for(let j=1;j<layers.length;j++){
        const [y0,w0]=layers[j-1], [y1,w1,c]=layers[j];
        m.quad(pt(s,u,y0,w0),pt(s,v,y0,w0),pt(s,v,y1,w1),pt(s,u,y1,w1),c,(i+j*3)%7===0?.91:1);
      }
      const a=pt(s,u,D*.98,1.004),b=pt(s,v,D*.98,1.004),c=[s*sample(v),lip(v),z(v)],d=[s*sample(u),lip(u),z(u)];
      m.quad(a,b,c,d,hue);
      m.rod(a,b,.034,flax,.034,5,false);m.rod(d,c,.047+L*.002,gold,.047+L*.002,6,false);
      // Inside gunwale and cross-deck rim.
      m.quad([a[0]*.91,D,a[2]],[b[0]*.91,D,b[2]],c,d,bark);
      if(i%2===0&&Math.abs(u)<.92){
        m.rod([d[0]*.926,D,d[2]],d,.053,oak,.041,6);
        if(!simple){
          const q=lerp3(a,d,.55);
          m.rod([q[0]-.025*s,q[1],q[2]],[q[0]+.03*s,q[1],q[2]],.081,gold,.081,8);
        }
      }
    }
    // Deck boards, separated by tapered caulking.
    const z1=z(u),z2=z(v),zz=z1+.012;
    m.quad([-sample(u),D-.028,z1],[sample(u),D-.028,z1],[sample(v),D-.028,z2],[-sample(v),D-.028,z2],black);
    m.quad([-sample(u),D,zz],[sample(u),D,zz],[sample(v),D,z2],[-sample(v),D,z2],i%4===0?0xac683b:0xc08246,1-(i%3)*.035);
  }
  // Upswept stems and gold ferrules. Raised port and starboard eyes at the bow.
  for(const dir of [-1,1]){
    const p0=[0,-D*.2,z(.996*dir)], p1=[0,lip(dir)+.05,z(dir)], p2=[0,lip(dir)+L*.036,z(dir*1.044)], p3=[0,lip(dir)+L*.064,z(dir*.993)];
    m.rod(p0,p1,.108,bark,.127,8);m.rod(p1,p2,.127,teak,.09,8);
    m.rod(p2,p3,.09,gold,.041,8);
    m.rod(lerp3(p0,p1,.79),lerp3(p0,p1,.85),.134,gold,.134,8);
    const hem=sample(dir);
    m.quad([-hem,.02,z(dir)],[hem,.02,z(dir)],[hem,lip(dir),z(dir)],[-hem,lip(dir),z(dir)],teak);
  }
  for(const s of [-1,1]){
    const u=.81,d=[sample(u)*s,lip(u)-.148,z(u)];
    // Carved apotropaic eye: two tapered ivory crescents with dark centre.
    const radius=.116+L*.002;
    const lens=(p,a,k)=>[p[0]+s*(k+a*.86),p[1],p[2]+a*.52];
    const outside=lens(d,.03,.008),inside=lens(d,-.014,.008);
    m.rod(inside,outside,radius,ivory,radius*.98,12);
    m.rod(outside,lens(d,.044,.008),radius*.64,0x17606b,radius*.6,10);
    m.rod(lens(d,.044,.008),lens(d,.055,.008),radius*.37,0x24252a,radius*.36,9);
    // Hand-laid mooring coil on the afterdeck.
    for(let i=0;i<3;i++){
      const radius=.12+.03*i, x=s*B*.62;
      for(let j=0;j<10;j++){
        const point=n=> [x+radius*Math.cos(n*.628319),D+.024+(.012*i),-.257*L+radius*Math.sin(n*.628319)];
        m.rod(point(j),point(j+1),.019,flax,.019,4,false);
      }
    }
    // Steering sweep, bronze binding, and paddle blade.
    const end=[s*.57*B,-.26,-L*.525], grip=[s*.43*B,D+.82,-L*.245];
    m.rod(end,grip,.067,oak,.037,8);
    m.rod(lerp3(end,grip,.2),lerp3(end,grip,.27),.075,gold,.07,8);
    m.rod(end,lerp3(end,grip,.23),.155,teak,.08,6);
    if(!simple){
      // Carved rail stanchions with stitched rope.
      let prev=null;
      for(let i=0;i<=6;i++){
        const u=(i-3)*.205,p=[s*sample(u),lip(u),z(u)],q=[p[0],p[1]+.28,p[2]];
        m.rod(p,q,.038,oak,.032,5);
        if(prev)m.rope(prev,q,.019,flax,.052,3);
        prev=q;
      }
    }
  }
  if(simple) {
    for(const u of [-.08,.22])m.box(0,D+.14,z(u),sample(u)*1.92,.1,.21,0xc98549);
  }else{
    // Framed cargo grating, brass on the hatch.
    const width=B*.81;
    m.box(0,D+.02,.039*L,width+.15,.04,1.1,keel);
    for(let i=-3;i<=3;i++)m.box(width*i/6,D+.052,.039*L,.056,.055,1.06,teak);
    for(let i=-3;i<=3;i++)m.box(0,D+.075,.039*L+i*.17,width+.12,.047,.048,oak);
    for(const s of [-1,1])m.box(s*width*.5,D+.073,.039*L,.091,.092,1.19,gold);
  }
  if(large){
    // Stern officers’ dais, below the captain's line of sight.
    for(let i=0;i<4;i++)m.box(0,D+.05+i*.1,(-.375-.018*i)*L,2.4-i*.2,.1,.29,teak);
    for(const s of [-1,1]){
      m.box(s*1.11,D+.31,-.34*L,.37,.58,.69,hue);
      m.box(s*1.11,D+.61,-.34*L,.42,.072,.74,gold);
    }
  }
}

// Each ship has a silhouette and deck furniture of its own. All dimensions
// here are local to the visual mesh, never used to displace the helm/cargo.
function detailWork(m,h){
  const {id,length:L,beam,deckY:D,hue}=h,B=beam/2;
  const span=u=>B*(.032+.966*Math.pow(Math.max(0,1-Math.pow(Math.abs(u),2.5)),.67))*(1-.085*u);
  const lip=u=>D+.15+.024*L+Math.pow(Math.abs(u),3.7)*(.065*L+.18);
  if(id==='raft'){
    // Double lashings, low woven breakwater and a brace for the bamboo mast.
    for(const s of [-1,1]){
      const root=[s*.68,.271,1.4];
      m.rod(root,[0,1.28,.64],.043,0xba7c41,.033,6);
      for(let j=0;j<3;j++)m.rod(lerp3(root,[0,1.28,.64],.037*j),lerp3(root,[0,1.28,.64],.037*j+.025),.052,flax,.052,6,false);
      for(const z of [-1.52,1.52])for(let i=0;i<4;i++){
        const x=s*(.11+i*.224);
        m.rod([x-.056,.1,z-.15],[x+.053,.28,z],.018,flax,.018,4,false);
        m.rod([x+.053,.28,z],[x-.056,.1,z+.15],.018,flax,.018,4,false);
      }
    }
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.216;
      m.rod([x,.14,1.68],[x,.542,1.82],.026,teak,.021,5);
    }
    for(let j=0;j<4;j++)for(let i=0;i<7;i++){
      const offset=(i+j)%2?.027:-.027,y=.30+j*.058,z=1.74+.021*j;
      m.rod([-.756+.216*i,y,z+offset],[-.54+.216*i,y,z-offset],.028,j%2?flax:0xbb873e,.028,5,false);
    }
    return;
  }
  for(const s of [-1,1]){
    // Recessed plank seams trace the waterline; a bronze wale frames the paint.
    const steps=24;
    for(let i=0;i<steps;i++){
      const a=i/steps*2-1,b=(i+1)/steps*2-1;
      const p=(u,v,t)=>[s*(span(u)*t+.012),D*(v+.58*Math.pow(Math.abs(u),6)),u*L*.5];
      for(const [v,t] of [[.41,.966],[.69,1]]){
        m.quad(p(a,v,t),p(a,v+.014,t),p(b,v+.014,t),p(b,v,t),0x4e2c1f);
      }
      const inset=(u,k)=>[s*(span(u)+.016),lip(u)-k,u*L*.5];
      m.quad(inset(a,.112),inset(b,.112),inset(b,.134),inset(a,.134),id==='sail'?ivory:gold);
    }
    // A bronze-bound crook at the stern, below the centre of the chase view.
    let prev=[s*.04,lip(-1)+L*.036,-L*.522];
    for(let i=1;i<=9;i++){
      const t=i/9,a=t*4.12-2.67,r=L*.04*(1-.35*t);
      const p=[s*.04,lip(-1)+.052*L+r*Math.sin(a),-L*.5+r*Math.cos(a)];
      m.rod(prev,p,.057*(1-.32*t),i%4?gold:hue,.055*(1-.32*t),5,false);
      prev=p;
    }
  }
  // Copper lanterns, part of the same PBR batch. The keeper's glass is
  // emissive; no per-ship lights or shadow maps are allocated.
  for(const s of [-1,1]){
    const u=-.592,x=s*span(u),z=u*L/2,y=lip(u);
    const p=d=>[x,y+d,z];
    m.rod(p(-.05),p(.36),.033,bark,.039,6,false);
    m.rod(p(.29),p(.36),.078,gold,.129,7,false);
    m.rod(p(.36),p(.592),.092,0xffbd38,.108,7,false);
    for(let k=0;k<4;k++){
      const dx=Math.cos(k*1.57)*.101,dz=Math.sin(k*1.57)*.101;
      m.rod([x+dx,y+.356,z+dz],[x+dx,y+.592,z+dz],.012,black,.012,3,false);
    }
    m.rod(p(.591),p(.703),.149,0x765030,.028,7);
  }
  if(id==='fishing'){
    // A knotted net held away from the hull by the cork floats.
    const net=(u,v)=>{
      const x=(u-.5)*.88-.076;
      return [span(x)+.082+.113*Math.sin(Math.PI*v),lip(x)+.034-(.28+.28*Math.sin(Math.PI*u))*v,x*L*.5];
    };
    for(let i=0;i<=12;i++){
      const p=net(i/12,0);
      if(i%2===0)m.rod([p[0],p[1],p[2]-.067],[p[0],p[1],p[2]+.072],.081,i%4?0x983925:flax,.077,7);
      if(i===12)break;
      for(let j=0;j<4;j++)for(let s=0;s<2;s++){
        const a=net(i/12,(j+s)/4),b=net((i+1)/12,(j+1-s)/4);
        m.rod(a,b,.0097,s===0?0xc6ae81:0x9c7951,.0097,3,false);
      }
      for(const v of [0,1])m.rod(net(i/12,v),net((i+1)/12,v),.018,flax,.018,4,false);
    }
    for(const u of [-.54,-.27,0,.27,.54]){
      const p=[-span(u),lip(u),L*u*.5];
      m.rod([p[0],p[1]-.042,p[2]],[p[0],p[1]+.105,p[2]],.063,bark,.052,6);
      m.rod([p[0],p[1]+.075,p[2]],[p[0],p[1]+.12,p[2]],.07,gold,.072,6);
    }
    // One spooled trawl on the port side.
    const p=[-.795,D+.16,-1.47],q=[-.795,D+.16,-.51];
    m.rod(p,q,.149,0xb68754,.134,9);
    for(let i=0;i<8;i++){
      const a=(i+.18)/8,r=.163-.013*a;
      m.rod(lerp3(p,q,a),lerp3(p,q,a+.063),r,i%3===0?rope:flax,r,7,false);
    }
  } else if(id==='trade'){
    // Sealed terracotta amphorae held in a low basket along the bulwark.
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const x=B*.776*s,z=(i-1)*.52-1.16,c=i===1?0x8e482c:0xc96a39;
      const a=(y,dx=0)=>[x+dx,D+y,z];
      m.rod(a(.02),a(.35),.098,c,.231,8,false);
      m.rod(a(.35),a(.541),.231,c,.123,8,false);
      m.rod(a(.54),a(.7),.124,c,.092,8,false);
      m.rod(a(.666),a(.718),.136,flax,.134,8);
      m.rod(a(.715),a(.756),.084,bark,.092,8);
      for(const k of [-1,1]){
        m.rod(a(.41,.174*k),a(.647,.236*k),.032,c,.026,5,false);
        m.rod(a(.647,.236*k),a(.678,.093*k),.026,c,.027,5,false);
      }
      m.rod(a(.273),a(.309),.225,black,.227,8,false);
    }
  } else if(id==='sail'){
    // Long flying bowsprit, martingale and a triangular staysail laced to it.
    const root=[0,D+.37,.343*L],tip=[0,D+1.91,.641*L],high=[0,D+5.25,.338*L];
    m.rod(root,tip,.097,oak,.046,8);
    m.rope([0,D*.66,.5*L],tip,.021,rope,.044);
    m.rope(high,tip,.017,flax,.095);
    for(const s of [-1,1])m.rope([s*.79*B,D+.4,.245*L],tip,.017,rope,.077);
    for(let j=0;j<7;j++){
      const a=j/7,b=(j+1)/7;
      const seam=(u,v)=>{
        const bottom=lerp3([0,D+1.18,.37*L],tip,u),top=lerp3(high,tip,u);
        const p=lerp3(bottom,top,v);
        p[0]=-.22*Math.sin(v*Math.PI)*(1-u);return p;
      };
      for(let i=0;i<5;i++){
        const c=i/5,d=(i+1)/5;
        m.quad(seam(a,c),seam(a,d),seam(b,d),seam(b,c),i===0?hue:j===0?gold:ivory);
      }
    }
  } else {
    // Tall fan-shaped aplustre flanking a free central helm sight line. The
    // side platforms give the Imperial freighter its own quarter-deck profile.
    for(const s of [-1,1]){
      const foot=[s*.77,D+.71,-L*.415];
      for(let i=0;i<5;i++){
        const tip=[s*(1.15+.142*i),D+2.18-.205*i,-L*(.528-.021*i)];
        const a=lerp3(foot,tip,.53);a[1]+=.31;
        m.rod(foot,a,.097,hue,.096,6,false);m.rod(a,tip,.097,gold,.034,6,false);
        m.rod(lerp3(a,tip,.65),lerp3(a,tip,.79),.077,hue,.069,6,false);
      }
      for(let i=0;i<14;i++){
        const u=(i-6.5)*.091;
        const x=span(u)*s,y=lip(u)-.262,z=u*L*.5;
        const inner=[x-.11*s,y+.047,z],outer=[x+.31*s,y-.17,z+.008];
        m.rod(inner,outer,.095,teak,.084,6,false);
        m.rod(lerp3(inner,outer,.86),outer,.095,gold,.085,6);
      }
    }
  }
}

function rigHull(m,cloth,h,patches,flags){
  const {length:L,beam:B,deckY:D,hue,id}=h;
  rigSpec[id].forEach(([offset,H,W,lateen],index)=>{
    const z=L*offset, r=.048+.005*L,sailshade=index?ivory:h.cloth;
    const head=[0,D+H,z], heel=[0,D,z],base=D+H*.294;
    m.rod(heel,head,r,oak,r*.55,10);
    for(const u of [.012,.029,.046,.74,.758,.88,.9,.953]){
      m.rod(lerp3(heel,head,u),lerp3(heel,head,u+.013),r*(1.15-.45*u),u>.8?gold:flax,r*(1.15-.45*u),7,false);
    }
    for(const s of [-1,1]){
      const foot=[s*B*.455,D+.24,z-L*.17];
      m.rope(lerp3(heel,head,.88),foot,.014+.00048*L,rope,.09);
      if(H>5.5) {
        const farFoot=[s*B*.48,D+.24,z-L*.068], top=lerp3(heel,head,.88);
        m.rope(top,farFoot,.017,rope,.09);
        for(let i=1;i<=9;i++){
          const a=lerp3(foot,top,i/11),b=lerp3(farFoot,top,i/11);
          a[1]-=.09*Math.sin(i/11*Math.PI);b[1]=a[1];
          m.rod(a,b,.013,flax,.013,4,false);
        }
      }
    }
    m.rope(lerp3(heel,head,.925),[0,D+.28+L*.048,L*.477],.015,rope,.105);
    const height=H*.577, yardY=base+height, rake=lateen?.24:index?-.16:.086;
    const P=(u,v)=>{
      const x=(u-.5)*W*(lateen?1-.97*v:1-.095*v);
      const y=base+height*v+(lateen?v*H*.068:0)+.081*H*(u-.5)*(u-.5)*(1-v);
      // The yards stay straight while adjacent panels blossom into the wind.
      const curve=Math.sin(Math.PI*v)*Math.sin(Math.PI*u);
      const folds=Math.sin(u*Math.PI*8+.55*v)*.009+Math.cos(u*Math.PI*14-.42*v)*.005;
      const oz=z+r+.044+rake*x+curve*W*(.192+folds)*(lateen?1-v:1);
      return [x,y,oz];
    };
    if(lateen) m.rod(P(-.02,0),P(.55,1.04),r*.62,bark,r*.39,7);
    else m.rod(P(-.072,1),P(1.072,1),r*.64,bark,r*.64,8);
    m.rod(P(.004,0),P(.996,0),r*.43,oak,r*.43,7);
    const N=id==='raft'?12:16,M=id==='raft'?8:10;
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){
      const a=i/N,b=(i+1)/N,c=j/M,d=(j+1)/M;
      let color=sailshade;
      if((j===0||j===M-1)&&!lateen)color=id==='sail'?gold:hue;
      if((i===0||i===N-1)&&id!=='raft')color=hue;
      if(id==='large'&&(i===2||i===N-3))color=red;
      if(id==='trade'&&j===1)color=gold;
      patches.push({start:cloth.vertexCount,a,b,c,d,ratio:W/height,lateen,W,main:index===0});
      cloth.quad(P(a,c),P(b,c),P(b,d),P(a,d),color,1-.023*(i%3)-.005*(j%2));
    }
    // Reinforcing stitches and the bridle lines between sail corners and gunwale.
    for(const a of [0,.25,.5,.75,1]){

      if(!lateen)m.rod(P(a,1),[P(a,1)[0],yardY+.12,P(a,1)[2]],.017,flax,.018,5);
    }
    for(const s of [-1,1])m.rope(P(s<0?0:1,0),[s*B*.44,D+.24,z-L*.21],.014,rope,.102);
    // A ribbon attached at both leading corners, split at the fly.
    const tip=Math.min(1.95,W*.299);
    const pennant=(u,v)=>{
      const gap=Math.max(0,(u-.72)/.28);
      const height=(.14+H*.056)*(1-.19*u);
      const x=u*tip-.34*tip*gap*(1-Math.abs(2*v-1));
      return [x,D+H-.05-v*height-.071*Math.sin(u*3.1),z-.23*u+.057*Math.sin(7*u)];
    };
    for(let i=0;i<7;i++)for(let j=0;j<3;j++){
      const a=i/7,b=(i+1)/7,c=[0,.18,.5,1][j],d=[.18,.5,1][j];
      const start=cloth.vertexCount;
      cloth.quad(pennant(a,c),pennant(b,c),pennant(b,d),pennant(a,d),j===0?gold:(id==='sail'?ivory:red));
      for(const [idx,u] of [a,b,b,a,b,a].entries())if(u)flags.push({i:start+idx,w:.152*u});
    }
  });
}

function cargoHold(h,n) {
  const m=new Model(),{deckY:D,beam:B,length:L}=h;
  const w=Math.min(.71,B*.274), lift=D+.045;
  const locations=h.id==='balsa'?[[-.251,.163,0]]:h.id==='jetski'?[[0,-.441,0]]:h.id==='canoe'?[[0,.003,0]]:h.id==='speedboat'?[[.164,.286,0],[-.164,.286,0]]:h.id==='yacht'?[[.157,.274,0],[-.157,.274,0],[.157,.274,1],[-.157,.274,1]]:h.id==='raft'?[[0,.264,0]]:h.id==='fishing'?[[0,.286,0]]:[[.246,.173,0],[-.246,.173,0],[.246,.173,1],[-.246,.173,1],[.246,-.065,0],[-.246,-.065,0]];
  const amount=Math.max(1,Math.min(locations.length,n));
  for(let i=0;i<amount;i++){
    const [u,v,k]=locations[i],x=u*B,z=v*L,y=lift+k*w*.738;
    m.box(x,y+.329*w,z,w,.655*w,.93*w,i%2?oak:teak);
    for(const s of [-1,1]){
      m.box(x+s*w*.343,y+.336*w,z,.058*w,.716*w,w,flax);
      m.box(x,y+.346*w,z+s*w*.328,w+.02,.732*w,.06*w,flax);
      m.box(x,y+.362*w,z+s*w*.477,w+.02,.047*w,.04*w,bark);
      m.rod([x-.42*w,y+.05*w,z+s*.503*w],[x+.42*w,y+.61*w,z+s*.503*w],.038*w,0xe5ac65,.038*w,5);
    }
    if(i===amount-1){
      for(let j=0;j<5;j++){
        const a=[x+w*(j-2)*.091,y+.755*w,z-w*.17],b=[a[0]+w*.141,y+.822*w,z+w*.081],c=[a[0]+w*.078,y+.883*w,z+w*.242];
        m.rod(a,b,w*.044,0xf6bd28,w*.066,6);m.rod(b,c,w*.066,0xf6ce44,w*.025,6);
      }
    }
  }
  return finishMarine(m.mesh('Cargo • lashed crates'));
}

export function cargoLevel(h,qty){
  if(!(qty>0))return 0;
  return ['balsa','jetski','canoe','raft','fishing'].includes(h.id)?1:Math.ceil(clamp(qty/h.capacity)*(h.id==='speedboat'?2:h.id==='yacht'?4:6));
}
export function cargoMesh(h,qty){return cargoHold(h,cargoLevel(h,qty));}

// Static ships at harbours use the same dimensions, woodwork and colours.
export function createVessel(id='fishing',qty=0,edition=null){
  const h=getHull(id), m=new Model(6144),cloth=new Model(768), group=new T.Group();
  if(PAINTS[edition?.paint]?.[1])h.hue=PAINTS[edition.paint][1];
  group.name='Navis • '+h.id;
  group.userData={...h};
  if(coastSkins[h.id])coastHull(m,h);
  else {
    if(h.id==='raft')raftHull(m,h);else shipHull(m,h);
    detailWork(m,h);
  }
  if(edition?.trim)pennant(m,h);
  const patches=[],flags=[];
  if(rigSpec[h.id])rigHull(m,cloth,h,patches,flags);
  group.add(finishMarine(m.mesh('Hull • '+h.id)));
  if(patches.length){
    const rig=cloth.mesh('Rig • '+h.id);
    group.billow=printRig(rig,patches,flags,h.id);
    group.add(rig);
  }else group.billow=()=>{};
  if(qty>0)group.add(cargoMesh(h,qty));
  return group;
}
