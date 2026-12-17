/**
 * The people of the two ports. All geometry and pigments are original.
 * Actors are scenery: deals, inventory and proximity tests live in the host.
 * Only actors near the observer have render instances or path simulation.
 */
import * as T from 'three';
import {Portrait} from './npc-sculpt.js';
import {resident} from './npc-models.js';
import {residentMaterials,poseNames,rig} from './npc-pose.js';
import {animal,wildlifeMaterial} from './npc-fauna.js';
import {residentActivity} from './living-events.js';
const {sin,cos,PI,atan2,abs,hypot}=Math, TAU=2*PI;
const dirt=0x5d3527, skin=0xd4946a,tan=0xa96040,hair=0x3f261e,fur=0x895238;
const pair=[-1,1];
const plain='plain',capacity=128;
const approach=(value,target,speed,dt)=>value+(target-value)*(1-Math.exp(-speed*dt));

// Beyond the speaking distance, one tinted silhouette replaces the fully
// articulated instanced figure. Keep the hem, face, cape, and hat readable in profile.
function distant(s,id){
  const ape=id==='distantApe';
  for(const i of pair){
    const y=ape?.49:.655;
    s.loft(i*.105,0,0,[[.016,.062,.098],[y,.075,.076]],ape?fur:tan,5);
    s.loft(i*.246,0,0,[[ape?.31:.725,.046,.054,0,.065],[ape?.855:1.393,.072,.089]],ape?fur:skin,5);
  }
  if(ape){
    s.loft(0,0,0,[[.425,.148,.135],[.786,.228,.176],[.949,.108,.122]],fur,6);
    s.loft(0,0,.049,[[.834,.119,.105],[1.022,.244,.204],[1.18,.214,.153],[1.278,.064,.043]],fur,7);
    s.loft(0,0,.205,[[.893,.073,.049],[1.061,.188,.09],[1.153,.103,.057]],0xf1ba86,6);
    s.loft(0,0,0,[[.827,.265,.196],[.911,.188,.154]],0xd75437,7);
    s.line([[0,.471,-.124],[.1,.411,-.502],[.154,.622,-.655]],.036,fur,4);
  }else{
    s.loft(0,0,0,[[.527,.264,.217],[1.026,.184,.146],[1.375,.279,.163],[1.44,.093,.091]],0xfff4e1,7);
    s.loft(0,0,0,[[.94,.207,.167],[1.006,.198,.155]],dirt,7);
    s.loft(0,0,0,[[1.402,.071,.07],[1.533,.134,.13],[1.707,.146,.148],[1.777,.033,.034]],skin,7);
    s.loft(0,0,0,[[1.656,.153,.149],[1.735,.139,.135],[1.799,.04,.04]],hair,7);
    s.line([[-.193,1.04,.075],[.061,1.205,.161],[.178,1.389,.093]],.061,0x743c27,5);
  }
}
// The contents are cosmetic props, never a second source of stock. Crates
// follow the same carry pose as baskets and only appear on the loaded leg.
function carryProp(s,id){
  const crate=id==='freight';
  if(crate){
    // Side planks and stand-proud slats; the corners meet the two hands.
    for(const i of pair){
      for(let j=0;j<4;j++){
        const c=j%2?0xa6693e:0x91502e;
        s.patch(1,1,c,(u,v)=>[(u-.5)*.436,-.134+.067*j+.065*v,.149*i]);
        s.patch(1,1,c,(u,v)=>[.218*i,-.134+.067*j+.065*v,(u-.5)*.298]);
      }
      s.patch(1,1,0x985e35,(u,v)=>[(u-.5)*.436,i*.132,(v-.5)*.298]);
      for(const q of pair){
        s.line([[.203*i,-.134,.148*q],[.203*i,.134,.148*q]],.019,0x694128,5);
        s.line([[-.218,i*.119,.149*q],[.218,i*.119,.149*q]],.017,0x714833,5);
        s.line([[.149*i,-.133,.154*q],[.149*i,.138,.154*q],[.149*i,.14,0]],.008,0xbca276,4);
      }
    }
  }else{
    s.loft(0,0,0,[[-.105,.019,.016],[-.103,.158,.102],[.096,.228,.151],[.105,.191,.132]],0xc28445,10,.033);
    for(const y of [-.073,-.03,.013,.056,.09]){
      const r=.199+y*.345;
      s.loft(0,y,0,[[-.008,r,r*.685],[.008,r,r*.685]],0x754224,10);
    }
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      s.line([[.155*cos(a),-.094,.108*sin(a)],[.226*cos(a),.101,.154*sin(a)]],.006,0xe6b563,4);
    }
    for(let i=0;i<6;i++){
      const a=i*TAU/6,x=.139*cos(a),z=.096*sin(a);
      s.line([[0,.141,0,.022],[x*.75,.142,z*.75,.039],[x,.183,z,.031],[x*1.07,.226,z*1.07,.012]],.019,i%2?0xf9bc24:0xffde55);
    }
  }
}
function makeSculpt(id,kind){
  if(kind==='portrait'||kind==='street')return rig(resident(id,kind==='portrait'),capacity);
  if(kind==='wild'||kind==='wildNear')return animal(id,kind==='wildNear',capacity);
  const s=new Portrait(false);
  if(id.startsWith('distant'))distant(s,id);
  else if(id==='rainCowl'){
    // Reed rain parasols: the canopy, ribs and handle use a single batch.
    s.line([[.23,.99,.38],[.22,1.55,.3],[.06,2.24,0]],.018,0x794736);
    s.loft(.06,0,0,[[1.974,.69,.66],[2.116,.467,.448],[2.216,.181,.177],[2.254,.041,.046]],0xc9a05f,16,.028);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      s.line([[.06,2.26,0],[.06+.465*sin(a),2.128,.448*cos(a)],[.06+.693*sin(a),1.966,.66*cos(a)]],.009,0x624234,4);
    }
    s.oval(.06,2.26,0,.048,.067,.048,0x6a4836,5);
  }else carryProp(s,id);
  return s.finishGeometry();
}
const garments={matron:0xd9a374,guard:0xd75442,legate:0xe6b8bf,court:0xffe6ce,livia:0xffdfad,severa:0xc9d1c5,citizen:0xf4eee2,dock:0x79a597,potter:0xcc8050};
function roster(){
  const actors=[];
  function add(role,x,z,face=0,mode='post',dx=0,dz=0,staff=-1){
    const i=actors.length+1,seed=i*2.39996323;
    const ape=['kapo','skipper','gatherer','farmer'].includes(role);
    const fixed=mode==='post',wild=role==='agouti';
    // Appearance never changes the logical role, interaction or route.
    const costume=role==='citizen'&&i%3===0?'matron':role;
    const variation=ape?-1:role==='citizen'?2:role==='potter'&&!fixed?3:1;
    actors.push({role,costume,variation,homeX:x,homeZ:z,x,z,face,yaw:face,mode,dx,dz,staff,ape,fixed,wild,
      farTint:new T.Color(garments[costume]??0xffffff),greeting:0,met:0,seed,scale:role==='kapo'?1.1:role==='guard'?1.042:.962+.081*sin(seed),width:1+.105*cos(seed),
      tint:new T.Color().setRGB(.934+.065*sin(seed),.921+.079*sin(seed+.62),.895+.099*sin(seed+1.67)),
      phase:seed,motion:0,walk:false,wait:2+sin(seed)*1.62,away:false,turn:0,goalX:x,goalZ:z,accounted:0});
  }
  // Coordinates coincide with the host's merchant trigger points. No extra
  // invisible walls are registered: a moving crowd cannot trap the player.
  add('kapo',-410,28,-1.23);
  add('skipper',-170.2,1.48,-1.79);
  add('skipper',-198.91,-6.18,-.34);
  add('gatherer',-416.5,31.55,-1.62,'shop',6,-1.12);
  add('gatherer',-407.31,27,-.67,'work',4.4,1.7);
  add('gatherer',-413,34.41,1.99,'walk',8.9,-1.2);
  add('farmer',-396,26,-.77,'work',7.4,1.6);
  add('gatherer',-389.4,31,2.4,'work',-5.9,-.6);
  add('gatherer',-372.54,22,-1.38,'walk',-9.2,1.62);
  for(let i=0;i<6;i++)add('farmer',[-331.6,-338.4,-326.65,-343.25,-328.02,-342][i],73-i%3*.65,PI/2*(i%2?1:-1),'work',0,-16+i%3*1.65,i);
  for(const [x,z] of [[-347,23.24],[-306,14.4],[-281,15.2],[-239,5.9],[-213,5],[-195,-1.9],[-184,-2.62],[-181,2.61]]){
    add(x<-200?'gatherer':'skipper',x,z,1.53,'work',8,-.25);
  }
  add('agouti',-418,29.03,1.5,'walk',5.9,1);
  add('agouti',-390,37,2.2,'walk',3,-3);
  add('agouti',-488,-72,1.2,'walk',7,3);
  add('agouti',-437,-100,.45,'walk',-6,5);

  add('livia',245,-6,.12);
  add('severa',226,9,-PI);
  add('dock',181,-5,-.4);
  add('dock',151.7,1.93,-1.87);
  add('potter',189,6,PI);
  add('potter',256,6,-PI);
  add('court',400,11,-1.71);
  add('legate',404,17,-2.3);
  for(const [x,z] of [[398.5,9.3],[402.4,14],[405.6,14],[292.8,9.75],[285,9.75],[333,-23],[337,-23],[203,-3.65],[203,3.65]]){
    add('guard',x,z,x>300?PI:-1.55);
  }
  for(const [x,z] of [[156,-2.3],[165,1.7],[175,-2.5],[172,1.6],[187,1.21],[195,-2.57],[212,1.72]]){
    add('dock',x,z,-1.57,'work',7.67,.33);
  }
  for(const [i,x] of [226,230,234,238,242,246,250,254,258].entries()){
    const k=i%2?1:-1;
    add(i%3?'citizen':'potter',x,k*(.5+i%3),.5*k,'shop',1.65,k*4.77);
    add(i%2?'potter':'citizen',x,-k*4.55,-1.6,'walk',-5.15,k*.94);
  }
  for(const [i,x] of [207,216,267,276,281,284,287,290,295,301,307,314,322,339,357,381,389,395].entries()){
    const k=i%2?1:-1;
    add(i%4===0?'guard':i%3?'citizen':'potter',x,k*(1.55+i%3),1.54,'walk',7.25,-k*1.1);
  }
  for(let i=0;i<6;i++)add(i%3?'citizen':'guard',331+i%2*7,-17-i*2.85,PI,'walk',1.02,-4.41);
  for(const side of pair){
    add('guard',420+2.1*side,-29,0);
    add('guard',396.51,-54+side*2.08,-1.56);
    add('guard',420+1.67*side,-36,PI,'walk',0,-14.53);
    add('guard',420+5.33*side,-58,PI,'walk',0,-9.6);
    add('citizen',332+7.82*side,-56,.76,'walk',0,8.03);
  }
  for(const x of [217,266,310,355]){
    add('citizen',x+1,19.5,0,'walk',.29,11.4);
    add('potter',x-1,45.1,0,'walk',-.29,11.4);
    if(x<300)add('citizen',x-1.11,-28,PI,'walk',0,-12.1);
  }
  for(const x of [220,244,269,282]){
    add('citizen',x,-43.27,1.5,'walk',7.9,.05);
    add('potter',x,43.04,1.5,'walk',9.4,.15);
  }
  for(const x of [469,485.5,495.5,505.5,515.5]){
    add('dock',x,9.21,0,'work',0,12.19);
    add('citizen',x,-1.37,1.5,'walk',11.32,0);
  }
  for(let i=0;i<6;i++){
    add('gatherer',-196.8+i*1.9,-1.2-i%2*1.25,1.55,'work',5.81,.42,i);
    actors[actors.length-1].job='porter';
    add('skipper',-182.87+i*1.83,1.22+i%2*.97,1.55,'work',4.33,.16,i);
    actors[actors.length-1].job='sailor';
  }
  return actors;
}

// Instanced body-part batches are allocated on first use and disposed after
// leaving their region. A handful of transforms per visible actor, no skeleton
// or independent mixer per bystander, and no global animation timer.
export function createPopulation({scene,height,solid=()=>false,quality='medium'}){
  const group=new T.Group();group.name='Жители • два побережья';scene.add(group);
  const actors=roster(),batches=new Map();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const people=residentMaterials(),fauna=wildlifeMaterial();
  const ao=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++){
    const r2=((i%32-15.5)/15.5)**2+(((i>>5)-15.5)/15.5)**2;
    ao[4*i]=ao[4*i+1]=ao[4*i+2]=255;ao[4*i+3]=255*Math.max(0,1-r2)**1.55;
  }
  const shade=new T.DataTexture(ao,32,32);
  shade.magFilter=shade.minFilter=T.LinearFilter;shade.needsUpdate=true;
  const shadowMat=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.47,depthWrite:false,color:0x251d16,polygonOffset:true,polygonOffsetFactor:-2});
  const root=new T.Object3D(),part=new T.Object3D(),out=new T.Matrix4(),white=new T.Color(0xffffff);
  let ttl=0,range=66,detail=19,density=1,now=0,portrait=5;
  function setQuality(q,people){
    quality=q;
    portrait=({low:2.55,medium:4.7,high:6.25,ultra:7.8})[q]??4.7;
    detail=({low:12,medium:17,high:23,ultra:30})[q]??17;
    range=({low:44,medium:65,high:83,ultra:104})[q]??65;
    density=Number.isFinite(people)?Math.min(1,Math.max(0,people)):q==='low'?.42:q==='medium'?.65:q==='high'?.85:1;
  }
  setQuality(quality);
  function put(id,matrix,tint=white,kind=plain){
    // One instance for the complete actor (including articulated arms and
    // fingers) or animal (including both wings). No per-limb draw calls.
    const key=kind===plain?id:id+':'+kind;
    let b=batches.get(key);
    if(!b){
      const shadow=id==='contact';
      const geo=shadow?new T.PlaneGeometry(.906,.866).rotateX(-PI/2):makeSculpt(id,kind);
      const material=shadow?shadowMat:kind===plain?mat:people[kind]??fauna;
      b=new T.InstancedMesh(geo,material,capacity);
      b.instanceMatrix.setUsage(T.DynamicDrawUsage);b.frustumCulled=false;
      b.name='Толпа · '+key;b.count=0;
      b.receiveShadow=!shadow;b.castShadow=false;group.add(b);batches.set(key,b);
    }
    const i=b.count++;
    b.setMatrixAt(i,matrix);b.setColorAt(i,tint);b.userData.used=ttl;
    return b;
  }
  function creature(id,near,stroke,flex,tint=white){
    const b=put(id,root.matrix,tint,near?'wildNear':'wild');
    b.geometry.attributes.npcPose.setXYZW(b.count-1,stroke,flex,0,0);
  }
  function transform(x,y,z,yaw,pitch,roll,s,w=1){
    root.position.set(x,y,z);root.rotation.set(pitch,yaw,roll,'YXZ');
    root.scale.set(s*w,s,s*w);root.updateMatrix();
  }
  function child(id,x,y,z,pitch,roll,tint=white,sy=1,sz=1){
    part.position.set(x,y,z);part.rotation.set(pitch,0,roll);
    part.scale.set(1,sy,sz);part.updateMatrix();
    put(id,out.multiplyMatrices(root.matrix,part.matrix),tint);
  }
  function advance(a,dt,x,z,dist){
    const near=dist<(a.wild?3.7:3.05);
    const alert=near&&a.wild;
    let desired=a.face,move=0;
    if(near&&!a.wild)desired=atan2(x-a.x,z-a.z);
    else if(!a.fixed){
      // Paid shifts are owned by the economy, so only ambient residents
      // switch to shorter market rounds, shelter or homeward paths.
      const off=a.activity==='home'||a.activity==='shelter';
      if(a.activity!==a.previous){
        if(!a.wild&&a.staff<0){a.wait=.25;a.walk=false;a.carry=null;a.away=false;a.turn=0;}
        a.previous=a.activity;
      }
      a.wait-=dt;
      if(alert){
        const flee=atan2(a.x-x,a.z-z);
        a.goalX=a.x+sin(flee)*3;a.goalZ=a.z+cos(flee)*3;a.wait=-1;a.walk=true;
      }else if(off||hypot(a.x-a.homeX,a.z-a.homeZ)>15){
        const cover=a.activity==='shelter'&&sin(a.seed)<0;
        a.goalX=a.homeX+(cover?a.dx:0);a.goalZ=a.homeZ+(cover?a.dz:0);
        a.away=false;a.carry=null;a.walk=hypot(a.x-a.goalX,a.z-a.goalZ)>.13;
      }else if(a.wait<=0&&!a.walk){
        a.away=!a.away;a.walk=true;
        if(a.staff<0&&!a.away&&a.activity!=='leisure'&&(a.mode==='work'||a.mode==='shop')){
          a.carry=(a.job==='porter'||a.role==='dock'||a.role==='skipper')?'freight':'basket';
        }else a.carry=null;
        const fraction=a.activity==='leisure'?.61:a.activity==='market'?.88:1;
        a.goalX=a.homeX+(a.away?a.dx*fraction:0);
        a.goalZ=a.homeZ+(a.away?a.dz*fraction:0);
      }
      if(a.walk){
        const qx=a.goalX-a.x,qz=a.goalZ-a.z,len=hypot(qx,qz);
        desired=atan2(qx,qz)+a.turn;
        const v=alert?2.16:a.activity==='shelter'?1.68:a.activity==='leisure'?.65:(a.wild?.74:.99+.21*sin(a.seed));
        const step=Math.min(len,dt*v),px=a.x+sin(desired)*step,pz=a.z+cos(desired)*step;
        if(len<.1){a.walk=false;a.carry=null;a.wait=(a.activity==='leisure'?7:a.mode==='shop'?5:2.6)+sin(a.phase)*1.08;a.turn=0;}
        else if(solid(px,pz,.213)||height(px,pz)<.17||abs(height(px,pz)-a.y)>.48){
          a.turn=a.turn?0:(a.seed%2<1?1.13:-1.13);
          if(!a.turn){a.walk=false;a.wait=1.27;}
        }else{
          a.x=px;a.z=pz;move=v;a.phase+=step*(a.ape?9.8:6.7);a.turn*=.87;
        }
      }else if(a.away&&a.mode==='shop')desired=atan2(a.dx,a.dz);
    }
    a.yaw+=atan2(sin(desired-a.yaw),cos(desired-a.yaw))*(1-Math.exp(-dt*7.9));
    a.motion=approach(a.motion,move,11.4,dt);
    a.y=height(a.x,a.z);
    return near&&!a.wild;
  }
  function show(a,dt,x,z,d,night){
    if(a.y===undefined){
      if(solid(a.x,a.z,.218)){
        // Keep authored anchor interaction radii; find the nearest free footing.
        for(let i=0;i<32;i++){
          const r=.45+.044*i,px=a.x+r*sin(i*2.4),pz=a.z+r*cos(i*2.4);
          if(!solid(px,pz,.218)&&height(px,pz)>.15){
            a.x=a.homeX=px;a.z=a.homeZ=pz;break;
          }
        }
      }
      a.y=height(a.x,a.z);
    }
    a.accounted+=dt;
    if(d>22&&a.accounted<.094&&a.seen){/* distant actor keeps its current pose */}
    else {a.near=advance(a,Math.min(.16,a.accounted),x,z,d);a.accounted=0;a.seen=true;}
    if(a.y<.03)return;
    const t=now+a.seed,w=a.motion,ape=a.ape,gait=sin(a.phase)*w;
    const working=a.mode==='work'&&!a.near&&w<.12&&!night&&(a.activity==='work'||a.staff>=0);
    const buying=(a.mode==='shop'||a.activity==='market')&&a.away&&!a.walk&&!night&&!a.near;
    const loaded=a.carry&&a.walk;
    if(a.near&&a.role!=='guard')a.met+=dt;else a.met=0;
    a.greeting=approach(a.greeting,!loaded&&a.met>0&&a.met<1.46?1:0,9.7,dt);
    a.load=approach(a.load??0,loaded?1:0,12,dt);
    a.work=approach(a.work??0,working&&!loaded?1:0,7.2,dt);
    a.buy=approach(a.buy??0,(buying||a.activity==='shelter')&&!loaded?1:0,8.6,dt);
    const bow=a.work*(.5+.5*sin(t*3.23));
    const bounce=(a.wild?.032:.019)*abs(gait),scale=a.scale;
    transform(a.x,a.y+.008,a.z,a.yaw,0,0,scale,a.width);
    // Hysteresis keeps a camera pan along a threshold from rebuilding a
    // portrait every other frame. The rig and its animation phase carry over.
    a.close=d<portrait+(a.close ? .52 : 0);
    a.detailed=d<detail+(a.detailed?1.6:0);
    if(!a.detailed&&!a.wild){
      child(ape?'distantApe':'distantRoman',0,bounce,0,.022*bow,gait*.032,a.farTint);return;
    }
    if(d<32) child('contact',0,.013,0,0,0,white,1,a.wild?.61:.75);
    if(a.wild){
      transform(a.x,a.y+.006+bounce,a.z,a.yaw,.035*sin(t*4),0,scale,a.width);
      creature(a.role,a.close,.52*Math.min(1,w)*sin(a.phase*1.82),.12*sin(t*5.25)+.032*sin(t*22),a.tint);
      return;
    }
    const shrug=.0045*sin(3*t),bend=.242*bow+.012*sin(t*2.55)+.028*w;
    if(loaded)child(a.carry,0,(ape?.624:1.074)+bounce+shrug,ape?.387:.469,0,0,a.tint);
    else if(a.activity==='shelter')child('rainCowl',0,ape?-.425:0,0,.025*sin(t*3),.045*cos(t*2),a.tint);
    const angle=atan2(x-a.x,z-a.z)-a.yaw;
    const glance=a.near?Math.max(-.43,Math.min(.43,atan2(sin(angle),cos(angle)))):.11*sin(t*1.08)+.053*sin(t*1.89);
    a.look=approach(a.look??0,glance,13,dt);
    // Leant heads, an unforced glance towards a visitor, brief distinct blinks.
    const nod=.031*sin(t*2)+.066*a.greeting*sin(t*5)+.072*bow+(a.near&&!ape ? .158 : 0);
    const blink=Math.max(0,1-abs((t%(3.5+.392*cos(a.seed)))-.102)/.097);
    transform(a.x,a.y+.006+bounce+shrug,a.z,a.yaw,0,.011*gait,scale,a.width);
    const b=put(a.costume,root.matrix,a.tint,a.close?'portrait':'street');
    const attr=b.geometry.attributes,i=b.count-1;
    attr.npcPose.setXYZW(i,gait,cos(a.phase)*w,bend,a.greeting);
    attr.npcLife.setXYZW(i,t,a.load,a.buy,a.work);
    attr.npcFace.setXYZW(i,a.look,nod,blink,Math.sign(a.variation)*(abs(a.variation)+.5+.49*sin(a.seed*1.83)));
  }
  // Winged wildlife use figure-eight paths tied to a habitat, not the camera.
  const habitats=[
    [-418,28,'butterfly'],[-399,29,'butterfly'],[-339,64,'butterfly'],[-450,-91,'butterfly'],
    [-409,40,'parrot'],[-385,23,'parrot'],[-488,-74,'parrot'],[-443,-105,'parrot'],[-339,66,'parrot'],
    [-270,5,'parrot'],[-188,0,'gull'],[-156,-8,'fish'],[-119,5,'fish'],[-97,-10,'gull'],
    [-44,-80,'gull'],[-58,-4,'fish'],[-7,6,'gull'],[16,-8,'fish'],[3,65,'parrot'],
    [70,-111,'gull'],[87,1,'fish'],[127,11,'fish'],[154,-13,'gull'],[178,16,'gull'],
    [232,-13,'gull'],[282,1,'gull'],[334,-52,'gull'],[395,10,'gull']
  ];
  function wildlife(x,z,clock,weather){
    const sheltered=clock<.22||clock>.83||weather==='storm'||weather==='thunder';
    for(let i=0;i<habitats.length;i++){
      const [cx,cz,id]=habitats[i];
      if(abs(x-cx)>range+17||abs(z-cz)>range+17||density===0)continue;
      if(id==='fish'){
        for(let j=0;j<3;j++){
          const t=now*.18+i*4.11-j*.093,arc=t-Math.floor(t);
          if(arc>.22)continue;
          const p=arc/.22,dir=i*1.71;
          const px=cx+sin(dir)*(p-.5)*3.76+j*.5,pz=cz+cos(dir)*(p-.5)*3.76+j*.52;
          if(height(px,pz)>0)continue;
          transform(px,-.23+1.16*sin(p*PI),pz,dir,-.98*cos(PI*p),0,1.14);
          creature(id,hypot(x-px,z-pz)<detail,.52*sin(now*14+2.6*j),0);
        }
        continue;
      }
      const butterfly=id==='butterfly';
      if(sheltered&&(butterfly||id==='parrot'))continue;
      const n=Math.max(1,Math.round((butterfly?6:4)*density));
      for(let j=0;j<n;j++){
        const phase=now*(butterfly?.74:.33)+i*1.3+.64*j;
        const r=(butterfly?2.16:11.2)+j*(butterfly?.41:1.55);
        const px=cx+r*sin(phase),pz=cz+.64*r*sin(phase*2);
        const near=butterfly?Math.max(0,1-hypot(px-x,pz-z)/3):0;
        const y=Math.max(0,height(px,pz))+(butterfly?.87+near*1.12+.28*cos(phase*3.1):8+i%4+1.63*sin(phase*1.5)+j*.66);
        const yaw=atan2(cos(phase),1.28*cos(2*phase));
        transform(px,y,pz,yaw,0,.24*sin(phase),butterfly?.83:id==='gull'?1:.86);
        const rhythm=now*(butterfly?24:id==='gull'?5.4:10.1)+j*2.41+i*1.32;
        const stroke=butterfly?.77+.678*sin(rhythm):.16+.61*sin(rhythm)*(.5+.5*cos(phase*2.7));
        const flex=butterfly?.095*cos(rhythm):.136*cos(rhythm);
        creature(id,hypot(x-px,z-pz)<(butterfly?portrait+1:detail),stroke,flex);
      }
    }
  }
  function update(dt,{x,z,clock=.38,time,weather,economy,livingFauna=false}){
    now=Number.isFinite(time)?time:now+dt;
    ttl+=dt;
    const night=clock>.81||clock<.243;
    for(const b of batches.values())b.count=0;
    for(const a of actors){
      if(a.staff>=0){
        const w=economy?.workers?.[a.staff];
        if(!w||(w.role??'farmer')!==(a.job??'farmer'))continue;
        // A paid shift is a persistent event from the economy. Don't pretend
        // a newly hired worker has harvested unplanted or unpaid produce.
        if(a.paid!==undefined&&w.paid>a.paid){
          a.carry=a.job?'freight':'basket';
          a.away=false;a.wait=0;a.turn=0;a.walk=true;
          a.goalX=a.homeX+(a.job?5.7:0);a.goalZ=a.homeZ;
        }
        a.paid=w.paid??0;
      }
      if(!a.fixed&&a.staff<0&&a.seed%1>density)continue;
      const dx=a.x-x,dz=a.z-z;
      if(abs(dx)>range||abs(dz)>range)continue;
      const d=hypot(dx,dz);
      if(d>range)continue;
      // Quiet neighbourhoods at night, but all ports and quest vendors still
      // have a permanent shift. Named residents are drawn by living-town.js.
      a.activity=a.wild?'wild':a.staff>=0?'work':residentActivity(a.role,clock+.012*sin(a.seed),weather);
      if(!a.fixed&&a.activity==='home'&&(clock>.88||clock<.22)&&a.seed%1>.23){
        a.x=a.homeX;a.z=a.homeZ;a.walk=false;a.carry=null;a.y=undefined;continue;
      }
      show(a,dt,x,z,d,night);
    }
    if(!livingFauna)wildlife(x,z,clock,weather);
    for(const [id,b] of batches){
      b.visible=b.count>0;
      if(!b.visible){
        if(ttl-b.userData.used>12){group.remove(b);b.geometry.dispose();b.dispose();batches.delete(id);}
        continue;
      }
      upload(b.instanceMatrix,b.count);upload(b.instanceColor,b.count);
      for(const name of poseNames){
        const attr=b.geometry.attributes[name];
        if(attr)upload(attr,b.count);
      }
    }
  }
  function upload(attr,count){
    attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);
    attr.needsUpdate=true;
  }
  function dispose(){
    group.removeFromParent();
    for(const b of batches.values()){b.geometry.dispose();b.dispose();}
    batches.clear();group.clear();mat.dispose();shadowMat.dispose();shade.dispose();people.dispose();fauna.dispose();
  }
  return {update,setQuality,dispose,group};
}
