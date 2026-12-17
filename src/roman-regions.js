// The region is constructed lazily by world.ensure. No distant simulation,
// permanent scene references or separate timers; interactions are registered
// against the same spatial bins as the old capital.
import {ROMAN_CITIES} from './roman-places.js';
import {VENUES} from './roman-venues.js';
import {BufferGeometry,BufferAttribute,PointsMaterial,Points,Sphere,Vector3} from 'three';
import {createKit,PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './rome/kit.js';
import {atelier} from './rome/atelier.js';
import {streets} from './rome/market.js';
import {bazaar} from './rome/traders.js';
import {olive} from './rome/rural.js';
import {portsTime,Relief} from './rome/infra-mesh.js';
import {createVessel} from './marine/vessels.js';
import {province} from './roman-regions-kit.js';
import {provincialRoads} from './roman-regions-roads.js';

function facade(p,id,dir,label,style){
  const v=VENUES[id];
  return p.house(v.x,v.z,dir,label,style);
}

// A public loop behind the lighthouse crosses the tidal inlet. Both spans
// have real decks and parapets; walking height remains level over the water.
function tideWalk(p){
  const {k,a,cloth}=p,{ground}=k;
  const walk=(x,z,rot,length,n)=>{
    const f=ground(x,z,rot,2.35),pitch=length/n;
    f.piece('masonry',0,-.158,0,length,.342,3.257,trav);
    f.deck(0,0,0,length,3.257);
    for(let i=0;i<n;i++){
      const b=f.at((i+.5-n/2)*pitch,0,0);
      a.arch(b.at(0,-2.36,0),pitch-.684,.123,2.039,2.827,base,ivory);
      for(const sign of [-1,1]){
        b.piece('masonry',0,.392,sign*1.488,pitch-.139,.771,.275,trav);
        b.box(0,.808,sign*1.488,pitch-.118,.093,.373,ivory);
      }
    }
    for(let i=0;i<=n;i++){
      const b=f.at((i-n/2)*pitch,0,0);
      b.piece('masonry',0,-2.44,0,.732,4.343,2.869,base);
      for(const sign of [-1,1]){
        b.piece('masonry',0,.506,sign*1.488,.433,1.016,.434,ivory);
        b.box(0,1.024,sign*1.488,.477,.121,.469,bronze);
      }
    }
    for(const sign of [-1,1])f.block(0,sign*1.488,length,.345,1.07);
  };
  walk(204,122.972,H,9.78,2);
  walk(213.741,129.49,0,16.25,3);
  const turn=ground(204,129.49,0,2.35);
  turn.piece('masonry',0,-2.164,0,3.277,4.366,3.277,base);
  turn.deck(0,0,0,3.28,3.28);
  turn.box(-1.5,.4,0,.264,.796,3.267,trav);
  turn.box(0,.4,1.5,3.267,.796,.264,trav);
  turn.block(-1.5,0,.277,3.26,.833);turn.block(0,1.5,3.26,.277,.833);
  a.brazier(turn.at(-1.464,.805,1.471),.82);
  // Striped beach shades use the same wind shader as the canvas stalls.
  for(const [x,z,c] of [[225.87,131.83,0x297977],[233.36,132.16,0xad4f40],[242.76,132.61,0x224b62]]){
    const f=ground(x,z);
    f.cyl(0,1.369,0,.071,2.744,cedar);
    f.solid(0,0,.097,2.782);
    f.cyl(0,2.883,0,.129,.345,bronze,'spire');
    const edge=(i,r,h)=>[r*Math.sin(i*TAU/12),h,r*Math.cos(i*TAU/12)];
    for(let j=0;j<12;j++){
      const dye=j%2?c:ivory;
      const tip=cloth.vertex(f,[0,2.78,0],dye);
      const l=cloth.vertex(f,edge(j,1.873,2.166),dye,1,.514);
      const r=cloth.vertex(f,edge(j+1,1.873,2.166),dye,1,.514);
      cloth.tris.push(tip,l,r);
      const a=cloth.vertex(f,edge(j,1.866,1.976),dye,.93,.91);
      const b=cloth.vertex(f,edge(j+1,1.866,1.976),dye,.93,.91);
      cloth.strip(l,r,b,a);
    }
    for(const sign of [-1,1]){
      const seat=f.at(sign*.939,.01,.095);
      seat.piece('timber',0,.198,0,.788,.164,1.816,cedar);
      seat.piece('timber',0,.554,-.673,.821,.192,.978,c,0,.817);
      seat.box(0,.311,.263,.803,.099,1.256,ivory);
      seat.block(0,0,.809,1.818,.481);
    }
  }
  k.register('ostia-tramonto','view',228.64,132.37,'Посмотреть в сторону маяка',2.24,
    {text:'Вечером огонь Остии служит ориентиром для судов. Каменный мост у шезлонгов ведёт к причалу.'});
}

function ostia(p){
  const {k,a,s,props}=p,{ground,detail}=k;
  const ocean=0x155361,aqua=0x278288;
  k.cell('Ostia · piazza dei naviganti',231,110,33);
  s.plaza(ground(227,111),45,13.43,0xe8d8ba,ocean);
  s.mosaic(ground(225,111).at(0,.026,0),3.374,props,ocean);
  p.gate(ground(236,107,PI),'OSTIA',ocean);
  // Facing the sea, fishermen gather under a low striped loggia. Across the
  // road the taller guest house has a shaded roof garden and shutters.
  facade(p,'ostiaCafe',-1,'CAFE',{w:12,d:7,plaster:0xf4deaf,color:aqua,top:'garden'});
  facade(p,'ostiaInn',-1,'PHAROS',{w:13.6,d:9.33,levels:3,plaster:0xf3cb8a,color:ocean,top:'tiles',shop:false,arcade:true});
  facade(p,'ostiaShop',1,'PORTVS',{w:10.47,d:8.7,levels:2,plaster:0xe6a16c,color:teal,top:'gable'});
  p.bench(ground(230,115.76,PI));
  p.bench(ground(243,106));
  for(const [x,z] of [[220,105.6],[232.4,116.8],[247.89,116.9],[239.8,105.4],[210.3,105.94]])a.brazier(ground(x,z),.969);
  for(const [x,z] of [[219,99],[233,125],[248.97,127.51],[254.82,103],[253.7,92.5],[230,90]])a.cypress(ground(x,z),6.4+Math.sin(x),.822);
  p.framedGarden(ground(243.09,105.27),4.6,.772);
  // Wharf edge, sloped natural foreshore and uprights of the net-drying yard.
  const quay=ground(204,107,0,2.35);
  quay.piece('masonry',0,-1.839,0,3.8,3.66,22,base);
  quay.piece('masonry',0,-.125,0,4,.32,22.2,trav);
  quay.deck(0,0,0,4,22.2);
  tideWalk(p);
  const pier=ground(194,111,0,2.35);
  pier.deck(0,0,0,16.16,4.49);
  for(const sign of [-1,1]){
    pier.piece('timber',0,-.266,2.05*sign,16.18,.378,.331,cedar);
    for(let i=0;i<6;i++){
      const x=-7.65+i*3.06;
      pier.cyl(x,-1.92,2.054*sign,.168,5.386,timber);
      pier.cyl(x,.73,2.054*sign,.193,.165,bronze);
      pier.solid(x,2.054*sign,.172,.84);
      if(!k.low)for(const y of [.291,.39,.491])pier.cyl(x,y,2.054*sign,.19,.055,0xd1a878,'low');
    }
  }
  for(let i=0;i<35;i++)pier.piece('timber',(i-17)*.462,-.066,0,.451,.16,4.49,i%4===0?0xb07c4a:0xbf925e);
  // Beacon of the outer harbour, on an independent sea wall. The signal
  // location on the route is east of the stone steps, never inside the shaft.
  const tower=ground(208.6,117,0,2.35);
  tower.cyl(0,-1.792,0,4.278,3.729,base);
  tower.deck(0,0,.044,6.246,6.246);
  tower.cyl(0,.24,0,3.483,.458,trav);
  tower.cyl(0,2.8,0,2.948,4.899,ivory,'taper');
  tower.cyl(0,5.16,0,2.253,.51,ocean);
  tower.cyl(0,8.35,0,1.996,5.941,0xf2d6a5,'taper');
  // The beacon reads from both approaches: a stepped turquoise gallery,
  // circling limestone braces and a gilded navigation vane.
  tower.cyl(0,4.994,0,2.528,.219,bright);
  tower.cyl(0,5.488,0,2.392,.139,bronze);
  tower.cyl(0,6.248,0,1.982,.211,aqua);
  tower.cyl(0,10.393,0,1.482,.366,ocean);
  tower.cyl(0,10.634,0,1.588,.103,bronze);
  for(let i=0;i<10;i++){
    const b=tower.at(0,0,0,(i+.5)*TAU/10);
    b.box(0,10.967,1.524,.285,.804,.233,trav,0,.642);
    b.box(0,5.776,2.186,.097,.636,.087,bronze);
    b.box(0,6.095,2.169,1.451,.087,.089,bronze);
    if(i%2===0)b.piece('drape',0,4.011,2.426,.693,1.571,.865,aqua);
  }
  tower.cyl(0,11.38,0,2.142,.347,ivory);
  tower.cyl(0,11.653,0,2.004,.244,teal);
  tower.solid(0,0,3.391,15.2);
  for(let j=0;j<8;j++){
    const g=tower.at(0,0,0,j*TAU/8);
    a.column(g.at(0,11.754,1.518),2.854,.144,ivory,false,'doric');
    if(j%2===0){
      g.piece('aperture',0,2.968,2.38,.784,1.355,.757,ivory,0,-.196);
      g.piece('aperture',0,8.043,1.652,.624,1.329,.632,ivory,0,-.124);
    }
    g.box(0,12.499,1.851,1.54,.088,.094,bronze);
  }
  tower.cyl(0,14.642,0,2.145,.256,bronze);
  tower.piece('dome',0,14.735,0,2.077,1.555,2.077,ocean);
  tower.cyl(0,16.492,0,.366,1.272,gold,'spire');
  tower.cyl(0,17.177,0,.066,1.848,bronze,'low');
  const windRose=tower.at(0,17.576,0,H);
  windRose.box(0,0,0,2.161,.133,.158,gold);
  windRose.piece('tri',1.004,0,0,.708,.77,.191,gold,0,0,-H);
  windRose.box(-.815,0,0,.48,.48,.196,gold,0,0,PI/4);
  tower.cyl(0,12.181,0,.761,.683,bronze,'cup');
  k.glow(()=>{
    tower.piece('leaf',0,13.114,0,.592,.981,.65,0xff9831);
    tower.piece('spire',.133,13.316,0,.493,1.436,.514,0xffdb75,0,.24,.187);
  });
  // Shipwrights' open slip: mast, braced wheel, lifting ropes, suspended
  // cargo and unfinished keel. All small hardware shares one relief mesh.
  const hoist=ground(203.41,101.41,-H,2.35);
  hoist.block(0,0,2.26,2.09,6);
  hoist.beam([0,0,0],[0,6.038,0],.217,cedar);
  hoist.beam([0,2,0],[0,6.245,4.096],.142,wood);
  hoist.beam([0,6.036,0],[0,6.245,4.096],.108,timber);
  for(const d of [-1,1]){
    hoist.beam([d*1.014,.06,-.925],[0,3.16,0],.099,timber);
    hoist.beam([d*.561,1.8,0],[0,6.159,4.079],.028,0xceb06f);
  }
  for(let i=0;i<12;i++){
    const q=n=>[.603,1.707+.792*Math.cos(n*PI/6),.791*Math.sin(n*PI/6)];
    hoist.beam(q(i),q(i+1),.065,wood);
    if(i%2===0)hoist.beam([.603,1.707,0],q(i),.047,cedar);
  }
  hoist.beam([0,6.19,4.06],[0,2.86,4.06],.043,0xba955e);
  const cargo=hoist.at(0,1.326,4.06);
  a.crate(cargo,1.187);
  for(const sign of [-1,1])cargo.beam([0,1.575,0],[sign*.64,.946,0],.029,0xd2ab67);
  for(let j=0;j<4;j++)a.crate(ground(207+j%2*1.266,105.97+Math.floor(j/2)*1.13),1.024);
  ground(207.674,106.452).block(0,0,2.38,2.181,1.03);
  const slip=ground(216.82,122.47,0,2.35);
  slip.piece('timber',0,.107,0,4.63,.379,8.65,cedar);
  slip.block(0,0,4.49,8.631,1.885);
  slip.piece('timber',0,.522,0,.291,.561,7.823,timber);
  for(let i=-5;i<=5;i++){
    const z=i*.693,b=1.69*(1-i*i*.032);
    for(const dir of [-1,1]){
      const mid=[dir*b*.704,.823,z],edge=[dir*b,1.645+i*i*.019,z];
      slip.beam([0,.56,z],mid,.113,wood);slip.beam(mid,edge,.105,wood);
      if(i<5)slip.beam(edge,[dir*1.69*(1-(i+1)**2*.032),1.645+(i+1)**2*.019,z+.693],.067,timber);
    }
  }
  // Fishmonger's counter: painted fish laid on crushed white stone in a tray.
  const stall=ground(220.562,116.86,PI);
  stall.block(0,0,3.311,1.11,1.036);
  stall.piece('timber',0,.457,0,3.336,.863,1.16,wood);
  stall.box(0,.946,0,3.461,.148,1.281,ivory);
  for(const sign of [-1,1]){
    stall.box(sign*1.653,1.627,.394,.153,3.245,.191,cedar);
    stall.box(0,1.06,sign*.59,3.184,.086,.128,cedar);
  }
  stall.piece('roofing',0,3.18,0,3.948,.139,2.175,aqua,0,.193);
  a.inscription(stall.at(0,2.815,.954),'PISCIS',2.76,.565,ocean,bright);
  detail(()=>{
    for(let i=-3;i<=3;i++){
      const fish=stall.at(.409*i,1.104,0,.121*Math.sin(i));
      fish.piece('leaf',0,0,0,.159,.119,.376,i%2?0x759cae:0xb2755b);
      props.tri(fish,[0,.016,-.184],[-.174,.018,-.507],[.174,.018,-.507],teal);
      fish.piece('leaf',.07,.084,.173,.042,.034,.045,ink);
    }
  });
  const boat=createVessel('fishing',7);
  boat.position.set(193,0,106.4);boat.rotation.y=H;
  k.group.add(boat);
  k.ctx.collider(193,106.4,3.256,{halfX:3.093,halfZ:1.04,y:-.74,height:2.31});
  k.register('ostia-mole','view',188.54,111,'Прочитать лоцию Остии',2.19,
    {text:'Большие суда подходят к главному порту Рима. Здесь у огня морского маяка стоят лодки рыбаков, а над водой сушат сети.'});
  return (time,x,z)=>{
    boat.visible=Math.hypot(x-193,z-106.4)<(k.low?60:95);
    if(!boat.visible)return;
    boat.position.y=.077*Math.sin(time*.854);
    boat.rotation.z=.026*Math.sin(time*.79);
    boat.billow?.(time,k.ctx.wind?.()??.21);
  };
}

function pompei(p){
  const {k,a,s}=p,{ground,detail}=k;
  const rose=0xa23e51,plum=0x704866;
  k.cell('Pompeii · teatro e bagni',529,108,38);
  s.plaza(ground(528.2,105),63,12.79,0xd8baa5,rose);
  p.gate(ground(493,103.21,-H-.31),'POMPEII',rose);
  for(const [x,r] of [[504,1.839],[532,3.719],[552,2.139]])s.mosaic(ground(x,105).at(0,.032,0),r,p.props,rose);
  facade(p,'pompeiInn',1,'VESVVIO',{w:12.419,d:10.46,levels:3,plaster:0xe9a583,color:rose,top:'garden',arcade:true,shop:false});
  facade(p,'pompeiRestaurant',1,'GLICINIA',{w:12.823,d:8.21,levels:2,plaster:0xf6d8b7,color:plum,top:'tiles'});
  // The wrapped thermal drum and lantern dominate the skyline on the east.
  const baths=facade(p,'pompeiBaths',-1,'THERMAE',{w:8.766,d:11.42,plaster:0xeab991,color:teal,top:'flat',arcade:true,shop:false});
  const roof=baths.f.at(0,baths.h+.313,0);
  roof.cyl(0,.633,0,4.417,1.261,ivory);
  roof.cyl(0,1.237,0,4.523,.267,bronze);
  roof.piece('dome',0,1.331,0,4.343,3.236,4.343,0x317875);
  roof.cyl(0,4.512,0,1.161,.306,bronze);
  roof.cyl(0,4.714,0,1.23,.134,bright);
  roof.cyl(0,5.22,0,.854,.906,0x33746e);
  roof.cyl(0,5.73,0,1.142,.153,bronze);
  roof.piece('dome',0,5.801,0,1.088,.753,1.088,gold);
  roof.cyl(0,6.651,0,.171,.672,bronze,'spire');
  for(let j=0;j<8;j++){
    const fin=roof.at(0,0,0,j*PI/4);
    fin.box(0,5.237,.854,.182,.954,.195,ivory);
  }
  for(const sign of [-1,1]){
    const relief=baths.wall.at(sign*2.821,0,.301);
    relief.box(0,3.8,0,1.79,.335,.16,teal);
    relief.box(0,3.8,.091,.224,.224,.087,gold,0,0,PI/4);
  }
  for(let i=0;i<12;i++){
    const rib=roof.at(0,1.308,0,TAU*i/12);
    rib.box(0,-.483,4.235,.717,.699,.298,ink);
    rib.box(0,-.858,4.328,.876,.095,.264,bright);
    for(let j=0;j<5;j++){
      const point=n=>[0,3.292*Math.sin(n*PI/10),4.377*Math.cos(n*PI/10)];
      rib.beam(point(j),point(j+1),.048,bronze);
    }
  }
  // An outward-facing arc of two-storey loggias hints at the auditorium
  // behind the proscenium. Audience seating and play are in the room cell.
  const theater=facade(p,'pompeiTheatre',-1,'THEATRVM',{w:12.115,d:5.92,plaster:0xe9b176,color:rose,top:'gable',shop:false,arcade:true});
  const fan=theater.f.at(0,0,-2.577);
  fan.cyl(0,2.87,0,5.96,5.95,0xcd8862);
  fan.cyl(0,5.743,0,6.273,.281,ivory);
  fan.cyl(0,6.008,0,6.313,.224,rose);
  // The awning gathers under a brass lantern. Its sloping panels conceal
  // the roof junction where the radial hall meets the rectangular entrance.
  const drape=(i,r,h)=>[Math.sin(i*TAU/20)*r,h,Math.cos(i*TAU/20)*r];
  for(let i=0;i<20;i++){
    const color=i%2?0xa73f54:0xe9bf92;
    const at=(j,r,y,bend)=>p.cloth.vertex(fan,drape(j,r,y),color,1,bend);
    p.cloth.strip(at(i,6.27,6.261,0),at(i+1,6.27,6.261,0),at(i+1,3.951,6.625,.478),at(i,3.951,6.625,.478));
    p.cloth.strip(at(i,3.951,6.625,.478),at(i+1,3.951,6.625,.478),at(i+1,.784,7.736,0),at(i,.784,7.736,0));
    if(i%2===0)fan.beam(drape(i,6.201,6.294),drape(i,.74,7.809),.039,bronze);
  }
  fan.cyl(0,7.805,0,.833,.191,bronze);
  // A pleated proscenium valance runs around the drum, stitched to the
  // same wind field as the upper canopy. No curtain crosses the portal.
  for(let j=0;j<20;j++){
    const col=j%2?rose:plum;
    const seam=(u,h,w)=>p.cloth.vertex(fan,drape(u,6.339,h),col,.94,w);
    const top=seam(j,6.187,0),middle=seam(j+.5,5.592,.85),end=seam(j+1,6.187,0);
    p.cloth.tris.push(top,middle,end);
    p.cloth.quad(fan,drape(j,6.345,6.256),drape(j,6.345,6.165),drape(j+1,6.345,6.165),drape(j+1,6.345,6.256),gold);
  }
  a.crest(theater.wall.at(0,theater.h+1.672,.183),1.177,rose);
  for(const sign of [-1,1]){
    const j=theater.wall.at(sign*4.716,0,.226);
    j.piece('drape',0,2.43,.144,.887,2.382,1,rose);
    j.box(0,3.633,.102,1.142,.097,.154,bronze);
  }
  fan.cyl(0,8.107,0,.597,.422,ivory,'taper');
  fan.piece('dome',0,8.319,0,.526,.537,.526,gold);
  fan.solid(0,0,6.02,6.68);
  for(let j=-4;j<=4;j++){
    const bay=fan.at(0,0,0,PI+j*PI/9).at(0,0,5.712);
    bay.piece('timber',0,1.513,.057,1.377,3.141,.267,timber);
    bay.piece('fan',0,3.022,.109,1.393,1.29,.212,ink);
    bay.piece('rim',0,3.006,.232,1.785,1.52,.194,ivory);
    a.column(bay.at(-1.01,0,.051),5.583,.156,ivory,false,'doric');
    bay.box(0,4.836,.131,1.424,.48,.21,j%2?rose:plum);
    if(j%2===0)a.flag(bay.at(0,6.594,.107),1.219,1.736,rose);
  }
  // A vine walk, rose beds and stone benches flank the central procession,
  // leaving sight-lines to the hotel and both private residential plots.
  p.pergola(ground(531.436,92.621),3.494,8.48,3.228,plum);
  // Wisteria trails over the covered walkway and the inn's upper terrace.
  for(const [x,z,n,y] of [[531.436,96.766,7,3.41],[523.04,99.858,17,3.239]]){
    const frame=ground(x,z);
    for(let i=0;i<n;i++){
      const u=(i-(n-1)*.5)*.568;
      frame.piece('leaf',u,y+.136,0,.43,.207,.28,i%2?0x52713f:0x728348);
      detail(()=>{
        const h=.216+.325*(1+Math.sin(i*1.392));
        frame.piece('leaf',u,y+.11-h*.42,.099,.156,h*.66,.14,i%3?0xaa6caa:0xbb7ca9);
        if(!k.low)frame.piece('leaf',u+.126,y-.064-h*.46,.134,.097,h*.46,.092,0xe9abcb);
      });
    }
  }
  p.framedGarden(ground(534.684,111.885),3.061,2.319,3);
  p.framedGarden(ground(528.31,111.885),2.875,2.319,3);
  for(const x of [527.482,535.73]){
    a.cypress(ground(x,112),5.282,.65);
    p.bench(ground(x,109.944,PI));
  }
  for(const [x,z] of [[548.52,98.78],[554.42,110.21],[524.64,110.427],[515.94,99.81],[541.03,110.84]])a.brazier(ground(x,z),.94);
  for(const [x,z] of [[515.815,93.461],[546.96,94.783],[508,113.24],[525.311,87.512],[552.357,128.31],[513.2,127.329],[520.46,128.883]])a.pine(ground(x,z),6.385+.59*Math.sin(z),2.375);
  // Fountain garden in the public court of the springs, with a turquoise
  // runnel, basalt walls, shady arbour and cypress walk.
  const pool=ground(555.195,115.491);
  a.fountain(pool,2.674);
  p.pergola(ground(555.5,121.23),5.483,3.101,2.901,teal);
  p.bench(ground(555.48,122,PI));
  p.framedGarden(ground(551.15,115.471,H),5.338,.82,4);
  for(let j=0;j<=4;j++)a.cypress(ground(559.17,109.28+j*3.66),4.736+.572*Math.sin(j),.791);
  k.register('pompei-fonte','view',555.19,111.566,'Осмотреть источник',1.927,
    {text:'Здесь вода идёт к купальням из-под спящего вулкана. Купол терм подскажет, где вход с площади.'});
  // The cone is real terrain, not a hollow obstacle. A few dark radial
  // outcrops and low shrubs break up its silhouette; the south notch stays open.
  const hill=ground(576,58);
  for(let i=0;i<22;i++){
    const t=i*TAU/22,r=7.65+2.42*Math.cos(i*.787);
    const x=576+Math.sin(t)*r,z=58+Math.cos(t)*r;
    if(z>61&&x<580&&x>571)continue;
    const rock=ground(x,z,t);
    rock.piece('pebble',0,-.221,0,1.042+.367*Math.cos(i*.348),1.182+.33*Math.sin(i),1.199,i%2?0x675044:0x554847,0,-.244);
    rock.solid(0,0,.817,1.361);
    if(i%2===0)detail(()=>rock.piece('pebble',.906,.305,.251,.514,.773,.647,0x886b4e));
  }
  for(let j=0;j<16;j++){
    const phase=j*TAU/16;
    const v=hill.at(0,0,0,phase);
    for(let n=0;n<3;n++){
      const [x,z]=v.pos(Math.cos(j+n)*1.676,10.12+n*4.293);
      if((x>572&&x<580&&z>59)||z>81)continue;
      const rock=ground(x,z,phase);
      rock.piece('pebble',0,-.741,0,2.127+.28*Math.sin(n+j),1.409,3.014,
        [0x65544c,0x846349,0x976f4f][n],0,.631+.039*Math.cos(j+n));
      rock.solid(0,0,.87,1.343);
    }
  }
  for(const [x,z] of [[565.8,76.4],[584,79],[568,82],[558,78],[548,82],[591,70],[580,82]])
    a.pine(ground(x,z),5.314+Math.sin(x*.67),2.154);
  k.register('pompei-rim','view',576,66,'Посмотреть на город с кромки кратера',2.45,
    {text:'У тебя под ногами давно застывший туф. За садами видны Помпеи, дальше на западе — столица.'});
  return fumarole(k,hill);
}

// One soft billboard cloud for the dormant vent. No independent clock or
// emitter survives unloading, and the distant town costs no particle work.
function fumarole(k,hill){
  const count=k.low?9:18;
  const data=new Float32Array(count*3),geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(data,3));
  geometry.boundingSphere=new Sphere(new Vector3(1.47,5.15,0),8.56);
  const mat=new PointsMaterial({color:0xe5dccd,opacity:.226,transparent:true,size:5.7,depthWrite:false});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a *= smoothstep(0.0,0.5,0.5-distance(gl_PointCoord,vec2(0.5)));\n#include <opaque_fragment>');
  };
  const plume=new Points(geometry,mat);
  plume.name='Vesuvio · fiato della terra';
  plume.position.set(hill.x,hill.y+.064,hill.z);k.group.add(plume);
  return (time,x,z)=>{
    plume.visible=Math.hypot(x-hill.x,z-hill.z)<(k.low?88:128);
    if(!plume.visible)return;
    const wind=k.ctx.wind?.()??.21;
    for(let i=0;i<count;i++){
      const t=(i*.382+.144*time)%1,angle=i*4.52+time*.41;
      data[3*i]=(.643+wind*3.1)*t*t+Math.cos(angle)*(.35+t*1.14);
      data[3*i+1]=t*11.211;
      data[3*i+2]=Math.sin(angle)*(.465+t*1.612);
    }
    geometry.attributes.position.needsUpdate=true;
  };
}

function mill(p,f){
  const {k,a}=p;
  f.cyl(0,3.353,0,3.113,7.004,0xecc88e,'taper');
  f.cyl(0,.312,0,3.28,.693,base);
  f.cyl(0,6.935,0,2.346,.499,terracotta);
  f.cyl(0,8.443,0,2.492,2.781,rust,'spire');
  f.cyl(0,7.09,0,2.53,.168,ivory);
  f.cyl(0,6.722,0,2.395,.096,bronze);
  f.cyl(0,1.094,0,3.028,.815,0xaf8055);
  f.cyl(0,1.519,0,2.957,.142,trav);
  for(let j=0;j<10;j++){
    const rib=f.at(0,0,0,j*TAU/10);
    rib.beam([0,7.113,2.45],[0,9.82,.122],.067,0xde9267);
    rib.box(0,6.326,2.091,.191,.811,.304,cedar,0,.531);
    if(j%2)rib.box(0,6.21,2.216,.358,.358,.227,0x687b41,0,0,PI/4);
  }
  f.cyl(0,9.829,0,.163,1.31,gold,'spire');
  f.solid(0,0,3.124,9.571);
  for(const angle of [0,H,PI,-H]){
    const panel=f.at(0,0,0,angle);
    panel.piece('aperture',0,3.389,2.504,.956,1.291,.752,ivory,0,-.128);
    panel.piece('masonry',0,2.594,2.722,1.218,.137,.382,trav);
  }
  f.piece('timber',0,1.174,2.949,1.651,2.395,.298,cedar);
  f.piece('rim',0,2.359,2.867,2.038,.813,.308,ivory);
  const pivot=f.at(0,6.279,3.246);
  f.beam([0,6.279,1.62],[0,6.279,3.671],.236,timber);
  f.piece('ball',0,6.279,3.61,.326,.322,.314,bronze);
  const sails=new Relief(k,'Capua · rotating linen sweeps',pivot.x,pivot.z,117,'cloth',true);
  for(let i=0;i<4;i++){
    const frame=pivot.at(0,0,0,0);
    const pt=(d,w)=>[d*Math.sin(i*H)+w*Math.cos(i*H),d*Math.cos(i*H)-w*Math.sin(i*H),0];
    sails.rod(frame,pt(0,0),pt(4.693,0),.095,cedar,5);
    for(let j=1;j<=6;j++){
      const inner=1.011+.579*(j-1),outer=inner+.571;
      const tint=j===1||j===6?0x597141:j===5?0xd4aa58:ivory;
      sails.quad(frame,pt(inner,0),pt(inner,.934),pt(outer,.934),pt(outer,0),tint,j%2?.94:1);
      sails.rod(frame,pt(outer,-.078),pt(outer,1.047),.03,wood,4);
    }
  }
  const lod=sails.finish(),wind=lod.levels[0].object;
  wind.geometry.translate(0,-pivot.y,0);wind.position.y=pivot.y;
  a.inscription(f.at(0,2.548,3.069),'MOLA',1.946,.503,0x536741);
  return (time,x,z,dt)=>{
    if(Math.hypot(x-f.x,z-f.z)<121)wind.rotation.z=(wind.rotation.z+dt*(.24+.485*(k.ctx.wind?.()??.21)))%TAU;
  };
}

function capua(p){
  const {k,a,s}=p,{ground,detail}=k;
  const leaf=0x506e41,ochre=0xc47830;
  k.cell('Capua · mercato e frutteti',539,-104,36);
  s.plaza(ground(532,-104),42.89,12.138,0xdfc79e,leaf);
  s.mosaic(ground(539,-104).at(0,.031,0),2.65,p.props,leaf);
  p.gate(ground(507.947,-104,-H),'CAPVA',leaf);
  facade(p,'capuaBakery',1,'PANIS',{w:11.573,d:8.537,plaster:0xe8a95b,color:terracotta,top:'gable'});
  facade(p,'capuaShop',1,'AGRVM',{w:11.897,d:8.528,levels:2,plaster:0xe0c288,color:leaf,top:'tiles'});
  // Bread ovens and the tall vent give the bakery its own silhouette.
  const oven=ground(528.39,-116.91);
  oven.cyl(0,5.557,0,.762,4.334,base,'taper');
  oven.cyl(0,7.818,0,.684,.378,terracotta);
  oven.cyl(0,8.19,0,.531,.512,ivory);
  oven.cyl(0,8.736,0,.821,.687,rust,'spire');
  const market=bazaar(k,a,538,-95);
  for(const [i,x] of [531.894,539,545.923].entries()){
    market.stand(ground(x,-96.614,PI),[leaf,ochre,0x9e493c][i],i,[ 'OLEA','MEL','VASA'][i],i);
  }
  market.finish();
  for(const [x,z] of [[529.32,-99.49],[548.64,-99.82],[524.55,-107.91],[540.508,-109.58],[554,-109.31]])a.brazier(ground(x,z),.92);
  p.framedGarden(ground(527,-98.501),2.818,1.578,1);
  p.bench(ground(524.351,-98.919,PI));
  for(const [x,z] of [[510.455,-90.39],[528.24,-91.427],[541.632,-90.647],[552.418,-121],[564.74,-92],[572,-106]])
    a.cypress(ground(x,z),5.68+.72*Math.cos(z),.806);
  const spin=mill(p,ground(521.123,-92.762,PI));
  // Irrigated fruit terraces: irregular forked trunks, umbrella crowns,
  // a weathered timber rail and grape bowers over the orchard path.
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=531.828+4.755*i,z=-91.228+4.061*j;
    const f=ground(x,z),h=3.253+.371*Math.sin(i*3.244+j);
    olive(k,f,h,1.898);f.solid(0,0,.286,h);
    detail(()=>{
      const cnt=k.low?4:9;
      for(let n=0;n<cnt;n++){
        const angle=TAU*n/cnt;
        f.piece('leaf',1.346*Math.sin(angle),h*.66+.192*Math.sin(n),1.094*Math.cos(angle),.141,.178,.14,n%3?0xf4ac36:0xde612f);
      }
    });
  }
  const vines=new Relief(k,'Capua · grain in the breeze',514,-92,k.low?61:97,'harvest');
  for(let j=0;j<5;j++){
    const bed=ground(511.513+j*1.287,-91.823);
    bed.piece('masonry',0,-.018,0,1.16,.183,13.512,0x97633f);
    const n=k.low?15:24;
    for(let i=0;i<n;i++){
      const f=bed.at(0,.032,(i/(n-1)-.5)*12.852,i*.812);
      const h=1.096+.28*Math.sin(i*4.983+j);
      for(const rot of [0,H])vines.blade(f.at(0,0,0,rot),
        [[-.659,0,0],[.655,0,0],[.684,h,0],[-.642,h,0]],0xd7b658,0,.88);
    }
  }
  vines.finish();
  p.pergola(ground(526.491,-86.712),3.29,6.862,2.917,leaf);
  const rail=ground(529.489,-87.577);
  for(let j=0;j<4;j++)rail.piece('timber',0,.579,(j-1.5)*3.261,.154,1.155,.187,cedar);
  for(const y of [.342,.855])rail.piece('timber',0,y,0,.131,.116,9.951,wood);
  rail.block(0,0,.183,10.12,1.136);
  k.register('capua-mill','view',521.12,-97.16,'Прочитать табличку мельника',1.731,
    {text:'У мельницы жернова крутит ветер. Отсюда мешки с мукой везут прямо в пекарню напротив.'});
  return spin;
}

const builders={ostia,pompei,capua};
export function buildRomanRegion(ctx,id){
  if(!Object.hasOwn(builders,id))throw new RangeError('Unknown Roman province '+id);
  const k=createKit(ctx),a=atelier(k),s=streets(k);
  const p=province(k,a,s,ROMAN_CITIES[id]);
  provincialRoads(p,id);
  const animate=builders[id](p);p.finish();
  // Retain the kit's group name for the existing per-instance frustum budget
  // and regional material/light binding. Distinguish provinces via userData.
  const group=k.seal();group.userData.province=id;
  return {group,update(dt=0,time=0,x=0,z=0){
    a.updateJets(time);portsTime(k,time);animate?.(time,x,z,dt);
  }};
}
