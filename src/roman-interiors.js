// Lazy Roman chambers. One room per cell; occupants on different streets do not
// pay for one another's NPC updates. All fixtures share Sweet Home furniture,
// lit/glazed materials, instancing and the existing pose shaders.
import * as T from 'three';
import {VENUES,romanStations,currentRental,showAt,ROOM_Y} from './roman-venues.js';
import {treasuryUnlocked} from './roman-quests.js';
import {makeSweetObject} from './sweet-assets.js';
import {batch,pm,pi,s,c,turn,gold,bronze,wood,dark,teal,linen,cream,clay,green,leaf,sea,
 litLantern,vase,flowers,banana} from './sweet-assets/studio.js';
import {resident} from './npc-models.js';
import {residentMaterials,rig,poseNames} from './npc-pose.js';

const chalk=0xf9e6c6,travertine=0xd6b48b,wine=0x902937,ink=0x203b42,sage=0x61784c;
const swatch={rome:wine,ostia:0x146e78,pompei:0xa64b67,capua:0x667438};
const clamp=t=>Math.max(0,Math.min(1,t));
function column(k,x,z,h=4.2,r=.265,accent=gold){
 k.box([x,.101,z],2.7*r,.201,r*2.7,travertine);
 // Fluting and a darker foot on a tapered shaft. Bake the shadow into
 // the vertex colours so the arcade keeps its relief on the mobile preset.
 k.loft([x,.19,z],[[0,1.271*r],[.066,1.32*r],[.159,r]],12,chalk);
 k.loft([x,h-.47,z],[[0,.79*r],[.1,.92*r],[.186,r],[.331,1.316*r],[.44,1.28*r]],12,chalk);
 for(let i=0;i<12;i++){
  const p=(u,t)=>{
   const a=turn*(i+u)/12,l=r*(1-.21*t)*(u===0||u===1?1:.934);
   return [x+l*s(a),.349+(h-.819)*t,z+l*c(a)];
  };
  for(const [a,b,tone] of [[0,.21,.97],[.21,.79,.78],[.79,1,1.058]])
   k.quad(p(a,0),p(b,0),p(b,1),p(a,1),chalk,.72*tone,1.07*tone);
 }
 if(r>.23){
  k.box([x,.044,z],3.012*r,.088,r*3.012,0xbb9062);
  k.box([x,.104,z],2.866*r,.034,r*2.866,accent);
  k.post([x,h-.302,z],.05,r*1.323,gold,12);
 }
 for(const dy of [.261,h-.539,h-.238])k.post([x,dy,z],.05,r*(dy===h-.539?.923:1.324),accent,12);
 k.box([x,h-.068,z],r*2.91,.158,r*2.91,cream);
}
// Radial voussoirs rather than cylinders laid over a closed wall.
function arch(k,x,y,z,r,thick,d,col){
 const p=(a,rr,w)=>[x+rr*c(a),y+rr*s(a),z+w];
 for(let i=0;i<15;i++){
  const a=i*pi/15+.002,b=(i+1)*pi/15-.002,top=r+thick*(i===7?1.39:1),t=i===7?gold:col;
  for(const w of pm)k.quad(p(a,r,w*d),p(b,r,w*d),p(b,top,w*d),p(a,top,w*d),t,i%2?1:.91);
  for(const u of [r,top])k.quad(p(a,u,-d),p(b,u,-d),p(b,u,d),p(a,u,d),t,.83);
 }
}
function benchBooth(k,g,x,z,col,fruit){
 k.box([x,.49,z],3.7,.98,1.04,wood);
 k.box([x,1.025,z],3.921,.114,1.2,chalk);
 for(let j=-2;j<=2;j++){
  const u=x+j*.707;
  k.box([u,.512,z+.536],.632,.789,.05,col);
  k.box([u,.529,z+.575],.282,.282,.041,gold,pi/4);
  k.box([u,.529,z+.599],.179,.179,.018,cream,pi/4);
  if(fruit){
   k.box([u,1.13,z],.647,.122,.74,clay);
   for(let i=0;i<3;i++)banana(k,u,1.233+.04*s(i),z+.21*(i-1),.749,.04*i,j%2?0xf9c13f:0xbdcd5e);
  }
 }
 if(!fruit){
  litLantern(k,g,x-1.6,1.084,z,.813);vase(k,x+1.41,1.088,z,.386,col,gold);
  k.box([x,1.103,z],.581,.045,.477,linen,.193);
  k.rod([x-.104,1.15,z+.16],[x+.064,1.426,z-.08],.013,bronze);
 }
}
function panorama(k,v){
 const coast=v.city==='ostia',volcano=v.city==='pompei',rome=v.city==='rome';
 const shade=coast?0x27798f:rome?0xa38a66:0x5c7549;
 k.box([0,-1.03,-16.3],43,.341,16,coast?0x48a8b1:0x7d9957);
 if(coast){
  for(const [x,z,r] of [[-5,-15,1],[6,-19,.72]]){
   k.loft([x,-.872,z],[[0,r*.878,r*.328],[.43,r*1.35,r*.372]],8,wood);
   k.post([x,-.519,z],2.128*r,.044,wood);
   k.tri([x-.032,-.281,z],[x-1.036*r,-.187,z],[x-.029,1.531*r,z],cream);
   k.tri([x+.02,-.26,z],[x+.849*r,-.181,z],[x+.028,1.271*r,z],clay);
  }
 }else{
  k.loft([7,-1.32,-22],[[0,13,6],[1.2,10,5],[volcano?5.9:2.271,4,3],[volcano?6.413:2.651,1.772,1.177]],18,shade);
  k.loft([-11,-1.43,-19],[[0,15,7],[1.4,11,5],[2.5,4,2],[2.87,.521,.78]],14,0x628254);
 }
 if(rome||coast){
  for(let i=-5;i<=5;i++){
   const h=1.473+.697*c(i*2.128),x=2.691*i,z=-13.342-2.542*c(i);
   if(coast&&Math.abs(i)<3)continue;
   k.box([x,h/2-.748,z],2.412,h,2.088,i%2?chalk:travertine);
   k.loft([x,h-.749,z],[[0,1.877,1.576],[.655,.464,.414]],4,clay);
   for(const a of pm)k.box([x+a*.68,h-1.211,z+1.052],.302,.463,.041,ink);
  }
 }
 for(let i=-7;i<=7;i++){
  if(coast&&Math.abs(i)<4)continue;
  const x=i*1.761,z=-10.64-.639*s(i),h=1.8+.872*c(i*1.93);
  k.post([x,-.965,z],1.082,.097,wood);
  k.loft([x,-.337,z],[[0,.289],[h*.26,.426],[h*.7,.238],[h,.024]],7,i%2?green:leaf);
 }
}
function palaceSeal(k,x,y,z,tone,r){
 k.rod([x,y,z],[x,y,z+.064],r,bronze,r,20);
 k.rod([x,y,z+.064],[x,y,z+.077],r*.918,tone,r*.918,20);
 for(const side of pm)for(let i=0;i<10;i++){
  const a=pi*(i+.54)/11;k.oval(x+side*.684*r*s(a),y-r*.677*c(a),z+.095,
   r*.103,r*.237,.049,gold,6,4,side*(a-.363));
 }
 k.oval(x,y-.04*r,z+.132,r*.49,r*.529,.142,gold);
 for(const side of pm)k.oval(x+.269*r*side,y+.026*r,z+.128,r*.186,r*.19,.112,gold,8,4);
 k.oval(x,y-.112*r,z+.185,r*.356,r*.234,.091,linen);
}
// One richly woven passage down the atrium. The original boards provide
// its shadow and sewn hem; above them are only the visible inlay faces.
function runner(k,col,palace){
 const pitch=.972;
 for(let j=0;j<7;j++){
  const z=j*pitch-.146;
  const q=(x,t,h=.029)=>[x,h,z+t];
  for(const [w,d,y,tint] of [[.729,.437,.027,palace?0x742237:0x523a32],[.696,.412,.029,0xecc587],
    [.608,.367,.031,col],[.455,.29,.033,palace?0x891638:col],[.219,.179,.035,0xf4cb86],[.133,.101,.037,col]])
    k.quad(q(-w,0,y),q(0,d,y),q(w,0,y),q(0,-d,y),tint);
  for(const side of pm){
   for(const sign of pm){
    const p=(x,d)=>q(x*side,d*sign,.034);
    k.quad(p(.748,.062),p(.846,.254),p(.76,.411),p(.687,.252),0xd9a059);
    k.quad(p(.641,.173),p(.647,.31),p(.453,.387),p(.498,.266),0xeec889);
   }
  }
 }
}
function hall(k,g,v,col,small){
 const bath=v.kind==='baths',palace=v.kind==='palace',roof=v.id==='romeRoof',shop=v.kind==='shop';
 const surface=bath?0xa7cec9:palace?0xd4b18e:0xd9bf9f;
 if(!bath){
  k.box([0,-.17,0],20.5,.329,16.5,surface);
  // One baked field; no per-tile scene objects, draw calls or textures.
  const w=small?1.994:.994;
  for(let i=-10;i<10;i+=small?2:1)for(let j=-8;j<8;j+=small?2:1){
   const x=i+(small?1:.5),z=j+(small?1:.5);
   const p=(u,t)=>[x+u*w*.5,.002,z+t*w*.5];
   const rim=clamp(Math.min((10-Math.abs(x))/2.76,(8-Math.abs(z))/2.21));
   const shade=(.73+.27*rim)*(.965+.047*s(i*3+j));
   const under=palace&&Math.abs(Math.abs(x)-3.72)<1.17;
   k.quad(p(-1,-1),p(-1,1),p(1,1),p(1,-1),(i+j)%3?chalk:0xecd4b4,shade*(under?.682:.956),shade*(under?.875:1));
  }
  for(const side of pm){
   k.box([side*8.342,.009,0],.326,.013,13.423,col);
   k.box([side*8.048,.01,0],.041,.014,13.189,gold);
   k.box([0,.01,6.574*side],16.581,.013,.32,col);
   k.box([0,.011,6.276*side],16.211,.014,.051,gold);
   for(let j=-12;j<=12;j++){
    const p=(x,d)=>[j*.632+x,.022,side*6.574+d];
    k.quad(p(-.139,0),p(0,.115),p(.139,0),p(0,-.115),linen);
   }
  }
 }else{
  k.box([0,-.921,0],20.5,.339,16.5,teal);
  for(const [x,z,w,d] of [[0,4.59,20.5,7.34],[0,-6.59,20.5,3.34],[0,-2,2.44,5.84],[-8.515,-2,3.47,5.84],[8.515,-2,3.47,5.84]])
   k.box([x,-.368,z],w,.735,d,marbleTint(col));
  // Vinculum around both pools; the original cutouts and submerged level
  // are untouched. Thin top faces stay within the dry marble surround.
  for(const side of pm){
   const x=side*4;
   for(const edge of pm){
    const z=-2+3.073*edge;
    k.box([x,.011,z],5.93,.017,.278,teal);
    k.box([x,.012,z+.183*edge],6.1,.019,.053,gold);
    k.box([x+edge*2.92,.011,-2],.239,.017,5.871,teal);
    for(let i=-6;i<=6;i++){
     const p=(u,w)=>[x+i*.438+u,.023,z+w];
     k.quad(p(-.163,0),p(0,.098),p(.163,0),p(0,-.098),i%2?chalk:gold);
    }
   }
  }
 }
 for(const side of pm){
  const x=10*side;
  k.box([x,1.866,0],.36,3.78,16.481,roof?travertine:chalk);
  for(const [y,h,w,color] of [[.147,.294,.451,travertine],[.699,.843,.384,col],[1.171,.106,.423,gold],[3.478,.288,.471,col],[3.691,.133,.516,gold]]){
   k.box([x,y,0],w,h,16.421,color);
   k.box([0,y,8.118],20.424,h,w,color);
  }
  for(let i=-2;i<=2;i++){
   const z=i*3.073;
   k.box([side*9.779,2.197,z],.045,1.796,2.368,bronze);
   k.box([side*9.747,2.197,z],.056,1.645,2.197,i%2?ink:col);
   for(let j=-2;j<=2;j++){
    const p=(u,t)=>[side*9.703,t,z+j*.359+u];
    k.quad(p(-.149,2.196),p(0,2.573+.117*c(j)),p(.149,2.196),p(0,1.831-.115*c(j)),j%2?gold:linen);
   }
  }
  for(const z of [-6.892,-2.607,2.34,6.348]){
   column(k,side*8.965,z,4.19,.249,col);
   k.box([side*8.641,2.155,z],.582,.083,.46,bronze);
   litLantern(k,g,side*8.463,2.207,z,1.04);
  }
  k.box([side*8.951,4.189,0],1.291,.264,16.386,travertine);
  k.box([side*8.975,4.344,0],1.379,.117,16.402,gold);
 }
 k.box([0,2.046,8.119],20.3,4.111,.36,chalk);
 for(const side of pm){
  const x=side*1.34;
  column(k,x,7.753,3.12,.166,col);
  k.box([side*.612,1.454,7.876],1.189,2.906,.153,dark);
  for(let i=0;i<5;i++)k.box([side*(.161+i*.225),1.481,7.778],.206,2.766,.055,wood);
  for(let i=0;i<4;i++)k.box([side*.628,.221+i*.822,7.74],1.141,.089,.056,bronze);
  k.oval(side*.182,1.251,7.671,.151,.142,.144,gold);
  litLantern(k,g,side*1.921,1.738,7.656,1.285);
 }
 k.box([0,3.109,7.759],3.252,.255,.613,travertine);
 k.box([0,3.31,7.752],3.567,.166,.729,col);
 // Open arcade onto the skyline; physical parapet segments stop falls.
 panorama(k,v);
 for(let j=-2;j<=2;j++){
  const x=j*3.582;
  arch(k,x,2.886,-7.696,1.606,.246,.296,chalk);
  k.box([x,.269,-7.713],3.574,.555,.537,travertine);
  k.box([x,.591,-7.703],3.636,.094,.629,cream);
  for(let i=-4;i<=4;i++)k.post([x+i*.326,.621,-7.714],.323,.041,bronze,6);
  k.box([x,.96,-7.709],3.596,.058,.103,gold);
 }
 for(let i=0;i<6;i++)column(k,(i-2.5)*3.582,-7.691,2.887,.245,col);
 k.box([0,4.752,-7.683],18.674,.289,.799,travertine);
 k.box([0,4.926,-7.668],18.825,.086,.851,gold);
 if(!roof){
  for(const side of pm)k.box([side*7.7,4.549,0],4.9,.186,16.226,wood);
  for(let i=0;i<9;i++){
   const x=(i-4)*2.438;
   k.box([x,4.403,0],.212,.231,16.113,wood);
   for(const side of pm)k.box([x,4.312,7.014*side],.329,.12,2.13,gold);
   if(i<8)for(const side of pm){
    // Recessed wood coffers on the portico underside, not across the sky.
    const inset=(u,d,y)=>[x+1.219+u,4.449-y,side*6.056+d];
    const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
    for(let n=0;n<4;n++){
     const point=(j,r,y)=>inset(corners[j%4][0]*r,corners[j%4][1]*1.36*r,y);
     k.quad(point(n,1.061,.026),point(n+1,1.061,.026),point(n+1,.893,.018),point(n,.893,.018),bronze);
     k.quad(point(n,.893,.018),point(n+1,.893,.018),point(n+1,.763,.006),point(n,.763,.006),gold,.943,.548);
    }
    k.quad(inset(-.39,0,.01),inset(0,.485,.01),inset(.39,0,.01),inset(0,-.485,.01),col);
   }
  }
  for(const side of pm)k.box([0,4.548,side*6.323],10.75,.163,3.669,wood);
 }else{
  for(const i of [-1,0,1])k.box([0,4.316,i*4.586],18.614,.251,.21,wood);
  for(let i=-9;i<=9;i++)k.box([i*.935,4.521,0],.186,.153,12.631,wood);
 }
 if(!bath&&!shop){
  for(const side of pm){
   k.box([side*1.221,.019,2.772],.056,.023,6.878,gold);
   k.box([side*1.14,.018,2.772],.076,.023,6.878,linen);
  }
  k.box([0,.016,2.773],2.594,.016,6.95,col);
  runner(k,col,palace);
  for(let i=0;i<14;i++){
   const z=i*.492-.334;
   for(const side of pm)k.box([.961*side,.026,z],.107,.011,.107,gold,pi/4);
  }
 }
}
function marbleTint(col){return col===teal?0xd7e2ce:0xe9d3ad;}
function crowd(root,low){
 const mats=residentMaterials(),dummy=new T.Object3D(),batches=new Map(),limit=6;
 const flush=()=>{for(const m of batches.values()){
  m.instanceMatrix.needsUpdate=true;
  for(const key of poseNames)m.geometry.attributes[key].needsUpdate=true;
 }};
 function add(role,x,z,yaw,t,{walk=0,work=0,carry=0,wave=0,y=0,scale=1,sway=0}={}){
  const isApe=['gatherer','kapo','skipper'].includes(role);
  let mesh=batches.get(role);
  if(!mesh){
   const detailed=!low&&['court','livia','severa'].includes(role);
   mesh=new T.InstancedMesh(rig(resident(role,detailed),limit),detailed?mats.portrait:mats.street,limit);
   mesh.name='Жители • '+role;mesh.frustumCulled=false;mesh.count=0;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=true;
   root.add(mesh);batches.set(role,mesh);
  }
  if(mesh.count>=limit)return;
  const w=t*(isApe?8:6.42),i=mesh.count++,a=mesh.geometry.attributes;
  dummy.position.set(x,y+.008+.022*walk*Math.abs(s(w)),z);
  dummy.rotation.set(0,yaw,sway,'YXZ');dummy.scale.setScalar(scale);dummy.updateMatrix();
  mesh.setMatrixAt(i,dummy.matrix);
  a.npcPose.setXYZW(i,s(w)*walk,c(w)*walk,work*(.117+.081*s(3*t)),wave);
  a.npcLife.setXYZW(i,t,carry,0,work);
  a.npcFace.setXYZW(i,.188*s(1.532*t),.054*c(t*1.971),Math.max(0,1-Math.abs(t%3.1-.12)/.12),isApe?-1.55:2.46);
 }
 return {add,flush,start(){for(const m of batches.values())m.count=0;},dispose:mats.dispose};
}
function plated(choice){
 return batch('Подача • '+choice,k=>{
  k.post([0,0,0],.033,.237,cream,16,.255);
  k.ring(0,.034,0,.226,.226,.008,gold,20);
  if(choice==='smoothie'||choice==='drink'||choice==='ice'){
   k.loft([0,.032,0],[[0,.073],[.031,.083],[.064,.043],[.121,.054],[.196,.107],[.248,.116]],10,choice==='drink'?wood:teal);
   k.oval(0,.265,0,.214,.106,.214,choice==='ice'?0xeb8a9b:0xf8ca72);
   k.rod([.047,.182,0],[.121,.422,.041],.011,cream);
  }else if(choice==='fish'){
   k.oval(-.031,.09,0,.328,.089,.154,0xd78e55);
   k.tri([.076,.097,0],[.207,.065,.103],[.207,.065,-.103],clay);
  }else if(['honey','focaccia','pie','pancakes'].includes(choice)){
   for(let j=0;j<4;j++)k.post([0,.036+.032*j,0],.039,.167-.007*j,j%2?0xb97032:0xe6a24d,14);
   k.oval(.043,.169,0,.077,.069,.083,wine);
  }else for(let i=0;i<9;i++)k.oval(.123*s(i*2.33),.089+.012*(i%3),.119*c(i*2.33),.135,.119,.135,[0x92be52,0xc93035,0xf9bc46][i%3],7,4);
 });
}
function delivery(root,actors,role,time,v,meal,slot){
 const side=role==='guest'?1:-1;
 if(meal?.action!=='meal'||meal.id!==v.id||time>=meal.until||time<meal.at){
  if(slot.dish)slot.dish.visible=false;return;
 }
 if(meal.choice!==slot.choice){
  if(slot.dish){slot.dish.traverse(o=>o.geometry?.dispose());slot.dish.removeFromParent();}
  slot.choice=meal.choice;slot.dish=plated(meal.choice);root.add(slot.dish);
 }
 const t=time-meal.at,hit=romanStations(v.id).find(o=>o.data.station===meal.station);
 const x=hit.x-v.roomX,z=hit.z-v.roomZ;
 const advanced=clamp(t/2.87),back=clamp((t-3.36)/2.75);
 const u=advanced-back;
 const wx=x+side*.422,wz=z-1.12-(1-u)*(v.kind==='palace'?1.5:3.37);
 if(t<6.12)actors.add(side<0?'citizen':'matron',wx,wz,t>3.36?pi:0,time,{walk:u<.99?1:0,carry:t<2.87?.92:0});
 slot.dish.visible=true;
 const raised=1-clamp((t-2.47)/.528);
 slot.dish.position.set(x+side*.414,.788+.292*raised,z-(z-wz-.426)*raised);
 slot.dish.scale.setScalar(t<11.75?1:Math.max(.001,1-(t-11.75)*.67));
}
function steamCloud(root,low){
 const count=low?14:32;
 const arr=new Float32Array(count*3),geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(arr,3));
 const mat=new T.PointsMaterial({color:0xe0fbfc,opacity:.32,transparent:true,size:.233,depthWrite:false,blending:T.AdditiveBlending});
 mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
 'diffuseColor.a *= smoothstep(0.0, 0.5, 0.5 - distance(gl_PointCoord, vec2(0.5)));\n#include <opaque_fragment>');};
 const mesh=new T.Points(geometry,mat);mesh.frustumCulled=false;mesh.name='Термы • пар';root.add(mesh);
 return t=>{
  for(let i=0;i<count;i++){
   const a=2.39*i+.649*t,r=.52+.922*c(i);
   arr[i*3]=(i%2?4:0)+r*s(a);
   arr[i*3+1]=.429+1.619*((t*.274+i*.412)%1);
   arr[i*3+2]=(i%2?-2:-6.61)+r*c(a);
  }
  geometry.attributes.position.needsUpdate=true;
 };
}
export function buildRomanInterior(ctx,id){
 if(!Object.hasOwn(VENUES,id))throw new Error('Неизвестный интерьер: '+id);
 const v=VENUES[id],group=new T.Group(),low=ctx.quality==='low';
 const {roomX:X,roomZ:Z,kind}=v,Y=ROOM_Y;
 const tone=kind==='baths'?teal:kind==='palace'?0x942541:swatch[v.city];
 group.name='Империя • '+v.name;group.position.set(X,Y,Z);
 const actors=crowd(group,low),placed=new Map(),tmp=new T.Object3D();
 const updates=[],slots={host:{},guest:{}};
 // All dimensions below are local full widths. Registers stay world-space.
 const deck=(x,z,w,d,h=0)=>ctx.deck(X+x,Z+z,Y+h,w*.5,d*.5);
 const wall=(x,z,w,d,height=3.9)=>ctx.collider(X+x,Z+z,Math.max(w,d)*.5,
  {y:Y,halfX:w*.5,halfZ:d*.5,height});
 function place(id,x,z,rotation=0,tint=tone,y=0,scale=1){
  const key=id+':'+tint;
  if(!placed.has(key))placed.set(key,{id,tint,spots:[]});
  placed.get(key).spots.push({x,y,z,rotation,scale});
 }
 function gate(x,z,width,allow){
  const bar=wall(x,z,width,.211,4.2);
  const object=batch('Решётка',k=>{
   for(let j=0;j<=12;j++)k.post([(j/12-.5)*width,0,0],2.65,.031,bronze,6);
   for(const y of [.09,.766,2.117,2.612])k.box([0,y,0],width,.079,.102,gold);
   palaceSeal(k,0,1.51,.021,tone,.441);
  });
  group.add(object);object.position.set(x,0,z);
  let leaving=false;
  updates.push((t,state,px,pz)=>{
   // After checkout a player already beyond the barrier can always leave.
   // From the lobby, walking up to a locked gate never opens it.
   if(pz<z-.31&&Math.abs(px-x)<(x===0?10:3.076))leaving=true;
   if(pz>=z+.72)leaving=false;
   const open=leaving||allow(t,state,px,pz);object.visible=!open;
   if(bar){bar.gateOpen=open;bar.active=!open;}
  });
 }
 if(kind==='baths'){
  // Do not register a single 6 m floor over the baths: world.height takes the
  // maximum of all decks. Feet float at 5.65 m; a 35 cm lip is walkable.
  deck(0,-2,20.5,5.84,-.75);
  for(const [x,z,w,d] of [[0,4.59,20.5,7.34],[0,-6.59,20.5,3.34],[0,-2,2.44,5.84],[-8.515,-2,3.47,5.84],[8.515,-2,3.47,5.84]])deck(x,z,w,d);
 }else deck(0,0,20.5,16.5);
 for(const side of pm){wall(side*10,0,.4,16.379,7);wall(0,side>0?8.115:-7.692,20.463,.42,7);}
 for(const hit of romanStations(v.id))ctx.interact(hit);
 const shell=batch('Атрий · '+v.name,(k,g)=>{
  hall(k,g,v,tone,low);
  if(v.menu){
   for(const side of pm){
    benchBooth(k,g,side*3.6,-5.489,tone,true);
    wall(side*3.6,-5.489,3.859,1.139,1.08);
    const x=side*3.6,z=.6;
    place('rTable',x,z,0,tone);
    wall(x,z,1.367,1.367,.82);
    for(const dir of pm){
     place('rChair',x+1.22*dir,z,-dir*pi/2,tone);
     wall(x+1.22*dir,z,.656,.65,.63);
    }
    place('rStar',x,z,0,tone,0,1.626);
    place('rOlive',side*6.79,-4.717);
    place('rCouch',side*7.336,2.42,-side*pi/2);
    wall(side*7.336,2.42,.97,2.33,.931);
    place('rVine',side*6.826,6.369,pi);
    place('rLamp',side*2.013,5.931);
    if(v.city==='ostia')place('rSail',side*6.522,-.739,0,teal);
    if(v.id==='capuaBakery')place('rBread',side*6.522,-.739);
    if(v.id==='romeSweets')place('rBowl',side*6.522,-.739);
   }
   place('rFountain',0,-4.846);wall(0,-4.846,1.564,1.564,.976);
   updates.push((t,q)=>{
    actors.add('livia',-3.52,-6.44,.218*s(t),t,{work:.649});
    actors.add(v.city==='ostia'?'dock':'potter',3.76,-6.514,-.146,t,{work:.72});
   });
  }else if(kind==='shop'){
   benchBooth(k,g,0,-2.841,tone,true);wall(0,-2.841,3.892,1.163,1.08);
   for(const side of pm){
    place('rAmphorae',side*3.629,-5.448);place('rSail',side*5.763,-5.462);
    place('rPillar',side*7.115,5.862);
    for(let i=0;i<4;i++){
     const x=side*5.813,z=i*2.231-2.85;
     place('counter',x,z,-side*pi/2,wood);
     place('fruit',x,z,0,side>0?wood:clay,.881);
     wall(x,z,.928,1.441,1.079);
    }
    for(let i=0;i<3;i++)place('barrel',side*3.36,5.858+i*.632,0,wood,0,.693);
   }
   updates.push(t=>actors.add(v.city==='capua'?'gatherer':'severa',0,-3.84,.177*s(t),t,{work:.747}));
  }else if(kind==='inn'){
   benchBooth(k,g,-3.9,3.448,tone,false);wall(-3.9,3.448,3.92,1.131,1.15);
   for(const side of pm){
    column(k,1.627*side,1.165,2.637,.179,tone);
    k.box([5.751*side,1.646,1.169],8.17,3.294,.201,travertine);
    k.box([5.751*side,.468,1.169],8.17,.933,.251,tone);
    k.box([5.751*side,.964,1.169],8.17,.111,.318,gold);
    k.box([5.751*side,3.217,1.169],8.17,.217,.3,cream);
    wall(side*5.671,1.169,8.398,.31,4.13);
    for(let j=0;j<3;j++)palaceSeal(k,side*(3.429+2.145*j),2.08,1.291,tone,.611);
    place('rCypress',side*7.171,3.708);
   }
   arch(k,0,2.615,1.165,1.511,.221,.264,chalk);
   gate(0,1.164,3.015,(t,state)=>!!currentRental(state?.venues,id,t));
   place('rMosaic',3.756,4.516);place('rBench',4.164,6.055,pi);
   wall(4.164,6.055,2.21,.842,.759);
   // All tariffs include the same double-bed anchor. Room keys cover both
   // players; a guest who is inside at checkout retains a clear path out.
   wall(0,-4.25,2.28,2.41,.844);
   place('rLamp',-1.947,-4.96);
   const basic=makeSweetObject('bed',tone),royal=makeSweetObject('canopy',tone);
   const upgrade=new T.Group(),family=new T.Group(),suite=new T.Group(),sky=new T.Group();
   for(const o of [basic,royal])o.position.set(0,0,-4.25);
   group.add(basic,royal,upgrade,family,suite,sky);
   function set(target,name,x,z,r=0,hue=tone){
    const o=makeSweetObject(name,hue);o.position.set(x,0,z);o.rotation.y=r;target.add(o);
   }
   set(upgrade,'rRug',.088,-1.69);set(upgrade,'rChair',-5.683,-3.456,pi/2);
   set(upgrade,'rTable',-4.429,-3.456);
   set(family,'rScroll',6.533,-5.389,-pi/2);set(family,'pet-ball',5.31,-2.136);
   set(family,'rCouch',4.4,-3.45);
   set(suite,'rScreen',-2.851,-4.33,pi/2);set(suite,'rCurtain',0,-6.761);
   set(suite,'rFountain',6.617,-1.549);set(suite,'rBowl',-6.841,-1.541);
   set(suite,'rTorch',1.936,-4.971);set(suite,'rBench',-4.316,-6.268);
   const plain=makeSweetObject('bench',tone);plain.position.set(4.4,0,-3.45);group.add(plain);
   wall(4.4,-3.45,2.22,.846,.643);
   const barrier=batch('Ставни лоджии',k=>{
    for(const side of pm)for(let i=0;i<13;i++){
     const x=side*(1.909+i*.516);
     k.box([x,1.924,-7.428],.503,2.656,.131,i%2?tone:wood);
    }
   });
   group.add(barrier);
   for(const side of pm){
    set(sky,'rColumn',side*2.886,-6.895);
    set(sky,'rOlive',side*6.967,-6.454);
   }
   const shifting=[[-4.5,-3.456,1.48,1.49,1],[-5.683,-3.456,.788,.805,1],
     [6.533,-5.389,.642,1.538,2],[-2.851,-4.33,.705,2.012,3],[6.617,-1.549,1.68,1.61,3],
     [-4.316,-6.268,2.1,.782,3],[-2.886,-6.895,.75,.75,4],[2.886,-6.895,.75,.75,4]]
    .map(([x,z,w,d,n])=>[wall(x,z,w,d,n>=3?1.8:1),n]);
   updates.push((t,state)=>{
    const tier=currentRental(state?.venues,id,t),level=['simple','classic','family','suite','panorama'].indexOf(tier);
    actors.add('livia',-3.821,2.399,.462,t,{work:.364,wave:.173+.126*s(t)});
    royal.visible=level>=3;basic.visible=!royal.visible;
    plain.visible=level<2;upgrade.visible=level>=1;family.visible=level>=2;suite.visible=level>=3;
    sky.visible=level>=4;barrier.visible=!sky.visible;
    for(const [bar,n] of shifting)if(bar){bar.gateOpen=level<n;bar.active=level>=n;}
   });
  }else if(kind==='baths'){
   for(const side of pm){
    const x=side*4;
    for(const b of pm){
     k.box([x,.049,-2+b*3.027],5.81,.1,.218,travertine);
     k.box([x+b*2.877,.049,-2],.218,.1,5.918,travertine);
     for(let i=0;i<12;i++){
      k.box([x+.419*(i-5.5),.101,-2+b*3.028],.146,.006,.134,i%2?gold:side<0?teal:wine,pi/4);
      k.box([x+b*2.875,.101,-2+.43*(i-5.5)],.138,.006,.144,i%2?gold:side<0?teal:wine,pi/4);
     }
    }
    const pool=new T.Mesh(new T.PlaneGeometry(5.553,5.832),
     new T.MeshStandardMaterial({color:side<0?0x4ab7ca:0x50c5ae,metalness:.18,roughness:.19,
      transparent:true,opacity:.679,side:T.DoubleSide,depthWrite:false}));
    pool.position.set(x,.47,-2);pool.rotation.x=-pi/2;pool.name=side<0?'Фригидарий':'Кальдарий';
    group.add(pool);
    const rings=batch('Рябь',k=>{
     for(let j=0;j<7;j++){
      const a=j*2.399;
      k.ring(s(a)*1.769,0,c(a)*1.929,.3+.103*c(j),.177+.048*c(j),.011,0xb5ece3,14);
     }
    });
    group.add(rings);
    updates.push(t=>{
     pool.position.y=.469+.016*s(t*1.72+side);
     rings.position.set(x+.209*s(t),pool.position.y+.011,-2+.169*c(t));
     rings.scale.x=1+.088*s(t*1.58+side);
    });
    place('rFountain',x,-6.535);place('rOlive',side*7.657,4.94);
    wall(x,-6.535,1.54,1.54,1.641);
    place('rLamp',side*1.991,4.331);place('rBasin',side*7.34,-5.958);
   }
   place('rBench',4.6,4,pi);wall(4.6,4,2.24,.806,.78);
   place('rBench',0,-6.5);wall(0,-6.5,2.24,.806,.78);
   for(const x of [-5.47,-3.45]){place('lounger',x,4,pi);wall(x,4,.876,1.878,.631);}
   updates.push(steamCloud(group,low));
   updates.push(t=>actors.add('matron',-6.982,2.492,1.146,t,{work:.15}));
  }else if(kind==='theatre'){
   k.box([0,.146,-4.997],13.824,.28,4.593,wood);deck(0,-4.997,13.824,4.593,.283);
   for(let i=-6;i<=6;i++){
    k.box([i*.994,.294,-4.968],.981,.024,4.341,i%2?0xa66940:0xad7447);
    litLantern(k,g,i*.993,.31,-2.969,.521);
   }
   k.box([0,2.023,-6.833],13.726,3.827,.174,ink);
   for(const side of pm){
    const x=side*3.55;
    place('rCouch',x,1.4,pi);wall(x,1.4,2.307,.946,.949);
    for(let j=0;j<2;j++){place('rBench',x,3.51+1.952*j,pi);wall(x,3.51+1.952*j,2.211,.796,.71);}
    for(let i=0;i<8;i++){
     const u=side*(6.811-i*.293);
     k.post([u,.277,-6.498],3.842,.184,i%2?tone:0xab3f48,9,.237);
    }
    place('rHarp',side*5.381,-4.715,0,tone,.311,1.398);
    column(k,side*6.899,-3.256,4.129,.25,tone);
    wall(6.899*side,-3.256,.72,.72,4.128);
   }
   palaceSeal(k,0,2.418,-6.673,tone,1.095);
   place('rStar',0,-1.621);
   let lastCue=-Infinity;
   updates.push((t,state)=>{
    const show=showAt(t),paid=['host','guest'].some(role=>{
     const a=state?.venues?.tickets?.[role];return a?.id===id&&a.slot===show.slot;
    });
    if(paid&&(t-lastCue>3.75||t<lastCue)){ctx.romanSound?.('bard');lastCue=t;}
    actors.add('legate',-6.861,1.99,pi*.61,t,{wave:.367});
    if(!paid){actors.add('citizen',1.851,-4.867,-.441,t,{work:.673,y:.306});return;}
    const actorsCount=show.id==='gala'?5:show.id==='comedy'?2:3;
    for(let j=0;j<actorsCount;j++){
     const u=j-(actorsCount-1)/2,a=2.667*t+j*1.791;
     const macaque=show.id==='ape'||show.id==='gala'&&j%2;
     const role=macaque?'gatherer':j%2?'matron':'citizen';
     const x=u*1.418+(show.id==='dance'?.485*s(a):.104*c(a)),z=-4.677+.311*c(a);
     const turn=show.id==='comedy'?-u*1.68:show.id==='dance'?a:.208*s(a);
     actors.add(role,x,z,turn,t+j,{wave:.56+.402*s(a),work:show.id==='music'?.781:.17,walk:show.id==='dance'?.717:.244,
      scale:macaque?1.233:1,y:.3+(show.id==='music'?0:.139*Math.abs(c(a*1.19))),sway:.166*c(a)});
    }
   });
  }else if(kind==='palace'){
   // West banquet and audience gallery, central throne, east garden and vault.
   for(const x of [-3.695,3.695]){
    for(const z of [-5.989,-1.812,1.521,5.713]){
     column(k,x,z,3.66,.339,tone);wall(x,z,.883,.883,4.413);
    }
    k.box([x,4.164,0],1.167,.334,14.286,travertine);
    k.box([x,3.977,0],1.193,.064,14.366,gold);
    k.box([x,3.887,0],1.132,.121,14.291,tone);
    k.box([x,3.779,0],1.049,.101,14.242,cream);
    for(const z of [-5.989,-1.812,1.521,5.713]){
     k.box([x,3.671,z],1.051,.146,.871,travertine);
     k.box([x,3.557,z],.877,.086,.723,gold);
     for(const side of pm){
      const o=(u,d)=>[x+u,.009,z+d];
      k.quad(o(-.64,side*.463),o(-.64,side*.652),o(.64,side*.652),o(.64,side*.463),travertine,.51,.871);
      k.quad(o(side*.463,-.463),o(side*.463,.463),o(side*.652,.463),o(side*.652,-.463),travertine,.51,.871);
     }
    }
   }
   k.box([0,.164,-5.432],5.075,.328,3.231,travertine);deck(0,-5.432,5.075,3.231,.328);
   k.box([0,.078,-3.698],5.357,.156,.495,cream);deck(0,-3.698,5.357,.49,.156);
   k.box([0,2.276,-6.841],5.183,4.539,.233,tone);
   for(const side of pm)for(let j=0;j<5;j++)k.post([side*(1.628+j*.189),.239,-6.684],4.137,.109,wine,8);
   palaceSeal(k,0,3.112,-6.73,tone,.916);
   // Gold braid follows two sweeping folds above the audience dais.
   for(const d of pm){
    const valance=(u,h)=>[d*2.607*u,4.357-.291*s(pi*u)+h,-6.476+.054*c(42*u)];
    for(let i=0;i<21;i++){
     const u=i/21,w=(i+1)/21;
     k.quad(valance(u,-.033),valance(w,-.033),valance(w,.217),valance(u,.217),tone,i%2?.693:1);
     k.quad(valance(u,-.083),valance(w,-.083),valance(w,-.033),valance(u,-.033),gold);
    }
    for(const h of [.681,2.109,3.877]){
     k.box([d*2.018,h,-6.565],.957,.079,.046,gold);
     k.box([d*2.018,h+.085,-6.565],.957,.031,.046,linen);
    }
   }
   k.box([0,1.209,-5.919],1.442,1.842,.312,gold);
   k.soft([0,1.149,-5.698],1.225,1.631,.164,tone,.29);
   k.box([0,.591,-5.779],1.48,.614,.749,bronze);
   place('rBrazier',-2.18,-4.934,0,bronze,.33);place('rBrazier',2.18,-4.934,0,bronze,.33);
   wall(0,-5.712,1.511,1.4,2.481);
   place('rBench',-5.8,3.7);wall(-5.8,3.7,2.214,.817,.774);
   place('rTable',-6.1,-3.8);wall(-6.1,-3.8,1.42,1.42,.845);
   for(const side of pm){place('rChair',-6.1+side*1.22,-3.8,-side*pi/2);wall(-6.1+side*1.22,-3.8,.7,.7,.76);}
   place('rCurtain',-5.895,-6.983);
   place('rFountain',6.193,3.185);wall(6.193,3.185,1.635,1.635,1.2);
   place('rOlive',5.119,5.365);place('rOlive',7.29,5.364);place('rRose',7.46,1.891);
   for(let i=0;i<4;i++){place('rBust',-8.162,1.179*i-1.937,pi/2);place('rPillar',8.04,1.122*i+2.203);}
   for(const side of pm){
    const x=6.696+side*2.154;
    k.box([x,1.782,-1.811],1.771,3.561,.348,chalk);
    k.box([x,1.782,-1.614],1.551,3.101,.091,tone);
    palaceSeal(k,x,1.818,-1.501,tone,.472);
    wall(x,-1.811,1.915,.46,4.1);
   }
   k.box([3.68,1.752,-4.801],.215,3.671,6.04,chalk);wall(3.68,-4.801,.288,6.028,4.322);
   arch(k,6.696,2.688,-1.816,1.227,.216,.247,travertine);
   gate(6.698,-1.812,2.461,(_,state)=>treasuryUnlocked(state));
   place('rLinen',7,-5.793);place('rLaurel',5.259,-5.719);place('rTorch',8.145,-5.209);
   for(let i=0;i<18;i++)k.post([5.519+.168*(i%4),0,-6.157+.197*Math.floor(i/4)],.103+.15*(i%3),.084,gold,9);
   updates.push(t=>{
    actors.add('court',0,-5.029,.11*s(t),t,{y:.331,scale:1.074,wave:.212+.208*s(t)});
    for(const side of pm)actors.add('legate',side*2.495,-2.968,-side*.293,t+side,{work:.119});
   });
  }
 });
 group.add(shell);
 // Bake identical furniture into one instanced draw per material.
 for(const {id,tint,spots} of placed.values()){
  const source=makeSweetObject(id,tint);
  if(spots.length===1){
   const {x,y,z,rotation,scale}=spots[0];
   source.position.set(x,y,z);source.rotation.y=rotation;source.scale.setScalar(scale);group.add(source);continue;
  }
  source.updateMatrixWorld(true);
  source.traverse(m=>{
   if(!m.isMesh)return;
   const inst=new T.InstancedMesh(m.geometry,m.material,spots.length);
   inst.name='Интерьер · '+id;inst.receiveShadow=true;
   spots.forEach(({x,y,z,rotation,scale},i)=>{
    tmp.position.set(x,y,z);tmp.rotation.set(0,rotation,0);tmp.scale.setScalar(scale);
    tmp.updateMatrix();inst.setMatrixAt(i,tmp.matrix.multiply(m.matrixWorld));
   });
   group.add(inst);
  });
 }
 const light=new T.PointLight(kind==='baths'?0xffdfb8:0xffc18c,low?22:35,21,1.56);
 light.position.set(0,3.883,-.898);group.add(light);
 function update(dt,time,x=X,z=Z){
  const state=ctx.roman?.(),t=Number.isFinite(state?.time)?state.time:time;
  actors.start();
  for(const fn of updates)fn(t,state,x-X,z-Z);
  if(v.menu||kind==='palace')for(const role of ['host','guest'])
   delivery(group,actors,role,t,v,state?.venues?.activity?.[role],slots[role]);
  actors.flush();
 }
 update(0,0,X,Z+5.25);
 return {group,update,dispose:()=>actors.dispose()};
}
