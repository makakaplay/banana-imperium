import * as T from 'three';
import {Model,lerp3,prng} from './kit.js';
import {finishMarine} from './surfaces.js';
import {coastalTufts,palmFan} from './island-botany.js';

export const ISLETS=[
  {id:'islet',name:'Грот Малого острова',x:0,z:67,rx:28,rz:21,chest:[.84,.47],denarii:25},
  {id:'southislet',name:'Затерянный храм',x:-43,z:-82,rx:35,rz:26,chest:[-.6,-1.7],denarii:45},
  {id:'reef',name:'Риф обломков',x:72,z:-110,rx:24,rz:17,chest:[2.15,1.3],denarii:70}
];
const TAU=Math.PI*2;
const amber=0xe6b254, teak=0x9b582e, seam=0x4c3220, ivory=0xe7d2a4, rope=0xb99d68;
const trunk=0x9d6336, limestone=[0x9d8b73,0x8d7f69,0xb39d7c,0x776a57,0xa39172], palms=[0x519237,0x8caa31,0x248250,0x419853,0x658e3a];
function rock(m,rand,x,y,z,w,h,d,shade) {
  const N=7, off=rand()*6.2;
  const rings=[[-.36,.74],[.33,1],[.85,.72],[1,.25]].map(([v,r])=>
    Array.from({length:N},(_,i)=>{
      const a=i*TAU/N+off+.25*v,t=r*(.86+.25*rand());
      return [x+t*w*Math.cos(a)+v*w*.17,y+h*(v-.09*rand()),z+t*d*Math.sin(a)-v*d*.05];
    }));
  for(let i=0;i<N;i++){
    const j=(i+1)%N;
    for(let k=1;k<rings.length;k++)m.quad(rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i],shade,.73+.31*k/3+.12*rand());
    m.tri(rings.at(-1)[i],rings.at(-1)[j],[x+w*.15,y+h*1.03,z],shade);
    m.tri(rings[0][i],rings[0][j],[x,y-h*.4,z],shade,.66);
  }
}
function palm(m,rand,x,y,z,H,low,far,canopies) {
  const rad=.041*H,heading=rand()*TAU,lean=.24+rand()*.16;
  const pos=t=>[x+Math.cos(heading)*H*lean*t*t,y+H*t,z+Math.sin(heading)*H*lean*t*t];
  let prev=pos(-.08),r=rad*1.44;
  const bands=low?5:9;
  for(let i=0;i<bands;i++){
    const end=pos((i+1)/bands),width=rad*(1-.57*i/bands);
    m.rod(prev,end,r,trunk,width,7,false);
    m.rod(lerp3(prev,end,.84),end,width*1.122,i%2?0xa67042:0xae8054,width*1.21,7,false);
    r=width;prev=end;
  }
  // Buttress roots radiate into the surrounding sand; the separate seed
  // keeps root silhouettes independent from collision registration below.
  const roots=prng(Math.round((x+87)*962+z*109));
  for(let i=0;i<(low?4:7);i++){
    const a=heading+i*2.39,b=rad*(2.14+roots()*1.34);
    const p=pos(.113),q=[x+Math.cos(a)*b,y-.18,z+Math.sin(a)*b];
    const mid=lerp3(p,q,.50);mid[1]=y+.134;
    m.rod(p,mid,rad*.481,trunk,rad*.277,4,false);
    m.rod(mid,q,rad*.278,trunk,rad*.107,4,false);
    const tip=[x+Math.cos(a+.25)*b,y+.196+roots()*.46,z+Math.sin(a+.25)*b];
    m.tri([x,y-.09,z],mid,tip,palms[i%5]);
    m.tri([x,y-.09,z],tip,[mid[0]+.127,mid[1]+.125,mid[2]+.143],palms[(i+2)%5],.773);
  }
  const head=pos(1);
  const first=m.vertexCount;
  far.rod(pos(0),pos(.56),rad*1.29,trunk,rad*.66,5,false);
  far.rod(pos(.56),pos(1),rad*.66,trunk,rad*.46,5,false);
  // Drooping split fronds with individual pairs of folded pinnae.
  const count=low?7:11;
  for(let j=0;j<count;j++){
    const a=heading+j*2.39996,reach=H*(.51+.16*rand());
    palmFan(m,far,head,a,reach,j/count,palms[j%5],low);
  }
  canopies.push([first,m.vertexCount,head[0],head[2],H*.615]);
  for(let i=0;i<3;i++){
    const a=(i*2.09)+heading, off=H*.035;
    const neck=[head[0]+off*Math.cos(a),head[1]-off*.5,head[2]+off*Math.sin(a)];
    m.rod(head,neck,off*.36,0x775129,off*.68,6);
    m.rod(neck,[neck[0],neck[1]-off*.83,neck[2]],off*.68,0x90623a,off*.36,6);
  }
}
function shrub(m,rand,x,y,z,w) {
  for(let i=0;i<8;i++){
    const a=i*2.39996,dx=Math.cos(a),dz=Math.sin(a),s=w*(.73+.36*rand());
    const p=[x,y-.08,z],q=[x+s*dx,y+s*(.4+rand()*.59),z+s*dz];
    const mid=[x+.52*s*dx,y+s*.68,z+.52*s*dz],side=[mid[0]-dz*s*.23,mid[1]-.08,mid[2]+dx*s*.23];
    m.tri(p,side,mid,palms[i%5]);m.tri(mid,side,q,palms[i%5]);
    m.tri(p,mid,q,palms[(i+2)%5],.77);
  }
}
function grotto(m,rand,ox,oz,height,collider) {
  // Tunnel mouth faces the sailing lane. The walked floor remains landSample.
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=ox+s*(4.45+.53*Math.cos(i)),z=oz-2.95+i*2.42,y=height(x,z);
      rock(m,rand,x,y-.22,z,2.52,4.7+.51*rand(),2.63,limestone[(i+1)%5]);
      collider?.(x,z,2.23,{height:5});
    }
    for(let i=0;i<6;i++) {
      const x=ox+s*(5.6+rand()*2.9),z=oz-5.3+rand()*10;
      rock(m,rand,x,height(x,z)-.23,z,1.44,1.08+rand()*2.24,1.53,limestone[i%5]);
      collider?.(x,z,1.12,{height:2.1});
    }
  }
  const y=height(ox,oz);
  for(let i=0;i<3;i++){
    const z=oz-2.32+i*2.73;
    rock(m,rand,ox,y+4.52,z,5.25,2.28+rand()*.82,3.55,limestone[(i+2)%5]);
    for(let j=0;j<4;j++)shrub(m,rand,ox-2.4+rand()*4.8,y+6.6,z,.82+rand()*.34);
  }
  for(let i=0;i<5;i++){
    const x=ox-4.3+i*2.14;
    rock(m,rand,x,height(x,oz+5.73),oz+5.73,2.72,4.82,1.91,limestone[i%5]);
    collider?.(x,oz+5.73,1.64,{height:4.7});
  }
  for(let j=0;j<9;j++){
    const x=ox+(j-4)*.79,z=oz-4.01;
    m.rod([x,y+5.22,z],[x+.22,y+3.1+rand()*1.14,z+.29],.24,0x927c62,.025,5);
    m.rope([x,y+6.18,z],[x+.7,y+6.18,z+.08],.041,0x527638,rand()*2.22,5);
  }
}
function sanctuary(m,rand,ox,oz,height,collider) {
  const y=height(ox,oz);
  for(let i=0;i<3;i++)
    for(let s=-1;s<=1;s+=2)m.box(ox+s*(4.38-i*.31),y-.11+i*.19,oz,2.25-i*.29,.38,12-i*.68,0xbea77f);
  for(let i=0;i<6;i++)for(const s of [-1,1]){
    const x=ox+s*3.94,z=oz+(i-2.5)*1.84;
    const base=y+.42,H=i===5?5.7:i<3?2+1.84*rand():4.8;
    m.box(x,base-.034,z,1.09,.24,1.04,ivory);
    m.rod([x,base+.075,z],[x,base+.36,z],.556,0xc0ad88,.436,10);
    m.rod([x,base+.36,z],[x,base+H,z],.427,ivory,.338,10);
    for(let k=0;k<8;k++){
      const a=k*Math.PI*.25;
      m.rod([x+.428*Math.cos(a),base+.36,z+.428*Math.sin(a)],
        [x+.339*Math.cos(a),base+H,z+.339*Math.sin(a)],.022,0xd1bb93,.018,4,false);
    }
    if(i>2){
      m.rod([x,base+H,z],[x,base+H+.23,z],.365,ivory,.567,9);
      m.box(x,base+H+.34,z,1.12,.19,1.14,0xc6b18f);
    }
    collider?.(x,z,.56,{height:H+.5});
  }
  const front=oz+4.6;
  m.box(ox,y+6.88,front,9.34,.66,1.04,0xcebb95);
  m.box(ox,y+7.26,front,9.59,.18,1.15,ivory);
  for(const s of [-1,1]){
    m.tri([ox-4.55,y+7.3,front+s*.43],[ox+4.55,y+7.3,front+s*.43],[ox,y+8.87,front+s*.43],0xc09c6e);
    m.rod([ox+s*4.74,y+7.26,front+.51],[ox,y+8.92,front+.51],.189,ivory,.189,5);
  }
  for(let i=0;i<9;i++){
    m.box(ox+(i-4)*1.014,y+6.89,front+.535,.29,.41,.13,0x967944);
  }
  m.rod([ox,y+7.84,front+.44],[ox,y+7.84,front+.563],.496,0xb45737,.47,12);
  for(let i=0;i<9;i++){
    const a=i*TAU/9;
    m.rod([ox,y+7.84,front+.592],[ox+.36*Math.cos(a),y+7.84+.36*Math.sin(a),front+.592],.052,amber,.028,5);
  }
  for(let i=0;i<17;i++){
    const x=ox-5.76+rand()*11.54,z=oz-6.73+rand()*9.4;
    if(Math.abs(x-ox)<2.06)continue;
    rock(m,rand,x,height(x,z),z,.61,.41,.57,limestone[i%5]);
  }
}
function wreck(m,rand,ox,oz,height,collider){
  const y=height(ox,oz),mast=[ox-4.54,y+9.42,oz-2.2];
  m.rod([ox,y-.39,oz],mast,.255,0x805034,.143,10);
  collider?.(ox,oz,.61,{height:1.75});
  const left=[ox-8.5,y+5.83,oz-1.6],right=[ox+1.83,y+8.24,oz-1.6];
  m.rod(left,right,.173,0x643920,.168,8);
  m.rope(mast,left,.036,seam,.28);m.rope(mast,right,.036,seam,.24);
  for(let i=0;i<11;i++){
    const p=lerp3(left,right,i/11),q=lerp3(left,right,(i+1)/11),len=rand()*2.37+.53;
    m.quad(p,q,[q[0]+.76,q[1]-len*.68,q[2]+.21],[p[0]+.74,p[1]-len,p[2]+.39],i%4?0xcdc0a3:0x9b3b29);
  }
  for(let i=0;i<11;i++){
    const x=ox+(i-5)*1.24,w=1.36+1.25*Math.sin(i*Math.PI/10),z=oz-2.63;
    const p=[x,y-.04,z-w*.36],q=[x+.04,y+1.23,z-w*.79],tip=[x-.09,y+1.45+rand()*1.05,z-w];
    m.rod(p,q,.128,teak,.109,6);m.rod(q,tip,.11,teak,.087,6);
    m.box(x,y+.31,z-w*.51,1.29,.19,.59,seam);
    m.box(x,y+.56,z-w*.71,1.29,.16,.44,teak);
    collider?.(x,z-w*.52,.59,{height:1.95});
  }
  for(let i=0;i<14;i++){
    const x=ox-5.71+rand()*11.44,z=oz-2.14+rand()*4.22;
    m.box(x,height(x,z)+.047,z,.14,.118,1.23+rand()*1.44,teak,rand()*1.24);
  }
}

function treasure(m,x,y,z,id) {
  const lid=new Model();
  m.box(x,y+.287,z,1.17,.54,.74,teak);
  for(const dy of [.088,.26,.49])m.box(x,y+dy,z,1.2,.042,.75,seam);
  for(const s of [-1,1])m.box(x+s*.36,y+.291,z,.099,.58,.77,amber);
  m.box(x,y+.566,z,1.09,.02,.71,seam);
  for(let i=0;i<9;i++) {
    const u=x-.384+(i%3)*.361,v=z-.2+Math.floor(i/3)*.195;
    m.rod([u,y+.579,v],[u,y+.578+.052*(i%3+1),v],.093,amber,.093,10);
  }
  // Lid pivots around an actual rear hinge, not the chest centre.
  for(let i=0;i<8;i++){
    const P=(u,j,r=.38)=>[u,r*Math.sin(j*Math.PI/8),.38-r*Math.cos(j*Math.PI/8)];
    lid.quad(P(-.592,i),P(.592,i),P(.592,i+1),P(-.592,i+1),teak);
    for(const s of [-1,1]){
      lid.tri([s*.592,0,.38],P(s*.592,i),P(s*.592,i+1),teak);
      lid.quad(P(s*.36-.053,i,.394),P(s*.36+.053,i,.394),P(s*.36+.053,i+1,.394),P(s*.36-.053,i+1,.394),amber);
    }
  }
  for(const k of [.005,.755])lid.box(0,.01,k,1.21,.084,.066,amber);
  lid.box(0,-.074,.777,.184,.236,.05,amber);
  const object=lid.mesh('Treasure • '+id);
  object.position.set(x,y+.582,z-.38);
  return object;
}

// Additional layers are drawn from a separate seed. Sampling them can never
// move a climbable palm, a blocker or a chest inherited from the first chart.
function coastDetail(m,s,index,height,low){
  const rand=prng(20117+index),ox=s.x,oz=s.z,y=height(ox,oz);
  const slate=[0x675e51,0x897460,0x675b4b,0x9b896c,0x776c59];
  const greens=[[0x30794d,0x409857,0x6e9e31],[0x6b8833,0x92ad37,0x5e8b3e],[0x33815d,0x559860,0x8caa42]][index];
  function tuft(x,h,z,w,n,flowers=false){
    for(let i=0;i<n;i++){
      const a=i*2.3999+rand()*.19,b=w*(.59+.42*rand()),dx=Math.cos(a),dz=Math.sin(a);
      const p=[x,h-.073,z],q=[x+dx*b,h+b*(.31+.52*rand()),z+dz*b];
      const mid=[x+dx*b*.46,h+b*.628,z+dz*b*.46];
      for(const sign of [-1,1]){
        const edge=[mid[0]+dz*b*.159*sign,mid[1]-.12*b,mid[2]-dx*b*.159*sign];
        m.tri(p,edge,mid,greens[i%3],.66);
        m.tri(mid,edge,q,greens[i%3],sign===1?1.12:.9);
      }
    }
    if(flowers){
      const base=[x,h+.044,z],tip=[x+.14*w,h+w*.98,z];
      m.rod(base,tip,.019,greens[1],.013,3,false);
      for(let j=0;j<6;j++){
        const a=j*2.4,r=w*.192,p=lerp3(base,tip,.64+j*.066);
        m.tri(p,[p[0]+r*Math.sin(a),p[1]+r*1.044,p[2]+r*Math.cos(a)],[p[0],p[1]+r*.69,p[2]],j>3?0xffba39:0xd85422);
      }
    }
  }
  // The trade winds leave heavier, darker scree below the high-water mark.
  for(let i=0;i<(low?22:47);i++){
    const a=rand()*TAU,d=.635+rand()*.279;
    const x=ox+Math.cos(a)*s.rx*d,z=oz+Math.sin(a)*s.rz*d;
    const h=height(x,z);
    if(Math.abs(x-ox)<3.15||h<-.56)continue;
    if(h>.582)tuft(x,h,z,.48+.68*rand(),7,i%4===0);
    else{
      const k=.127+rand()*.52;
      rock(m,rand,x,h-.035,z,k,k*.8,.74*k,slate[i%5]);
      for(let j=0;j<3;j++){
        const u=x+rand()*.89,v=z+rand()*.65;
        const h=height(u,v),r=.053+rand()*.136;
        m.rod([u,h-.09,v],[u+.04,h+.49*r,v],r,slate[j],.76*r,5);
      }
    }
  }
  const grass=prng(1444+index);
  for(let i=0;i<(low?18:46);i++){
    const a=grass()*TAU,d=.21+.486*grass();
    const x=ox+Math.cos(a)*s.rx*d,z=oz+Math.sin(a)*s.rz*d,h=height(x,z);
    if(Math.abs(x-ox)<2.78||h<.38)continue;
    for(let j=0;j<7;j++){
      const b=j*2.414,r=.09+grass()*.46,dx=Math.sin(b),dz=Math.cos(b);
      const p=[x+dx*r,h-.064,z+dz*r],q=[p[0]-.079*dz,h-.031,p[2]+.079*dx];
      const tip=[p[0]+dx*.181,h+grass()*.37+.074,p[2]+dz*.183];
      m.tri(p,q,tip,greens[j%3],.814+.38*grass());
    }
  }
  if(index===0){
    // Cool basalt columns break up the warm shore. A drip curtain of moss
    // hangs to either side of the entrance without closing the walking lane.
    for(const sign of [-1,1])for(let i=0;i<(low?7:13);i++){
      const x=ox+sign*(3.28+rand()*2.75),z=oz-5.06+.54*Math.cos(i*.78),h=height(x,z);
      const r=.31+.44*rand(),t=y+3.49+rand()*2.2;
      const bottom=[x,h-.116,z],top=[x+.32*sign,t,z+.18];
      m.rod(bottom,top,r,slate[i%3],r*.87,6);
      m.rod(lerp3(bottom,top,.94),top,r*.93,greens[i%3],.88*r,6);
      if(i%2===0)tuft(top[0],t,top[2],.54+rand()*.57,6,i===2);
      const a=[x,t,z-r*.91],b=[x+.124*sign,t-1.23-rand()*1.04,z-r];
      m.rope(a,b,.024,greens[0],.14,4);
      for(let j=0;j<9;j++){
        const k=(j+.21)/9,p=lerp3(a,b,k);
        p[1]-=.14*Math.sin(k*Math.PI);
        m.tri(p,[p[0]+(j%2?-.21:.23),p[1]-.094,p[2]-.11],[p[0]+.052,p[1]-.248,p[2]-.13],greens[j%3]);
      }
    }
    for(let i=0;i<9;i++){
      const x=ox+(i-4)*.68,z=oz-5.52+rand()*.35;
      tuft(x,y+5.73+.61*rand(),z,.863,6,i%2===0);
    }
    // Mineral seams inside the passage.
    for(let k=0;k<8;k++){
      const x=ox+(k-4)*.73,z=oz+3.83;
      m.rod([x,y-.16,z],[x+.151,y+3.7+.9*rand(),z+.27],.51,0x5d5c51,.346,6);
    }
  }else if(index===1){
    const front=oz+4.6;
    for(const side of [-1,1]){
      const z=front+side*.448;
      // The shrine is double-faced; its broken western corner is exposed.
      m.rod([ox,y+7.86,z],[ox,y+7.86,z+side*.168],.42,0x974736,.418,16);
      for(let i=0;i<21;i++){
        const a=i*TAU/21,point=(r,shift=0)=>[ox+r*Math.cos(a+shift),y+7.86+r*Math.sin(a+shift),z+.175*side];
        m.tri(point(.158,-.124),point(.372),point(.158,.124),amber);
      }
      m.rod([ox,y+7.86,z+.17*side],[ox,y+7.86,z+.203*side],.187,amber,.151,12);
      for(let i=0;i<30;i++){
        m.box(ox+(i-14.5)*.303,y+7.139,z+.153*side,.152,.151,.15,ivory);
      }
      for(let i=0;i<5;i++){
        const x=ox+side*3.94,z=oz+(i-2.5)*1.84;
        m.rod([x,y+.716,z],[x,y+.797,z],.46,0x927549,.464,10,false);
        m.rod([x,y+.814,z],[x,y+.893,z],.448,ivory,.467,10,false);
        if(i===3||i===4){
          m.rod([x,y+5.022,z],[x,y+5.095,z],.37,0x9e7750,.38,10,false);
          m.box(x,y+5.732,z+.84,.82,.22,1.93,0xb5a179);
        }
      }
      // Low flowering groves by the abandoned steps.
      for(let i=0;i<(low?8:17);i++){
        const x=ox+side*(4.67+rand()*1.36),z=oz+(rand()-.5)*12;
        tuft(x,height(x,z)+.09,z,.7+rand()*.87,6,i%3===0);
      }
    }
    for(let i=0;i<14;i++){
      const z=front+(i-6.5)*.079;
      for(const side of [-1,1])m.rod([ox+side*4.86,y+7.39,z],[ox,y+9.04,z],.09,i%3===0?0xb06238:0x9a462c,.074,5,false);
    }
  }else {
    // Open ribs, a collapsed lattice and copper-rimmed casks, all on the
    // broken side of the wreck. The chest stays accessible from the beach.
    for(let j=0;j<4;j++)for(let i=0;i<10;i++){
      const plank=n=>{
        const w=1.36+1.25*Math.sin(n*Math.PI/10);
        return [ox+(n-5)*1.24,y+.19+j*.253,oz-2.63-w*(.438+j*.102)];
      };
      if((j===3||i<2)&&rand()<.52)continue;
      m.rod(plank(i),plank(i+1),.093,j%2?0x7d492c:0x572f22,.092,5,false);
    }
    for(let i=0;i<4;i++){
      const x=ox-4.88+i*.86,z=oz-2.98+.15*Math.sin(i),p=[x,y-.23,z],q=[x+.16,y+.71+rand()*.29,z-.09];
      const mid=lerp3(p,q,.5);
      m.rod(p,mid,.316,teak,.396,9);m.rod(mid,q,.397,i%2?0xb7753d:teak,.319,9);
      for(const d of [.14,.43,.84]){
        const r=d===.43?.403:.37;
        m.rod(lerp3(p,q,d),lerp3(p,q,d+.049),r,0x59483b,r,9,false);
      }
    }
    const p=[ox-4.54,y+9.42,oz-2.2];
    for(let i=0;i<3;i++){
      const q=[ox-6+i*.64,y+.55,oz-3.13];
      m.rope(p,q,.023,rope,.73);
    }
    for(let i=0;i<13;i++){
      const k=(i+.12)/14;
      const left=lerp3(p,[ox-6,y+.55,oz-3.13],k),right=lerp3(p,[ox-4.72,y+.55,oz-3.13],k);
      left[1]-=.73*Math.sin(k*Math.PI);right[1]=left[1];
      m.rod(left,right,.022,teak,.022,4,false);
    }
    for(let i=0;i<(low?8:17);i++){
      const x=ox-5.42+rand()*10.84,z=oz-4.21+rand()*.95;
      tuft(x,height(x,z),z,.497+.78*rand(),7,i%4===0);
    }
  }
}

// A long-range silhouette keeps the same landmark and palm positions but
// avoids shipping every pebble, rope, leaf and hinge to the GPU offshore.
function silhouette(m,s,index,height){
  const rand=prng(8449),x=s.x,z=s.z,y=height(x,z);
  if(index===0){
    for(const sign of [-1,1])for(let i=-1;i<=1;i++)rock(m,rand,x+sign*4.54,y,z+i*3,3.56,5.17,3.4,0x786c5c);
    rock(m,rand,x,y+4.16,z-1.12,6.21,3.25,4.653,0x998365);
    rock(m,rand,x,y+4.01,z+2.52,6.18,3.66,4.713,0x9d8b73);
  } else if(index===1){
    const front=z+4.6;
    for(const side of [-1,1])for(let j=0;j<6;j++){
      const a=x+side*3.94,b=z+(j-2.5)*1.84,h=j===5?6.68:j>2?5.42:3.74;
      m.rod([a,y,b],[a,y+h,b],.479,ivory,.385,6);
    }
    m.box(x,y+6.97,front,9.52,.849,1.09,ivory);
    m.tri([x-4.79,y+7.38,front],[x,y+8.97,front],[x+4.79,y+7.38,front],0xc09c6e);
  } else {
    m.rod([x,y,z],[x-4.54,y+9.42,z-2.2],.23,teak,.31,6);
    const l=[x-8.5,y+5.83,z-1.6],r=[x+1.83,y+8.24,z-1.6];
    for(let j=0;j<11;j++){
      const p=lerp3(l,r,j/11),q=lerp3(l,r,(j+1)/11);
      m.quad(p,q,[q[0],q[1]-.96,q[2]],[p[0],p[1]-1-rand()*1.24,p[2]],j%4?ivory:0x9b3b29);
      m.rod([x+(j-5)*1.24,y,z-3],[x+(j-5)*1.24,y+1.79,z-4.93],.17,teak,.134,4);
    }
    m.box(x,y+.31,z-3.54,12,.64,.96,seam);
  }
}

export function createIslets({height,quality,interact,collider}) {
  const group=new T.Group(),entries=[],low=quality==='low';
  group.name='Islets • three lost cargoes';
  const wind={value:new T.Vector2(0,.27)};
  for(const [index,s] of ISLETS.entries()){
    if(height(s.x,s.z)<0)continue;
    const id='sea-chest-'+s.id,m=new Model(low?12100:24576),rand=prng(97+index*33);
    const far=new Model(1800),canopies=[];
    silhouette(far,s,index,height);
    if(index===0)grotto(m,rand,s.x,s.z,height,collider);
    else if(index===1)sanctuary(m,rand,s.x,s.z,height,collider);
    else wreck(m,rand,s.x,s.z,height,collider);
    for(let i=0;i<14;i++){
      const a=TAU*(i+.22*rand())/14;
      const x=s.x+Math.cos(a)*s.rx*(.54+.205*rand()),z=s.z+Math.sin(a)*s.rz*(.52+.22*rand());
      if(Math.abs(x-s.x)<3||height(x,z)<.69)continue;
      if(low&&i%3===0)continue;
      const h=4.4+rand()*4.95;
      palm(m,rand,x,height(x,z),z,h,low,far,canopies);
      collider?.(x,z,h*.043,{height:h*.73,climbable:true});
    }
    for(let i=0;i<(low?22:47);i++){
      const a=rand()*TAU,d=.26+.625*rand(),x=s.x+Math.cos(a)*s.rx*d,z=s.z+Math.sin(a)*s.rz*d;
      if(height(x,z)<.29||Math.abs(x-s.x)<3.54)continue;
      shrub(m,rand,x,height(x,z),z,.33+.63*rand());
    }
    for(let i=0;i<38;i++){
      const a=rand()*TAU,x=s.x+Math.cos(a)*s.rx*.956,z=s.z+Math.sin(a)*s.rz*.956;
      const y=height(x,z);
      if(y<-.5||Math.abs(x-s.x)<4)continue;
      rock(m,rand,x,y-.117,z,.27+rand()*.58,.38+rand()*.29,.33+rand()*.64,limestone[i%5]);
    }
    const tx=s.x+s.chest[0],tz=s.z+s.chest[1];
    const lid=treasure(m,tx,height(tx,tz),tz,id);
    coastDetail(m,s,index,height,low);
    coastalTufts(m,s,height,low);
    // Approximate occlusion on the ceiling, rear wall and inner faces of
    // the grotto. The passage remains legible even with shadow maps disabled.
    if(index===0){
      const base=height(s.x,s.z);
      for(let j=0;j<m.used;j+=3){
        const x=Math.abs(m.points[j]-s.x),z=m.points[j+2]-s.z,h=m.points[j+1]-base;
        if(x>4.45||z< -4.67||z>5.47||h>5.53)continue;
        const shade=1-Math.min(.599,Math.min(1,(4.45-x)*.74)*Math.min(1,(z+4.67)*.31)*Math.min(1,(5.53-h)*.75));
        m.colors[j]*=shade;m.colors[j+1]*=shade;m.colors[j+2]*=Math.min(1,shade+.114);
      }
    }
    const art=finishMarine(m.mesh(s.name),wind,canopies);
    const horizon=far.mesh('Far • '+s.name);
    horizon.castShadow=false;horizon.receiveShadow=false;
    const lod=new T.LOD(),nearby=new T.Group();
    nearby.add(art,lid);
    lod.position.set(s.x,0,s.z);
    nearby.position.set(-s.x,0,-s.z);horizon.position.copy(nearby.position);
    lod.addLevel(nearby,0);lod.addLevel(horizon,low?64:quality==='medium'?98:116,.111);
    group.add(lod);entries.push({id,lid,art});
    collider?.(tx,tz,.49,{height:.93});
    interact?.({id,type:'treasure',x:tx,z:tz,label:'Открыть сундук · '+s.name,radius:3.4,data:{name:s.name,denarii:s.denarii}});
  }
  function update(dt,state,time=0,squall=0){
    wind.value.x=time;
    wind.value.y+=(.27+.79*squall-wind.value.y)*(1-Math.exp(-dt*1.5));
    for(const {id,lid} of entries){
      const seen=state.treasures?.has?.(id)||state.treasures?.includes?.(id);
      lid.rotation.x+=((seen?-1.626:0)-lid.rotation.x)*(1-Math.exp(-dt*5.8));
    }
  }
  return {group,update};
}
