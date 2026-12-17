import {BoxGeometry,Euler,Float32BufferAttribute,Group,MathUtils,Mesh,MeshStandardMaterial,
 OctahedronGeometry,Quaternion,TorusGeometry,Vector3} from 'three';
import {dancePose,DUO_TEMPOS} from './duo-dances.js';
import {setGrip} from './duo-grip.js';

const {sin,cos,PI}=Math,{smoothstep,clamp}=MathUtils;
const v=new Vector3(),u=new Vector3(),pole=new Vector3(),bend=new Vector3(),reach=new Vector3();
const euler=new Euler(),q=new Quaternion(),qArm=new Quaternion(),qWrist=new Quaternion();
const cardinals=['L','R'];

// Props are made on demand, follow the real character rig, never touch the
// inventory and are freed with the avatar. Only the giver renders a moving box.
function makeProp(kind){
 const root=new Group();root.name='Duo • '+kind;
 const material=new Map();
 function add(geometry,color,x,y,z,parent=root){
  let mat=material.get(color);
  if(!mat){
   mat=new MeshStandardMaterial({color,roughness:color===0xf6c759?.21:.58,metalness:color===0xf6c759?.46:.02});
   material.set(color,mat);
  }
  const m=new Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m;
 }
 const box=(x,y,z,w,h,d,c,p)=>add(new BoxGeometry(w,h,d),c,x,y,z,p);
 const hoop=(r,t,c,x,y,z)=>add(new TorusGeometry(r,t,6,20),c,x,y,z);
 if(kind==='proposal'){
  box(0,0,0,.236,.075,.19,0x762944);
  box(0,.041,0,.213,.015,.17,0xffefd6);
  box(0,.007,.097,.038,.028,.009,0xf6c759);
  const pivot=new Group();root.add(pivot);pivot.position.set(0,.044,-.093);root.userData.hinge=pivot;
  box(0,.021,.093,.237,.044,.19,0xac4051,pivot);
  box(0,-.003,.094,.2,.009,.16,0xffecd4,pivot);
  const ring=hoop(.046,.008,0xf6c759,0,.092,.008);
  const gem=add(new OctahedronGeometry(.021),0x92eef1,0,.145,.008);
  root.userData.jewel=[ring,gem];
 }else if(kind==='gift'){
  box(0,0,0,.31,.248,.29,0x36786b);
  box(0,.113,0,.33,.06,.308,0x52a391);
  box(0,.005,0,.042,.272,.314,0xffdf8b);
  box(0,.005,0,.336,.272,.038,0xffdf8b);
  for(const s of [-1,1]){
   const h=hoop(.052,.012,0xf6c759,.048*s,.177,0);
   h.scale.set(1,.50,1);h.rotation.z=s*.48;
  }
  add(new OctahedronGeometry(.027),0xf6c759,0,.155,0);
 }else{
  const band=hoop(.038,.009,0xf6c759,0,0,0);band.rotation.x=PI*.5;
  add(new OctahedronGeometry(.015),0xc9f5ff,0,0,.04);
 }
 return root;
}

function installExpression(model){
 const smile=model.getObjectByName('Face_•_mulberry_smile'),lid=model.getObjectByName('MarinusLids');
 const mask=new Map();let changed=null,winked=null,original=0,mouth=null;
 function reset(){
  if(changed){changed.morphTargetInfluences[0]=original;changed=null;}
  if(winked){if(lid.geometry===mask.get(winked))lid.geometry=winked;winked=null;}
  if(mouth)smile.morphTargetInfluences.fill(0);
 }
 function pose(blink,wink,joy,surprise){
  // The GLB contains the original blink. A handed copy preserves the blink
  // animation's single-channel mixer binding and the avatar's chosen palette.
  if(lid?.morphTargetInfluences&&blink>0){
   if(wink){
    const geometry=lid.geometry;let half=mask.get(geometry);
    if(!half){
     half=geometry.clone();const p=half.attributes.position;
     for(const list of Object.values(half.morphAttributes)){
      for(let i=0;i<p.count;i++)if(p.getX(i)>.014)list[0].setXYZ(i,0,0,0);
     }
     mask.set(geometry,half);
    }
    winked=geometry;lid.geometry=half;
   }
   original=lid.morphTargetInfluences[0];changed=lid;
   lid.morphTargetInfluences[0]=Math.max(original,blink);
  }
  if(!smile||(!joy&&!surprise))return;
  // Deform just the existing sculpted 473-vertex smile, not the whole face.
  if(!mouth){
   mouth=smile.geometry.clone();mouth.morphTargetsRelative=true;
   const p=mouth.attributes.position,a=[],b=[];
   for(let i=0;i<p.count;i++){
    const dx=p.getX(i)-.015,f=dx/.091;
    a.push(dx*.113,.015*f*f-.004,.001);
    b.push(-.51*dx,(p.getY(i)-1.561)*.38-.004,.005);
   }
   mouth.morphAttributes.position=[new Float32BufferAttribute(a,3),new Float32BufferAttribute(b,3)];
   smile.geometry=mouth;smile.updateMorphTargets();
  }
  smile.morphTargetInfluences[0]=joy;smile.morphTargetInfluences[1]=surprise;
 }
 return {pose,reset,dispose(){mouth?.dispose();mask.forEach(g=>g.dispose());}};
}

export function createDuoRig(model,group,basket){
 const bones={},dirty=[],objects=new Map(),expression=installExpression(model);
 model.traverse(b=>{if(b.isBone)bones[b.name]={b,rest:b.quaternion.clone(),base:new Quaternion(),changed:false};});
 let visible=null,posed=false,weight=0;
 function prop(kind,parent=group){
  let obj=objects.get(kind);
  if(!obj){obj=makeProp(kind);parent.add(obj);objects.set(kind,obj);}
  obj.visible=true;visible=obj;return obj;
 }
 function reset(){
  if(!posed)return;
  for(const item of dirty){item.b.quaternion.copy(item.base);item.changed=false;}
  dirty.length=0;expression.reset();
  if(visible){visible.visible=false;visible=null;}
  posed=false;
 }
 function express(blink,joy,surprise){
  if(!(blink>0||joy>0||surprise>0))return;
  posed=true;expression.pose(blink,false,joy,surprise);
 }
 function rotate(item,target){
  if(!item.changed){item.base.copy(item.b.quaternion);dirty.push(item);item.changed=true;}
  item.b.quaternion.copy(item.base).slerp(target,weight);
 }
 function set(name,x=0,y=0,z=0){
  const item=bones[name];if(!item)return;
  q.setFromEuler(euler.set(x,y,z,'XYZ')).premultiply(item.rest);rotate(item,q);
 }
 // Closed-form two-link IK, in the local chest frame. The hand extends the
 // lower link by the measured distance from the rig's wrist to the soft palm.
 // A downward/outward elbow pole keeps forearms from crossing the torso.
 function hand(side,x,y,z,out=.84,down=-.63,back=-.18){
  const arm=bones['Arm_'+side],elbow=bones['Elbow_'+side],wrist=bones['Hand_'+side];
  if(!arm||!elbow||!wrist)return;
  const s=side==='L'?-1:1;
  const parent=arm.b.parent;
  v.set(x,y,z);group.localToWorld(v);parent.worldToLocal(v);v.sub(arm.b.position);
  const l1=elbow.b.position.length(),l2=wrist.b.position.length()+.129;
  const d=clamp(v.length(),Math.abs(l1-l2)+.002,l1+l2-.001);
  v.normalize();
  pole.set(s*out,down,back);pole.addScaledVector(v,-pole.dot(v));
  if(pole.lengthSq()<.00001)pole.set(0,-1,.1).cross(v);
  pole.normalize();
  const along=(l1*l1-l2*l2+d*d)/(2*d);
  bend.copy(v).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along)));
  reach.copy(v).multiplyScalar(d).sub(bend).normalize();
  qArm.setFromUnitVectors(u.copy(elbow.b.position).normalize(),bend.normalize());
  rotate(arm,qArm);
  qArm.invert();reach.applyQuaternion(qArm);
  qWrist.setFromUnitVectors(u.copy(wrist.b.position).normalize(),reach);
  rotate(elbow,qWrist);set('Hand_'+side,-.08,s*.05,0);
 }
 function seat(kind,t,s,breathe){
  const lean=kind==='lean',picnic=kind==='picnic'||kind==='sunset';
  set('Spine',picnic?-.07:.05+breathe,0,lean?(s<0?.17:-.04):.015*s);
  set('Head',kind==='sunset'?-.10:.11,kind==='sunset'?0:.20*s,lean?(s<0?.38:-.13):.06*s);
  // Left and right bind shins differ by 58 mm in depth. The stretched
  // leg and raised knee have separate heel contacts on a picnic blanket.
  set('Thigh_L',picnic?-1.46:-1.065,picnic?-.08:0,picnic?-.11:-.08);
  set('Thigh_R',picnic?-1.95:-1.285,picnic?.08:0,picnic?.11:.08);
  set('Knee_L',picnic?.125:1.24);set('Knee_R',picnic?.77:1.37);
  set('Foot_L',picnic?-.205:-.16);set('Foot_R',picnic?-.21:-.09);
  const bite=kind==='eat'?.5-.5*cos(t*3.1):0;
  set('Arm_L',-.37,.03,-.21);set('Arm_R',-.34-.52*bite,-.03,.22-.17*bite);
  set('Elbow_L',-.48,0,.07);set('Elbow_R',-.51-1.42*bite,-.31*bite,-.06-.18*bite);
  if(kind==='eat')set('Hand_R',-.17*bite,-.26*bite,-.2*bite);
  if(kind!=='eat'){
   hand('L',-.262,picnic?.845:.80,.24,.63,-.43,-.54);
   if(lean&&s>0)hand('R',.70,1.025,-.18,.53,.27,-.8);
   else hand('R',.257,picnic?.924:.808,picnic?.174:.235,.64,-.42,-.49);
  }
  if(picnic){
   set('Tail0',-.005,s>0?.314:-.075,s>0?-.036:.007);
   set('Tail1',s>0?-.42:-.345,s>0?.587:.379,s>0?.12:-.024);
   set('Tail2',s>0?-.704:-.269,s>0?.352:.236,s>0?.497:-.056);
   set('Tail3',s>0?-.24:.17,s>0?-.26:-.02,s>0?.195:.039);
  }else set('Tail0',-.19,.6*s);
 }
 function dance(kind,t,first,s,d){
  d??=dancePose(kind,t,first);
  const {tilt,twist,stride,kick,arm,radius,raise,beat,look}=d;
  const rock=sin(beat*PI);
  set('Spine',.018,twist,tilt);set('Chest',0,-twist*.45,-tilt*.23);
  set('Head',-.055,look-twist*.22,-tilt*.45+.035*s);
  const left=d.kickLeft?kick:0,right=d.kickLeft?0:kick;
  const bend=kind==='samba'?.115*(1-Math.abs(rock)):kind==='tango'?.067:0;
  set('Thigh_L',stride-left-bend,0,-.045-.043*rock);
  set('Thigh_R',-stride-right-bend,0,.045-.043*rock);
  set('Knee_L',Math.max(0,-stride)*.66+left*.5+bend*1.86);
  set('Knee_R',Math.max(0,stride)*.66+right*.5+bend*1.86);
  set('Foot_L',-.33*stride+left*.17-bend);set('Foot_R',.33*stride+right*.17-bend);
  set('Tail0',-.12,.17*rock+.15*s);
  for(const side of cardinals){
   const f=side==='L'?-1:1;
   if(arm==='free'){
    hand(side,f*(.63+.095*rock),1.16+raise*f+.22*sin(beat*PI+f),.14+.24*rock*f);
   }else if(arm==='turn'){
    // The joined hand rises continuously before the turn. Changing
    // IK poles as soon as the music crossed a threshold used to teleport
    // a wrist by 30 cm in one frame.
    const arc=raise/.39;
    if(f===s)hand(side,f*(.31-.069*arc),1.17+.45*arc,
     (radius-.019)*(1-arc)+.22*arc,.95-.15*arc,-.57+.65*arc,-.2-.44*arc);
    else hand(side,f*.65,.82+.16*rock,.04);
   }else if((arm==='single'&&f!==s)||arm==='swing'&&f!==s){
    hand(side,f*.65,.82+.16*rock,.04);
   }else{
    // At opposite headings the right palm meets the left palm exactly at
    // the pair's mid-plane. They stay there during the common rotation.
    const high=arm==='frame'?f===s:true;
    hand(side,f*(arm==='frame'?.405:.31),high?1.17+raise:.88+raise,radius-.019,.95,-.57,-.2);
   }
  }
 }
 function poseDuo(kind,w,t,first,choreo=null,remain=10){
  if(!w)return;
  if(posed)reset();
  posed=true;weight=clamp(w,0,1);
  const s=first?1:-1,breathe=sin(t*3.25)*.017,beat=sin(t*5.2);
  if(kind==='casting'){
   // Preserve the fishing rod's authored shoulder flick and grip.
   set('Spine',.085-t*.12,0,-.045);set('Head',.09-t*.045,-.065,.044);
   set('Arm_R',-.94-t,.05,-.10);set('Elbow_R',-.54-.14*t,-.18,-.11);
   set('Hand_R',-.13+.08*t,.1,-.09);set('Arm_L',-.08-.36*t,-.04,.22);set('Elbow_L',-.24,-.1,.14);
   if(basket&&w>.2)basket.visible=false;
   setGrip(group,.09*w,.84*w);
   express(0,w*(choreo?.caught ? .91 : .12),w*(choreo?.strike ? .42 : 0));
   return;
  }
  if(basket&&w>.10)basket.visible=false;
  // Eliminate the carry overlay when a basket is tucked away, without
  // replacing walk/run/climb clips underneath the upper-body layer.
  for(const side of cardinals){set('Arm_'+side);set('Elbow_'+side);set('Hand_'+side);}
  const close=kind==='carry'||kind==='piggyback'||kind==='rings'||kind==='gift'||kind==='proposal';
  setGrip(group,w*(close?.4:.09));
  let blink=0,wink=false,joy=.45,surprise=0;
  const meet=smoothstep(t,.32,.94)*smoothstep(remain,.22,.71);
  set('Spine',breathe);set('Head',-.03,.025*sin(t*1.6),.028*s);
  set('Eye_L',.02,.08*s);set('Eye_R',.02,.08*s);set('Tail0',-.05,.14*s+.08*sin(t*2.7));
  if(Object.hasOwn(DUO_TEMPOS,kind)){
   dance(kind,t,first,s,choreo);joy=.74;
  }else if(kind==='hug'){
   set('Spine',.028+breathe,.09,.19);
   set('Head',.088,-.13,.185);blink=.62*meet;joy=.9;
   // Offset faces past each other; one arm lies over the partner's
   // shoulder, the lower one wraps across the near side.
   hand('R',.56,first?1.09:.87,.50,1,first?.33:-.47,.37);
   hand('L',.002,first?.85:1.06,.536,.35,first?-.58:.37,.71);
  }else if(kind==='backhug'){
   set('Head',.05,first?.25:-.31,first?.22:-.2);set('Spine',.02+breathe,0,first?.18:-.14);
   if(first){hand('R',.58,.89,.53);hand('L',.055,.94,.526);}
   else{hand('R',.24,.90,.25);hand('L',-.205,.90,.26);set('Tail0',-.04,-1.23);}
  }else if(kind==='kiss'||kind==='cheek'||kind==='forehead'){
   const cheek=kind==='cheek',brow=kind==='forehead';
   blink=meet*(first||!cheek?1:.21);joy=.42;
   set('Spine',.015+breathe*.36,0,0);
   set('Head',brow?(first?.07:.25):-.042,cheek?(first?.11:.53):.044,cheek?.12:.15);
   hand('R',.375,.84,.38);hand('L',-.33,.89,.38);
   if(brow&&!first){set('Thigh_L',-.54);set('Thigh_R',-.48);set('Knee_L',1.05);set('Knee_R',1.03);set('Foot_L',-.5);set('Foot_R',-.55);}
  }else if(kind==='pat'||kind==='stroke'){
   if(first){
    const head=kind==='stroke';
    set('Spine',.07,.1,-.15);set('Head',.045,.22,.11);
    hand('R',head?.603:.483,(head?1.602:1.149)+.054*beat,head?.445:.3,.8,.42,-.50);
   }else{set('Head',kind==='stroke'?.19:.064,-.22,.14);set('Spine',.042+breathe,0,.095);blink=kind==='stroke'?.77*meet:0;joy=.91;}
  }else if(kind==='hands'){
   setGrip(group,w*(first?.08:.48),w*(first?.48:.08));
   const free=first?'L':'R';
   const swing=clamp(bones['Thigh_'+free]?.b.rotation.x??0,-.70,.70);
   set('Arm_'+free,-.074-.48*swing,.032*s,-.073*s);
   set('Elbow_'+free,-.14-.13*Math.abs(swing),-.024*s,.018*s);
   hand(first?'R':'L',s*.471,.676+.022*sin(t*3.7),.122,-.50,-.15,-.65);
   set('Head',.025,.18*s+.04*sin(t*2.5),-.052*s);
  }else if(kind==='piggyback'){
   if(first){
    set('Spine',.198+breathe);set('Head',-.13,0,.045);
    hand('L',-.38,.77,-.32);hand('R',.39,.77,-.32);
    set('Tail0',-.1,1.25);
   }else{
    set('Spine',-.15+breathe);set('Head',-.11,.28,.19);
    hand('R',.33,.75,.47);hand('L',-.32,.72,.48);
    set('Thigh_L',-1.24,-.27,-.48);set('Thigh_R',-1.24,.27,.48);
    set('Knee_L',1.65);set('Knee_R',1.65);
   }
  }else if(kind==='carry'){
   if(first){
    set('Spine',-.087+breathe);set('Head',.105,-.25,-.11);
    hand('L',-.23,.88,.48);hand('R',.285,.84,.48);
   }else{
    set('Spine',-.08);set('Head',.14,.44,-.15);
    hand('L',-.31,.86,.44);hand('R',.34,.86,.19);
    set('Thigh_L',-.88);set('Thigh_R',-.93);set('Knee_L',1.01);set('Knee_R',1.21);
    set('Tail0',.18,-.56);
   }
  }else if(kind==='wave'||kind==='highfive'||kind==='photo'){
   const hi=kind==='highfive',pic=kind==='photo',side=first?'L':'R';
   set('Spine',.025,0,-.083*s);set('Head',-.074,pic?-.135*s:.044*s,-.106*s);
   if(hi){
    const tap=smoothstep(t,.38,.84)*(1-smoothstep(t,1.1,1.66));
    hand(side,s*-.431,1.39-.03*tap,.18+.242*tap,.79,.05,-.8);
   }else{
    hand(side,-s*(.55+(pic?.095:.15)*beat),1.44+.052*cos(t*4.5),.17,.77,-.10,-.44);
    set('Hand_'+side,.13,0,.34*beat);
    if(pic)hand(first?'R':'L',.685*s,1.02,-.16,.83,.31,-.27);
    wink=(t%3.1)>.91&&(t%3.1)<1.33;blink=wink?sin((t%3.1-.91)*PI/.42):0;
   }
   joy=1;
  }else if(kind==='sit'||kind==='lean'||kind==='picnic'||kind==='sunset'||kind==='eat'){
   seat(kind,t,s,breathe);if(kind==='lean'&&!first)blink=.75*meet;
  }else if(kind==='sleep'||kind==='hammock'){
   blink=kind==='sleep'?meet:.7*meet;
   set('Spine',.032+breathe,0,.020*s);set('Head',.021,.16*s,.06*s);
   const bed=kind==='sleep';
   hand(first?'R':'L',(bed?.303:.322)*s,bed?.76:.77,bed?.21:.175,.44,-.56,.36);
   hand(first?'L':'R',-.158*s,.824,.24,.64,-.52,.38);
   set('Hand_'+(first?'L':'R'),.15,-s*.16);
   set('Thigh_L',-.12,0,-.05);set('Thigh_R',-.10,0,.06);set('Knee_L',.22);set('Knee_R',.20);
   // Turn the tail out from the hip, alongside the leg, then lift the
   // curled tip. The asymmetric bind curl needs two different solutions.
   if(first){
    if(bed)set('Tail0',-1.138,1.166,.56);else set('Tail0',-1.6,1.269,1.016);
    set('Tail1',-.815,bed?.256:.217,-.56);
    set('Tail2',bed?-.931:-.862,.829,bed?-.059:-.149);
    set('Tail3',-.5,1.26,-.9);
   }else{
    if(bed)set('Tail0',-.976,-.986,-.48);else set('Tail0',-1.252,-1.135,-.757);
    set('Tail1',bed?-1.246:-1.3,bed?.884:.912,bed?.15:.228);
    set('Tail2',-.435,bed?.571:.612,-.516);
    set('Tail3',.655,.745,-1.385);
   }
  }else if(kind==='proposal'){
   const kneel=smoothstep(t,.33,1.14)*smoothstep(remain,.13,.8);
   if(first){
    set('Spine',-.065*kneel);set('Head',-.24*kneel);
    set('Thigh_L',-1.39*kneel);set('Knee_L',1.59*kneel);set('Foot_L',-.22*kneel);
    set('Thigh_R',.11*kneel);set('Knee_R',1.61*kneel);set('Foot_R',-1.42*kneel);
    const reveal=smoothstep(t,.75,1.64)*smoothstep(remain,.17,.97);
    const y=.81+.217*reveal,z=.34+.16*reveal;
    hand('L',-.11,y-.055,z);hand('R',.12,y-.055,z);
    const box=prop('proposal');box.scale.setScalar(w);box.position.set(0,y,z);
    const open=smoothstep(t,1.27,2.1)*smoothstep(remain,.63,1.30);
    box.userData.hinge.rotation.x=-1.85*open;
    for(const obj of box.userData.jewel)obj.scale.setScalar(open);
   }else{
    surprise=smoothstep(t,.89,1.82)*(1-smoothstep(t,2.5,3.8));joy=.99*(1-surprise);
    set('Head',.23+.065*surprise,0,-.14);
    hand('L',-.135,.98+.27*surprise,.339);hand('R',.13,.98+.29*surprise,.345);
   }
  }else if(kind==='gift'){
   const pass=smoothstep(t,.63,2.84);
   const p=first?pass:1-pass;
   const z=.36+.36*p,y=.943+.114*sin(pass*PI);
   const hold=Math.min(z,.548);
   hand('L',-.17,y-.054,hold);hand('R',.17,y-.054,hold);
   if(first){const gift=prop('gift');gift.scale.setScalar(w);gift.position.set(0,y,z);gift.rotation.y=.12*sin(pass*PI);}
   set('Head',.17,0,.045*s);joy=first?.66:.97;
  }else if(kind==='rings'){
   set('Head',.14,0,.06*s);set('Spine',.072+breathe);
   const joined=smoothstep(t,.35,1.66);
   hand('L',-.208,1.03,.335+.138*joined);
   hand('R',.208,1.055,.33+.143*joined);
   if(bones.Hand_L){
    const ring=prop('rings',bones.Hand_L.b);ring.scale.setScalar(w*joined);
    ring.position.set(-.037,-.096,.034);ring.rotation.z=-.42;
   }
  }
  expression.pose(blink*w,wink,joy*w,surprise*w);
 }
 function dispose(){
  reset();expression.dispose();
  for(const obj of objects.values()){
   const materials=new Set();obj.traverse(child=>{child.geometry?.dispose();if(child.material)materials.add(child.material);});
   materials.forEach(material=>material.dispose());obj.removeFromParent();
  }
  objects.clear();
 }
 return {reset,express,poseDuo,dispose};
}
