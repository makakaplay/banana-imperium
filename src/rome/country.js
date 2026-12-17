import {PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,blue,cedar,wood,timber} from './kit.js';

import {castra,farms,olive} from './rural.js';
import {reservedRomanGround} from '../roman-land.js';

export function country(k,a,s,quarters){
  const {ground,cell,one,random,detail,low,register,ctx}=k;
  const {column,arch,flag,inscription,brazier,cypress,pine,statue,hedge,roof,fountain,amphora,crate}=a;
  cell('Castra • praetorium',420,-54,49);
  s.road(420,-3,420,-54,5.096,.037);
  s.road(364.47,-54,420,-54,4.931,.025);
  const c=ground(420,-54),camp=castra(k);
  for(const angle of [0,H,PI,-H]){
    const face=c.at(0,0,0,angle).at(0,0,24);
    for(const dir of [-1,1]){
      const wall=face.at(13.875*dir,0,0);
      wall.piece('timber',0,1.721,0,20.433,3.54,.892,wood);
      wall.block(0,0,20.433,.892,4.263);
      for(const h of [.452,2.733])wall.box(0,h,0,20.53,.39,1.147,cedar);
      for(let j=0;j<12;j++)wall.box((j-5.5)*1.712,3.374,0,.831,1.667,1.034,timber);
      for(const x of [-9,-3,3,9]){
        wall.box(x,1.773,0,.298,3.8,1.198,timber);
        if(!low)wall.beam([x-2.7,.58,.52],[x+2.7,2.733,.52],.098,cedar);
      }
      face.box(3.377*dir,2.497,0,.84,5.215,1.166,timber);
      face.box(3.377*dir,.372,0,1.051,.91,1.393,base);
      face.box(3.377*dir,4.582,0,1.033,.257,1.407,bronze);
      face.beam([3.375*dir,3.113,0],[1.68*dir,5.245,0],.197,wood);
      face.solid(3.377*dir,0,.464,5.172);
      flag(face.at(4.851*dir,3.153,.732),1.652,2.545);
    }
    face.box(0,5.321,0,9.199,.656,1.348,cedar);
    inscription(face.at(0,5.08,.777),'CASTRA',6.077,1.012);
    const tower=face.at(23.725,0,0);
    tower.piece('masonry',0,2.993,0,4.209,6.108,4.209,base);tower.block(0,0,4.209,4.209,9.387);
    for(const x of [-1.829,1.829])for(const z of [-1.829,1.829])tower.box(x,7.218,z,.299,2.465,.299,cedar);
    for(const angle of [0,H,-H,PI]){
      const flank=tower.at(0,0,0,angle);
      flank.piece('aperture',0,4.326,2.124,.71,1.296,.452,base);
      flank.box(0,6.957,1.921,3.994,.152,.173,wood);
      for(const dir of [-1,1])flank.beam([0,6.218,1.891],[dir*1.821,6.992,1.891],.069,timber);
    }
    tower.box(0,5.792,0,4.53,.237,4.53,base);
    tower.box(0,6.051,0,4.764,.288,4.764,wood);roof(tower.at(0,8.514,0),4.932,4.723,1.916,terracotta,false);
  }
  for(const dir of [-1,1]){
    for(const i of [-1,1]){
      const tent=c.at(12.354*dir,0,7.481*i,-dir*H);
      camp.pavilion(tent,i*dir);
      tent.block(0,0,5.54,7.155,3.67);
      crate(tent.at(2.149,0,4.799),.898);
    }
    for(const j of [-1,1]){
      const barracks=c.at(dir*12.448,0,j*17.416,j>0?PI:0);
      camp.quarters(barracks);barracks.block(0,0,15.4,6.129,5.472);
      roof(barracks.at(0,3.824,0,H),6.742,15.43,1.916,terracotta,false);
      brazier(barracks.at(-2.51,0,3.983));
    }
  }
  camp.finish();
  s.road(420,-54,444,-54,4.931,.042);
  s.road(420,-54,420,-78,5.096,.037);
  register('castra','view',420,-54,'Прочитать табличку лагеря',4.829,{text:'Каструм. Две главные улицы соединяют четверо ворот. Вдоль них стоят палатки и казармы.'});
  cell('Aqua • aquaeductus',330,79,105);
  // Long elevated aqueduct with permeable spans across the southern villas.
  const aq=ground(331.53,79);
  for(let i=-11;i<12;i++){
    const span=aq.at(9.02*i,0,0);
    span.piece('masonry',-4.51,5.56,0,1.962,11.551,2.453,i%3?0xc38f66:0xb18567);
    span.box(-4.51,1.072,0,2.234,.252,2.765,0xb68866);
    span.box(-4.51,6.451,0,2.417,.329,2.784,trav);
    span.box(-4.51,.366,0,2.542,1.002,2.956,base);
    span.block(-4.51,0,2.241,2.531,11.735);
    arch(span,7.229,6.635,11.709,2.209,0xc18a60,trav);
    span.piece('masonry',0,12.057,0,9.021,.739,2.531,base);
    span.box(0,12.535,0,9.031,.312,2.747,ivory);
  }
  aq.box(103.735,5.612,0,2.114,11.532,2.43,base);aq.block(103.735,0,2.114,2.43,11.621);
  cell('Ager • vicus et vineae',489,19,77);
  s.road(462,0,558,0,5.173,.137,true);
  s.road(438,43,525,43,5.68,.125,true);
  for(const [x,z,r] of [[443,19,PI],[444,56,0],[456,57,0],[466,22,PI],[477,31,0],[466,-17,0],[489,-14,0],[519,-17,0],[530,22,PI],[551,14,PI]]){
    const y=ctx.height(x,z);
    quarters.house(ground(x,z,r,y),9.132,7.894,1,2);
  }
  const farm=farms(k);
  for(let i=0;i<8;i++)for(let j=0;j<7;j++){
    farm.vine(483+5*i,12+3.661*j,i,j);
  }
  register('vines','view',499,8,'Осмотреть виноградники',4.471,{text:'За складским кварталом начинаются виноградники и оливковые рощи. Дорога на запад ведёт обратно в Остию.'});
  for(let j=0;j<9;j++)for(let i=0;i<6;i++){
    farm.grain(466+i*7.131,52+j*4.139,i,j);
  }
  farm.finish();
  for(const [x,z] of [[232,93],[312,116],[385,109],[474,111],[537,72],[565,7],[525,-55],[451,-98],[329,-106],[267,-92],[386,-81],[410,62],[459,-41],[377,-44],[538,7],[349,154],[480,-138]]){
    cell('Ager • olivetum',x,z,40);
    for(let j=0;j<(low?9:16);j++){
      const xx=x+random()*43-21.5,zz=z+random()*32-16;
      if(ctx.height(xx,zz)<.8||Math.abs(zz)<5||Math.abs(zz+54)<4||Math.abs(zz-79)<3)continue;
      if(xx<455&&xx>390&&zz<-27&&zz>-80)continue;
      if(reservedRomanGround(xx,zz)){
        // Consume the omitted tree's height, radius, hue and yaw so that
        // subsequent trees do not move with the new town footprints.
        for(let v=j%5===0?3:4;v>0;v--)random();
        continue;
      }
      if(j%5===0)cypress(ground(xx,zz),6+random()*5,1.31);
      else{
        const h=3.625+random()*3.341,r=1.77+random()*1.886;
        const t=ground(xx,zz);
        olive(k,t,h,r);
        if(h>4.5)t.solid(0,0,.237,h);
      }
    }
  }
}
// Only the terrain vertex tint is changed here. The ground and its collision
// height are still the same continuous mesh shared with the navigation system.
export function tintRome(mesh){
  const {position:p,color:c}=mesh.geometry.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=p.getY(i);
    if(h<.85)continue;
    const field=x>463&&x<511&&z>47&&z<91;
    const vines=x>479&&x<522&&z>8&&z<39;
    const city=x>181&&x<439&&z>-76&&z<69;
    const road=Math.abs(z)<5&&x<561||Math.abs(z-44)<4&&x<434;
    const grove=x>437&&x<570&&z>-126&&z<105;
    const mix=field?.68:vines?.52:road?.77:city?.43:grove?.254:0;
    if(mix<=0)continue;
    // Row colour tracks the actual agricultural layout. Patchy olive grass
    // around the farm softens the transition into the cultivated bands.
    const rows=vines?.123*Math.cos(1.716*(z-12)):field?.093*Math.cos(1.518*(z-52)):0;
    const factor=.921+.064*Math.sin(x*3.743+z*2.412)+rows+
      (grove?.071*Math.cos(x*.22+z*.138)*Math.sin(z*.26-x*.117):0);
    const [r,g,b]=field?[.56,.36,.086]:vines?[.343,.261,.115]:road?[.535,.412,.247]:city?[.581,.422,.243]:[.338,.386,.088];
    c.setXYZ(i,c.getX(i)*(1-mix)+r*mix*factor,c.getY(i)*(1-mix)+g*mix*factor,c.getZ(i)*(1-mix)+b*mix*factor);
  }
  c.needsUpdate=true;
}
