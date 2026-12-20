import {PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './kit.js';
import {createVessel,mainRig} from '../marine/vessels.js';
import {portsTime} from './infra-mesh.js';
import {equipment,distantBerth} from './quayside.js';

// A stone quay, two service berths and a timber passenger landing.
// The dock and the approach are always unobstructed on z=0.
export function port(k,a){
  const {cell,ground,register,one,detail,glow,low}=k;
  const {column,arch,flag,inscription,amphora,crate,brazier,cypress,roof}=a;
  const moored=[],gear=equipment(k);
  cell('Portus • Ostia',175,0,45);
  const waterfront=ground(174,0,0,1.105);
  waterfront.piece('masonry',0,-1.895,0,20,3.8,58,base);
  waterfront.deck(0,0,0,20,58);
  waterfront.box(0,-.116,0,20.18,.252,58.2,trav);
  detail(()=>{
    for(let i=0;i<32;i++){
      const dz=(i-15.5)*1.8;
      waterfront.box(-9.83,-.185,dz,.85,.39,1.753,one([ivory,trav,0xd1ad7f]));
      for(let j=0;j<3;j++)waterfront.box(-10.005,-.669-j*.481,dz+(j%2)*.82,.25,.462,1.76,one([0xbd9a76,0xb19875,0xa68b66]));
    }
    for(let j=0;j<7;j++)for(let i=0;i<26;i++){
      const x=-7.968+j*2.744,z=-27+i*2.12;
      waterfront.box(x,.018,z,2.7,.019,2.092,one([0xcdaf87,0xd8b892,0xdcc29b,0xd0b48d]));
    }
  });
  const harborWood=[0xb88654,0xad7e51,0xc79962,0x93643c,0xa97847];
  for(const z of [-19,0,19]){
    const center=z===0, width=center?9.35:4,len=center?17:19;
    const pier=ground(164-len/2,z,0,1.04);
    pier.deck(0,0,0,len,width);
    pier.box(0,-.305,0,len,.352,width,timber);
    for(let j=0;j<Math.ceil(len/.45);j++){
      const pitch=len/Math.ceil(len/.45),x=-len*.5+(j+.5)*pitch;
      pier.piece('timber',x,-.063,0,pitch-.019,.134,width,one(harborWood));
      if(center&&j%2===0)detail(()=>{
        for(const s of [-1,1])pier.cyl(x,.012,s*(width*.5-.53),.048,.019,ink,'low');
      });
    }
    for(const s of [-1,1]){
      pier.box(0,-.284,s*(width*.5-.09),len+.18,.602,.29,cedar);
      const n=center?5:6;
      for(let i=0;i<=n;i++){
        const x=-len*.5+.35+(len-.7)*i/n,z=s*(width*.5-.119);
        pier.cyl(x,-.57,z,.21,2.94,cedar);
        pier.cyl(x,.823,z,.233,.164,bronze);
        detail(()=>{
          for(const y of [.22,.325,.431])pier.cyl(x,y,z,.234,.072,0xd9bb82);
        });
        pier.solid(x,z,.2,1.11);
        if(center&&i<n&&i>0&&i!==2){
          const dx=(len-.7)/n;
          const cord=t=>[x+dx*t,.689-1.11*t*(1-t),z+.04*Math.sin(t*PI)];
          for(let q=0;q<5;q++)pier.beam(cord(q/5),cord((q+1)/5),.041,0xc3a36a);
        }
      }
    }
  }
  for(const [x,z,id,count] of [[150,-13.5,'trade',47],[146,13,'sail',70],[152,25,'fishing',17]]){
    const ship=createVessel(id,count);ship.position.set(x,0,z);ship.rotation.y=-H;
    k.group.add(ship);moored.push(ship);
  }
  for(const s of [-1,1]){
    brazier(ground(163.05,3.76*s),1.1);
    const acc=ground(166.41,5.1*s,-H);
    acc.cyl(0,3.667,0,.098,7.34,bronze);acc.solid(0,0,.171,7);
    acc.piece('ball',0,7.44,0,.247,.251,.247,gold);
    flag(acc.at(0,5.912,.064),1.42,2.235,s<0?scarlet:teal);
    gear.coiled(ground(154.372,3.411*s,.449*s),.49);
    if(s<0)crate(ground(158+s,3.66*s,.02),1.06);
    else gear.cask(ground(158+s,3.66*s,.02),1.071);
    gear.contact.shadow(ground(163.05,3.76*s).at(0,.01,0),1.98,1.26,.55);
    gear.cask(ground(165.48,s*8.95,.36),1.28);
    gear.cask(ground(166.41,s*8.659,-.26),.931);
    gear.contact.shadow(ground(166.127,s*10.15).at(0,.033,0),2.52,2.1);
    gear.contact.shadow(ground(168.6,6.6*s).at(0,.033,0),2.671,1.23,.54);
    crate(ground(166.127,s*10.15,.011),1.43);
    crate(ground(166.127,s*10.15,.27).at(0,1.19,0),.81);
    ground(166,s*9.67).block(0,0,1.78,2.7,1.92);
    for(let j=0;j<3;j++)amphora(ground(168+j*.61,6.6*s,.14*j),1+.15*j,j===1?terracotta:rust);
  }
  // Polygonal lighthouse, striped drum, open lantern and beacon.
  const tower=ground(168.75,-23.65);
  tower.cyl(0,.255,0,4,.63,base);
  tower.cyl(0,.778,0,3.749,.49,ivory);
  tower.cyl(0,6.4,0,3.31,10.94,trav,'taper');
  tower.solid(0,0,3.312,23);
  for(const [y,r,d,c] of [[1.63,3.41,.4,bronze],[4.36,3.028,.77,scarlet],[8.741,2.568,.863,scarlet],[11.68,2.55,.65,ivory],[12.21,2.856,.427,base],[12.545,2.91,.261,ivory]]){
    tower.cyl(0,y,0,r,d,c);
  }
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    column(tower.at(Math.sin(a)*1.875,12.663,Math.cos(a)*1.875,a),3.29,.214,ivory,false);

  }
  gear.balcony(tower);
  tower.cyl(0,15.982,0,2.7,.32,trav);
  tower.cyl(0,16.912,0,2.77,1.83,0x216c70,'spire');
  tower.cyl(0,17.92,0,.26,.88,gold,'spire');
  tower.cyl(0,13.178,0,1.28,.8,bronze,'cup');
  glow(()=>{
    tower.piece('leaf',0,14.191,0,1.12,1.436,1.024,0xff9d29);
    tower.piece('leaf',.07,13.875,0,1.167,.853,1.163,0xffdf8a);
  });
  // Rope hoists, tied amphorae and covered storage bays.
  function crane(f){
    f.box(0,.383,0,2.39,.766,2.39,base);
    f.cyl(0,2.604,0,.27,5.26,cedar);
    for(const s of [-1,1]){
      f.beam([s*.269,1.15,.1],[s*.269,5.9,4.413],.169,wood);
      f.beam([s*.255,4.96,-.3],[s*.255,6.14,4.451],.082,0xc4a36a);
    }
    f.beam([0,5.84,4.28],[0,2.79,4.28],.059,0xe3c794);
    f.piece('round',0,5.887,4.312,.336,.756,.336,bronze,0,0,H);
    for(const s of [-1,1])f.beam([0,2.822,4.28],[s*.71,2.159,4.28],.041,0xe3c794);
    crate(f.at(0,1.196,4.28),1.217);
    gear.hoist(f);
    f.solid(0,0,1.45,5.26);
  }
  crane(ground(167.42,15.99,-H));
  gear.cart(ground(174.15,23.32,PI));
  for(const s of [-1,1]){
    crate(ground(175.68,23.26+s*1.38,.011),.931);
    gear.cask(ground(172.59,23.16+s*1.23,.7),.951);
  }
  ground(174.15,23.32).block(0,0,4.08,4.424,2.21);
  // Two long horrea with recessed loading doors and vented attic gables.
  function horreum(f,w,d,num){
    const h=5.313;
    f.piece('wall',0,h*.5-.417,0,w,h+.827,d,num>2?0xc88d65:0xdebb8a);
    f.box(0,h-.543,0,w+.384,.114,d+.468,num>2?scarlet:teal);
    f.piece('masonry',0,.42,0,w+.2,1.03,d+.19,base);
    f.box(0,h-.267,0,w+.44,.47,d+.56,ivory);
    f.block(0,0,w,d,h+1.57);
    roof(f.at(0,h,0,H),d+.43,w+.4,1.971,roofRed);
    const span=w/num;
    for(let i=0;i<num;i++){
      const x=(i-(num-1)*.5)*span;
      f.box(x,1.973,d*.5+.116,span*.811,3.967,.28,timber);
      f.piece('timber',x,1.833,d*.5+.266,span*.736,3.635,.118,wood);
      f.box(x,1.873,d*.5+.339,.106,3.627,.093,ink);
      f.piece('aperture',x,4.378,d*.5+.113,span*.542,.67,.815,ivory);
      for(const s of [-1,1])f.box(x,1.911+s*1.174,d*.5+.344,span*.725,.256,.1,cedar);
      detail(()=>{
        for(const s of [-1,1]){
          f.box(x+s*span*.187,1.762,d*.5+.354,2.683,.209,.106,cedar,0,0,s*1.012);
          f.box(x+s*.205,1.604,d*.5+.408,.164,.164,.066,bronze,0,0,PI/4);
          f.box(x+s*span*.187,4.352,d*.5+.163,.111,.557,.149,bronze);
        }
      });
    }
    for(let i=0;i<=num;i++){
      const x=i*span-w*.5;
      f.box(x,2.624,d*.5+.171,.463,5.25,.601,trav);
      f.box(x,.388,d*.5+.222,.73,.789,.795,ivory);
    }
    for(const s of [-1,1]){
      const side=f.at(s*w*.5,0,0,s*H);
      gear.panel(side,d);
      side.box(0,3.463,.145,1.952,.231,.434,ivory);
    }
  }
  horreum(ground(179.825,-20.71),10.75,10,2);
  horreum(ground(190.021,17.13,PI),15.7,13.584,3);
  horreum(ground(192.621,-21.56),10.1,13.2,2);
  const store=ground(189,9.52,PI);
  inscription(store.at(0,3.703,.121),'HORREA',4.312,1.024);
  for(const x of [-3.1,3.1])crate(store.at(x,0,1),1.069);
  // Raising the paving gradually keeps the route passable where the shore turns to land.
  for(const s of [-1,1]){
    cypress(ground(195.86,s*6.53),7.14,.91);
    brazier(ground(198.61,s*6.174),1.2);
  }
  // A true three-bay triumphal gate; the road continues underneath all three vaults.
  const gate=ground(204,0,-H);
  arch(gate,10,6.58,13.21,4.86);
  for(const s of [-1,1]){
    const wing=gate.at(10.23*s,0,0);
    arch(wing,4.7,4.3,7.97,4.82);
    wing.box(0,10.535,0,4.706,5.249,4.82,trav);
    for(const dx of [6.45,14.029]){
      const p=gate.at(s*dx,0,0);
      p.piece('masonry',0,6.25,0,2.94,13.91,4.945,trav);
      p.box(0,.42,0,3.447,1.032,5.374,base);
      p.box(0,1.02,0,3.338,.314,5.089,ivory);
      p.block(0,0,3.06,5.38,15);
      for(const side of [-1,1]){
        const face=p.at(0,1.034,side*2.492,side<0?PI:0);
        column(face,9.86,.628,ivory,true);
        face.box(0,10.007,0,2.355,.37,1.747,bright);
        flag(face.at(0,7.261,.795),1.27,3.252,scarlet);
      }
    }
    for(const side of [-1,1]){
      const f=wing.at(0,0,side*2.421,side<0?PI:0);
      gear.garland(f.at(0,11.823,.067),4.595,.62);
      f.box(0,9.48,.03,3.819,2.591,.37,base);
      f.box(0,9.48,.202,3.532,2.288,.191,ivory);
      f.piece('round',0,9.48,.366,.912,.2,.912,gold,0,H);
      f.piece('round',0,9.48,.468,.699,.233,.699,bronze,0,H);
      f.box(0,9.48,.639,.69,.69,.102,gold,0,0,.785);
    }
    const p=gate.at(0,0,s*2.51,s<0?PI:0);
    inscription(p.at(0,14.023,.085),'OSTIA',9.685,1.38);
    detail(()=>{
      for(let j=0;j<20;j++){
        const a=PI*(j+.5)/20;
        p.box(4.79*Math.cos(a),6.58+5.057*Math.sin(a),.106,.094,.515,.085,0xbb9064,0,0,a-H);
      }
      for(let j=-15;j<=15;j+=2)p.box(j,12.761,.317,.347,.288,.313,base);
    });
    for(const dx of [-11.74,11.74])inscription(p.at(dx,14.023,.086),'SPQR',5.634,1.167,0x74472e);
  }
  for(const [y,w,h,d,c] of [[12.079,31.12,.496,5.26,ivory],[12.493,31.787,.322,5.89,base],[12.996,32.187,.693,6.17,ivory],[14.014,30.996,1.566,4.963,trav],[14.915,31.837,.426,5.874,bright],[15.239,32.343,.273,6.114,base]])gate.box(0,y,0,w,h,d,c);
  for(const dx of [-12.88,-9.6,9.6,12.88]){
    gate.box(dx,15.956,0,1.672,1.291,1.77,ivory);
    gate.cyl(dx,16.585,0,.925,1.312,bronze,'cup');
    glow(()=>gate.piece('leaf',dx,18.172,0,.592,1.106,.611,0xffad31));
  }
  gate.box(0,15.818,0,6.24,.863,3.61,trav);
  // Hoisted harbour colours bookend the eagle, visible from the channel.
  for(const dir of [-1,1]){
    const mast=gate.at(dir*6.676,15.274,0);
    mast.box(0,2.736,0,.178,5.489,.186,bronze);
    mast.piece('leaf',0,5.618,0,.229,.416,.229,gold);
    mast.piece('drape',dir*1.287,4.033,0,2.63,2.045,.721,dir<0?teal:scarlet);
    mast.box(dir*1.287,5.044,0,2.698,.091,.127,bronze);
    mast.piece('masonry',0,.357,0,1.204,.836,1.392,ivory);
  }
  // Bronze eagle relief, lifted wingtips distinguish the gate at sea.
  gate.piece('pebble',0,17.107,0,.716,1.535,.66,bronze);
  gate.piece('pebble',-.146,18.432,0,.569,.577,.526,gold);
  gate.piece('leaf',-.652,18.297,.113,.52,.2,.221,saffron);
  for(const s of [-1,1])for(let i=0;i<6;i++)gate.piece('leaf',s*(1.021+i*.595),17.421+i*.262,0,.38,1.42-i*.076,.223,i%2?gold:0xdc9433,0,0,-s*.937);
  gear.finish();
  register('port','dockR',150,0,'Подойти к кораблю',8);
  register('harbor','merchant',181,-5,'Торговать с Титом',4.1,{merchant:'harbor'});
  register('store','warehouse',189,6,'Открыть римский склад',4.25,{store:'rome'});
  register('beacon','view',169,-18.48,'Осмотреть маяк',3.3,{text:'Маяк Остии. Башня в белую и красную полосу видна из открытого моря.'});
  const horizon=distantBerth(k,moored,mainRig);
  return (time,x=149,z=5)=>{
    portsTime(k,time);
    const detail=k.ctx.detail?.()??(low?.39:k.high?.93:.67);
    const range=58+42*detail+(x<156?28:0);
    const far=Math.hypot(x-149,z-5)>range+(horizon.visible?-6:4);
    horizon.visible=far;
    for(let i=0;i<moored.length;i++){
      const ship=moored[i],phase=time*.85+i*2.832;
      ship.visible=!far;
      if(far)continue;
      ship.billow?.(time+i*1.23,k.ctx.wind?.()??.25);
      ship.position.y=.086*Math.sin(phase);ship.rotation.z=.017*Math.cos(phase);
    }
  };
}
