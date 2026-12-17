import {PI,H,TAU,trav,ivory,bright,base,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber,terracotta} from './kit.js';
import {Relief} from './infra-mesh.js';

function garland(k,frame,w,tint){
  const n=k.low?7:13;
  for(let i=0;i<n;i++){
    const u=i/(n-1),x=(u-.5)*w;
    frame.piece('leaf',x,.031*Math.cos(i),.113*Math.sin(i),w/n*.94,.311,.386,i%2?0x548049:0x688641,i*.628);
    frame.piece('leaf',x,.198+.071*Math.sin(i),.166*Math.sin(i),.174,.113,.156,i%4?tint:0xffe6c1,i*.93);
    if(!k.low)frame.piece('leaf',x,.132,.276,.104,.123,.082,tint,i*.571);
  }
}
function garden(k,a,s){
  const {ground}=k;
  k.cell('Horti Augusti • nymphaeum',380,-70,24,k.low?112:186);
  const c=ground(380,-70);
  s.plaza(c,26.066,20.873,0xc0ad85);
  s.road(380,-54.1,380,-63.15,5.51,.031);
  s.road(367.12,-70,359.4,-70,4.179,.042);
  s.mosaic(c,2.724);
  for(const d of [-1,1]){
    const f=c.at(d*7.493,0,0,-d*H);
    // Each side garden gets its own fountain court, pergola and beds of
    // roses. The middle terrace remains open between the aqueduct gates.
    a.fountain(f,2.379);
    for(const dir of [-1,1]){
      const hedge=f.at(dir*4.178,0,0);
      a.hedge(hedge,1.581,8.396,.561);
      hedge.block(0,0,1.629,8.396,.849);
      k.detail(()=>garland(k,hedge.at(0,.776,0,H),7.813,d>0?0xff8791:0xe8934f));
      const court=f.at(dir*7.251,0,0);
      a.pine(court.at(0,0,-2.889),7.71,2.493);
      a.cypress(court.at(0,0,2.636),6.23,.747);
      a.brazier(court.at(0,0,4.827),1.032);
    }
    const exedra=f.at(0,0,-4.473);
    for(const t of [-1,0,1])a.column(exedra.at(t*2.995,0,0),4.114,.226,ivory,true,'doric');
    for(const t of [-1,1])a.arch(exedra.at(t*1.485,0,0),2.741,2.223,4.083,.637,trav,bright);
    exedra.box(0,4.184,0,7.452,.297,1.344,ivory);
    k.detail(()=>garland(k,exedra.at(0,4.434,0),6.86,0xf39275));
  }
  // Belvedere facing the Pantheon; the central avenue passes through.
  const g=c.at(0,0,-8.512);
  for(const sign of [-1,1]){
    a.column(g.at(sign*2.331,0,0),4.607,.351,trav);
    a.column(g.at(sign*2.331,0,2.932),4.607,.351,trav);
    a.statue(g.at(sign*4.42,0,-.619),.951,true);
  }
  a.roof(g.at(0,4.619,1.473),6.3,4.275,1.361,teal,false);
  a.inscription(g.at(0,4.503,3.825),'AVGVSTVS',4.412,.708,teal,gold);
  for(const dir of [-1,1]){
    const bench=c.at(dir*3.383,0,0,-dir*H);
    bench.piece('masonry',0,.506,0,3.283,.163,.676,ivory);
    for(const end of [-1,1])bench.box(end*1.18,.236,0,.297,.477,.539,base);
    bench.block(0,0,3.263,.676,.566);
  }
  k.register('augustus','view',380,-70,'Осмотреть сады Августа',1.928,
    {text:'Здесь тихо даже в дни состязаний. Из беседки на северном краю сада видны купол Пантеона и арки Колизея.'});
}

function gallery(k,a,s){
  const {ground,detail}=k;
  k.cell('Argiletum • macellum novum',416,-14,32,k.low?131:205);
  const c=ground(416,-14);
  s.plaza(c,54.064,20.71,0xd1b795);
  s.road(389.21,-14,454,-14,5.518,.055);
  const goods=[scarlet,0xe29d3e,0x598343,0xb45546,0x57879e,0xa54461,teal,saffron];
  // Intersect at the old x=420 castra road without closing a single gate.
  for(const north of [true,false]){
    const dir=north?1:-1,z=north?-21.211:-6.834;
    for(const [center,count] of [[404,5],[432,3]]){
      const hall=ground(center,z,north?0:PI),W=count*5.77;
      // The east bay of the long hall centres on 415.54, at the two
      // interactive booths. Players can cross between the shops directly.
      hall.piece('masonry',0,.037,0,W+.199,.083,5.594,trav);
      hall.piece('wall',0,2.827,-2.312,W+.034,5.649,.498,north?0xb96645:0xdbbf8b);
      hall.block(0,-2.312,W,.494,5.808);
      hall.box(0,1.165,-2.033,W,.131,.211,base);
      hall.box(0,5.357,0,W+.559,.441,5.798,ivory);
      hall.box(0,5.017,2.384,W+.128,.254,.481,bronze);
      a.roof(hall.at(0,5.501,0,H),5.562,W+.306,1.229,north?terracotta:teal,false);
      for(let j=0;j<=count;j++){
        const f=hall.at((j-count*.5)*5.77,0,2.324);
        a.column(f,4.981,.274,ivory,true,'doric');
        if(j===count)continue;
        const bay=hall.at((j+.5-count*.5)*5.77,0,0);
        const index=north?j:count-1-j, main=index===4;
        const tint=main?(north?scarlet:teal):goods[(index+count+(north?3:0))%goods.length];
        a.arch(bay.at(0,0,2.324),5.242,3.048,4.896,.535,trav,ivory);
        bay.piece('wall',0,2.659,-1.996,4.967,4.711,.169,tint);
        const counter=bay.at(0,.089,.101);
        counter.piece('timber',0,.45,.377,3.681,.938,1.329,cedar);
        counter.box(0,.989,.377,3.879,.132,1.474,ivory);
        counter.block(0,.377,3.813,1.381,1.338);
        counter.box(0,.577,1.065,3.418,.579,.072,tint);
        if(main)a.inscription(bay.at(0,3.442,2.708),north?'FRVCTA':'TOGAE',3.293,.669,tint);
        else if(j%2===0)a.flag(bay.at(0,3.631,2.732),1.848,1.026,tint);
        detail(()=>{
        if((main&&north)||(!main&&index===0)){
          for(let i=-1;i<2;i++){
            const t=counter.at(i*1.097,1.042,.415);
            t.piece('basket',0,0,0,.506,.334,.506,wood);
            const color=[0xb8be4c,0xec6d3b,gold][i+1];
            for(let j=0;j<6;j++){
              const u=j*TAU/6;
              t.piece('leaf',.256*Math.sin(u),.413,.246*Math.cos(u),.114,.127,.225,color,u,.292);
            }
            t.piece('leaf',.033,.509,.041,.19,.178,.174,color);
          }
          for(let j=-1;j<2;j++)a.crate(bay.at(j*1.26,.072,-1.212),.891);
        }else if(main||index===2){
          for(let j=-1;j<2;j++){
            const t=counter.at(j*1.084,1.099,.528);
            for(let n=0;n<3;n++)t.box(0,.097+n*.176,0,.942,.174,.746,goods[(5+j+2*n)%goods.length]);
            a.flag(bay.at(j*1.331,2.477,-1.722),1.232,3.61,goods[(3+j+count)%goods.length]);
            detail(()=>{
              for(let n=0;n<3;n++)t.box(.3,.113+n*.176,.379,.079,.157,.025,gold);
            });
          }
        }else if(index===1){
          for(let j=-1;j<2;j++)a.amphora(counter.at(j*1.081,1.039,.425),j===0?1.311:1.027,j===0?teal:terracotta);
          a.statue(bay.at(0,0,-1.161),.898,true);
        }else{
          for(let j=-1;j<2;j++){
            a.amphora(counter.at(j,1.042,.383),.697,terracotta);
            detail(()=>garland(k,counter.at(j,1.885,.383),.678,saffron));
          }
        }
        });
        k.glow(()=>bay.piece('leaf',0,4.15,1.617,.182,.302,.182,0xffcb71));
        bay.cyl(0,4.663,1.617,.03,.801,bronze,'low');
      }
    }
  }
  for(const x of [387.119,445.188]){
    const gate=ground(x,-14,x<400?-H:H);
    for(const d of [-1,1]){
      a.column(gate.at(3.622*d,0,0),7.784,.49,trav);
      a.flag(gate.at(3.622*d,4.92,.574),1.314,2.721,d>0?scarlet:teal);
      a.cypress(gate.at(6.991*d,0,-.449),6.657,.742);
    }
    a.arch(gate,6.296,4.217,7.744,1.217,trav,ivory);
    gate.box(0,7.944,0,8.656,.578,2.118,ivory);
    gate.box(0,8.467,0,8.067,.528,1.683,base);
    gate.box(0,8.738,0,8.831,.222,2.044,bright);
    a.inscription(gate.at(0,8.133,1.09),'MACELLVM',6.932,.963,teal,gold);
    a.statue(gate.at(0,8.799,0),.777,true,false);
  }
  // Mirrored boutiques sit together, but remain off the through-road.
  k.register('ars','view',432,-18,'Осмотреть лавку мастера',1.83,
    {text:'В глубоких нишах торговых рядов прохладно даже в полдень. В западной галерее продают фрукты, а напротив неё можно примерить римскую одежду.'});
}
function shopfronts(k,a){
  // Installed in front of existing entrances, never on a new hidden pad.
  // Local +z faces the street; walkable plazas have no door colliders.
  const shopRows=[
    ['Aventinus • tabernae',246,44,[
      [255,37.37,0,'MVSA',teal,1.967],[227,50.215,PI,'LIVIA',scarlet,3.155],
      [258,50.055,PI,'AVRORA',blue,2.886]]],
    ['Subura • hospitium',252,-42,[
      [240,-37.398,PI,'HOSPES',scarlet,2.052],[276,-37.451,PI,'MEL',0xbb691d,1.696],
      [246,-48.405,0,'EMPORIVM',teal,2.097]]],
    ['Via Sacra • theatrum',335,8,[
      [345.485,18.21,0,'MARCELLVS',scarlet,2.593],[322,-9.752,0,'LVNA',teal,2.176]]]
  ];
  for(const [id,X,Z,shops] of shopRows){
    k.cell(id,X,Z,23,k.low?96:138);
    const awnings=new Relief(k,id+' • velarium',X,Z,k.low?68:97,'cloth');
    for(const [x,z,r,name,tint,d] of shops){
      const f=k.ground(x,z,r), portico=name==='AVRORA'||name==='MARCELLVS';
      const w=portico?6.842:5.928;
      f.box(0,.088,d*.62,w-.419,.08,d*1.44,ivory);
      f.box(0,.134,d*.613,2.132,.034,d*1.394,tint);
      if(portico){
        a.arch(f.at(0,0,d),w-.434,2.522,3.603,.41,trav,ivory);
        f.box(0,3.672,d*.53,w+.421,.211,d+.482,trav);
        f.piece('tri',0,3.765,d+.111,w+.555,.942,.323,tint);
        f.piece('victory',0,4.036,d+.34,.49,.42,.3,gold);
      }else{
        // A scalloped woven valance cut to the bay width; all fronts share a
        // single fluttering cloth pass in each neighbourhood.
        for(let i=0;i<9;i++){
          const left=(i/9-.5)*w,right=((i+1)/9-.5)*w;
          const stripe=i%2?tint:ivory;
          awnings.quad(f,[left,3.349,.38],[right,3.349,.38],[right,2.957,d],[left,2.957,d],stripe);
          const A=awnings.vertex(f,[left,2.957,d],stripe),B=awnings.vertex(f,[right,2.957,d],stripe);
          const C=awnings.vertex(f,[right,2.728,d+.04],stripe,.82,.39),D=awnings.vertex(f,[left,2.728,d+.04],stripe,.82,.39);
          awnings.strip(A,B,C,D);
          const E=awnings.vertex(f,[(left+right)*.5,2.607,d+.05],stripe,.862,.59);awnings.tris.push(C,D,E);
        }
      }
      for(const sign of [-1,1]){
        const p=f.at((w*.5-.19)*sign,0,d);
        if(portico)a.column(p,3.641,.213,ivory,true,'doric');
        else{
          p.piece('timber',0,1.441,0,.104,2.883,.104,cedar);
          p.solid(0,0,.079,2.858);
        }
        k.glow(()=>p.piece('leaf',0,2.481,.109,.131,.231,.13,0xffc777));
        p.box(0,2.274,.109,.282,.091,.272,bronze);
        if(name==='LIVIA'||name==='HOSPES'||portico){
          const vase=p.at(.479*sign,0,-.576);
          a.amphora(vase,.918,terracotta);
          k.detail(()=>garland(k,vase.at(0,1.019,0),.486,0xe55268));
        }
      }
      a.inscription(f.at(0,portico?3.538:2.936,d+.313),name,portico?4.644:3.734,.578,tint,gold);
    }
    awnings.finish();
  }
}
export function capital(k,a,s){
  garden(k,a,s);
  gallery(k,a,s);
  shopfronts(k,a);
}
