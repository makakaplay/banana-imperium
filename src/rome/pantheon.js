import {PI,TAU,trav,ivory,bright,base,scarlet,saffron,bronze,gold,teal,terracotta} from './kit.js';
import {Relief} from './infra-mesh.js';

// Two shells share an open eye. The outer drum and stepped copper canopy
// survive the long-distance cut. The coffer reveals are a single close
// draw, rather than a separate material/mesh for each of the 120 panels.
function oculus(k,c){
  const outer=new Relief(k,'Pantheon • oculus et lacunaria',c.x,c.z,k.low?205:316,'relief',true);
  const ceiling=new Relief(k,'Pantheon • hemicyclium',c.x,c.z,k.low?49:84);
  const rows=k.low?4:5,columns=k.low?20:28,baseY=8.169;
  const phi=1.374;
  function point(u,v,lift=0){
    const t=u*TAU/columns,b=v*phi/rows,r=(7.888+lift)*Math.cos(b);
    return [r*Math.sin(t),baseY+(7.131+lift)*Math.sin(b),r*Math.cos(t)];
  }
  const cover=[[baseY-.004,8.739,0xac7646],[baseY+.268,8.741,bronze]];
  for(let n=0;n<11;n++){
    const f=(n+1)*phi/11,y=baseY+7.61*Math.sin(f),r=8.383*Math.cos(f);
    cover.push([y,r,n%2?0x569184:0x478578,.924]);
    if(n===0||n===2||n===4)cover.push([y+.095,r,0x806341],[y+.197,r,bronze]);
  }
  cover.push([15.76,1.881,bronze],[15.944,1.731,gold],[15.944,1.508,gold],
    [15.119,1.534,bronze],[15.102,1.631,0xfada80]);
  outer.pot(c,cover,0x49867a,columns);
  for(let i=0;i<columns;i++){
    const rib=[];
    for(let n=0;n<=11;n++){
      const b=phi*n/11,r=8.423*Math.cos(b);
      rib.push([r*Math.sin(i*TAU/columns),baseY+7.636*Math.sin(b),r*Math.cos(i*TAU/columns)]);
      if(n&&i%2===0)outer.rod(c,rib[n-1],rib[n],.043,bronze,4);
    }
    for(let j=0;j<rows;j++){
      const face=(pad,lift)=>[[pad,pad],[1-pad,pad],[1-pad,1-pad],[pad,1-pad]]
        .map(([u,v])=>point(i+u,j+v,lift));
      const outer=face(0,0), inner=face(.092,0), well=face(.156,.237);
      for(let d=0;d<4;d++){
        const next=(d+1)%4;
        ceiling.quad(c,outer[d],outer[next],inner[next],inner[d],ivory,.82+.042*j);
        ceiling.quad(c,inner[d],inner[next],well[next],well[d],d%2?0xab6c3e:0xd9ac63,.77+.042*j);
      }
      ceiling.quad(c,...well,j%2?0x955532:0x9d6943);
      if(!k.low){
        const star=face(.384,.216);
        ceiling.quad(c,...star,gold);
      }
    }
  }
  outer.finish();ceiling.finish();
}
function sunDial(k,c){
  const floor=new Relief(k,'Pantheon • solarium',c.x,c.z,k.low?48:82);
  const p=(n,r,h=.077)=>[r*Math.sin(TAU*n/32),h,r*Math.cos(TAU*n/32)];
  for(let n=0;n<32;n++){
    const disc=(r1,r2,color)=>floor.quad(c,p(n,r1),p(n,r2),p(n+1,r2),p(n+1,r1),color);
    disc(1.492,4.647,0x335d60);disc(4.647,4.832,gold);disc(4.832,5.318,n%2?ivory:terracotta);disc(5.318,5.455,0x803431);
    const u=n+.5;
    floor.tri(c,p(n,1.5,.087),p(u,n%2?3.307:4.401,.087),p(n+1,1.5,.087),n%2?bright:0xf7b74a);
    if(n%2===0)floor.tri(c,p(n,1.6,.094),p(u,4.081,.094),p(u,1.531,.094),0xbd6337);
    floor.tri(c,p(n,1.485),p(n+1,1.485),[0,.077,0],n%2?0xe4a445:saffron);
  }
  floor.finish();
}
export function pantheon(k,a,s){
  const {ground,detail}=k;
  const X=381,Z=-39,N=16,r=8.338,w=2*r*Math.tan(PI/N);
  k.cell('Pantheon • templum omnium',X,Z,22,k.low?212:303);
  const c=ground(X,Z,PI);
  s.plaza(c,25.852,24.745,0xd3be9c);
  s.road(381,-26.581,381,-12.1,5.63,.036);
  s.road(381,-14,390,-14,5.3,.037);
  s.road(381,-5.7,381,-12.123,4.981,.04);
  oculus(k,c);sunDial(k,c);
  for(let i=0;i<N;i++){
    const t=i*TAU/N,d=c.at(0,0,0,t).at(0,0,r);
    if(i===0||i===8){
      a.arch(d,w+.035,3.456,6.418,.927,trav,ivory);
      d.piece('masonry',0,7.043,0,w+.167,1.469,.93,terracotta);
    }else{
      d.piece('masonry',0,3.827,0,w+.165,7.79,.891,i%2?0xcc9065:0xb76f51);
      d.block(0,0,w,.852,7.881);
      d.box(0,.622,.421,w+.126,1.323,.294,base);
      d.box(0,1.399,.462,w+.204,.232,.264,trav);
      detail(()=>{
      const inner=d.at(0,0,-.483,PI);
      inner.piece('wall',0,3.009,0,w-.141,5.85,.129,i%4===0?teal:i%2?0xd9aa79:scarlet);
      inner.box(0,.615,.023,w-.121,1.107,.197,base);
      inner.box(0,1.153,.138,w-.023,.152,.236,ivory);
      inner.piece('fan',0,3.84,.086,2.079,1.035,.112,0x684433);
      inner.box(0,2.53,.095,2.077,2.651,.11,0x684433);
      inner.piece('rim',0,3.832,.164,2.252,1.128,.223,ivory);
      if(i%4===0||i%4===2)a.statue(inner.at(0,.114,.619),.854,i%4!==0);
      else {
        const f=inner.at(0,.039,.41);
        f.piece('masonry',0,.562,0,1.663,1.118,.967,trav);
        f.block(0,0,1.559,1.022,1.73);
        a.amphora(f.at(0,1.121,0),1.473,i%2?bronze:teal);
      }
      });
      if(i%2!==0){
        d.piece('aperture',0,4.782,.435,1.373,2.401,1,bright);
        d.piece('rim',0,6.04,.47,1.815,.884,.378,trav);
      }
    }
    // Tuscan pillars coincide with the joints, so doorways stay genuinely open.
    const pillar=d.at(w*.493,0,-.797);
    detail(()=>a.column(pillar,6.203,.282,i%2?trav:ivory,true,'doric'));
    d.box(0,6.266,-.5,w+.155,.327,.736,ivory);
    d.box(0,6.581,-.5,w+.143,.25,.64,bronze);
    d.box(0,7.733,0,w+.341,.473,1.263,ivory);
    d.box(0,8.055,0,w+.206,.211,1.121,base);
    if(i%2===0)detail(()=>{
      for(const dir of [-1,1])d.box(dir*.852,7.076,-.464,.695,.493,.194,gold);
    });
  }
  // Hexastyle portico to Via Sacra. Both gates are traversable without
  // loading any instance; the arena-to-fort passage remains north of it.
  const g=c.at(0,0,11.917);
  for(let j=0;j<6;j++){
    const f=g.at((j-2.5)*2.475,0,0);
    a.column(f,6.67,.41,ivory,true,'regal');
    if(j===0||j===5)a.column(f.at(0,0,-2.323),6.67,.41,trav,true,'doric');
  }
  g.box(0,6.777,-2.748,14.233,.47,6.555,ivory);
  g.box(0,7.234,-2.738,14.17,.515,6.531,terracotta);
  g.box(0,7.602,-2.739,14.733,.273,6.832,bright);
  a.roof(g.at(0,7.724,-2.726),14.748,6.771,2.373,terracotta,!k.low);
  g.piece('tri',0,7.846,.734,12.832,1.934,.219,teal);
  g.piece('tri',0,8.013,.894,10.905,1.546,.133,0x307872);
  g.piece('victory',0,8.041,1.019,9.23,1.522,.527,gold);
  // A sculpted tympanum and coffered soffit make this portico distinct
  // from the light market colonnades. No part crosses the walking lane.
  a.crest(g.at(0,10.078,.744),1.18,teal);
  for(const sign of [-1,1]){
    a.crest(g.at(sign*6.867,7.99,.64),.755,teal);
    g.box(sign*3.695,8.991,.983,7.834,.153,.197,bright,0,0,-sign*.307);
    g.box(sign*3.298,8.813,1.036,6.993,.085,.134,bronze,0,0,-sign*.307);
    g.box(sign*5.91,7.143,.693,2.716,.125,.11,gold);
  }
  if(!k.low)detail(()=>{
    for(let i=-2;i<=2;i++)for(let row=0;row<2;row++)
      g.piece('coffer',2.45*i,6.489,-1.553-row*2.99,2.25,2.755,.891,0xb88b57,0,PI/2);
  });
  a.inscription(g.at(0,7.123,.677),'PANTHEON',8.553,.861,scarlet,gold);
  for(const d of [-1,1]){
    for(const z of [-8.085,8.03])a.cypress(c.at(11.127*d,0,z),6.372,1.09);
    a.brazier(g.at(d*7.947,0,.142),1.393);
  }
  k.register('pantheon','view',X,Z,'Изучить солнечную мозаику',2.338,
   {text:'Сквозь открытый глаз купола видно небо. На полу сияют шестнадцать длинных лучей. За портиком, через дорогу, находятся сады Августа.'});
}
