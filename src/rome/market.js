import {PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './kit.js';

import {bazaar} from './traders.js';
import {Relief} from './infra-mesh.js';

export function streets(k){
  const {ground,ctx,detail,one,low}=k;
  const tiles=[0xc0ad98,0xb39d88,0xd6c6ad,0xbfae98,0xcdb89d,0xc2b1a1];
  // Each plaza already has a single relief batch. Add border tesserae to it
  // before sealing, without adding objects, lighting passes or colliders.
  function border(m,f,w,d,col){
    const count=Math.floor((w-3)/1.34);
    for(const dir of [-1,1]){
      const z=dir*(d*.5-.732);
      const quad=(x,y,b,h,tint)=>m.quad(f,[x-b,.039,y-h],[x-b,.039,y+h],[x+b,.039,y+h],[x+b,.039,y-h],tint);
      quad(0,z,w*.5-.697,.174,col);
      for(let j=0;j<count;j++){
        const x=(j+.5-count*.5)*(w-2.27)/count;
        const p=(u,v)=>[x+u,.042,z+v];
        m.quad(f,p(-.418,0),p(0,.121),p(.418,0),p(0,-.121),j%2?ivory:gold);
      }
    }
  }
  function road(x,z,X,Z,width=7,raise=.025,country=false){
    const len=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x),n=Math.ceil(len/(country?4.7:3.34));
    const dx=(X-x)/n,dz=(Z-z)/n,step=len/n;
    const paving=new Relief(k,'Incisa · worn flagstones',(x+X)*.5,(z+Z)*.5,len*.5+(low?56:132));
    let y=ctx.height(x,z);
    for(let i=0;i<n;i++){
      const end=ctx.height(x+dx*(i+1),z+dz*(i+1)),l=Math.hypot(step,end-y),slope=Math.atan2(end-y,step);
      const f=ground(x+dx*(i+.5),z+dz*(i+.5),a,(end+y)/2+raise);
      y=end;
      f.box(0,-.071,0,l,.14,width,country?0xb19764:0x93806a,0,0,slope);
      if(country){
        for(const sign of [-1,1]){
          const dz=sign*width*.235, edge=width*.051;
          // Low turf with worn kerbstones breaks up the ruler-straight edge
          // of the old ochre track; no objects are put in the road.
          const verge=sign*(width*.5-.255),s0=Math.tan(slope);
          const edgePoint=(u,v)=>[u*step,.026+u*step*s0,verge+v*sign];
          for(let n=0;n<3;n++){
            const l=n/3-.469,r=l+.211+.044*Math.sin(i*3+n);
            paving.quad(f,edgePoint(l,-.083),edgePoint(l-.034,.137),edgePoint(r,.181),edgePoint(r+.024,-.122),
              n%2?0xc0a37b:0xd9bf86,.87+.11*Math.cos(i+n));
          }
          paving.quad(f,[-step*.5,.009-step*.5*Math.tan(slope),dz-edge],
            [-step*.5,.009-step*.5*Math.tan(slope),dz+edge],
            [step*.5,.009+step*.5*Math.tan(slope),dz+edge],
            [step*.5,.009+step*.5*Math.tan(slope),dz-edge],0x987143,.94);
        }
        continue;
      }
      for(const s of [-1,1]){
        f.box(0,-.008,s*(width*.5-.16),l-.023,.141,.32,one([trav,ivory,0xd7bf99]),0,0,slope);
        const z0=s*(width*.5-.397),d=(end-ctx.height(x+dx*i,z+dz*i))*.5;
        paving.quad(f,[-step*.5,.017-d,z0-.067],[-step*.5,.017-d,z0+.067],
          [step*.5,.017+d,z0+.067],[step*.5,.017+d,z0-.067],0x825c43);
      }
      const num=low?3:5;
      for(let j=0;j<num;j++){
        const d=(width-.94)/num;
        const slab=one(tiles),edge=k=>(k-num*.5)*d-(k===0||k===num?0:.048*Math.sin(i+3*k));
        const z0=edge(j)+.012,z1=edge(j+1)-.012;
        const sections=low?2:3;
        const point=(u,w)=>[step*(u-.5),.016+step*(u-.5)*Math.tan(slope),w];
        const at=(p)=>p===0?0:p===sections?1:(p+.195*Math.sin(i*1.03+j*4+p*.42))/sections;
        for(let q=0;q<sections;q++){
          const a=at(q)+.002,b=at(q+1)-.002;
          paving.quad(f,point(a,z0),point(a,z1),point(b,z1),point(b,z0),
            q%2===0?slab:tiles[(i+j*2+q)%tiles.length],.98+.08*Math.sin(i+q+j*7.2));
        }
      }
    }
    paving.finish();
  }
  function plaza(f,w,d,mat=0xd9c298,accent=0x8a523a){
    f.box(0,-.042,0,w,.134,d,w>32?0x9e8368:mat);
    if(w>32){
      const p=new Relief(k,'Incisa · opus quadratum',f.x,f.z,low?55:116);
      const n=Math.ceil(w/(low?2.54:1.824)),rows=Math.ceil(d/(low?2.1:1.317)),width=w/n,height=d/rows;
      for(let j=0;j<rows;j++){
        const z0=-d*.5+j*height+.011,z1=z0+height-.022,stagger=(j%2)*.48;
        for(let i=0;i<n+stagger;i++){
          const x0=Math.max(-w*.5,(i-stagger)*width-w*.5)+.011;
          const x1=Math.min(w*.5,(i+1-stagger)*width-w*.5)-.011;
          const y=.029+.0005*Math.sin(i*5+j);
          p.quad(f,[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],mat,
            .94+.07*Math.sin(1.7*i+2.35*j)+.033*Math.cos(i*.474-j));
        }
      }
      border(p,f,w,d,accent);
      p.finish();
    }
    for(const s of [-1,1]){
      f.box(0,.028,(d*.5-.385)*s,w-1,.012,.16,accent);
      f.box((w*.5-.371)*s,.032,0,.151,.012,d-.633,accent);
    }
    if(w<=32)detail(()=>{
      const cnt=Math.round(w/2.1),cnt2=Math.round(d/1.94);
      for(let i=1;i<cnt;i++)f.box((i/cnt-.5)*w,.027,0,.019,.011,d-.95,0xa38b6d);
      for(let i=1;i<cnt2;i++)f.box(0,.028,(i/cnt2-.5)*d,w-.95,.011,.018,0xa38b6d);
    });
  }
  function mosaic(f,r,batch,accent=0x2d6969){
    // Compact mandala inlaid *into* the piazza. Provinces share their
    // existing street batch; the capital keeps its instanced floor.
    if(batch){
      f.cyl(0,.038,0,r*.986,.03,accent);
      f.cyl(0,.045,0,r*.695,.025,trav);
      const p=(i,t,y=.061)=>[Math.sin(i*TAU/24)*r*t,y,Math.cos(i*TAU/24)*r*t];
      for(let i=0;i<24;i++){
        for(const [a,b,col] of [[.926,1,accent],[.864,.926,i%2?gold:ivory],[.695,.864,i%2?terracotta:ivory],[.177,.695,accent]]){
          batch.quad(f,p(i,a),p(i,b),p(i+1,b),p(i+1,a),col);
        }
        batch.tri(f,p(i,.177),p(i+1,.177),p(0,0),i%2?gold:bright);
        const t=i+.5;
        batch.tri(f,p(i,.217,.067),p(t,i%2?.449:.675,.067),p(i+1,.217,.067),i%2?gold:bright);
        batch.quad(f,p(i+.079,.778,.066),p(t,.85,.066),p(i+.921,.778,.066),p(t,.707,.066),i%2?bright:accent);
      }
      return;
    }
    f.cyl(0,.044,0,r,.028,0xa45b39);f.cyl(0,.053,0,r*.955,.028,0xe3cf9b);
    f.cyl(0,.052,0,r*.85,.04,accent);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      f.piece('tri',Math.sin(a)*r*.293,.076,Math.cos(a)*r*.293,.291*r,(i%2?.337:.501)*r,.008,i%2?gold:bright,a,H);
    }
    f.cyl(0,.075,0,r*.386,.024,rust);
    f.cyl(0,.082,0,r*.33,.018,ivory);
  }
  return {road,plaza,mosaic};
}
export function commerce(k,a,s){
  const {ground,cell,register,one,random,detail,low}=k;
  const {amphora,crate,cypress,pine,column,arch,brazier,flag,inscription,roof}=a;
  const harbor=bazaar(k,a,181,-8,true), lane=bazaar(k,a,241,0);
  cell('Via • decumanus',226,0,44);
  s.road(184,0,269,0,8.73,.049);
  // The waterfront outlet is outside the main market's near-detail radius.
  cell('Portus • taberna',181,-8,6);
  harbor.stand(ground(181,-7.957),teal,0,'TITVS');harbor.finish();
  cell('Via • argentaria',241,0,30);
  // A continuous shopping street framed by planted square colonnades.
  const square=ground(244,0);
  s.plaza(square,43,33,0xc9ae87);
  for(const z of [-1,1]){
    for(const x of [214.26,220.38,261.192,266.62])cypress(ground(x,z*5.994),6.16+random()*2);
    for(const x of [211.47,265.075])brazier(ground(x,z*5.623),1.042);
    for(const x of [222.569,258.4])pine(ground(x,15.224*z),7,3.63);
    for(const x of [213,218.61])crate(ground(x,8.331*z,.23),1.15);
  }
  let shop=0;
  for(const [x,z,c,type,text] of [
    [229,-10,0x9c5d35,2],[236.52,-10,teal,3],[245,-9.736,scarlet,1,'LIVIA'],[253.266,-10,saffron,2],
    [226,12,scarlet,0,'SEVERA'],[234,12,0x583a61,3],[244,12,teal,2],[252,12,scarlet,3]
  ])lane.stand(ground(x,z,z<0?0:PI),c,type,text,shop++);
  lane.finish();
  for(const t of [-1,1]){
    const f=ground(242,t*18.413,t===-1?0:PI);
    for(let i=0;i<9;i++){
      const dx=(i-4)*4.08;
      column(f.at(dx,0,0),5.641,.362);
    }
    f.box(0,5.886,0,34.2,.646,1.174,trav);
    f.box(0,6.17,0,34.81,.218,1.452,ivory);
    f.box(0,5.456,-2.613,33.722,.273,5.29,timber);
    roof(f.at(0,6.289,-2.418,H),6.59,34.216,1.267,terracotta);
    f.box(0,2.77,-4.947,34.12,5.542,.69,0xb36a47);
    f.block(0,-4.947,34.12,.69,6.11);
    for(let i=-3;i<=3;i++){
      const g=f.at(i*4.08,0,-4.565);
      g.box(0,1.524,0,2.951,3.18,.343,cedar);
      g.piece('fan',0,3.1,0,2.951,1.445,.315,ink);
      g.piece('rim',0,3.087,.12,3.191,1.609,.201,ivory);
    }
    for(const dx of [-16.304,16.304])flag(f.at(dx,4.755,.791),1.11,2.551,teal);
  }
  const supply=ground(256.672,7.452,-H);
  crate(supply,1.13);crate(supply.at(.754,0,1.489,.154),.932);
  amphora(supply.at(-1.051,0,.589,.315),1.07);
  register('market','merchant',245,-6,'Торговать с Ливией',5,{merchant:'market'});
  register('wholesale','merchant',226,9,'Оптовая продажа Севере',4.4,{merchant:'warehouse'});
  register('market-store','warehouse',256,6,'Римский склад · приёмка товара',3.3,{store:'rome'});
}
