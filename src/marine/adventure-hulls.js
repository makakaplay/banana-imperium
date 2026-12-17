// Hull stations are longitudinal sections in metres. Painted strakes, deck
// seams, flotation collars and sewn leather all share the hull draw.
import {lerp3} from './kit.js';
const sides=[-1,1], brass=0xd6aa62, teak=0xb87840, oak=0x87512c, cream=0xfff0cc,
 blue=0x103044, seam=0x242931, seat=0x623928, chrome=0xb9c7bc;
const sin=Math.sin,cos=Math.cos,pi=Math.PI;
export const coastSkins={
 jetski:{beam:1.39,deckY:.345,hue:0xe0502c,cloth:cream,helmZ:-.09,passengerX:0,passengerZ:-.89,passengerLift:.008},
 speedboat:{beam:2.28,deckY:.59,hue:0x11858f,cloth:cream,helmZ:-.70,passengerX:.73,passengerZ:.04,passengerLift:0},
 canoe:{beam:1.41,deckY:.32,hue:0x127671,cloth:cream,helmZ:-.81,passengerX:0,passengerZ:1.56,passengerLift:0},
 balsa:{beam:1.88,deckY:.248,hue:0x167d69,cloth:cream,helmZ:-.58,passengerX:.48,passengerZ:1.13,passengerLift:0},
 yacht:{beam:3.26,deckY:.83,hue:0x214666,cloth:0xfff8e6,helmZ:-2.37,passengerX:.82,passengerZ:.59,passengerLift:.015}
};
function pillow(m,x,y,z,w,h,d,c){
 const section=(a,s)=>[x+w*cos(a)*.5,y+h*sin(a)*.5,z+d*s];
 for(let i=0;i<12;i++){
  const a=i*pi/6,b=a+pi/6;
  m.quad(section(a,-.5),section(a,.5),section(b,.5),section(b,-.5),c,.89+.1*sin(a));
  for(const s of [-.5,.5])m.tri([x,y,z+d*s],section(a,s),section(b,s),c,.84);
 }
}
function paddle(m,x,d,z){
 const a=[x,.65,z-.92],b=[x,.36,z+1.04];
 m.rod(a,b,.026,teak,.023,7);
 m.rod([x-.087,.65,z-.92],[x+.087,.65,z-.92],.031,oak);
 const base=lerp3(a,b,.735),tip=lerp3(a,b,.98);
 m.rod(base,tip,.046,d,.083,9);m.rod(tip,b,.083,cream,.055,9);
}
// Tightly lashed lightweight balsa craft, without the older sailing raft's rig.
function logs(m,h){
 for(let i=-4;i<=4;i++){
  const x=i*.197,z=1.58-.068*Math.abs(i);
  m.rod([x,.049,-1.57],[x,.049,z],.111,i%2?teak:oak,.098,9);
  for(const s of sides){
   const b=s<0?-1.57:z;
   m.rod([x,.049,b],[x,.049,b+.005*s],.078,0xe6b974,.078,9);
   for(let j=0;j<3;j++){
    const t=s*(.953+j*.057);
    m.rod([x,.049,t],[x,.049,t+.04],.114,0xe6bd78,.114,8,false);
   }
  }
 }
 for(let j=-5;j<=5;j++)m.box(0,.209,j*.216,1.81,.071,.207,j%3?0xc38d50:teak);
 for(const s of sides){
  m.rod([-.93,.191,s*1.257],[.93,.191,s*1.257],.067,h.hue,.067,9);
  for(const x of [-.67,.67])for(let i=-1;i<=1;i++)m.rod([x+i*.042,.077,s*1.13],[x+i*.042,.269,s*1.31],.021,cream,.021,5);
 }
 const top=[-.77,1.19,-1];
 m.rod([-.77,.14,-1],top,.041,oak,.031,7);
 m.tri(top,[-.77,.91,-1],[-.77,1.07,-.52],h.hue);
 paddle(m,.82,h.hue,-.06);
}
function canoe(m,h){
 const width=u=>.037+.635*Math.pow(1-Math.abs(u)**2.1,.72);
 const pt=(s,u,r,y)=>[s*width(u)*r,y+Math.pow(Math.abs(u),3.7)*.481,u*2.35];
 const strips=[[.04,-.163,oak],[.55,-.075,oak],[.84,.045,teak],[.988,.269,h.hue],[1,.482,0xda9a57],[.971,.547,cream],[.918,.537,h.hue],[.849,.308,teak]];
 for(let i=0;i<22;i++){
  const a=i/11-1,b=(i+1)/11-1;
  for(const s of sides){
   for(let j=1;j<strips.length;j++){
    const [w,y]=strips[j-1],[r,q,c]=strips[j];
    m.quad(pt(s,a,w,y),pt(s,b,w,y),pt(s,b,r,q),pt(s,a,r,q),c,.96+(i%3)*.02);
   }
   m.rod(pt(s,a,1,.54),pt(s,b,1,.54),.027,oak,.027,6,false);
   if(i%2===0&&i!==0)m.rod(pt(s,a,.849,.31),pt(s,a,.918,.53),.025,oak,.025,5);
   if(i>1&&i<20&&i%2===0)m.tri(pt(s,a,.996,.351),pt(s,b,.996,.351),pt(s,(a+b)*.5,1.011,.477),h.hue);
  }
  m.quad(pt(1,a,.87,.308),pt(1,b,.87,.308),pt(-1,b,.87,.308),pt(-1,a,.87,.308),i%4?teak:oak);
 }
 for(const s of sides){
  const z=s*.792;
  m.box(0,.419,z,1.037,.078,.328,oak);
  for(let n=-5;n<=5;n++)m.box(n*.071,.464,z,.055,.018,.333,n%2?cream:0xc2a36e);
  paddle(m,s*.688,h.hue,s*.44);
  m.rod([0,.851,2.273*s],[0,1.066,2.413*s],.062,oak,.019,7);
 }
}
function motor(m,h){
 const jet=h.id==='jetski', yacht=h.id==='yacht',L=h.length,b=h.beam*.5,D=h.deckY;
 const rim=u=>b*(.984-.245*Math.max(0,-u)**4-.962*Math.max(0,u)**3.38);
 const pt=(s,u,r,y)=>[s*rim(u)*r,y+D*(.48*Math.max(u,0)**3+.03*Math.abs(u)),u*L/2];
 const layers=[[.01,-D*.55],[.62,-D*.24,blue],[.88,-.012,h.hue],[.97,D*.39,cream],[1,D*.64,h.hue],[1.005,D*.83,h.hue],[1,D*.895,seam],[.925,D,cream]];
 const N=jet?14:22;
 for(let j=0;j<N;j++){
  const a=2*j/N-1,v=2*(j+1)/N-1;
  for(const s of sides){
   for(let i=1;i<layers.length;i++){
    const [r,y]=layers[i-1],[w,k,c]=layers[i];
    m.quad(pt(s,a,r,y),pt(s,v,r,y),pt(s,v,w,k),pt(s,a,w,k),c,.95+.024*(j%3));
   }
   m.rod(pt(s,a,1,.83*D),pt(s,v,1,.83*D),.033,jet?seam:brass,.028,5,false);
   if(!jet&&j%2===0&&j>=4&&j<N-1){
    const from=pt(s,a,.935,D),to=pt(s,a,.94,D+.33);
    m.rod(from,to,.024,chrome,.016,5);
    m.rod(to,pt(s,a+4/N,.94,D+.33),.023,chrome,.023,5,false);
   }
  }
  m.quad(pt(1,a,.926,D),pt(1,v,.926,D),pt(-1,v,.926,D),pt(-1,a,.926,D),jet?seam:yacht?teak:cream,1-.045*(j%3));
 }
 for(const s of sides){
  m.quad(pt(s,-1,.925,D),pt(s,-1,.01,-D*.55),pt(s,-1,.94,D*.16),pt(s,-1,.99,D*.715),h.hue);
  m.tri(pt(s,-1,.925,D),pt(s,-1,.01,-D*.55),pt(-s,-1,.925,D),h.hue);
 }
 if(jet){
  pillow(m,0,.512,-.537,.49,.284,1.41,h.hue);
  pillow(m,0,.65,-.537,.461,.141,1.32,seat);
  for(const s of sides){
   m.rod([s*.263,.407,.208],[s*.138,.77,.671],.157,h.hue,.151,8);
   m.rod([s*.142,.8,.603],[s*.027,.484,1.523],.146,h.hue,.047,8);
   m.rod([s*.062,.744,.663],[s*.337,1.12,.364],.047,seam,.039,7);
   m.rod([s*.254,1.12,.384],[s*.449,1.12,.329],.041,chrome,.039,7);
   m.rod([s*.423,.399,-1.19],[s*.423,.433,.248],.036,chrome,.036,7);
   m.rod([s*.269,.421,-1.32],[s*.269,.513,-1.331],.025,cream);
   m.rod([s*.259,.513,-1.331],[0,.513,-1.395],.025,cream);
   m.rod([s*.035,.722,.873],[s*.132,.68,1.04],.035,cream,.058,8);
  }
  m.rod([0,.122,-1.58],[0,.104,-1.848],.134,blue,.174,12);
  m.rod([0,.104,-1.848],[0,.103,-1.856],.127,seam,.127,12);
  m.quad([-.23,.826,.763],[.23,.826,.763],[.17,1.054,.552],[-.17,1.054,.552],0x508994);
  return;
 }
 for(const s of sides){
  for(const j of [0,1,2,3]){
   const u=-.55+.278*j;
   m.rod(pt(s,u,.992,D*.59),pt(s,u,1.022,D*.59),.078,brass,.093,10);
   m.rod(pt(s,u,1.023,D*.59),pt(s,u,1.036,D*.59),.062,blue,.06,10);
  }
 }
 const z=h.helmZ;
 for(const x of [0,h.passengerX]){
  const y=D+.25;
  m.rod([x,D,z],[x,y,z],.057,chrome,.053,8);
  pillow(m,x,y,z,.585,.143,.376,cream);
  pillow(m,x,y+.171,z-.191,.578,.311,.09,h.hue);
 }
 const steer=[0,D+.72,z+.431];
 m.rod([0,D,z+.591],steer,.036,chrome,.035,8);
 for(let i=0;i<18;i++){
  const rim=a=>[.201*sin(a),D+.727+.158*cos(a),z+.423+.103*cos(a)];
  m.rod(rim(i*pi/9),rim((i+1)*pi/9),.022,seat,.023,6,false);
  if(i%6===0)m.rod(steer,rim(i*pi/9),.014,brass);
 }
 if(yacht){
  for(const s of sides){
   m.quad([s*1.17,D,-.875],[s*.99,D,1.79],[s*.81,D+.64,1.42],[s*1.034,D+.64,-.81],cream);
   for(let j=0;j<4;j++)m.rod([s*(1.144-.045*j),D+.423,-.484+j*.46],[s*(1.169-.045*j),D+.423,-.483+j*.46],.105,blue,.105,11);
   m.rod([s*1.025,D+.678,-.81],[s*.81,D+.678,1.453],.046,h.hue,.042,6);
  }
  m.quad([-1.034,D+.64,-.81],[1.034,D+.64,-.81],[.81,D+.64,1.42],[-.81,D+.64,1.42],cream);
  m.box(0,D+.27,-.84,2.06,.53,.084,teak);
  m.box(0,D+.27,-.906,.685,.486,.056,blue);
  m.quad([-.99,D,1.79],[.99,D,1.79],[.81,D+.64,1.42],[-.81,D+.64,1.42],0x4b8998);
 }else{
  for(const s of sides){
   m.rod([s*.827,D+.04,.241],[s*.734,D+.857,-.136],.042,chrome,.032,7);
   m.quad([s*.812,D+.23,.165],[0,D+.225,.432],[0,D+.815,.112],[s*.725,D+.828,-.125],0x5c96a0);
   m.rod([s*.725,D+.84,-.125],[0,D+.831,.112],.034,chrome,.024,6);
   m.rod([s*.565,D,-2.62],[s*.577,D+.475,-2.866],.077,blue,.077,8);
   pillow(m,s*.49,D+.222,-2.32,.89,.34,.45,cream);
   m.rod([s*.32,.142,-2.939],[s*.32,.148,-3.39],.155,blue,.176,12);
  }
  m.rod([-.919,D+.326,-1.946],[.919,D+.326,-1.946],.061,h.hue,.061,10);
 }
}
export function coastHull(m,h){
 if(h.id==='balsa')logs(m,h);
 else if(h.id==='canoe')canoe(m,h);
 else motor(m,h);
}
export function pennant(m,h){
 const x=-h.beam*.36,z=-h.length*.374,y=h.deckY;
 m.rod([x,y,z],[x,y+1.31,z],.022,teak,.015,7);
 m.rod([x,y+1.29,z],[x,y+1.35,z],.047,brass,.021,7);
 for(const i of [0,1,2]){
  const a=y+1.265-.084*i;
  m.quad([x,a,z],[x,a-.084,z],[x-.063,a-.048,z-.44],[x-.063,a+.02,z-.51],i===1?cream:0xba392d);
 }
}
