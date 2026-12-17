// Compact scenery for Together Forever. Architecture uses the same coloured
// geometry batches as the islands. No per-flower meshes or per-scene lights.
import * as T from 'three';
import {Model,prng} from './marine/kit.js';
import {BOND_SHOPS,WEDDING_STYLES,BLOOMS,GIFT_CATALOG,DATES,flowerBed} from './together-bond.js';
import {romanRoomAt} from './roman-venues.js';
const {cos,sin,PI}=Math,tau=2*PI;
const amber=0xffc96b,bronze=0xad6d32,leaf=0x50825d,cream=0xffefc6,walnut=0x73452c,ink=0x173b38,blush=0xf49c9a;
const dist=(a,b)=>Math.hypot(a?.x-b?.x,a?.z-b?.z);
const sides=[-1,1];
const styleOf=p=>WEDDING_STYLES[p.style]??WEDDING_STYLES.simple;
function mesh(model,label,lit=false){
 const a=model.mesh(label,lit?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):undefined);
 a.castShadow=false;return a;
}
function remove(obj){
 if(!obj)return;obj.removeFromParent();
 obj.traverse(q=>{q.geometry?.dispose();q.material?.dispose();});
}
function bulb(m,x,y,z,r,c,h=r){
 m.rod([x,y-h,z],[x,y,z],r*.36,c,r,7,false);
 m.rod([x,y,z],[x,y+h,z],r,c,r*.27,7,false);
}
function spray(m,x,y,z,r,c){
 for(let i=0;i<5;i++){
  const a=i*tau/5,x1=x+cos(a)*r,y1=y+sin(a)*r;
  m.tri([x,y,z],[x1-sin(a)*r*.53,y1+cos(a)*r*.53,z+.02],[x1+sin(a)*r*.53,y1-cos(a)*r*.53,z+.02],c);
 }
 m.rod([x,y,z-.01],[x,y,z+.035],r*.34,amber,r*.28,5);
}
function bouquet(m,x,y,z,flowers,r=.34){
 for(let i=0;i<flowers.length;i++){
  const t=(i-(flowers.length-1)/2)/Math.max(1,flowers.length-1);
  const a=x+t*r,b=y+r*(1.17-.67*t*t),c=z+(i%2)*.07;
  m.rod([x,y,z],[a,b,c],.012,leaf,.008,4);
  m.tri([x,y+r*.24,z],[a-(i%2?1:-1)*r*.31,y+r*.66,c],[a,y+r*.61,c],leaf);
  spray(m,a,b,c,r*.22,flowers[i]);
 }
}
function jewel(m,x,y,z,r,c){
 let p=[x,y+r,z];
 for(let i=1;i<=16;i++){
  const q=[x+sin(i*PI/8)*r,y+cos(i*PI/8)*r,z];
  m.rod(p,q,r*.094,amber,r*.094,5,false);p=q;
 }
 bulb(m,x,y+r,z,r*.31,c);
}
function shop(p){
 const m=new Model(1450),gem=p.kind==='jewels',main=gem?0x345f6a:0xb84f55;
 // Counter sits behind the reachable interaction point, facing the path.
 m.box(0,.45,0,1.96,.79,.78,walnut);
 for(let i=0;i<9;i++)m.box((i-4)*.207,.44,.397,.2,.7,.035,i%2?0xa36944:0x98603f);
 m.box(0,.875,0,2.1,.09,.9,cream);m.box(0,.785,.42,2.05,.072,.062,amber);
 for(const side of sides){
  m.rod([side*.94,-.12,-.2],[side*.94,2.34,-.2],.067,walnut);
  m.rod([side*.94,.91,-.2],[side*.94,1.1,-.2],.081,bronze);
  m.rod([side*.94,1.98,-.2],[side*.94,2.18,-.2],.088,bronze);
  bulb(m,side*.94,2.36,-.2,.085,amber);
 }
 for(let i=0;i<9;i++){
  const x=(i-4)*.263,c=i%2?cream:main;
  m.quad([x-.132,2.35,-.65],[x+.132,2.35,-.65],[x+.132,2.076,.64],[x-.132,2.076,.64],c);
  m.quad([x-.132,2.075,.64],[x+.132,2.075,.64],[x+.132,1.925,.64],[x-.132,1.925,.64],c);
  m.tri([x-.132,1.925,.64],[x+.132,1.925,.64],[x,1.839,.645],c);
 }
 m.box(0,2.3,.46,.91,.57,.084,bronze);m.box(0,2.3,.51,.854,.524,.033,ink);
 if(gem)jewel(m,0,2.283,.55,.176,0x68dfe2);else spray(m,0,2.31,.55,.21,blush);
 for(let i=0;i<3;i++){
  const x=(i-1)*.605,h=i===1?.26:.15;
  if(gem){
   m.box(x,.95+h*.5,0,.49,h,.4,main);m.box(x,.95+h,0,.5,.04,.41,amber);
   jewel(m,x,1.065+h,0,.111,[blush,0x82e0d7,cream][i]);
  }else{
   m.rod([x,.92,0],[x,1.145,0],.115,i%2?0x76a59a:0xc7714c,.18,7);
   bouquet(m,x,1.105,0,[0xf1a9a9,0xf9d978,cream,blush,0xcc6685].slice(i).concat([0xffceac]),.435);
  }
 }
 return mesh(m,p.name);
}
function officiant(){
 const m=new Model(),skin=0xc28b64;
 m.rod([0,.045,0],[0,.98,0],.345,0xfff0ce,.222,10);
 m.rod([0,.09,0],[0,.16,0],.346,0x943655,.34,10);
 m.rod([0,.51,0],[0,.575,0],.298,bronze,.279,10);
 m.rod([-.21,.95,.1],[.21,.56,.25],.065,0x943655,.055,6);
 bulb(m,0,1.185,0,.217,skin,.257);bulb(m,0,1.311,-.03,.236,0x533527,.166);
 for(const t of sides){
  bulb(m,t*.083,1.2,.186,.025,ink);
  m.rod([t*.215,.905,0],[t*.31,.77,.21],.12,cream,.08);
  m.rod([t*.31,.77,.21],[t*.17,.82,.345],.066,skin);
  m.box(t*.102,.849,.358,.206,.067,.25,0x59402d,t*.09);
  m.box(t*.102,.89,.358,.195,.024,.232,cream,t*.09);
  for(let i=0;i<3;i++)m.box(t*(.215-i*.061),1.318+.032*i,.08+i*.067,.08,.046,.09,amber,t*.5);
 }
 return mesh(m,'Ведущий церемонии · Луций');
}
function table(m,g,x,z,p,consumed){
 m.rod([x,0,z],[x,.75,z],.085,walnut);m.rod([x,.659,z],[x,.766,z],.59,cream,.55,14);
 if(!consumed){
  if(p.dish==='fruit')for(let j=0;j<7;j++)bulb(m,x+.19*cos(j*tau/7),.831,z+.19*sin(j*tau/7),.076,j%2?0xe17744:leaf);
  else{
   m.rod([x,.77,z],[x,.875,z],.285,p.dish==='pie'?0xbb6f3a:blush,.285,14);
   m.rod([x,.875,z],[x,.895,z],.287,cream,.267,14);
   if(p.dish!=='pie')m.rod([x,.895,z],[x,1.03,z],.17,0xe89c7e,.17,12);
   for(let j=0;j<7;j++)bulb(m,x+.224*cos(j*tau/7),.913,z+.224*sin(j*tau/7),.031,0xc34049);
  }
 }
 for(const v of sides){
  m.rod([x+.428*v,.77,z],[x+.428*v,1.057,z],.032,amber);
  bulb(g,x+.428*v,1.11,z,.037,0xffdc7d,.074);
 }
}
function venue(p,party,low){
 const all=new T.Group(),m=new Model(2800),g=new Model(512),s=styleOf(p),{accent,trim}=s;
 const shows=i=>party||p.decor&(1<<i);
 const xside=p.layout===1?1.84:p.layout===2?2.36:2.06,side=p.layout===2?-1:1;
 const stage=p.stage,active=!party&&stage!=='plan'&&stage!=='done';
 all.name=party?'Домашний праздник':'Церемония · '+s.name;
 const z=-1.42;
 if(!party){
  // The couple stands at the anchor. Four presets rotate around it; none
  // occupies a player slot. Left/right props are grouped into ten layers.
  for(const t of sides){
   const x=t*1.52;
   m.rod([x,-.35,z],[x,2.19,z],s.id==='roman'?.136:.082,s.id==='roman'?cream:walnut,.089,8);
   for(const h of [.07,.24,1.93,2.08])m.rod([x,h-.06,z],[x,h+.064,z],.148,h<.2?trim:amber,.144,8);
   if(shows(5)){
    for(let i=0;i<8;i++){
     const a=i*.125,b=a+.125;
     const v=(f,r=0)=>[x-t*(.29+sin(f*PI)*.21+r*.19),2.31-f*2.15,z+.124+.051*sin(f*PI*2)];
     m.quad(v(a),v(a,1),v(b,1),v(b),i%3===0?cream:trim);
    }
   }
   if(shows(0)){
    m.rod([x,.12,z+.2],[x,.46,z+.2],.14,bronze,.217);
    bouquet(m,x,.39,z+.2,[blush,trim,cream,0xe17546,accent],.59);
   }
  }
  const point=a=>[1.52*cos(a),2.12+.85*sin(a),z];
  for(let i=0;i<16;i++){
   const a=i*PI/16,b=a+PI/16;
   m.rod(point(a),point(b),.105,s.id==='roman'?cream:leaf,.105,7,false);
   if(i%2===0||!low){const [x,y]=point(a);spray(m,x,y,z+.1,.134,i%3?trim:blush);}
  }
  if(shows(4)){
   m.box(0,.032,.8,1.54,.034,3.8,accent);
   for(const t of sides)m.box(t*.688,.055,.8,.038,.016,3.8,trim);
   for(let i=0;i<6;i++)m.box(0,.06,.18+i*.395,.18,.01,.18,trim,PI*.25);
  }
  if(shows(1))for(const t of sides)for(let i=0;i<(p.layout===1?1:2);i++){
   const x=t*(xside-.36),a=.88+i*.92;
   for(const b of sides)for(const e of sides)m.box(x+b*.192,.2,a+e*.19,.043,.57,.043,walnut);
   m.box(x,.457,a,.508,.074,.505,trim);m.box(x,.72,a+.214,.477,.505,.057,accent);
   m.box(x,.73,a+.247,.475,.078,.018,cream);
  }
  if(shows(7)){
   m.box(-xside*side,.066,-.24,.748,.17,.895,walnut);
   m.box(-xside*side,.58,-.24,.471,.948,.31,ink);
   for(const h of [.37,.831])m.rod([-xside*side,h,-.094],[-xside*side,h,-.05],.138,bronze,.115,10);
  }
 }
 if(shows(2))table(m,g,party?0:xside*side,party?-1.35:-.19,p,party&&stage!=='cake');
 for(const t of sides){
  if(shows(3))for(const dz of [2.4,-1.89]){
   const x=xside*t;
   m.rod([x,-.24,dz],[x,1.36,dz],.045,bronze);bulb(g,x,1.37,dz,.139,0xffd798,.2);
   m.rod([x,1.542,dz],[x,1.656,dz],.149,walnut,.02);
  }
  if(shows(6)){
   const x=t*(xside-.63),a=2.536;
   m.box(x,.167,a,.368,.319,.34,t===1?accent:trim);m.box(x,.335,a,.389,.036,.364,cream);
   m.box(x,.189,a,.078,.349,.369,amber);m.box(x,.2,a,.395,.345,.056,amber);
  }
  if(shows(9)){
   const x=xside*t;
   m.rod([x,-.24,-1.88],[x,2.48,-1.88],.038,bronze);
   if(party)for(let i=0;i<3;i++){
    const a=2.27+.3*(i%2),b=x+(i-1)*.257;
    m.rod([x,1.54,-1.88],[b,a,-1.88],.01,cream);bulb(m,b,a,-1.88,.159,[accent,trim,blush][i],.211);
   }
  }
 }
 if(shows(8)){
  for(const t of sides){
   const x=xside*t,a=-1.9;
   for(let i=0;i<4;i++){
    const z=-.81+i*.695;
    m.rod([t*.92,-.12,z],[t*.92,.215,z],.046,cream);
    bulb(g,t*.92,.269,z,.03,amber,.069);
   }
   // Only suspended from real poles or the arch.
   if(shows(9)){
    m.rope([x,2.43,a],[0,2.85,a],.018,walnut,.214,9);
    for(let j=0;j<8;j++){
     const u=j/8;bulb(g,x*(1-u),2.386+.42*u-.214*sin(PI*u),a,.047,j%2?0xffdc87:trim,.076);
    }
   }
  }
 }
 all.add(mesh(m,all.name));if(g.used)all.add(mesh(g,'Свет свечей',true));
 if(active){
  const npc=officiant();npc.position.set(0,0,-1.65);all.add(npc);all.userData.npc=npc;
 }
 if(stage==='rings'||stage==='hug'||stage==='slow'||stage==='photo'||stage==='music'){
  const rng=prng(p.id),petals=new Model(),n=low?15:38;
  for(let i=0;i<n;i++){
   const x=rng()*4-2,z=rng()*2.9-1.6,y=.1+rng()*2.5;
   petals.tri([x,y,z],[x+.083,y+.022,z+.024],[x+.031,y+.075,z-.02],i%3?trim:blush);
  }
  const petalsMesh=mesh(petals,'Лепестки');all.add(petalsMesh);all.userData.petals=petalsMesh;
 }
 return all;
}
function wearable(g){
 const m=new Model(),kind=g.kind;
 let bone='Hand_L';
 if(kind==='ring'||kind==='gold'||kind==='bracelet'){
  const cuff=kind==='bracelet';
  m.rod([0,-.013,0],[0,cuff?.047:.018,0],.076,amber,.078,12,false);
  bulb(m,0,.009,.074,cuff?.029:.023,kind==='gold'?0xd45157:0x85e2d4);
 }else if(kind==='crown'){
  bone='Head';for(let i=-5;i<=5;i++){
   const a=i*.252,x=sin(a)*.292,z=cos(a)*.278,y=.382-.037*Math.abs(i);
   m.rod([x,y,z],[x,y+.071,z],.024,amber,.008);
   bulb(m,x,y+.059,z,.02,i%2?cream:0x83dfd5);
  }
 }else if(kind==='pendant'||kind==='necklace'||kind==='conch'){
  bone='Chest';
  for(let i=0;i<20;i++){
   const a=i*tau/20;bulb(m,sin(a)*.238,.131-cos(a)*.083,cos(a)*.254,.017,kind==='necklace'?0xf0b257:cream);
  }
  bulb(m,0,.023,.255,.045,kind==='conch'?blush:0x47ccc3,.068);
 }else if(kind==='bouquet'){
  m.rod([0,-.08,0],[0,.171,0],.033,0x9b6c4a,.138);
  bouquet(m,0,.049,0,g.flowers.map(id=>BLOOMS[id].color),.296);
 }else if(kind==='bear'){
  bulb(m,0,.068,.071,.123,0xac6c41,.155);bulb(m,0,.201,.083,.101,0xc38d5a);
  for(const t of sides){bulb(m,.049*t,.221,.167,.014,ink);bulb(m,.087*t,.28,.074,.033,walnut);}
 }else if(kind==='cake'){
  m.rod([0,.021,.048],[0,.116,.048],.114,blush);bulb(m,0,.128,.048,.03,0xb63b44);
 }else{
  m.box(0,.043,.061,.126,.159,.05,walnut);m.box(0,.028,.061,.132,.122,.056,blush);
 }
 return {node:mesh(m,GIFT_CATALOG[kind].name),bone};
}
function datePoint(s){
 if(!s.date)return null;
 const step=DATES[s.date.kind].steps[s.date.stage];
 if(step.x===null||step.test.startsWith('room:')||step.test==='boat')return null;
 return {id:'date',tab:'dates',x:step.x,z:step.z,name:'Свидание · '+step.name,radius:step.radius};
}
function token(){
 const m=new Model();
 m.rod([0,-.19,0],[0,.025,0],.016,amber,.118,5);
 m.rod([0,.025,0],[0,.203,0],.118,cream,.016,5);
 return mesh(m,'Встреча для двоих',true);
}
export function createTogetherVenues({scene,world,api,quality}){
 const low=quality==='low',models=new Map(),attached=new Map(),owner=new T.Group();
 owner.name='Вместе · тёплые встречи';scene.add(owner);
 let next=0,rev=-1,points=[];
 function spots(s){
  const rows=BOND_SHOPS.map(p=>({...p,tab:'gifts',radius:2.78})),w=s.wedding,b=s.party;
  if(w)rows.push({id:'arch',x:w.x,z:w.z,name:w.stage==='plan'?'Свадебная арка':'Церемония у арки',radius:3.85,tab:'bond'});
  if(b)rows.push({id:'table',x:b.x,z:b.z,name:'Праздничный стол',radius:3.65,tab:'bond'});
  const marker=datePoint(s);if(marker)rows.push(marker);
  for(const role of ['host','guest']){
   const spr=s.sprouts[role];if(!spr)continue;
   const bed=flowerBed(api.sweet?.state,spr.plot);if(!bed)continue;
   rows.push({...bed,id:'bed'+role,tab:'gifts',radius:2.4,name:'Цветник · '+BLOOMS[spr.kind].name,spr,role});
  }
  return rows;
 }
 function syncWorn(s){
  for(const role of ['host','guest']){
   const root=api.avatarFor?.(role),g=s.gifts[role].find(x=>x.id===s.worn[role]),old=attached.get(role);
   if(old&&(!g||old.id!==g.id||old.root!==root)){remove(old.node);attached.delete(role);}
   if(!g||!root||attached.has(role))continue;
   const view=wearable(g),bone=root.getObjectByName(view.bone);
   if(!bone){remove(view.node);continue;}
   bone.add(view.node);attached.set(role,{root,id:g.id,node:view.node});
  }
 }
 function update(dt=0){
  const s=api.state?.bond,p=api.position,t=api.time;
  if(!s||!p)return;
  next-=dt;
  if(rev!==api.revision||next<=0){
   next=.32;rev=api.revision;points=spots(s);syncWorn(s);
   const live=new Set();
   for(const point of points){
    const id=point.id,range=dist(p,point);
    if(range>(low?48:78)+(models.has(id)?9:0)||point.spr&&range>20)continue;
    const event=id==='arch'?s.wedding:id==='table'?s.party:null;
    const key=event?[event.id,event.stage,event.version].join(':'):point.spr?point.spr.at:0;
    let entry=models.get(id);
    if(entry&&entry.key!==key){remove(entry.node);models.delete(id);entry=null;}
    if(!entry){
     let node;
     if(event)node=venue(event,id==='table',low);
     else if(id==='date')node=token();
     else if(point.spr){
      const m=new Model(136);bouquet(m,point.role==='host'?-.18:.18,0,0,[0xffdca2,BLOOMS[point.spr.kind].color,cream],.43);
      node=mesh(m,point.name);
     }else node=shop(point);
     owner.add(node);entry={node,key};models.set(id,entry);
    }
    const node=entry.node,x=point.x,z=point.z-(point.kind?1.05:0);
    node.position.set(x,world.height(x,z)+(point.spr ? .55 : 0),z);
    if(event)node.rotation.y=(event.turn??0)*PI*.5;
    live.add(id);
   }
   for(const [id,m] of models)if(!live.has(id)){remove(m.node);models.delete(id);}
  }
  for(const [id,{node}] of models){
   if(id==='date'){node.position.y=world.height(node.position.x,node.position.z)+2.25+.083*sin(t*2.4);node.rotation.y=t*1.17;}
   const {npc,petals}=node.userData;
   if(npc){npc.rotation.y=.126*sin(t*1.49);npc.scale.y=1+.009*sin(t*2.81);}
   if(petals){petals.position.y=.6-(t*.39%1);petals.rotation.y=.34*t;}
   if(id.startsWith('bed')){
    const spr=s.sprouts[id.slice(3)];
    if(spr)node.scale.setScalar(Math.max(.14,Math.min(1,(t-spr.at)/40)));
   }
  }
 }
 function nearest(pos){
  if(!pos||romanRoomAt(pos.x,pos.z))return null;
  let best=null,score=Infinity;
  for(const point of points){
   const delta=dist(pos,point);
   if(delta>point.radius||point.spr&&point.role!==api.role)continue;
   const rank=delta-(point.id==='date'?1.5:0);
   if(rank<score){score=rank;best={...point,distance:delta,label:point.name};}
  }
  return best;
 }
 return {update,nearest,interact(hit){
  if(!hit||!['gifts','bond','dates'].includes(hit.tab))return false;
  api.open(hit.tab,{shop:hit.kind});return true;
 },dispose(){
  remove(owner);models.clear();points=[];
  for(const m of attached.values())remove(m.node);attached.clear();
 }};
}
