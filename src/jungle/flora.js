import {isPlotGround} from '../sweet-build.js';
import * as T from 'three';
import { TILE,botanicalMaterial } from './herbarium.js';
import { Kit,TAU,PI,sin,cos,polar,at,between,pick,seed,matrix,instances,finishInstances } from './kit.js';
const greens=[0x74a632,0x95bd41,0x30995d,0x5ba745,0x228260,0x82b632];
const canopyColors=[0x3c8b51,0x67a83d,0x248869,0x629f40,0x8db944,0x227556];
const palms=[0x379b50,0x23896b,0x84b341,0xb6c936,0x53a146];
const center=[0,0,0];

// Each frond is a ribbed, arcing midline with independently split and twisted margins.
export function blade(k,p,a,l,h,drop,w,col,r,kind='banana',steps=7){
  const turn=r(-.23,.23),twist=r(-.55,.55),flat=kind==='simple',frond=kind==='frond';
  const point=t=>polar(p,l*t,a+turn*t,h*t-drop*t*t);
  for(let i=0;i<steps;i++){
    const t=i/steps,u=(i+1)/steps,aa=a+turn*(t+u);
    const a0=point(t),b0=point(u),wt=w*(.04+sin(t*PI)**.65),wu=w*(.04+sin(u*PI)**.65);
    const bend=frond?.38:kind==='banana'?.12:.08;
    for(const side of [-1,1]){
      const slot=!flat&&i>1&&i<steps-1&&(frond||r()<.48);
      const edge=polar(a0,wt,aa+side*PI/2-bend*side,wt*(twist*side-.27));
      const tail=polar(b0,wu,aa+side*PI/2-bend*side,wu*(twist*side-.27));
      const c0=slot?between(edge,tail,frond?.25:.14):edge;
      const light=(side>0?1.06:.84)*r(.89,1.08);
      k.quad(a0,c0,tail,b0,col,light*(.45+t*.7),light*(.48+u*.72),t,u);
      if(kind==='banana'&&!flat&&i>1&&i<steps-1){
        // Alternate veins meet the central spine.
        k.tri(a0,between(a0,b0,.06),between(c0,tail,.32),0x9bba54,.86,t);
      }
    }
    if(kind==='banana'&&i<steps-1)k.bar(a0,b0,.024*(1-t),.021*(1-u),0xabc96a,3);
  }
}
/** UVs are assigned as each branch is made, with a small bleed guard. Stalks
 * and leaves share one atlas, so each species only needs one instanced draw. */
class Botanical extends Kit {
  constructor(){super();this.uv=[];}
  point(p,c,k,s,tile,u,v){
    this.v(p,c,k,s);
    const pad=tile>3 ? 10/256 : .012, span=1-2*pad;
    this.uv.push(((tile%4)+pad+span*u)*.25,((tile>>2)+pad+span*v)*.25);
  }
  panel(a,b,c,d,tile,col,ka,kb,wa,wb,u0=0,u1=1,v0=0,v1=1){
    this.point(a,col,ka,wa,tile,u0,v0);this.point(b,col,ka,wa,tile,u1,v0);this.point(c,col,kb,wb,tile,u1,v1);
    this.point(a,col,ka,wa,tile,u0,v0);this.point(c,col,kb,wb,tile,u1,v1);this.point(d,col,kb,wb,tile,u0,v1);
  }
  // Pole segments share a tapered ring. Scars, fluting, and colour vary on
  // the same contour at every height, rather than a stack of visible cones.
  trunk(path,n,col,tile,r){
    const cuts=Array.from({length:n},()=>r(.88,1.12));let old;
    for(let i=0;i<path.length;i++){
      const [p,w,shade=1]=path[i],ring=cuts.map((k,j)=>polar(p,w*k,TAU*j/n+i*.05));
      if(old)for(let j=0;j<n;j++){
        const a=j,b=(j+1)%n,uv=(j%3)/3,amt=cuts[j]**2;
        this.panel(old[a],old[b],ring[b],ring[a],i===1&&tile===TILE.bark?TILE.moss:tile,col,
          path[i-1][2]*amt,shade*amt,0,0,uv,uv+1/3,0,1);
      }
      old=ring;
    }
  }
  branch(a,b,w,t,col,n=5,tile=TILE.bark,light=1){
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u=new T.Vector3(Math.abs(axis.y)>.96?1:0,Math.abs(axis.y)>.96?0:1,0).cross(axis).normalize();
    const v=new T.Vector3().crossVectors(axis,u);
    let pa,pb;
    for(let i=0;i<=n;i++){
      const s=sin(i*TAU/n),c=cos(i*TAU/n);
      const x=u.x*c+v.x*s,y=u.y*c+v.y*s,z=u.z*c+v.z*s;
      const qa=at(a,w*x,w*y,w*z),qb=at(b,t*x,t*y,t*z);
      if(i)this.panel(pa,qa,qb,pb,tile,col,.77*light,light,0,0,(i-1)/n,i/n);
      pa=qa;pb=qb;
    }
  }
  geometry(){
    const geo=super.geometry();geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    return geo;
  }
}

// A curved rachis with independently twisting and drooping tips. Split both
// sides of a broad lamina at the raised central vein when close to the camera.
function plume(k,p,a,l,h,drop,w,col,r,tile,steps=4,fold=true,strength=1,light=1){
  const palm=tile===TILE.coconut,wide=tile===TILE.banana;
  const turn=r(-.28,.28),roll=r(-.48,.48),sag=palm?.58:wide?.32:.21;
  let left,right,middle,shade,wind;
  for(let i=0;i<=steps;i++){
    const t=i/steps,angle=a+turn*t,twist=roll*(.11+1.3*t);
    const crest=Math.sin(t*PI);
    // The ribs curl at the tip. Their two margins catch light separately.
    const tip=palm?.21:wide?.165:0;
    const m=polar(p,l*t,angle,h*t-drop*t*t+tip*crest);
    const q=polar(m,w,angle-PI/2,-w*(sag*(.2+.8*crest)+twist));
    const b=polar(m,w,angle+PI/2,-w*(sag*(.2+.8*crest)-twist));
    const s=(.46+.86*t+.072*crest)*light,g=strength*(.025+t*.975);
    if(i){
      const v=(i-1)/steps;
      if(fold){
        k.panel(left,middle,m,q,tile,col,shade,s,wind,g,0,.5,v,t);
        k.panel(middle,right,b,m,tile,col,shade*.88,s*.88,wind,g,.5,1,v,t);
      }else k.panel(left,right,b,q,tile,col,shade,s,wind,g,0,1,v,t);
    }
    left=q;right=b;middle=m;wind=g;shade=s;
  }
}

function coconut(r,full=true,lean=-.55){
  const k=new Botanical(),n=full?8:3;
  const P=t=>[lean*(1.34*t*t+.48*sin(t*PI)),8.5*t-.15,.61*sin(t*PI)];
  const trunk=[];
  for(let i=0;i<=n;i++){
    const t=i/n;trunk.push([P(t),.27-.13*t+(i===0?.12:0)+(i===n?.085:0),.67+.40*t]);
  }
  k.trunk(trunk,full?8:4,0xad7951,TILE.palmTrunk,r);
  const crown=P(1);
  if(full)for(let i=0;i<5;i++){
    const a=TAU*i/5,b=polar(crown,.23,a,-.25),c=polar(crown,.28,a,-.12);
    k.branch(at(b,0,-.12,0),b,.04,.127,0xbb8436,5,TILE.sheath);
    k.branch(b,c,.127,.067,0xb49b34,5,TILE.sheath);
  }
  const count=full?16:10;
  for(let i=0;i<count;i++){
    const t=i/count,a=i*2.3999,up=r(2.9,4.35)+t*2.3;
    plume(k,at(crown,0,t*.32,0),a,r(3.97,4.96)*(1-.38*t),up,up+2.86-5.73*t,full?.82:.97,
      i===0&&lean>0?0x9a7236:pick(r,palms),r,TILE.coconut,full?5:2,full,1.28,.96+t*.26);
  }
  return k;
}

// Multiple oblique cutouts around each fork. Both near and distant LODs have
// gaps in the crown and ragged leaf outlines, especially when viewed from below.
function crown(k,p,s,r,full,col){
  const heading=r(0,TAU),count=full?7:4;
  for(let i=0;i<count;i++){
    const a=heading+i*2.39996,scale=s*r(.73,1.18),c=polar(p,i===0?0:s*r(.19,.62),a,s*r(-.23,.27));
    const slope=i===0?.26:i%2===0?.48:-.72,high=scale*slope;
    const south=polar(c,-scale,a,-high),north=polar(c,scale,a,high);
    const w=scale*(i%2?.84:1.04),side=a+PI/2;
    const shade=r(.69,1.29),twist=scale*.24*cos(a);
    k.panel(polar(south,-w,side,-twist),polar(south,w,side,twist),polar(north,w,side,-twist),polar(north,-w,side,twist),
      i%2?TILE.crown:TILE.crownB,col,shade*(1-slope*.55),shade*(1+slope*.55),.66,.84);
  }
  if(full)for(let j=0;j<5;j++){
    const a=heading+TAU*j/5;
    plume(k,polar(p,s*.32,a),a,s*r(.64,1.13),s*.32,s*r(.34,.86),s*.45,
      pick(r,canopyColors),r,TILE.spray,2,false,.96,1.12);
  }
}

// A trailing woody stem, distinct from the loose leafy curtains around it.
// A shallow helical twist keeps the ribbon visible from either side.
function liana(k,branch,fork,angle){
  let l,h;
  for(let i=0;i<=9;i++){
    const t=i/9,s=sin(t*PI),p=between(branch,fork,t);
    p[1]-=s*(2.85+.9*sin(angle));
    const a=angle+2.47*t,x=polar(p,-.04,a),y=polar(p,.04,a);
    if(i)k.panel(l,h,y,x,TILE.moss,0x90723c,.83,1.13,.14,.14);
    if(i===2||i===6){
      const base=polar(p,-.47,a,.02),tip=polar(p,.47,a,.02);
      k.panel(base,tip,at(tip,.1,-1.27,.13),at(base,.1,-1.27,.13),TILE.vine,0x88af39,.75,1.25,.04,.57);
    }
    l=x;h=y;
  }
}
function forest(r,full=true,tall=false){
  const k=new Botanical(),bark=tall?0x8e5c39:0x8c6448,y=tall?13.5:9.6;
  const trunk=[r(-.27,.27),y*.59,r(-.25,.25)];
  if(full){
    k.trunk([[[0,-.72,0],.77,.57],[[.1,1.45,.1],.54,.87],[[-.13,y*.36,.08],.48,.93],
      [trunk,.39,.91],[[.37,y*.82,-.19],.261,1],[[.35,y,.12],.16,.85]],9,bark,TILE.bark,r);
    for(let i=0;i<6;i++){
      const a=i*TAU/6,tip=polar(center,r(1.37,2.38),a,-.27),elbow=polar(center,1.02,a,.46);
      const top=polar(center,.36,a,r(1.75,3.91));
      for(const s of [-1,1]){
        const v=polar(center,.65,a+s*.45,-.03);
        k.panel(v,tip,elbow,top,TILE.moss,bark,.52,.9,0,0);
      }
      k.branch(elbow,tip,.16,.07,0x6a612f,4,TILE.moss);
      k.branch(elbow,top,.144,.069,bark,4,TILE.moss);
      if(i%2===1){
        const p=polar(center,.52,a,1.75+i*.32);
        for(let j=0;j<4;j++)plume(k,p,a+r(-.92,1.03),.9,.88,.89,.26,0x87a64a,r,TILE.fern,2,false,.39);
      }
    }
  }else k.branch([0,-.82,0],[.35,y,.12],.62,.19,bark,4);
  const n=full?(tall?7:5):4;
  for(let i=0;i<n;i++){
    const a=i*2.39996,dy=i===0?y+.54:y*(.64+.32*i/n),branch=i===0?[.35,dy,.12]:polar(center,r(2.5,4.25),a,dy);
    if(i){
      const elbow=between(trunk,branch,.52);elbow[1]-=.43;
      if(full){
        k.branch(trunk,elbow,.24,.14,bark,6);k.branch(elbow,branch,.15,.07,bark,5);
        const fork=polar(branch,1.32,a+.84,.4);
        k.branch(elbow,fork,.098,.033,bark,4,TILE.moss);
      }else k.branch(trunk,branch,.21,.08,bark,3);
    }
    crown(k,branch,i===0?4.65:r(2.8,4.02),r,full,pick(r,canopyColors));
    if(full&&i%2===1){
      if(i<4)liana(k,branch,trunk,a);
      for(let j=0;j<3;j++){
        const ang=a+j*1.12;
        plume(k,polar(branch,.18*j,ang),ang,.38+.29*j,-r(2.24,5.28),.18,r(.56,.93),
          pick(r,greens),r,TILE.vine,3,false,.87,1.07);
      }
    }
  }
  return k;
}

function fern(r,full=true,flower=false){
  const k=new Botanical();
  for(let i=0,n=full?8:5;i<n;i++){
    const t=i/n,a=i*2.39996,L=r(.72,1.34)*(1-.43*t),H=.72+t*.84;
    plume(k,[0,-.085,0],a,L,H,H*(1.02-t*.64),flower?.27:.22,pick(r,greens),r,
      flower?TILE.taro:TILE.fern,full?3:2,full&&flower,.54,1.22);
  }
  if(flower)for(let i=0;i<(full?3:1);i++){
    const a=i*2.39996,tip=polar(center,.32,a,r(.58,1.01));
    k.branch(center,tip,.018,.014,0x719038,3,TILE.sheath);
    const c=i===2?0xffc42c:0xff8641;
    for(let j=0;j<(full?2:1);j++)plume(k,at(tip,0,-.02,0),a+j*PI/2,.14,.64,.02,.25,c,r,TILE.flower,1,false,.26,1.7);
  }
  return k;
}
function tuft(r,reed=false){
  const k=new Botanical();
  for(let i=0;i<3;i++){
    const a=i*PI/3;
    plume(k,polar(center,.11,a,-.065),a,r(.1,.22),r(.51,.68)*(reed?1.5:1),.05,.44,pick(r,reed?
      [0x5e9848,0x708e42,0x8fa741]:[0x8ca640,0x689234,0x58823a,0xabb659]),r,
      reed?TILE.reed:TILE.grass,1,false,.44,1.12);
  }
  return k;
}
// The shrub layer uses three interleaved two-sided fans per clump. Partial
// burial keeps broad leaves rooted on slopes without introducing new solids.
function thicket(r,near){
  const k=new Botanical();
  for(let i=0;i<3;i++){
    const a=TAU*i/3;
    plume(k,[0,-.17,0],a,1.08,.94+.15*i,.12,.92,pick(r,greens),r,
      i===1?TILE.crownB:TILE.spray,near?2:1,false,.47,1.12);
  }
  if(near)for(let i=0;i<4;i++){
    const a=2.39996*i;
    plume(k,[0,-.17,0],a,1.16,.94+.08*i,.52,.33,pick(r,greens),r,TILE.taro,2,true,.52,1.12);
  }
  return k;
}
function litter(r){
  const k=new Botanical();
  for(let i=0;i<2;i++){
    const a=i*PI/2,p=polar(center,.22,a,.046+i*.012);
    const south=polar(p,-.58,a),north=polar(p,.58,a),b=a+PI/2;
    k.panel(polar(south,-.58,b),polar(south,.58,b),polar(north,.58,b),polar(north,-.58,b),
      TILE.floor,i?0xaf7d32:0x957641,.88,1.08,0,0);
  }
  return k;
}
function log(r){
  const k=new Botanical(),a=[-.98,.075,0],b=[1.31,.055,.14],fork=[.41,.138,.07];
  k.branch(a,b,.17,.13,0x795334,8,TILE.moss);
  k.branch(a,at(a,-.08,0,0),.17,.001,0xc3894b,8,TILE.sheath);
  k.branch(b,at(b,.07,0,0),.13,.001,0xae7337,8,TILE.sheath);
  k.branch(fork,at(fork,-.31,.21,.41),.09,.043,0x78643e,6,TILE.moss);
  for(let j=0;j<5;j++)plume(k,at(fork,-.45,.092,.03),TAU*j/5,.51,.7,.42,.18,0x89b144,r,TILE.fern,2,false,.4);
  return k;
}
function outcrop(r){
  const k=new Kit();
  k.loft(center,[[-.56,.94,.98,0,0,.48],[.2,1,.92,-.03,.05,.79,.05],[.79,.72,.78,.08,0,.96,.15],[1.04,.49,.5,.13,-.14,1.1,.28]],7,0x827b62,r,.19);
  k.loft([.1,.83,-.06],[[0,.71,.67,0,0,.53],[.25,.47,.45,0,0,.82]],7,0x688041,r,.22);
  return k;
}
// Fruit stalk extends towards local +Z, then hooks down in front of the leaves.
export function bananaPlant(r,full=true){
  const k=new Botanical();
  k.trunk([[[0,-.31,0],.238,.57],[[.04,.89,.036],.184,.78],[[.1,1.95,.05],.145,1],
    [[.04,2.39,0],.089,1.18]],full?8:6,0x93a247,TILE.sheath,r);
  if(full)for(let i=0;i<8;i++){
    const a=TAU*i/8,d=r(.7,1.79),v=polar(center,.156,a+.56,d);
    k.panel(polar(center,.26,a,-.1),polar(center,.26,a+.68,.08),v,at(v,-.014,.06,.02),
      TILE.sheath,pick(r,[0x907642,0xa7a854,0x708343]),.62,1.09,0,0);
  }
  for(let i=0,n=full?12:9;i<n;i++){
    const t=i/n,ang=(i+1)*2.39996,l=r(1.86,2.73)*(1-t*.56),h=r(1.91,2.74)+t*1.08;
    const c=t>.67?pick(r,[0x8cbe3f,0x6ab241,0x9cbd3c]):pick(r,greens);
    const p=[.07,1.89+.5*t,.03];
    plume(k,p,ang,l,h,Math.max(.32,h+.76-3.18*t),r(.43,.58),c,r,TILE.banana,
      full?8:4,full,.92,1.16+t*.09);
    if(full)k.branch(p,polar(p,l*.155,ang,h*.146),.04,.023,0xbbcd68,4,TILE.sheath);
  }
  k.branch([.055,2.14,.05],[.02,2.23,.6],.075,.061,0x8da139,5,TILE.sheath);
  k.branch([.02,2.23,.6],[0,2.01,.79],.063,.043,0xa5ad38,5,TILE.sheath);
  return k;
}

// The hands curl continuously away from the stem. Rings follow the tangent of
// each finger, with a warm underside, cool seam and a tiny dried flower tip.
export function cluster(full=true){
  const k=new Kit(),r=seed(1734),n=full?6:5,m=full?6:4;
  k.bar([0,.045,0],[0,-.78,0],.056,.023,0xb0a746,5);
  for(let j=0;j<(full?4:3);j++)for(let i=0;i<n;i++){
    const a=i*TAU/n+j*.55+r(-.06,.06),p=[0,-.121-j*.138+r(-.012,.011),0];
    const s=(1-.061*j)*r(.95,1.055),h=r(.95,1.075);
    const curve=full?[[.023,0,.026,-.49],[.129,-.056,.056,-.18],[.251,-.034,.069,.51],
                        [.341,.059,.054,1.06],[.379,.171,.026,1.32],[.384,.201,.008,1.5]]:
                     [[.023,0,.026,-.49],[.18,-.045,.071,.12],[.329,.042,.058,.94],[.384,.193,.014,1.49]];
    let last;
    for(let b=0;b<curve.length;b++){
      const [d,y,w,theta]=curve[b],mid=polar(p,d*s,a,y*h*s);
      const ring=[];
      for(let q=0;q<m;q++){
        const psi=TAU*q/m;
        const u=polar(mid,-sin(theta)*w*cos(psi),a,cos(theta)*w*cos(psi));
        ring.push(polar(u,w*sin(psi),a+PI/2));
      }
      if(b)for(let q=0;q<m;q++){
        const next=(q+1)%m,shade=.95+.158*cos(q*TAU/m);
        const col=full&&b===5?0x703319:b===1?0xf9aa14:q%2===0?0xffcd14:0xffe445;
        k.quad(last[q],last[next],ring[next],ring[q],col,shade*.86,shade*1.03);
      }
      last=ring;
    }
  }
  k.loft([0,-.84,0],[[-.09,.006,.007],[.045,.082,.084],[.15,.095,.089],[.19,.04,.04]],full?7:4,0xa3375d,r,.08);
  if(full)for(let i=0;i<5;i++){
    const a=i*TAU/5,p=[0,-.68,0],b=polar(p,.114,a,-.109);
    k.tri(polar(p,.058,a-.5),polar(p,.058,a+.5),b,0xcd546c,1.18);
  }
  return k;
}
// Keep fruit IDs and locations stable across graphics presets and restarts.
const orchard=[
  [-415,33.6,7],[-413.6,27.2,6],[-409,34.2,7],[-405.3,25.9,6],[-402.8,32.2,7],
  [-397.5,24.4,8],[-392.4,31.5,6],[-390,24,7,'choice'],[-384.4,30.5,6],
  [-377.6,21.8,7],[-363,27.2,8],[-351,18.3,6,'choice'],[-326,15,7],
  [-309,20.2,7],[-286,10.4,6],[-266,15,7,'choice'],[-238,4.2,6],[-214,8.5,7],
  [-426,37.5,6],[-432,30,7,'choice'],[-445,6,6],[-460,-17,7],[-476,-42,7,'choice'],
  [-494,-66,2,'gold'],[-431,-98,2,'gold'],[-416,-68,9,'choice'],[-395,-23,8],
  [-380,75,7],[-351,86,7,'choice'],[-282,52,6],[-297,-47,7],[-547,56,3,'gold'],
  [-563,52,7,'choice'],[-512,111,8],[-386,121,3,'gold'],[-250,-81,7],[-584,-60,7,'choice'],
];
const DIST={low:.71,medium:1,high:1.19,ultra:1.34};
const LOD={low:.72,medium:1,high:1.28,ultra:1.45};
export function vegetation(env){
  const {group,height,collider,interact,material,quality,trailDistance,reserved}=env;
  const r=seed(8528),scale=DIST[quality]||1,near=LOD[quality]||1;
  const bins={},runs=[],cutoffs={};
  function shape(name,high,low,limit,farLimit){
    bins[name]=[];runs.push({name,high,low,limit:limit*near,farLimit:farLimit*scale});
  }
  shape('kapok',forest(seed(19),true,true),forest(seed(19),false,true),36,151);
  shape('fig',forest(seed(27)),forest(seed(27),false),32,139);
  shape('palm',coconut(seed(69)),coconut(seed(69),false),40,126);
  shape('bent-palm',coconut(seed(59),true,1.3),coconut(seed(59),false,1.3),40,133);
  shape('fern',fern(seed(51)),fern(seed(51),false),24,46);
  shape('heliconia',fern(seed(30),true,true),fern(seed(30),false,true),27,47);
  shape('grass',tuft(seed(78)),null,32,32);
  shape('bracken',thicket(seed(122),true),thicket(seed(122),false),17,81);
  shape('marsh',tuft(seed(92),true),null,35,35);
  shape('driftwood',log(seed(185)),null,38,38);
  shape('leaf litter',litter(seed(187)),null,17,17);
  shape('basalt',outcrop(seed(8)),null,96,96);
  shape('swift',bananaPlant(seed(761)),bananaPlant(seed(761),false),32,82);
  const clock=env.clock||{value:0},wind=material.userData.windStrength||{value:.24};
  const leaves=env.leafMaterial=botanicalMaterial(env,clock,wind);
  const patches=[];
  // Keep the decorative understorey out of the commercial floorboards.
  // Test after consuming the same random values: no trees, harvests or
  // colliders elsewhere in the deterministic forest may move.
  const businesses=[[-373,32],[-359,58],[-406,13],[-181,7],[-331,39]];
  function put(name,x,z,s=1,a=r(0,TAU),y=height(x,z),sy=s,sz=s,lit=r(.8,1.14)){
    const c=new T.Color(lit*r(.86,1.08),lit,lit*r(.87,1.11));
    if(['fern','grass','heliconia','bracken','marsh','leaf litter','driftwood'].includes(name)&&
      businesses.some(([a,b])=>Math.abs(x-a)<4.39&&Math.abs(z-b)<3.54))return;
    bins[name].push({x,z,matrix:matrix(x,y,z,a,s,sy,sz),c});
  }
  function plant(name,x,z,s,yaw){
    const high=name==='kapok',palm=name.includes('palm'),radius=(palm?.24:.57)*s;
    put(name,x,z,s,yaw);
    if(!isPlotGround(x,z,1.45)){
      collider(x,z,radius,{height:s*(high?12.4:palm?7.62:8.6),climbable:true});
      patches.push([x,z,s*(palm?1.6:2.1)]);
    }
  }
  // Designed framing trees, followed by deterministic forest cells. A clear way through
  // the village remains guaranteed even on the lowest vegetation preset.
  const sentinels=[
    ['kapok',-427,25,1.14],['palm',-418,38,.85],['bent-palm',-409,38,1.1],
    ['palm',-414,21,.99],['fig',-403,18.5,1.25],['kapok',-397,36,1.28],
    ['bent-palm',-389,18,1.06],['fig',-383,35.6,1.02],['palm',-379,17.1,.92],
    ['palm',-201,9.7,.91],['bent-palm',-189,-8,.75],['palm',-188,11,1.23],
    ['kapok',-351,54,1.09],['palm',-322,54,.96],['fig',-345,82,1.25],
    ['kapok',-499,-84,1.14],['fig',-479,-81,1.21],['kapok',-439,-115,1.24],
  ];
  for(const [name,x,z,s]of sentinels)plant(name,x,z,s);
  const occupied=(x,z,m=0)=>reserved(x,z,m)||orchard.some(([bx,bz])=>(x-bx)**2+(z-bz)**2<(2.1+m)**2);
  for(let i=-644;i<-177;i+=8.2)for(let j=-192;j<=192;j+=8.2){
    const x=i+r(-2.8,2.8),z=j+r(-2.8,2.8),y=height(x,z),e=trailDistance(x,z);
    if(y<.52||e<4.2||occupied(x,z,1.3)||sentinels.some(([,a,b])=>(x-a)**2+(z-b)**2<16))continue;
    const wet=sin(x*.068)*cos(z*.1)+sin((x+z)*.114)*.58;
    if(r()>(y<2.1?.39:.67+.22*wet))continue;
    const shore=y<4,kind=r()<(shore?.83:.19)?(r()<.52?'palm':'bent-palm'):(r()<.38?'kapok':'fig');
    const size=r(.65,1.39)*(1+Math.min(y,30)*.005);
    plant(kind,x,z,size);
    for(let n=0,c=r(1,3);n<c;n++){
      const a=r(0,TAU),pr=r(1.16,2.86),xx=x+sin(a)*pr,zz=z+cos(a)*pr;
      if(trailDistance(xx,zz)>2.35&&height(xx,zz)>.25)put(r()<.1?'heliconia':'fern',xx,zz,r(.7,1.68));
    }
  }
  for(let i=0;i<8500;i++){
    const x=r(-645,-174),z=r(-194,194),y=height(x,z);
    if(y<.39||trailDistance(x,z)<2.57||occupied(x,z))continue;
    if(r()<.103){
      const size=r(.29,1.38);
      put('basalt',x,z,size,r(0,TAU),y,r(.5,1.36)*size);
      if(size>.79&&!isPlotGround(x,z,1.45))collider(x,z,size*.72,{height:size*.89});
    }else if(r()<.29)put(r()<.1?'heliconia':'fern',x,z,r(.77,1.78));
    else put('grass',x,z,r(.42,1.44));
  }
  // Foreground detail along the scenic trail, deliberately asymmetric and patchy.
  for(let i=0;i<890;i++){
    const x=r(-425,-193),z=(-x-180)*.13+(r()<.5?1:-1)*r(2.2,10.6);
    if(reserved(x,z,-.75)||height(x,z)<.4)continue;
    const q=r(),e=trailDistance(x,z);
    if(e<1.73)continue;
    put(q<.04?'heliconia':q<.25&&e>2.42?'fern':q<.34?'basalt':'grass',x,z,q>.25&&q<.34?r(.08,.38):r(.46,1.23));
  }
  for(const [x,z]of orchard){
    for(let j=0;j<7;j++){
      const a=r(0,TAU);put(j===0?'heliconia':j===1?'fern':'grass',x+sin(a)*.64,z+cos(a)*.64,r(.45,.84));
    }
  }
  // Garden pockets, swept lane shoulders and thick understory under the village canopy.
  for(const [x,z,radius,count] of [[-426.6,25.9,3.8,58],[-431,38.2,2.4,32],[-416,40,2.5,38],[-422,38,2.4,42],[-413,39,2.9,35],[-403,37.4,3.3,44],[-413.8,23,2,34],[-403,22.9,2,29],[-423.6,20.2,2.3,24],[-436,-110,4,36],[-440,-100,4,51],[-496,-72,5.6,53],[-479,-75,4.7,51],[-485,-65,3.5,33]]){
    for(let i=0;i<count;i++){
      const a=r(0,TAU),l=radius*Math.sqrt(r()),xx=x+l*sin(a),zz=z+l*cos(a);
      if(trailDistance(xx,zz)<1.86)continue;
      put(i%13===0?'heliconia':i%4===0?'fern':'grass',xx,zz,r(.43,1.32));
    }
  }
  for(let i=0;i<325;i++){
    const x=r(-430,-393),z=(-x-180)*.13+(i%2===0?-1:1)*r(1.95,5.34);
    if(trailDistance(x,z)<1.88||Math.hypot(x+410,z-28)<1.52)continue;
    put(i%12===0?'fern':i%13===0?'heliconia':'grass',x,z,r(.36,.88));
  }
  const plants=[],fruit=instances(group,'Грозди • созревание',cluster(),material,orchard.length);
  const distantFruit=instances(group,'Грозди • дальний план',cluster(false),material,orchard.length,false);
  const now=new Map();
  function setHarvest(id,ripe,progress=0){
    const slot=now.get(id);if(slot===undefined)return;
    const v=plants[slot];
    const p=ripe?1:Math.min(.99,Math.max(0,+progress||0));
    const stage=Math.floor(p*12);
    if(stage===v.stage)return;
    v.stage=stage;
    const size=v.scale*(ripe?1.19:.11+p*.76);
    const c=ripe?(v.grade==='gold'?new T.Color(2.4,.91,.29):v.grade==='choice'?new T.Color(1.08,1.15,.42):new T.Color(1.1,1.03,.96)):new T.Color(.14+p*.39,.69+p*.22,.44);
    v.transform=matrix(v.x,v.y,v.z,v.yaw,size);v.color=c;
    if(v.draw>=0){
      v.batch.setMatrixAt(v.draw,v.transform);v.batch.setColorAt(v.draw,c);
      v.batch.instanceMatrix.needsUpdate=true;v.batch.instanceColor.needsUpdate=true;
    }
  }
  for(const [x,z,amount,grade='ordinary']of orchard){
    const slot=plants.length,id='j-banana-'+String(slot+1).padStart(2,'0');
    const yaw=slot<18?Math.atan2(-3,(-x-180)*.13-z):r(0,TAU);
    const s=slot<8?r(.96,1.09):r(.87,1.1),py=height(x,z);
    put('swift',x,z,s,yaw,py,s,s,1.15);
    collider(x,z,.19*s,{height:s*2.08});
    patches.push([x,z,1.22]);
    plants.push({x:x+.79*s*sin(yaw),y:py+2.01*s,z:z+.79*s*cos(yaw),yaw,scale:s,grade});
    now.set(id,slot);setHarvest(id,true);
    interact({id,type:'banana',x,z,label:grade==='gold'?'Сорвать золотые бананы':grade==='choice'?'Собрать отборные бананы':'Собрать бананы',radius:3.25,
      data:{grade,amount,regrow:grade==='gold'?280:grade==='choice'?115:76}});
  }

  // Dressing is seeded independently: new understory must never move a
  // collider, rotate a harvest stalk or consume gameplay's placement sequence.
  const scatter=seed(551247),slope=(x,z)=>Math.hypot(height(x+.4,z)-height(x,z),height(x,z+.4)-height(x,z));
  function accent(name,x,z,s,sy=s){
    const y=height(x,z),a=scatter(0,TAU),v=scatter(.84,1.14);
    bins[name].push({x,z,matrix:matrix(x,y,z,a,s,sy,s),c:new T.Color(v*scatter(.86,1.09),v,v*scatter(.87,1.08)),fade:scatter()});
  }
  for(const {x,z} of [...bins.fig,...bins.kapok,...bins.palm,...bins['bent-palm']]){
    const humid=sin(x*.062-z*.033)+cos(z*.057+x*.044);
    for(let j=0;j<4;j++){
      const a=scatter(0,TAU),d=scatter(1,3.8),u=x+d*sin(a),v=z+d*cos(a);
      if(height(u,v)<.17||trailDistance(u,v)<2.06||reserved(u,v,-.72))continue;
      if(j===0&&humid>.15&&slope(u,v)<.058&&scatter()<.28){
        accent('driftwood',u,v,scatter(.65,1.26));continue;
      }
      const wet=height(u,v)<2.21||humid>.8;
      if(j===1&&wet)accent('fern',u,v,scatter(1.21,2.2));
      else accent(wet?'marsh':'grass',u,v,scatter(.76,1.48));
    }
  }
  // Bank reeds and groups of bracken on the shoulders of the cargo route.
  for(let i=0;i<462;i++){
    const x=scatter(-433,-189),z=(-x-180)*.13+(i%2?1:-1)*scatter(1.64,4.54);
    const d=trailDistance(x,z);
    if(d<1.42||height(x,z)<.69||slope(x,z)>.12)continue;
    if(d<2.35&&slope(x,z)<.021)accent('leaf litter',x,z,scatter(.34,.95));
    else if(!reserved(x,z,-1.7)||d<2.21)accent(i%7===0?'fern':'marsh',x,z,scatter(.47,.85));
  }
  for(const [x,z,radius,number] of [[-415,34,2,21],[-426,33.2,3.1,26],[-421,35.8,2.4,29],
    [-418,28.6,2.3,18],[-430,31,2,19],[-444,-104,6.6,63],[-483,-72,6.3,48],[-341,72,5,21]]){
    for(let i=0;i<number;i++){
      const a=scatter(0,TAU),d=radius*Math.sqrt(scatter()),u=x+d*sin(a),v=z+d*cos(a);
      if(trailDistance(u,v)<1.76||height(u,v)<.52)continue;
      accent(i%8===0?'fern':i%4===0?'marsh':'grass',u,v,scatter(.44,1.02));
    }
  }
  for(const key of ['fig','kapok','palm','bent-palm']){
    for(const {x,z} of bins[key]){
      for(let j=0;j<4;j++){
        const a=scatter(0,TAU),d=scatter(1.43,5.91),u=x+d*sin(a),v=z+d*cos(a);
        if(height(u,v)<.45||trailDistance(u,v)<3.15||reserved(u,v)||occupied(u,v,-.57))continue;
        accent('bracken',u,v,scatter(.97,2.1),scatter(.76,1.78));
      }
    }
  }
  for(const [x,z,radius,count] of [[-426,15,7,24],[-405,46,6,25],[-391,13,6,26],[-402,14,5,21],
    [-385,38,7,22],[-316,54,5.5,20],[-469,-67,6,16],[-452,-99,5,18],[-215,16,6,24]]){
    for(let i=0;i<count;i++){
      const a=scatter(0,TAU),d=radius*Math.sqrt(scatter()),u=x+d*sin(a),v=z+d*cos(a);
      if(height(u,v)<.52||trailDistance(u,v)<3.25||occupied(u,v,-.36))continue;
      accent('bracken',u,v,scatter(1.1,2.16),scatter(.85,1.91));
    }
  }

  // Low clumps follow the edge of the humid clearings. Use the existing
  // distance-binned species, not additional draws or collidable scenery.
  for(const [x,z,radius,count] of [[-201,9,3.8,24],[-207,-6.8,3,22],[-186,-13.7,4,25],
    [-191,13.2,3,20],[-405,21,3,23],[-400,36,3,21],[-427,28,2.8,23],
    [-440,-101,3,21],[-481,-77,4,26],[-333,46,3,22]]){
    for(let i=0;i<count;i++){
      const a=scatter(0,TAU),d=radius*Math.sqrt(scatter()),u=x+d*sin(a),v=z+d*cos(a);
      if(height(u,v)<.67||trailDistance(u,v)<2.06||slope(u,v)>.18||
        businesses.some(([a,b])=>Math.abs(u-a)<4.39&&Math.abs(v-b)<3.54))continue;
      const name=i%9===1?'heliconia':i%4===0?'fern':i%3===1?'marsh':'grass';
      accent(name,u,v,scatter(.54,1.24),scatter(.61,1.18));
    }
  }

  // Keep the static world sample separate from its GPU buffers. A conservative
  // window sum bounds the maximum instance count at either LOD, including
  // camera positions on cell boundaries. No new allocations during movement.
  const cellSize=32;
  function cellsFor(members){
    const map=new Map();
    for(const row of members){
      const x=Math.floor(row.x/cellSize),z=Math.floor(row.z/cellSize);
      const key=x*1024+z;
      if(!map.has(key))map.set(key,{x:(x+.5)*cellSize,z:(z+.5)*cellSize,rows:[]});
      map.get(key).rows.push(row);
    }
    return [...map.values()];
  }
  function capacity(cells,radius){
    const steps=Math.max(1,Math.ceil(radius/cellSize)),sums=new Map();
    let max=1;
    for(const c of cells){
      const key=Math.floor(c.x/cellSize)*1024+Math.floor(c.z/cellSize);
      for(let i=-steps;i<=steps;i++)for(let j=-steps;j<=steps;j++){
        const p=key+i*1024+j,v=(sums.get(p)||0)+c.rows.length;
        sums.set(p,v);max=Math.max(max,v);
      }
    }
    return max;
  }
  for(const b of runs){
    // Clear building lots after placement, not in the seeded sampling loop:
    // skipping a draw there would displace trees across the entire continent.
    // Harvestable swift plants are deliberately kept at their historic anchors.
    const members=b.name==='swift'?bins[b.name]:bins[b.name].filter(v=>!isPlotGround(v.x,v.z,1.45));
    const cells=b.cells=cellsFor(members);
    const mat=b.name==='basalt'?material:leaves;
    b.near=instances(group,b.name,b.high,mat,capacity(cells,b.low?b.limit:b.farLimit),!['fern','heliconia','grass','marsh','leaf litter','bracken'].includes(b.name));
    if(b.low)b.far=instances(group,b.name+' • дальний план',b.low,mat,capacity(cells,b.farLimit),false);
    delete b.high;delete b.low;delete bins[b.name];
    cutoffs[b.name]=[b.limit**2,b.farLimit**2];
  }
  let px=Infinity,pz=Infinity,density=1,detail=1;
  function refresh(x,z,time,strength,level=1){
    const next=Number.isFinite(level)?Math.min(1,Math.max(0,level)):1;
    if(Math.abs(detail-next)>.005){detail=next;px=Infinity;}
    if(Number.isFinite(time))clock.value=time;
    if(Number.isFinite(strength))wind.value=Math.min(1,Math.max(0,strength));
    if((x-px)**2+(z-pz)**2<16)return;
    px=x;pz=z;
    for(const b of runs){
      let full=0,proxy=0;
      const [baseLimit,baseMax]=cutoffs[b.name],limit=baseLimit*(.31+.69*density)*(.46+.54*detail),max=baseMax*(.20+.80*density);
      const range=Math.sqrt(max)+cellSize*.708;
      for(const cell of b.cells){
        if((cell.x-x)**2+(cell.z-z)**2>range**2)continue;
        for(const row of cell.rows){
          const d=(row.x-x)**2+(row.z-z)**2;
          if(d>max||row.fade>density)continue;
          if(d<=limit||!b.far){
            b.near.setMatrixAt(full,row.matrix);b.near.setColorAt(full++,row.c);
          }else{
            b.far.setMatrixAt(proxy,row.matrix);b.far.setColorAt(proxy++,row.c);
          }
        }
      }
      finishInstances(b.near,full);if(b.far)finishInstances(b.far,proxy);
    }
    let q=0,w=0;
    const fruitRadius=Math.min(49*scale,82*scale*Math.sqrt(.20+.80*density)-2);
    for(const v of plants){
      const d=(x-v.x)**2+(z-v.z)**2;
      v.draw=-1;if(d>fruitRadius**2)continue;
      const close=d<=((12+8*detail)*near)**2;
      v.draw=close?q++:w++;
      v.batch=close?fruit:distantFruit;
      v.batch.setMatrixAt(v.draw,v.transform);v.batch.setColorAt(v.draw,v.color);
    }
    finishInstances(fruit,q);finishInstances(distantFruit,w);
  }
  refresh(-420,32);
  return {refresh,setHarvest,patches,setDensity(v){v=Math.max(.25,Math.min(1,Number(v)||1));if(Math.abs(v-density)>.005){density=v;px=Infinity;pz=Infinity;}}};
}
