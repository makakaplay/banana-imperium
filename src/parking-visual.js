import {DoubleSide,Group,MeshStandardMaterial} from 'three';
import {Model} from './marine/kit.js';

// Only factory-painted showroom models can use the reduced silhouette.
// A driver, an owned/custom vehicle and the other player never use these
// meshes. Base the transition on the eye, not the avatar: photo mode can
// zoom in from the opposite side of the road. Hysteresis prevents churn.
const ranges={low:11,medium:15,high:22,ultra:30,cinematic:38};
const sides=[-1,1],{sin,cos,PI}=Math;
const iron=0x252631,brass=0xe6a13d,cream=0xffefcb,steel=0xa7bab5,
      leather=0x713926,teal=0x176559,yellow=0xffcc24,red=0xb43224;
export function distantDisplay(v,camera,player,quality){
 const p=v.obj?.position??v,eye=camera?.position??player;
 if((p.x-player.x)**2+(p.z-player.z)**2<4.4**2)return false;
 const limit=(ranges[quality]??ranges.medium)*(camera?.zoom||1)*(v.obj?.userData.parking ? .85 : 1);
 return (p.x-eye.x)**2+(p.z-eye.z)**2>limit*limit;
}

// In one draw: fixed axles from the real vehicle specification, tire rings,
// spokes, seats and silhouette landmarks. No B-rep simplification on every
// switch; each model is constructed once, then shared by all corresponding
// bays. The existing ground-contact patch is reused by both levels.
export function createParkingVisual(id,{name,r,axles,track}){
 const group=new Group(),m=new Model(1200);
 group.name=name;group.rotation.order='YXZ';group.userData={id,radius:r,parking:true};
 const rod=(a,b,w,c)=>m.rod(a,b,w,c,w,5,false);
 const cart=id==='chariot',bike=id==='bike',jeep=id==='jeep',pickup=id==='buggy';
 const paint=({bike:teal,moto:yellow,quad:0xeaad27,buggy:yellow,dune:0xeb6329,jeep:0x27664c,chariot:0x9c2021})[id];
 for(const z of axles)for(const x of track?[-track,track]:[0]){
  const w=cart?.045:bike?.037:track?.14:.11,hole=r*(cart?.897:bike?.82:.61),rim=cart?brass:iron;
  const point=(u,h,a)=>[x+u,r+cos(a)*h,z+sin(a)*h];
  for(let i=0;i<16;i++){
   const a=PI*i/8,b=a+PI/8;
   m.quad(point(-w,r,a),point(w,r,a),point(w,r,b),point(-w,r,b),rim);
   for(const d of sides)m.quad(point(d*w,hole,a),point(d*w,hole,b),point(d*w,r,b),point(d*w,r,a),rim,.91);
   if(i%2===0)rod([x,r,z],point(0,hole,a),bike?.008:cart?.023:.033,cart?brass:steel);
  }
  m.rod([x-w*1.12,r,z],[x+w*1.12,r,z],r*.23,brass,r*.23,6);
 }
 if(cart){
  const at=(a,h)=>[.783*sin(a),h,.672*cos(a)];
  for(let i=0;i<12;i++){
   const a=(i/12-.5)*4.41,b=a+4.41/12;
   m.quad(at(a,.36),at(a,1),at(b,1),at(b,.36),i%2?red:paint);
   rod(at(a,1),at(b,1),.048,brass);
   rod(at(a,.39),at(b,.39),.035,brass);
  }
  m.box(0,.334,-.15,1.36,.1,.79,leather);
  rod([-.96,.52,0],[.96,.52,0],.06,brass);
  for(const d of sides){
   const x=d*.552;
   rod([x,.392,.33],[x,.55,1.18],.064,brass);
   m.rod([x,.52,1.03],[x,.94,1.14],.13,brass,.086,6);
   m.rod([x,.94,1.14],[x,.9,1.39],.11,brass,.06,6);
  }
 }else if(!track||id==='quad'){
  for(const z of axles){
   rod([0,.66,z*.27],[0,r,z],bike?.025:.043,teal);
   if(track)rod([-track,r,z],[track,r,z],.05,iron);
  }
  rod([0,.3,0],[0,r,axles[0]],.04,teal);
  rod([0,.3,0],[0,.66,.42],.045,teal);
  rod([0,.3,0],[0,.78,-.122],.036,teal);
  rod([0,.67,-.17],[0,.67,.5],.032,teal);
  rod([0,r,axles[1]],[0,1.04,.49],.032,steel);
  rod([-.466,1.04,.49],[.466,1.04,.49],.035,iron);
  m.box(0,.7,-.12,.28,.1,.42,leather);
  m.box(0,.77,-.7,.32,.11,.44,leather);
  if(!bike){
   m.box(0,.448,.025,track?.77:.32,.34,track?1.86:1.04,iron);
   m.rod([0,.65,.01],[0,.62,.56],track?.229:.168,paint,.165,8);
   m.rod([0,.92,.588],[0,.92,.7],.13,cream,.103,8);
   if(track)for(const z of axles)m.box(0,.71,z,1.33,.073,.51,paint);
  }else{
   m.box(0,.81,.803,.42,.18,.31,0xb17943);
   for(const d of sides)m.rod([.12*d,.93,.68],[.12*d,.993,.94],.056,yellow,.034,6);
  }
 }else{
  m.box(0,.43,0,1.32,.314,2.669,iron);
  m.box(0,.618,.873,1.21,.326,.927,paint);
  m.box(0,.588,1.34,.546,.213,.04,iron);
  m.box(0,.575,-.94,1.263,.155,.86,pickup?0xb17943:paint);
  for(const d of sides){
   const x=d*.66;
   m.box(d*.378,.788,-.213,.475,.462,.124,leather);
   m.box(d*.378,.608,-.046,.48,.12,.43,leather);
   rod([x,.394,-.603],[x,.71,.52],.035,brass);
   rod([x,.719,-.582],[x,.424,.513],.033,teal);
   rod([x,.681,-1.19],[x,pickup?1.43:1.94,-.498],.037,iron);
   rod([x,.47,-.597],[x,pickup?1.43:1.94,-.498],.041,iron);
   m.rod([d*.414,.646,1.263],[d*.414,.646,1.372],.1,cream,.09,7);
   m.box(d*.459,.581,-1.357,.132,.093,.041,red);
   if(pickup)m.box(x,.716,-.922,.054,.23,.846,0xb17943);
   else{
    rod([x,.64,.569],[x,1.94,.264],.045,iron);
    rod([x,1.94,.264],[x,1.94,-.5],.044,iron);
   }
   for(const z of axles)m.box(d*track,r*1.934,z,.33,.06,.484,pickup?teal:paint);
  }
  rod([-.66,pickup?1.43:1.94,-.498],[.66,pickup?1.43:1.94,-.498],.044,iron);
  if(jeep){
   m.box(0,1.982,-.89,1.463,.088,.82,0xc2a576);
   m.box(0,.736,-.935,1.363,.37,.878,paint);
   m.rod([-.481,2.138,-.914],[.481,2.138,-.914],.13,leather,.13,7);
   m.rod([0,.76,-1.39],[0,.76,-1.57],.36,iron,.36,12);
  }else if(!pickup){
   rod([.52,.577,-1.121],[.61,2.09,-1.16],.015,iron);
   m.tri([.61,2.09,-1.16],[.611,1.802,-1.16],[.66,1.989,-1.72],paint);
   rod([-.66,1.94,.27],[.66,1.94,.27],.04,iron);
  }
 }
 group.add(m.mesh('Parking silhouette',new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.57,metalness:.15})));
 return group;
}
