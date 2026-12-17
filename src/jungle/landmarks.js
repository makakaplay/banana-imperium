// The ruined gate and cascades share the same wet basalt and copper/jade inlay.
import * as T from 'three';
import { Kit,TAU,PI,sin,cos,at,between,pick,seed,local,mesh } from './kit.js';
import { blade } from './flora.js';
import { ashlar,basalt,strata } from './stone.js';
import { springMaterial, waterMist } from './spring.js';

const stone=[0x627774,0x7d8171,0x827860,0x958366,0x687775,0x7d896f];
const cap=0xb2a16d,moss=0x62883b,jade=0x158e77,gold=0xe6a348;
function creeper(k,r,p,h,drift=0){
  let a=p;
  const n=Math.max(3,Math.floor(h/.46));
  for(let i=1;i<=n;i++){
    const t=i/n,b=at(p,sin(t*7.9)*.117+drift*t,-h*t,.13*sin(i*.88));
    k.bar(a,b,.035,.025,0x405a30,4);
    for(const d of [-1,1]){
      const root=between(a,b,d===1?.7:.32),v=r(.18,.34)*(1-t*.37);
      const left=at(root,d*v*.9,-.04,-.11),right=at(root,d*.04,-v*.9,.14),tip=at(root,d*v*1.42,-v*1.13,.08);
      k.quad(root,left,tip,right,pick(r,[0x308947,0x529539,0x8cb431]),.71,1.14,.36,.78);
    }
    a=b;
  }
}
function leafFan(k,r,p,l){
  for(let i=0;i<7;i++)blade(k,p,i*2.3999,r(.64,1.14)*l,r(.81,1.57)*l,1.13*l,.19*l,pick(r,[0x9db939,0x55983e,0x348b4d]),r,'simple',4);
}
function face(k,x,y,z,s=1){
  const f=local(x,y,z,0,s);
  const slab=(x,y,z,w,h,d,c)=>k.box(f(x,y,z),s*w,s*h,s*d,c);
  slab(0,0,0,1.23,1.44,.285,cap);
  slab(0,.39,.2,1.14,.27,.25,0x776a4b);
  for(const d of [-1,1]){
    slab(d*.33,.125,.23,.37,.14,.192,0x25382e);
    slab(d*.33,.146,.34,.082,.134,.034,jade);
    slab(d*.558,-.12,.204,.141,.49,.108,0x968555);
    slab(d*.748,-.082,.04,.206,.56,.14,jade);
    slab(d*.45,.67,.092,.225,.21,.122,gold);
  }
  slab(0,-.076,.328,.215,.53,.27,0xae9b74);
  slab(0,-.384,.176,.66,.097,.127,0x292d26);
  slab(0,-.57,.156,.83,.14,.2,jade);
}
export function ruins(env){
  const {group,height,collider,interact,material}=env,k=new Kit(),r=seed(591),x0=-488,z0=-77;
  const y0=height(x0,z0),lintel=y0+6.6;
  for(const d of [-1,1]){
    const x=x0+d*3.1,y=height(x,z0);
    const count=Math.ceil((lintel-y+1)/.78);
    for(let i=0;i<count;i++){
      const w=i<2?2.54:i>=count-2?2.37:2.06;
      ashlar(k,[x+r(-.054,.054),lintel-(count-i-.5)*.78,z0+r(-.065,.065)],w,.756,w,pick(r,stone),r(-.033,.033));
      if(i%3===0)ashlar(k,[x,lintel-(count-i-.1)*.78,z0],w+.13,.179,w+.14,i%2?cap:0x486245);
    }
    collider(x,z0,1.4,{height:lintel-y+2.88});
    face(k,x,lintel-3.24,z0+1.087,1.31);
    for(const row of [-1,1])ashlar(k,[x,lintel-3.24+row*1.29,z0+1.113],1.74,.092,.12,gold);
    // Broken lateral wall returns tumble down toward the viewing platform.
    for(let i=0;i<4;i++){
      const x1=x0+(5.32+i*1.79)*d,z1=z0-.86-i*.61,h=height(x1,z1),n=5-i;
      for(let j=0;j<n;j++)
        ashlar(k,[x1,h+j*.76-.14,z1],r(1.69,1.93),.734,r(1.35,1.61),j===n-1?moss:pick(r,stone),r(-.08,.08));
      collider(x1,z1,.95,{height:n*.78});
      leafFan(k,r,[x1,h+n*.76-.55,z1],.98);
    }
    for(let i=0;i<3;i++){
      const x1=x0+d*(4.88+i*.86),z1=-72+i*3.83,h=height(x1,z1),n=2+Math.floor(r(0,4));
      for(let j=0;j<n;j++)ashlar(k,[x1,h-.2+j*.664,z1],j===0?2.03:1.55,.642,1.61,pick(r,stone),r(-.13,.13));
      ashlar(k,[x1,h+n*.664-.39,z1],1.85,.29,1.84,moss,.08);
      collider(x1,z1,.97,{height:n*.67});
      if(i%2===0)leafFan(k,r,[x1,h+n*.664-.31,z1],1.34);
    }
  }
  for(const [dy,w,d,c]of [[.172,9.43,2.52,cap],[.65,10.06,2.94,stone[0]],[1.16,10.75,3.21,cap],[1.59,11.23,3.54,moss]]){
    ashlar(k,[x0,lintel+dy,z0],w,.42,d,c);
  }
  for(let i=-6;i<=6;i++){
    const x=x0+i*.727;
    ashlar(k,[x,lintel+.634,z0+1.51],.463,.33,.13,i%2===0?jade:gold);
  }
  for(let i=-2;i<=2;i++){
    ashlar(k,[x0,lintel+2.14+(2-Math.abs(i))*.412,z0+i*.032],4.6-.81*(2-Math.abs(i)),.419,1.5,pick(r,stone));
  }
  const emblem=[x0,lintel+1.44,z0+1.96];
  for(let i=0;i<18;i++){
    const a=TAU*i/18;
    const point=(s,aa,z)=>at(emblem,s*sin(aa),s*cos(aa),z);
    k.quad(point(1.15,a,0),point(1.15,a+TAU/18,0),point(.74,a+TAU/18,.19),point(.74,a,.19),i%2===0?gold:jade);
    k.tri(point(1.11,a,0),point(1.11,a+TAU/18,0),point(i%2?1.31:1.58,a+PI/18,0),cap);
  }
  face(k,...at(emblem,0,0,.129),1.04);
  for(let i=0;i<13;i++){
    const x=x0+r(-5.4,5.4);if(Math.abs(x-x0)<1.32)continue;
    const p=[x,lintel+1.81,z0+1.69];leafFan(k,r,p,r(.48,1.15));creeper(k,r,p,r(1.3,4.35));
  }
  // Polished sun cleats on the sill, roots entwined through the broken returns.
  const ivy=seed(735);
  for(const d of [-1,1]){
    const x=x0+d*3.1, y=height(x,z0+1.1);
    for(let i=0;i<4;i++){
      const q0=[x+d*ivy(.5,1.1),lintel+ivy(.72,1.51),z0+1.62];
      let q=q0;
      const end=ivy(0,1.3);
      for(let j=1;j<=13;j++){
        const t=j/13,w=t>.72?(t-.72)*3.58:0;
        const b=[q0[0]+sin(t*11+i)*.15+d*w*(.26+end),q0[1]+(y-q0[1]-.12)*t,z0+1.26+.48*(1-t)**5+.18*sin(i+t*2)+w*1.18];
        k.bar(q,b,(.096+.064*cos(i))* (1-.52*t),(.09+.057*cos(i))*(1-.55*t),i%2?0x493728:0x5a4a31,5);
        if(j%4===0)creeper(k,ivy,b,ivy(.55,1.66),ivy(-.3,.3));
        q=b;
      }
    }
    for(let i=0;i<8;i++){
      const x1=x0+d*ivy(2.42,4.1),z1=ivy(-75,-68);
      const h=height(x1,z1);
      const w=ivy(.2,.53);
      ashlar(k,[x1,h-.07,z1],w*1.5,w*.72,w,ivy()<.35?moss:pick(ivy,stone),ivy(-.58,.58));
    }
    for(let j=0;j<4;j++){
      const v=ivy(3,5.1),yy=lintel+.23,xx=x0+d*v;
      creeper(k,ivy,[xx,yy+.88,z0+1.67],ivy(.88,2.4),.15*d);
    }
  }
  for(const t of [-1,1]) {
    const x=x0+t*1.5,zc=z0+1.52;
    // Inlaid banana bunches, matching the inspect text on the gate.
    for(let i=0;i<5;i++){
      const step=i*.082,xf=x+t*step;
      k.bar([xf,lintel+.99,zc],[xf-t*.057,lintel+.84,zc+.114],.05,.062,0xd3a255,5);
      k.bar([xf-t*.057,lintel+.84,zc+.114],[xf+t*.037,lintel+.71,zc+.156],.065,.024,0xf5c060,5);
    }
  }
  // Ground course: shallow embedded stone risers, aligned to the actual steep slope.
  for(let j=0;j<13;j++){
    const z=-71.4-j*.59;
    for(const i of [-1,0,1]){
      const x=x0+i*1.19,y=height(x,z);
      ashlar(k,[x,y-.085,z],1.157,.914,.591,pick(r,stone),r(-.017,.017));
      env.deck(x,z,y+.369,.596,.297);
    }
  }
  interact({id:'j-ruins',type:'view',x:-488,z:-73,radius:5,label:'Осмотреть каменные ворота',data:{text:'На камне вырезаны гроздья. Кто-то возил бананы через океан задолго до нас.'}});
  return mesh(group,'Врата сеятелей • яшма и базальт',k,basalt(env));
}
const basaltColours=[0x496466,0x566763,0x51605c,0x727666,0x607a70,0x676758];
function cliff(k,r,x,y,z,w,h,d){
  const c=pick(r,basaltColours),a=r(-.14,.14);
  const profile=Array.from({length:16},()=>r(.82,1.14));
  let crown=strata(k,x,y,z,w,h,d,profile,c,a,k.lite);
  if(k.far)strata(k.far,x,y,z,w,h,d,profile,c,a,true,true);
  if(k.far && h>7){
    // Weathered upper pinnacles rise over the tree line. Keep the footprint,
    // paths and the gameplay generator independent from the summit dressing.
    const summit=seed(Math.floor(1111*x+371*z)),length=h*summit(.49,.95)+1.71;
    const px=crown[0],pz=crown[2],py=crown[1]-1.9;
    const top=Array.from({length:16},()=>summit(.67,1.42));
    const args=[px,py,pz,w*.76,length,d*.78,top,pick(summit,basaltColours),a*1.72];
    crown=strata(k,...args,k.lite);
    strata(k.far,...args,true,true);
    if(!k.lite&&h>10){
      for(const side of [-1,1]){
        const edge=[px+side*.53*w,py-.38,pz+.27*d];
        leafFan(k,summit,edge,summit(.9,1.46));
        creeper(k,summit,edge,summit(1.82,4.2),side*.46);
      }
    }
  }
  if(h>4)leafFan(k,r,crown,Math.min(2,w*.56));
}
export function mountains(env){
  const r=seed(130);
  const base=basalt(env), range=new T.Group();
  range.name='Jungle • Хребты';env.group.add(range);
  for(const [cx,cz,peak]of[[-580,54,23],[-396,115,17],[-516,-121,21],[-517,141,12],[-287,-94,14]]){
    const k=new Kit();k.far=new Kit();k.lite=env.quality==='low';
    for(let j=0;j<17;j++){
      const a=TAU*r(),m=j===0?0:Math.sqrt(r())*16,x=cx+sin(a)*m,z=cz+cos(a)*m;
      if(Math.hypot(x+386,z-121)<4||Math.hypot(x+547,z-56)<5||Math.hypot(x+563,z-52)<4)continue;
      const w=r(2.48,5.82),y=env.height(x,z),h=peak*r(.73,1.17)*(1-m/22);
      cliff(k,r,x,y-1.6,z,w,h,w*.93);env.collider(x,z,.94*w,{height:h});
    }
    // A ridge gets its own bounds so that hills behind the camera are culled.
    const lod=new T.LOD(),h0=env.height(cx,cz)+peak*.5;
    lod.position.set(cx,h0,cz);
    for(const [shape,d] of [[k,0],[k.far,k.lite?58:108]]){
      const o=new T.Mesh(shape.geometry(),d===0?base:env.material);
      o.name='Jungle • Капоковый хребет '+cx+(d===0?'':' • силуэт');
      o.castShadow=d===0;o.receiveShadow=d===0;o.position.set(-cx,-h0,-cz);
      lod.addLevel(o,d,.15);
    }
    range.add(lod);
  }
  return range;
}
export function cascades(env,clock){
  const {group,height,collider,interact,material}=env;
  const rock=new Kit(),water=new Kit(),r=seed(387),bot=seed(827);
  rock.lite=env.quality==='low';
  // A spring emerges from a rock lip above the natural west-to-east slope.
  const x0=-445.9,z0=-105,y0=height(x0,z0),top=y0+16.2,poolY=height(-445.32,z0)+.1;
  for(let j=-4;j<=4;j++){
    const z=z0+j*2.33,x=x0-3.75-r(.53,1.1)+Math.abs(j)*.16,y=height(x,z);
    const h=top-y+r(-.7,.3)+(Math.abs(j)>=2?r(1.35,5.5):-1.2);
    cliff(rock,r,x,y-1.42,z,4.3,h+1.42,2.83);
    collider(x,z,3.93,{height:h});
    if(Math.abs(j)>1){
      creeper(rock,r,[x+3.26,y+h,z],r(3.21,10.65),1.27);
      for(let i=0;i<(rock.lite?2:4);i++){
        const side=bot(-1.5,1.6),f=bot(.51,.89),p=[x+3.48,y+h*f,z+side];
        leafFan(rock,bot,p,bot(.53,1.34));creeper(rock,bot,p,bot(.75,4.69),bot(.17,.61));
      }
    }
  }
  for(const d of [-1,1])for(let i=0;i<5;i++){
    const x=x0+r(.27,3),z=z0+d*(4.51+i*1.07),y=height(x,z),h=r(2.88,8.52),w=r(1.1,2.5);
    cliff(rock,r,x,y-1,z,w,h,w*.88);collider(x,z,w*.88,{height:h});
  }
  // Pendulous maidenhair follows the rock lips flanking the cataract.
  // Leave the central slit and the downstream footpath open.
  const fern=seed(9386);
  for(const d of [-1,1])for(let i=0;i<(rock.lite?5:10);i++){
    const x=-446.48+fern(.03,.61),z=z0+d*fern(3.21,6.45);
    const y=top-fern(1.1,10.5),p=[x,y,z];
    const leaves=rock.lite?4:6;
    for(let j=0;j<leaves;j++){
      const a=fern(.086,PI-.086),w=fern(.08,.26),l=fern(.41,1.21);
      const rib=at(p,l*sin(a),fern(.04,.42),l*cos(a));
      const tip=at(rib,l*sin(a)*.47,-l*.66,l*cos(a)*.47);
      const left=at(rib,-w*cos(a),-.069,w*sin(a)),right=at(rib,w*cos(a),-.069,-w*sin(a));
      const col=pick(fern,[0x87b43e,0x4ea041,0x268341]);
      rock.quad(p,left,tip,rib,col,.76,1.27);
      rock.quad(p,rib,tip,right,col,.59,.98);
    }
    creeper(rock,fern,p,fern(1.12,2.76),fern(.18,.32));
  }
  // Parallel streams launch from one shelf; fall distance increases with t².
  // An extra ribbon of aerated water jets out from the base lip on each side.
  function sheet(z,width,x,hi,lo,color,drift,veil=false){
    const n=rock.lite?12:19;
    const point=(j,d)=>{
      const t=j/n;
      return [x+(2.51+.16*cos(1.9*z)+.27*Number(veil))*t+.24*sin(t*PI)+.041*sin(3.7*z+t*9.4),hi+(lo-hi)*t*t,z+d*width*(.51+.17*t+.05*cos(z*2.64+t*6.28))+drift*t+.06*sin(4*t+z)];
    };
    for(let i=0;i<n;i++){
      const t=i/n;
      water.quad(point(i,-1),point(i,1),point(i+1,1),point(i+1,-1),color,.81+t*.19,.87+t*.22,veil?2:1);
    }
  }
  for(let j=-5;j<=5;j++){
    const z=z0+j*.53,x=-447.53+r(-.12,.29),hi=top+r(-.46,.06);
    const c=pick(r,[0x2297a6,0x45b6bb,0x63cbbf,0x2a97a8,0x28999d]);
    sheet(z,.72+.047*sin(j*2.4),x,hi,poolY-.26,c,r(-.26,.26));
    water.quad([x-3,hi+.09,z-.35],[x-3,hi+.09,z+.35],[x,hi,z+.35],[x,hi,z-.35],c,1,1,1);
    if(j%2===0)sheet(z-.22,.144,x+.15,hi-.11,poolY,0x89d7cd,r(-.77,.44),true);
    if(!rock.lite)sheet(z+bot(-.22,.19),bot(.022,.082),x+bot(.13,.25),hi-.03,poolY,0xaedbdc,bot(-.44,.43),true);
  }
  for(let i=0;i<42;i++){
    const p=[-445.3,poolY,z0],edge=a=>at(p,1.67*cos(a),0,4.67*sin(a));
    const a=i/42*TAU,b=(i+1)/42*TAU;
    water.tri(p,edge(a),edge(b),0x36b0ae,.96,3);
    if(i%2===0&&Math.abs(edge(a)[2]-z0-1.76)>.87){
      const [x,y,z]=edge(a),w=r(.51,.91);
      cliff(rock,r,x,y-1.22,z,w,r(1.3,1.96),w*.96);collider(x,z,w*.77,{height:1.1});
    }
  }
  // A shallow stream and gathering pools continue below the fall.
  function bank(t,d){
    const x=-444.82+t*26.7,z=z0+1.94+1.12*sin(t*10)+3.24*t+d*(1.15+.31*sin(t*19)+.41*(1-t));
    return [x,height(x,z)+.11+.045*(1-Math.abs(d)),z];
  }
  for(let i=0;i<55;i++){
    const t=i/55,u=(i+1)/55;
    for(const d of [-1,1]){
      water.quad(bank(t,0),bank(u,0),bank(u,d),bank(t,d),d===1?0x239ca3:0x259c9f,.79,1.19,4);
      const bankEdge=bank(t,d*1.1), bankNext=bank(u,d*1.1);
      water.quad(bank(u,d),bank(t,d),bankEdge,bankNext,0x769984,.84,.59,5);
      if(i%3===0)leafFan(rock,bot,bank(t,d*1.26),bot(.28,.65));
      if(r()<.59){
        const [x,y,z]=bank(t,d*1.12),w=r(.23,.71);
        cliff(rock,r,x,y-.42,z,w,r(.48,.97),w*.78);
      }
    }
  }
  // A low shelf of rock around the impact pool masks the downhill lip.
  for(let i=0;i<15;i++){
    const z=z0+bot(-3.9,.86),x=-444.61+bot(-.23,.38);
    const y=height(x,z),w=bot(.24,.62);
    cliff(rock,bot,x,y-.3,z,w,Math.max(.7,poolY-y+.32),w*.86);
  }
  const basin=mesh(group,'Зелёные уступы и русло',rock,basalt(env));
  const falls=mesh(group,'Семь рукавов • водопад',water,springMaterial(env.stoneTile,clock,rock.lite,poolY),false);
  const mist=waterMist(env,clock,poolY,z0);
  interact({id:'j-falls',type:'view',x:-440,z:-105,label:'Осмотреть водопад',radius:5,data:{text:'Семь рукавов. У подножия этого водопада растут редкие золотые бананы.'}});
  return (time,x,z)=>{
    const d=(x+445)**2+(z-z0)**2;
    basin.visible=falls.visible=d<185**2;mist.visible=d<74**2;
  };
}
