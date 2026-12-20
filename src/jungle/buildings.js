import * as T from 'three';
import { Kit,TAU,PI,sin,cos,polar,at,between,pick,seed,local,mesh,matrix,instances,finishInstances } from './kit.js';
import { bananaPlant, cluster, blade } from './flora.js';

const WOOD=0x875332, LIGHT=0xbf8b55, DARK=0x563925, TWINE=0xd6ae6e, BRASS=0xb17a3e;
const INK=0x183f40, RED=0xb4452b, TEAL=0x207a78, LINEN=0xf2ce8f;
const timber=[0x865535,0x96643e,0x95623c,0xa36b3f,0x805133,0xaa794d];

function rope(k,a,b,sag=.34,r=.026,color=TWINE,steps=9){
  let p=a;
  for(let i=1;i<=steps;i++){
    const t=i/steps,q=between(a,b,t);q[1]-=4*t*(1-t)*sag;
    k.bar(p,q,r,r,color,4);p=q;
  }
}
function lash(k,p,r=.13){
  k.post(p,.095,r,TWINE,8,r,false);k.post(at(p,0,.056,0),.014,r*1.03,DARK,8,r*1.03,false);
}
function pennants(k,a,b,n,sag=.58){
  rope(k,a,b,sag,.025,DARK,n);
  const position=t=>at(between(a,b,t),0,-4*sag*t*(1-t),0);
  for(let i=0;i<n;i++){
    const p=position((i+.08)/n),q=position((i+.91)/n),m=between(p,q,.5);
    const tip=at(m,.11,-.57-(i%3)*.07,.08);
    k.quad(p,q,between(q,tip,.11),between(p,tip,.11),LINEN,1,1,.05,.22);
    k.tri(between(p,tip,.11),between(q,tip,.11),tip,[TEAL,RED,0xe89c34,0x205d61][i%4],1.26,.63);
  }
}
function lamp(k,p,s=.95){
  k.bar(p,at(p,0,-.25*s,0),.017,.017,DARK,4);
  k.post(at(p,0,-.36*s,0),.12*s,.22*s,0x394244,7,.09*s);
  const wax=k.stir.length;
  k.post(at(p,0,-.67*s,0),.33*s,.125*s,0xffcf6c,7,.159*s);
  k.stir.fill(-.95,wax);
  k.post(at(p,0,-.73*s,0),.07*s,.157*s,DARK,7);
  for(let i=0;i<4;i++)k.bar(polar(p,.133*s,i*PI/2,-.68*s),polar(p,.16*s,i*PI/2,-.33*s),.012,.013,DARK,3);
}
// Packing boxes with recessed planking, corner cleats, diagonal braces and forged studs.
export function crate(k,x,y,z,a=0,s=1){
  const f=local(x,y,z,a,s),box=(x,y,z,w,h,d,c)=>k.box(f(x,y,z),w*s,h*s,d*s,c,a);
  box(0,.4,0,.92,.78,.85,0x925a30);
  for(const d of [-1,1]){
    for(let i=0;i<4;i++)box(0,.12+i*.186,d*.432,.85,.173,.027,i%2?0xa66935:0xb1793f);
    for(const j of [-1,1]){
      box(j*.433,.415,d*.443,.087,.83,.079,LIGHT);
      box(0,.413+j*.36,d*.444,.96,.092,.08,LIGHT);
      k.bar(f(.416*j,.414+j*.35,d*.474),f(.416*j,.414+j*.35,d*.49),.028,.022,DARK,5,true);
    }
    k.bar(f(-.355,.12,d*.465),f(.355,.706,d*.465),.049,.049,TWINE,4);
    box(d*.47,.406,0,.048,.075,.85,LIGHT);
  }
  for(let i=0;i<4;i++)box(-.34+.227*i,.8,0,.217,.037,.81,i%2?0xb18152:0xbc884a);
}
function barrel(k,p,s=1){
  k.loft(p,[[0,.337*s,.337*s,0,0,.74],[.45*s,.422*s,.422*s],[.961*s,.343*s,.343*s]],11,0x9a6337);
  for(const h of [.075,.33,.68,.87]){
    const radius=(.42-.16*Math.abs(.48-h)+.014)*s;
    k.post(at(p,0,h*s,0),.052*s,radius,0x404543,11,radius,false);
  }
  k.post(at(p,0,.96*s,0),.019*s,.3*s,LIGHT,11);
  k.post(at(p,.132*s,.973*s,0),.025*s,.059*s,DARK,6);
}
function basket(k,p,s=1){
  k.post(p,.36*s,.235*s,0xc48a48,11,.39*s);
  for(let j=0;j<4;j++)k.post(at(p,0,j*.11*s,0),.034*s,(.26+j*.05)*s,j===3?TWINE:WOOD,11,(.26+j*.05)*s,false);
  for(let i=0;i<8;i++){
    const a=TAU*i/8,start=polar(p,.07*s,a,.42*s),tip=polar(p,.315*s,a,.475*s);
    k.bar(start,tip,.058*s,.049*s,0xffc333,5);
    k.bar(tip,polar(p,.34*s,a,.57*s),.05*s,.019*s,0xffe362,5);
  }
}
function rug(k,f,w,y,z,h,c){
  k.quad(f(-w,y,z),f(w,y,z),f(w,y-h,z),f(-w,y-h,z),c,.98,.71,.05,.28);
  for(const v of [.09,.79,.87]){
    const p=y-v*h;
    k.quad(f(-w,p,z+.006),f(w,p,z+.006),f(w,p-h*.03,z+.006),f(-w,p-h*.03,z+.006),LINEN,1,1,.05,.28);
  }
  for(const v of [1,.61]){
    const a=w*.69*v,b=h*.26*v,t=y-.428*h,d=z+.014*(2-v);
    k.quad(f(-a,t,d),f(0,t+b,d),f(a,t,d),f(0,t-b,d),v===1?LINEN:c,1,1,.1,.18);
  }
  for(let i=-5;i<=5;i++)k.tri(f(i*.18*w,y-h,z),f((i*.18+.082)*w,y-h,z),f(i*.18*w,y-h-.115,z+.04),TWINE,1,.36);
}
function thatch(k,r,p,s,hat=false){
  const n=hat?26:38,segments=hat?3:5;
  const w=hat?2.45:3.58,h=hat?1.84:3.08;
  const panel=(a,r,y)=>polar(p,r*s,a,y*s);
  for(let v=0;v<segments;v++){
    const t=v/segments,u=(v+1)/segments;
    const r0=w*(1-t)**1.36+.07,r1=w*(1-u)**1.36+.059;
    const y0=h*t,y1=h*u+.07;
    const ring=[];
    for(let i=0;i<n;i++){
      const a=i*TAU/n+v*.063;
      ring.push([panel(a,r0*r(.973,1.04),y0+r(-.146,.053)),panel(a,r1,y1),panel(a,r0*.92,y0+.093)]);
    }
    for(let i=0;i<n;i++){
      const [a,b,c]=ring[i],[d,e,g]=ring[(i+1)%n];
      const color=pick(r,[0xb58748,0xb08848,0xae7a3d,0xc59755,0xd1a458,0xbf8840]);
      k.quad(a,d,e,b,color,.62+v*.038,1.08+v*.032);
      k.quad(d,a,c,g,0x805631,.92,.55);
      if(v<3)for(let j=0;j<2;j++){
        const f=.24+j*.46;
        k.tri(between(a,d,f),between(a,d,f+.079),between(b,e,f+.007),0x6a4625,.79);
        k.tri(between(a,d,f+.12),between(a,d,f+.22),at(between(a,d,f+.167),0,-r(.05,.21)*s,0),color,.92);
      }
    }
  }
  k.post(at(p,0,(h-.28)*s,0),.86*s,.145*s,DARK,6,.059*s);
  k.post(at(p,0,(h+.18)*s,0),.095*s,.156*s,TWINE,7);
  k.post(at(p,0,(h+.31)*s,0),.25*s,.139*s,BRASS,6,.02*s);
}
// A curved double-eaved saddle roof, split-lath gables and a carved prow.
// On houses facing each other the ridge is turned across the street.
function saddle(k,r,f,s,h,tint,lite){
  const n=lite?13:21;
  const roof=(u,v,d)=>f(u*(3.25+.14*v),h+2.35*(1-v)**1.39+.65*u*u-.17*sin(PI*v),d*2.99*v-.18);
  for(const d of [-1,1]){
    for(let i=0;i<n;i++){
      const u=i/n*2-1,w=(i+1)/n*2-1;
      const straw=pick(r,[0xb68447,0xd3a969,0xb9925e,0xab844b,0xc79962]);
      for(let j=0;j<5;j++){
        const t=j/5,z=(j+1)/5;
        const a=roof(u,t,d),b=roof(w,t,d);
        const c=roof(w,z,d),e=roof(u,z,d);
        k.quad(a,b,c,e,straw,.69,1.05);
        k.quad(at(e,0,.056*s,0),at(c,0,.056*s,0),c,e,j===4?DARK:0x73512c,.76,.61);
        if(!lite||j===4){
          const end=between(e,c,r(.2,.8)),tip=at(end,0,-r(.05,.17)*s,d*.082*s);
          k.tri(e,c,tip,straw,.83);
          k.tri(at(a,0,.012*s,0),at(between(a,b,.12),0,.012*s,0),at(between(e,c,.4),0,.02*s,0),0x6a4625,.88);
        }
      }
      k.bar(roof(u,.99,d),roof(w,.99,d),.081*s,.081*s,DARK,5);
      if(d>0)k.bar(roof(u,0,d),roof(w,0,d),.14*s,.145*s,0x765034,6);
      if(i%3===0)k.bar(roof(u,.92,d),f(2.15*u,h-.39,d*1.94-.16),.054*s,.066*s,WOOD,5);
    }
    const ridge=roof(d,0,1),end=at(ridge,0,.8*s,0);
    k.bar(ridge,end,.14*s,.034*s,WOOD,6);lash(k,at(ridge,0,.22*s,0),.145*s);
    for(const side of [-1,1]){
      for(let j=0;j<5;j++){
        const A=roof(d,j/5,side),B=roof(d,(j+1)/5,side);
        const p=f(d*3.23,h-.14,-.18);
        k.tri(A,B,p,tint,.74);
        k.bar(A,B,.091*s,.091*s,0x8e4829,6);
      }
    }
    for(let i=-5;i<=5;i++){
      const t=i*.38;
      k.bar(f(d*3.28,h+.18,t-.18),f(d*3.28,h+2.87-1.09*Math.abs(t),t-.18),.028*s,.026*s,TWINE,4);
    }
    const tip=f(d*3.76,h+3.38,-.2);
    k.bar(ridge,tip,.11*s,.055*s,LIGHT,6);
    k.bar(tip,f(d*3.91,h+3.73,-.17),.058*s,.018*s,BRASS,6);
  }
  for(const d of [-1,1]){
    for(let i=0;i<17;i++){
      const u=i/17*2-1,w=(i+1)/17*2-1,p=roof(u,1,d),q=roof(w,1,d);
      const m=between(p,q,.5);
      k.tri(p,q,at(m,0,-.303*s,d*.04*s),i%2?tint:LINEN,.89,.16);
    }
  }
}
function crock(k,p,s,colour=0xb95b36){
  k.loft(p,[[0,.127*s],[.25*s,.242*s],[.46*s,.207*s],[.56*s,.103*s],[.61*s,.115*s]],9,colour);
  k.post(at(p,0,.585*s,0),.048*s,.148*s,LINEN,9,.14*s);
  k.post(at(p,0,.635*s,0),.006*s,.116*s,0x281b13,9);
  k.post(at(p,0,.36*s,0),.046*s,.243*s,INK,9,.233*s,false);
}
function porch(k,f,a,h,s,tint,r,lite){
  // Louvered entrance and painted lintel with recessed latch and hinges.
  for(let i=0;i<9;i++){
    const x=(i-4)*.169;
    k.box(f(x,h+1.18,1.257),.157*s,2.25*s,.079*s,i===4?DARK:pick(r,timber),a);
  }
  for(const d of [-1,1]){
    for(const y of [.35,1.88])k.box(f(d*.397,h+y,1.335),.712*s,.106*s,.062*s,DARK,a);
    k.bar(f(d*.113,h+1.03,1.342),f(d*.113,h+1.03,1.418),.039*s,.062*s,BRASS,7,true);
    k.post(f(d*.778,h,1.414),2.27*s,.1*s,tint,7);
    for(const y of [.24,1.8])lash(k,f(d*.778,h+y,1.414),.113*s);
    // Stilt bracing and a handrail along the two narrow porch sides.
    for(const y of [.33,.74])k.bar(f(d*2.28,h+y,-2.16),f(d*2.28,h+y,2.16),.044*s,.054*s,DARK,5);
    for(let j=0;j<7;j++){
      const z=-2.16+j*.617;
      k.bar(f(d*2.28,h+.14,z),f(d*2.28,h+.74,z+.61),.043*s,.034*s,LIGHT,4);
    }
    const c=f(d*2.05,h+1.92,2.215);
    rope(k,c,f(d*1.17,h+2.34,2.215),.14*s,.017*s,TWINE,5);
  }
  k.box(f(0,h+2.19,1.395),1.92*s,.194*s,.195*s,tint,a);
  k.box(f(0,h+2.29,1.402),2.07*s,.044*s,.255*s,TWINE,a);
  if(!lite){
    for(let i=-4;i<=4;i++){
      const u=i*.194,z=1.505;
      k.tri(f(u-.08,h+2.229,z),f(u+.08,h+2.229,z),f(u,h+2.113,z),LINEN);
    }
    crock(k,f(-1.36,h,1.865),1.2*s);
    crock(k,f(-1.89,h,1.825),.96*s,TEAL);
    const p=f(1.6,h,1.86);
    k.box(f(1.6,h+.349,1.82),.92*s,.099*s,.4*s,DARK,a);
    for(const d of [-1,1])k.post(f(1.6+d*.32,h,1.82),.354*s,.068*s,WOOD,5);
    crock(k,at(p,0,.417*s,0),.73*s,0xefaf4b);
  }
}

// Inscribed gable over an existing pair of mooring posts. Each ribbon follows
// the same weighted gusts as the rest of the woven goods.
function arch(k,a,b,tint){
  const m=between(a,b,.5),top=at(m,0,1.19,0);
  const x=b[0]-a[0],z=b[2]-a[2],dist=Math.hypot(x,z);
  const xp=x/dist,zp=z/dist;
  const pt=(t,y=0,depth=0)=>at(between(a,b,t),zp*depth,y+1.14*sin(t*PI),-xp*depth);
  const steps=12;
  for(let i=0;i<steps;i++){
    const t=i/steps,u=(i+1)/steps;
    k.bar(pt(t),pt(u),.097,.097,DARK,6);
    k.bar(pt(t,-.31),pt(u,-.31),.047,.048,LIGHT,5);
    k.quad(pt(t,-.06),pt(u,-.06),pt(u,-.317),pt(t,-.317),tint,.94,.67);
    for(const d of [-1,1])k.tri(pt(t+.006,-.074,.039*d),pt(u-.006,-.074,.039*d),pt((u+t)/2,-.305,.039*d),i%2?LINEN:0xca7136);
  }
  for(const t of [0,1]){
    const tip=pt(t,.4);
    k.bar(pt(t,-.43),tip,.132,.089,WOOD,7);lash(k,pt(t,.18),.11);
    k.bar(tip,pt(t,.71),.097,.013,BRASS,7);
    const u=t===0?.12:.88;
    k.bar(pt(t,-1.27),pt(u,-.27),.066,.062,WOOD,5);
    lamp(k,pt(u,-.25),1.17);
  }
  k.post(at(top,0,-.028,0),.35,.17,0xca7c33,8,.073);
}
function moor(k,p,s){
  for(let j=0;j<3;j++){
    const rad=s*(.21+j*.055);
    for(let i=0;i<13;i++)k.bar(polar(p,rad,i*TAU/13),polar(p,rad,(i+1)*TAU/13),.035*s,.033*s,TWINE,4);
  }
  k.bar(polar(p,.33*s,0),at(p,.42*s,0,.54*s),.026*s,.026*s,TWINE,4);
}

// The same roof profiles are used to make the simplified skyline. This is
// independent of the construction random stream; no duplicate game entities.
function shelterProxy(k,f,a,s,h,saddleRoof,tint){
  k.box(f(0,h-.09,0),5.04*s,.19*s,5.04*s,WOOD,a);
  k.post(f(0,h,-.424),2.56*s,2.02*s,0xbf8d53,8,2.02*s,false);
  for(const d of [-1,1]){
    k.post(f(d*2.28,-1,2.2),(3.48+h)*s,.145*s,DARK,5,.145*s,false);
    k.box(f(d*1.72,h+.33,2.21),1.2*s,.73*s,.068*s,d===1?tint:INK,a);
  }
  k.box(f(0,h+1.12,1.58),1.72*s,2.19*s,.21*s,DARK,a);
  if(!saddleRoof){
    k.loft(f(0,h+2.44,-.15),[[0,3.61*s],[1.56*s,1.4*s],[3.1*s,.12*s]],11,0xc79962);
    return;
  }
  const roof=(u,v,d)=>f(u*(3.25+.14*v),h+2.45+2.35*(1-v)**1.39+.65*u*u-.17*sin(PI*v),d*2.99*v-.18);
  for(const d of [-1,1]){
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const u=i/3-1,w=(i+1)/3-1,t=j/3,z=(j+1)/3;
      k.quad(roof(u,t,d),roof(w,t,d),roof(w,z,d),roof(u,z,d),i%2?0xc79962:0xb68b53,.86,1.07);
    }
    const ridge=roof(d,0,1);
    k.bar(ridge,at(ridge,0,s*.74,0),.13*s,.036*s,WOOD,4);
    k.tri(roof(d,1,-1),roof(d,1,1),ridge,tint,.86);
  }
}
function villageLOD(group,label,k,material,env,center){
  const lod=new T.LOD();lod.name='Jungle • '+label;
  lod.position.fromArray(center);
  const near=env.quality==='low'?54:83,detail=env.detail;
  for(const [model,d] of [[k,0],[k.far,near]]){
    const obj=new T.Mesh(model.geometry(),material);
    obj.name=lod.name+(d?' • силуэт':'');
    obj.castShadow=!d;obj.receiveShadow=!d;
    obj.position.copy(lod.position).multiplyScalar(-1);
    lod.addLevel(obj,d,.12);
  }
  // The detail slider controls both decoration LOD and vegetation.
  if(detail){
    const select=lod.update;
    lod.update=function(camera){
      this.levels[1].distance=near*T.MathUtils.clamp(detail(),.72,1.48);
      select.call(this,camera);
    };
  }
  group.add(lod);
  return lod;
}

function house(k,env,r,x,z,a,s=1,tint=RED,raised=.74){
  const y=env.height(x,z),f=local(x,y,z,a,s);
  const box=(x,y,z,w,h,d,c)=>k.box(f(x,y,z),w*s,h*s,d*s,c,a);
  const post=(x,z,r,h,c)=>k.post(f(x,-1.16,z),(h+1.16)*s,r*s,c,7);
  // A walkable planked stoop, built up from the underlying slope.
  for(let i=-6;i<=6;i++)box(0,raised-.069,.387*i,5.08,.136,.368,pick(r,timber));
  for(const i of [-1,1])for(const j of [-1,0,1]){
    post(i*2.28,j*2.2,.145,raised+2.55,DARK);
    lash(k,f(i*2.28,raised+.18,j*2.2),.168*s);lash(k,f(i*2.28,raised+2.2,j*2.2),.168*s);
    if(j!==0)k.bar(f(i*2.28,raised-.4,j*2.2),f(i*1.54,raised-.18,j*2.2),.083,.076,WOOD,5);
  }
  const cy=raised+1.28;
  // Octagonal split-bamboo wall. Keep the entrance backlit and shaded.
  for(let i=0;i<8;i++){
    const a0=i*PI/4-PI/8,a1=a0+PI/4;
    const a2=polar(f(0,raised,-.424),2.02,a0+a),b2=polar(f(0,raised,-.424),2.02,a1+a);
    k.post(a2,2.52*s,.1*s,WOOD,6);
    if(i===0){
      const offset=local(...f(0,0,1.14),a,s);
      k.quad(offset(-.83,raised,0),offset(.83,raised,0),offset(.83,raised+2.44,0),offset(-.83,raised+2.44,0),0x291e1a);
      continue;
    }
    k.quad(a2,b2,at(b2,0,2.59*s,0),at(a2,0,2.59*s,0),0x744527,.86,.54);
    for(let j=0;j<8;j++){
      const p=between(a2,b2,(j+.51)/8);
      k.post(p,2.46*s,.09*s,pick(r,[0xbd894f,0xb26535,0xc49052,0xd1a060]),5,.096*s,false);
    }
    for(const dy of [.14,1.15,2.19])k.bar(at(a2,0,dy*s,0),at(b2,0,dy*s,0),.09*s,.09*s,DARK,5);
  }
  box(0,cy+1.09,2.15,4.87,.137,.16,DARK);
  for(const i of [-1,1]){
    box(i*1.73,raised+.72,2.23,1.54,.088,.09,WOOD);
    box(i*1.08,raised+.39,2.23,.106,.8,.108,DARK);
    k.bar(f(i*2.28,raised+1.71,2.2),f(i*1.6,raised+2.35,2.2),.069*s,.069*s,WOOD,5);
    rug(k,(x,y,z)=>f(x+i*1.69,y,z),.605,raised+.739,2.294,.94,i===1?tint:INK);
  }
  const crafts=seed(Math.floor((x+1432)*193+z*2));
  porch(k,f,a,raised,s,tint,crafts,env.quality==='low');
  const stylised=x===-421||x===-410||x===-196;
  if(k.far)shelterProxy(k.far,f,a,s,raised,stylised,tint);
  if(stylised)saddle(k,crafts,f,s,raised+2.45,tint,env.quality==='low');
  else thatch(k,r,f(0,raised+2.44,-.15),s);
  lamp(k,f(.99,raised+2.32,2.21),s);
  for(let i=0;i<4;i++){
    const p=f(0,(4-i)*raised/4,2.66+i*.34);
    const g=env.height(p[0],p[2]);
    k.box(at(p,0,-.085,0),1.81*s,.17,.36*s,LIGHT,a);
    const depth=Math.max(.086,p[1]-g+.085);
    k.box(at(p,0,-depth*.5-.088,0),1.7*s,depth,.276*s,WOOD,a);
    for(const side of [-1,1])k.bar(f(side*.78,(4-i)*raised/4,2.66+i*.34),f(side*.78,(4-i)*raised/4+.016,2.66+i*.34),.025,.024,DARK,5,true);
    if(Math.abs(g-p[1])<1.6)env.deck(p[0],p[2],p[1],.84*s,.224*s);
  }
  const p=f(0,raised,2.06);
  env.deck(p[0],p[2],p[1],2.42*s,.49*s);
  env.collider(x,z,2.06*s,{height:5.8*s});
  for(const i of [-1,1]){
    const p=f(i*2.21,0,2.16);env.collider(p[0],p[2],.13*s,{height:3.34*s});
  }
}
function awning(k,x,y,z,a,tint=TEAL,s=1){
  const f=local(x,y,z,a,s);
  const far=k.far;
  if(far){
    for(const d of [-1,1]){
      far.post(f(d*2.22,-.44,1.13),3.29*s,.095*s,DARK,4,.095*s,false);
      for(let i=0;i<10;i++){
        const w=i*.512-2.56;
        far.quad(f(w,3.38,-.3),f(w+.512,3.38,-.3),f(w+.512,2.64,d*1.49),f(w,2.64,d*1.49),i%2?tint:LINEN);
      }
    }
    far.box(f(0,.44,.78),3.73*s,.89*s,.86*s,WOOD,a);
  }
  for(const i of [-1,1])for(const j of [-1,1]){
    k.post(f(i*2.22,-.44,j*1.13),3.29*s,.095*s,DARK,6);
    lash(k,f(i*2.22,2.43,j*1.13),.128*s);
  }
  for(const j of [-1,1])k.bar(f(-2.39,2.68,j*1.13),f(2.39,2.68,j*1.13),.083,.083,WOOD,6,true);
  for(let i=0;i<10;i++){
    const x0=-2.56+i*.512,x1=x0+.512,c=i%2?tint:LINEN;
    for(const j of [-1,1]){
      k.quad(f(x0,3.38,-.3),f(x1,3.38,-.3),f(x1,2.64,j*1.49),f(x0,2.64,j*1.49),c,1.16,.85);
      k.quad(f(x0,2.64,j*1.48),f(x1,2.64,j*1.48),f(x1,2.44,j*1.5),f(x0,2.44,j*1.5),c,.83,1,.02,.45);
      k.tri(f(x0,2.44,j*1.5),f(x1,2.44,j*1.5),f((x0+x1)/2,2.3,j*1.52),c,1,.46);
    }
  }
  k.box(f(0,.44,.78),3.73*s,.89*s,.86*s,WOOD,a);
  k.box(f(0,.921,.78),3.99*s,.091*s,.98*s,LIGHT,a);
  rug(k,f,.7,.944,1.246,.91,tint);
  for(const i of [-1,0,1])basket(k,f(i*1.13,.97,.81),s*.89);
  lamp(k,f(-1.73,2.59,1.3),.82*s);
}
function bridge(k,env,r){
  const x0=-425,z=44.5,n=28,dx=.44;
  const y0=env.height(x0,z)+.26,y1=env.height(x0+dx*n,z)+.26;
  function p(i,dy=0,dz=0){
    const t=i/n;return [x0+i*dx,y0+(y1-y0)*t+dy+.18*sin(PI*t),z+dz];
  }
  for(let i=0;i<=n;i++){
    const q=p(i);k.box(at(q,0,-.09,0),dx*.935,.17,r(2.04,2.22),pick(r,timber));
    env.deck(q[0],q[2],q[1],dx*.502,1.02);
    for(const d of [-1,1]){
      if(i===0||i===n){
        k.post(p(i,-1.31,d),4.3,.148,DARK,8);
        lash(k,p(i,2.58,d),.174);lash(k,p(i,.35,d),.174);
        env.collider(q[0],q[2]+d,.148,{height:3.1});
      }
      const y=t=>2.67-1.6*sin(PI*t/n);
      if(i<n&&env.quality!=='low'){
        const l=i%2?.13:.65;
        k.bar(p(i,l,d),p(i+1,.78-l,d),.017,.017,WOOD,4);
      }
      if(i===1||i===n-1)lamp(k,p(i,y(i),d*1.03),.79);
      if(i<n){
        k.bar(p(i,y(i),d),p(i+1,y(i+1),d),.046,.046,TWINE,5);
        k.bar(p(i,.66,d),p(i+1,.66,d),.032,.032,TWINE,4);
        k.bar(p(i,-.18,d*.73),p(i+1,-.18,d*.73),.066,.066,WOOD,5);
      }
      if(i%2===0)k.bar(p(i,0,d),p(i,y(i),d),.021,.021,TWINE,4);
    }
  }
}
export function village(env){
  const k=new Kit(),r=seed(40),{height,collider,interact,group,material}=env;
  k.far=new Kit();
  if(env.enterableHomes){
    // Retire only the closed starter hut while keeping the seeded details
    // of the other cottages identical to their original versions.
    house(new Kit(),{...env,deck(){},collider(){}},r,-421,22.64,.055,1.09,TEAL);
  }else house(k,env,r,-421,22.64,.055,1.09,TEAL);
  house(k,env,r,-429,39.6,PI-.47,1.11,RED,.69);
  house(k,env,r,-410,44.1,PI-.12,1.04,TEAL,.75);
  house(k,env,r,-401,40,PI+.32,.94,RED,.86);
  house(k,env,r,-434.7,23.9,.45,.91,RED);
  bridge(k,env,r);
  const marketY=height(-409.8,24.2);
  awning(k,-409.8,marketY,24.2,.02,RED);
  for(const offset of [-1.34,0,1.34])collider(-409.8+offset,25,.63,{height:2.68});
  crate(k,-407.06,marketY,24.81,.26,.88);
  basket(k,[-407.06,marketY+.74,24.81],.77);
  barrel(k,[-412.55,marketY,24.32],.88);
  crate(k,-422.66,height(-422.66,26),26,.12,.87);
  basket(k,[-419.5,height(-419.5,25.9),25.9],1.13);
  for(const [x,z]of[[-407.06,24.81],[-412.55,24.32],[-422.66,26],[-419.5,25.9]])collider(x,z,.35,{height:1.04});
  const stakes=[];
  for(const [x,z,h]of[[-416.76,25,4.07],[-417.6,37.28,4.6],[-405.3,37.04,4.02],[-402.2,22,4.61]]){
    const p=[x,height(x,z),z];k.post(at(p,0,-.24,0),h+.24,.09,DARK,7,.063);
    lash(k,at(p,0,h-.19,0),.096);stakes.push(at(p,0,h-.14,0));collider(x,z,.087,{height:h});
  }
  for(let i=0;i<3;i++)pennants(k,stakes[i],stakes[i+1],15+i,.57);
  arch(k,stakes[3],stakes[2],TEAL);
  for(const j of [0,1,2]){
    const a=stakes[j],b=stakes[j+1];
    for(const t of [.18,.51,.82])lamp(k,at(between(a,b,t),0,-2.28*t*(1-t),0),.84);
  }
  for(const [x,z]of[[-419.18,26.24],[-423.15,25.95],[-413.12,24.26],[-406.91,24.1]])
    crock(k,[x,height(x,z),z],r(.73,1.13),pick(r,[0xa95136,0xc2863d,TEAL]));
  interact({id:'j-guide',type:'guide',x:-410,z:28,label:'Поговорить с Капо',radius:3.2});
  const far=k.far;
  for(const p of stakes)far.post(at(p,0,-4.65,0),4.77,.09,DARK,4,.09,false);
  for(let i=0;i<3;i++){
    const a=stakes[i],b=stakes[i+1];
    for(let j=0;j<16;j++){
      const u=j/16,t=(j+1)/16;
      const v=q=>at(between(a,b,q),0,-2.28*q*(1-q),0);
      far.tri(v(u),v(t),at(v((u+t)*.5),0,-.66,0),[RED,TEAL,LINEN][j%3]);
    }
  }
  far.box([-418.85,height(-418.85,44.5),44.5],12.42,.22,2.04,LIGHT);
  return villageLOD(group,'Деревня макак • бамбук, луб и ротанг',k,material,env,[-418,height(-418,32)+2,32]);
}


import {FARMS} from '../economy-config.js';
import {createVessel} from '../sea.js';

export function farm(env){
  const {group,height,collider,interact,material}=env,k=new Kit(),r=seed(977);
  const x0=-335,z0=63;
  // Open centre lane, four growing beds. Ground and furrows follow the slope.
  const beds=[-345.2,-340.3,-329.7,-324.8],spots=[];
  for(const x of beds){
    for(let i=0;i<30;i++){
      const z=51+.91*i,curve=(dx,dz,dy)=>[x+dx,height(x+dx,z+dz)+dy,z+dz];
      for(const d of [-1,1]){
        k.quad(curve(d*2,0,.048),curve(d*2,.91,.048),curve(d*.06,.91,.19),curve(d*.06,0,.19),i%2?0x92633c:0x8c5933,.7,.98);
      }
    }
  }
  for(let i=0;i<6;i++)for(let row=0;row<4;row++){
    if(i===5&&row%2===1)continue;
    const x=beds[row],z=53+i*4.45+row%2*.55;
    spots.push({x,y:height(x,z)+.15,z,a:row<2?PI/2:-PI/2});
  }
  // An individual plant uses its real stem height rather than a constant fruit offset.
  const crop=instances(group,'Посадка • рост',bananaPlant(seed(41),false),env.leafMaterial||material,spots.length);
  const fruit=instances(group,'Посадка • урожай',cluster(false),material,spots.length);
  const upgrades=Array.from({length:4},()=>new Kit());
  // The roofline and equipment expand around a permanent service platform.
  const ph=height(-335,77);
  for(const x of [-337,-333])for(const z of [74,79]){
    k.post([x,ph-1.6,z],4.78,.125,DARK,7);lash(k,[x,ph+2.7,z],.148);
    collider(x,z,.123,{height:3.26});
  }
  for(const x of [-336.5,-335,-333.5]){
    crate(k,x,ph,78.05,r(-.2,.2),1.22);collider(x,78.05,.64,{height:1.55});
    basket(upgrades[0],[x,ph+1.02,78.05],1.19);
  }
  k.bar([-337,ph+3,74],[-333,ph+3,74],.122,.132,WOOD,6);
  for(const x of [-337,-333])k.bar([x,ph+3,74],[x,ph+3,79],.105,.105,WOOD,6);
  thatch(upgrades[1],r,[-335,ph+3.03,76.5],1.55,true);
  rug(upgrades[2],local(-335,ph,74,PI),1.32,2.95,.016,.92,TEAL);
  lamp(upgrades[1],[-336.68,ph+2.9,74],1.23);
  for(let i=0;i<2;i++){
    const x=i===0?-348.6:-321.4,h=height(x,65);
    k.post([x,h-.42,65],1.76,.86,0x966737,13,.83);collider(x,65,.857,{height:4});
    for(let j=0;j<3;j++)k.post([x,h+.07+.58*j,65],.081,.88,DARK,13);
    k.post([x,h+1.346,65],.02,.755,0x6abfb6,13);
    const ext=upgrades[3];
    for(const d of [-1,1]){
      ext.post([x,h,65+d*.79],2.65,.066,WOOD,6);
      ext.bar([x,h+2.51,65+d*.79],[-335,ph+3,77],.077,.091,0xd19346,6);
    }
    thatch(ext,r,[x,h+2.61,65],.67,true);
  }
  // Irrigation sluices follow the side channels and preserve the central
  // worker route. Each cultivated tier adds a visible built element.
  const bedsR=seed(117);
  for(const x of beds){
    const d=x<x0?-1:1;
    let last=null;
    for(let i=0;i<20;i++){
      const z=51.18+1.36*i,x1=x+1.73*d,y=height(x1,z);
      const p=[x1,y+.137,z];
      if(last){
        for(const row of [-1,1])upgrades[0].bar(at(last,row*.122,0,0),at(p,row*.122,0,0),.065,.064,0x9b6a40,5);
        upgrades[0].quad(at(last,-.12,0,0),at(last,.12,0,0),at(p,.12,0,0),at(p,-.12,0,0),i%2?0x4f9894:0x539f99,.7,1);
      }
      last=p;
      if(i%3===0)upgrades[0].post(at(p,0,-.18,0),.31,.058,0x805133,5);
      for(const sign of [-1,1]){
        const a=x+sign*bedsR(.46,1.29),b=z+bedsR(-.38,.38);
        const yp=height(a,b)+.159;
        k.tri([a-.16,yp-.024,b+.23],[a+.156,yp-.044,b-.26],[a+.092,yp+.053,b+.042],i%3?0x6d482f:0xbc884a,.75);
      }
    }
  }
  // Sorting shade and hinged bamboo drying racks over the storehouse.
  for(const d of [-1,1]){
    const f=local(-335+d*2,ph,76.4);
    for(const z of [-2.4,2.6])upgrades[1].bar(f(0,1.94,z),f(-d*.79,3.03,z),.077,.077,DARK,5);
    for(let i=0;i<12;i++){
      const z=-2.31+i*.41;
      upgrades[2].bar(f(0,1.19,z),f(0,2.81,z),.065,.063,LIGHT,5);
    }
    for(const y of [1.22,2.79])upgrades[2].bar(f(0,y,-2.36),f(0,y,2.59),.097,.087,DARK,5);
    for(const z of [-.96,1.05])rug(upgrades[2],local(-335+d*2.08,ph,76.5+z,d*PI/2),.73,2.82,.012,1.18,d>0?RED:TEAL);
    // Cloth strips mark the managed lanes, staying high above harvesters.
    const x=-335+13.6*d;
    pennants(upgrades[3],[x,height(x,65)+2.71,65],[-335+d*2,ph+3.1,77],11,.31);
    for(const z of [64.46,65.53])upgrades[3].bar([x,height(x,65)+1.62,z],[x+d*.57,height(x,65)+2.48,65],.044,.038,LIGHT,5);
  }
  const lane=[[-337.1,60.9],[-332.9,60.9]];
  for(const [x,z]of lane){
    const y=height(x,z);k.post([x,y-.4,z],4.09,.135,DARK,7);lash(k,[x,y+3.02,z],.155);
    collider(x,z,.14,{height:3.7});
    k.post([x,y+3.65,z],.24,.148,BRASS,6,.007);
  }
  const gateY=height(-335,61)+3.27;
  k.bar([-337.45,gateY,60.9],[-332.55,gateY,60.9],.12,.12,WOOD,6,true);
  pennants(upgrades[0],[-337,gateY,60.9],[-333,gateY,60.9],7,.057);
  arch(upgrades[2],[-337.1,gateY+.28,60.9],[-332.9,gateY+.28,60.9],TEAL);
  for(const d of [-1,1]){
    const x=x0+d*2.1,h=height(x,60.9);
    for(const q of [.67,1.13,1.33,2.8])k.post([x,h+q,60.9],.12,.154,q===1.33?TEAL:BRASS,8);
    for(const z of [51.9,56.26])crock(upgrades[1],[x0+d*2.71,height(x0+d*2.71,z),z],1.27,d>0?0xa64625:TEAL);
  }
  // Side fencing with wide access lanes at either end.
  for(const z of [49.5,80])for(const side of [-1,1]){
    let prev=null;
    for(let i=0;i<6;i++){
      const x=x0+side*(2.9+i*2.15),p=[x,height(x,z),z];
      k.post(at(p,0,-.17,0),1.16,.077,WOOD,6);lash(k,at(p,0,.77,0),.088);
      if(prev)for(const h of [.31,.81])k.bar(at(p,0,h,0),at(prev,0,h,0),.056,.058,LIGHT,5);
      prev=p;
      collider(x,z,.077,{height:1.01});
      if(i)for(const u of [.25,.5,.75])collider(x-side*u*2.15,z,.076,{height:.91});
    }
  }
  mesh(group,'Плантация • междурядья и амбар',k,material);
  const tiers=upgrades.map((v,i)=>mesh(group,'Плантация • ярус '+(i+1),v,material));
  interact({id:'j-farm',type:'farm',x:x0,z:z0,label:'Управлять плантацией',radius:5});
  let previous='';
  function setFarm(level=0,planted=0,growth=0,workers=0){
    const count=Math.min(spots.length,planted===true?(FARMS[level]?.plants||0):+planted||0);
    const p=Math.max(0,Math.min(1,+growth||0));
    const key=[level,count,Math.floor(p*30),workers].join(':');
    if(key===previous)return;
    previous=key;
    tiers.forEach((v,i)=>{v.visible=i<level;});
    for(let i=0;i<count;i++){
      const {x,y,z,a}=spots[i],s=(.21+.76*Math.sqrt(p))*(.96+i%3*.033);
      crop.setMatrixAt(i,matrix(x,y,z,a,s));
      if(p>.48){
        const q=p===1?1.12:.14+.7*(p-.48)/.52;
        fruit.setMatrixAt(i,matrix(x+sin(a)*.79*s,y+2.01*s,z+cos(a)*.79*s,a,s*q));
        fruit.setColorAt(i,p===1?new T.Color(1.11,1.12,.91):new T.Color(.14+p*.34,.77,.48));
      }
    }
    finishInstances(crop,count);finishInstances(fruit,p>.48?count:0);
  }
  setFarm();return setFarm;
}

export function port(env){
  const {group,height,collider,interact,material,deck}=env,k=new Kit(),r=seed(1599);
  const y=1.04,far=k.far=new Kit();
  // Deck matches the fixed walkable surface in world.js, no seams at the shore.
  deck(-177,0,y,13,4.7);
  for(let i=0;i<67;i++){
    const x=-190+(i+.5)*26/67;
    k.box([x,y-.096,0],26/67-.011,.206,r(9.31,9.51),pick(r,timber),0,r(.83,1.1));
    for(const z of [-3.9,3.9])k.post([x,y+.008,z],.009,.025,0x49443b,5);
  }
  for(const d of [-1,1]){
    k.box([-177,y-.31,d*4.07],26,.28,.24,DARK);
    let prev;
    for(let j=0;j<7;j++){
      const x=-189+j*4.04,z=d*4.11,top=[x,y+.89,z];
      k.post([x,-1.62,z],3.64,.177,WOOD,8,.159);lash(k,at(top,0,-.158,0),.188);
      if(prev&&j<5)rope(k,prev,top,.29,.036);
      if(j===0||j===4){
        k.post(top,1.88,.085,DARK,7);k.bar(at(top,0,1.81,0),at(top,0,1.81,-d*.82),.068,.068,DARK,6);
        lamp(k,at(top,0,1.76,-d*.68),1.18);
      }
      prev=top;collider(x,z,.177,{height:j%4===0?2.8:.94});
    }
    for(let i=0;i<3;i++){
      const x=-186+i*1.03,z=d*(3.57+i%2*.15);
      crate(k,x,y,z,r(-.1,.1),.98);collider(x,z,.52,{height:i===0?1.71:.87});
      if(i===0)crate(k,x,y+.82,z,.09,.96);
    }
    const p=[-177.3,y,d*3.13];barrel(k,p);collider(p[0],p[2],.42,{height:1.02});
    // Real vessel meshes shared with the navigation system.
  }
  const boats=[];
  for(const [z,a]of [[-7.8,PI/2],[7.8,-PI/2]]){
    const boat=createVessel('fishing',8);boat.rotation.y=a;boat.position.set(-165.5,.04,z);
    group.add(boat);boats.push(boat);
    rope(k,[-165,y+.75,Math.sign(z)*4.11],[-166,.67,z],.3,.037);
    for(const dx of [-2,-1,0,1,2])collider(-165.5+dx,z,.81,{height:1.48});
  }
  // A timber gantry, lashed stays and a suspended shipping crate.
  k.post([-181,y,-3.04],5.78,.232,WOOD,9,.17);collider(-181,-3.04,.24,{height:6});
  k.bar([-181,y+1,-3.04],[-176,y+4.63,-3.82],.154,.118,LIGHT,7);
  k.bar([-181,y+5.62,-3.04],[-176,y+4.63,-3.82],.043,.043,TWINE,6);
  k.bar([-181,y+5.62,-3.04],[-186,y+1.4,-3.22],.04,.04,TWINE,5);
  for(const h of [1.01,2.08,4.12,5.45])lash(k,[-181,y+h,-3.04],.24);
  k.bar([-176,y+4.63,-3.82],[-176,y+2.44,-3.82],.036,.036,TWINE,6);
  for(const i of [-1,1])k.bar([-176,y+2.44,-3.82],[-176+i*.49,y+1.91,-3.82],.023,.023,TWINE,4);
  crate(k,-176,y+1,-3.82,.12,1.11);
  collider(-176,-3.82,.59,{height:1.97});
  arch(k,[-189,3.98,-4.11],[-189,3.98,4.11],TEAL);
  for(const d of [-1,1]){
    moor(k,[-166.3,y+.044,d*3.19],1.26);
    for(const i of [1,2,3]){
      const x=-189+i*4.04;
      k.bar([x,-.65,d*4.17],[x+4.04,.83,d*4.17],.094,.088,DARK,5);
      k.bar([x, .83,d*4.17],[x+4.04,-.65,d*4.17],.094,.088,DARK,5);
    }
    k.bar([-189,y+2.9,d*4.11],[-189,y+3.22,d*4.11],.132,.128,LIGHT,6);
  }
  // An old port signal hung over the winch, and two sheaves on its boom.
  k.bar([-181,y+5.52,-3.04],[-181,y+6.84,-3.04],.067,.038,DARK,6);
  k.quad([-181,y+6.76,-3.04],[-181,y+5.82,-3.04],[-182.18,y+6.03,-3.3],[-182.3,y+6.6,-3.26],RED,1,1.2,.03,.74);
  for(const h of [2.4,4.61]){
    k.bar([-176,y+h,-3.95],[-176,y+h,-3.69],.143,.143,DARK,10,true);
    k.bar([-176,y+h,-3.968],[-176,y+h,-3.67],.075,.075,BRASS,8,true);
  }
  const wy=height(-199,-8.56);
  awning(k,-199,wy,-9.6,0,TEAL,1.36);
  for(let i=-1;i<=1;i++)collider(-199+i*1.77,-8.65,.83,{height:3.4});
  for(let i=0;i<4;i++){
    const x=-194+i*.95,z=-7.65,y=height(x,z);
    crate(k,x,y,z,.06,.99);collider(x,z,.54,{height:i<2?1.69:.91});
    if(i<2)crate(k,x,y+.83,z,-.05,.93);
  }
  house(k,env,r,-196,11.31,PI+.05,1.05,TEAL,.58);
  far.box([-177,y-.18,0],26,.36,9.42,WOOD);
  for(const d of [-1,1]){
    for(let i=0;i<7;i++)far.post([-189+i*4.04,-1.62,d*4.11],i%4===0?5.5:3.64,.177,WOOD,5,.16,false);
    far.box([-185,y+.44,d*3.51],3,.88,.86,LIGHT);
  }
  far.post([-181,y,-3.04],6.78,.232,WOOD,5,.128);
  far.bar([-181,y+1,-3.04],[-176,y+4.63,-3.82],.154,.118,LIGHT,4);
  far.bar([-181,y+5.62,-3.04],[-176,y+4.63,-3.82],.053,.053,TWINE,3);
  far.bar([-176,y+4.63,-3.82],[-176,y+1.8,-3.82],.046,.046,TWINE,3);
  far.box([-176,y+1.45,-3.82],1,.88,.92,WOOD);
  const m=villageLOD(group,'Морские ворота • пакгауз и подъёмник',k,material,env,[-181,y,0]);
  interact({id:'j-dock',type:'dockJ',x:-169,z:0,label:'Подойти к лодке',radius:7.8,data:{harbor:'jungle'}});
  interact({id:'j-warehouse',type:'warehouse',x:-199,z:-6,label:'Открыть портовый склад',radius:3.78,data:{store:'warehouse'}});
  return (time,x)=>{
    for(let i=0;i<boats.length;i++){
      const b=boats[i];b.visible=x>-334;
      if(b.visible){b.billow?.(time+i*1.23,material.userData.windStrength?.value??.25);b.position.y=.045+.084*sin(time*1.26+i*2.1);b.rotation.z=.034*cos(time+i*1.43);b.rotation.x=.023*sin(time*1.26+i);}
    }
    m.visible=x>-388;
  };
}

