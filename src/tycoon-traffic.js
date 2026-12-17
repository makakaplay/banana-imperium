import * as T from 'three';
import {routePosition} from './tycoon-logistics.js';

// The same trip projection feeds the map and these local carrier proxies.
export function createTycoonTraffic(scene,world,quality){
 const fleet=new T.Group();fleet.name='Tycoon · рейсы компании';scene.add(fleet);
 const active=new Map(),assets=new Set(),mats={};
 const neutral=0xd9ba75;
 const far=quality==='low'?91:143,cap=quality==='low'?2:4;
 let timer=0,shipping=null,wagon=null;
 const res=o=>{assets.add(o);return o;};
 const material=(color,roughness=.88)=>mats[color]??=res(new T.MeshStandardMaterial({color,roughness}));
 function block(g,w,h,d,x,y,z,color){
  const m=new T.Mesh(res(new T.BoxGeometry(w,h,d)),material(color));m.position.set(x,y,z);g.add(m);return m;
 }
 function barrel(g,x,z){
  const body=new T.Mesh(res(new T.CylinderGeometry(.28,.29,.62,8)),material(0x9d673e));body.position.set(x,.39,z);g.add(body);
  for(const y of [.19,.61]){
   const band=new T.Mesh(res(new T.CylinderGeometry(.307,.307,.040,8)),material(0x443329));band.position.set(x,y,z);g.add(band);
  }
 }
 function saleBox(g,x,y,z){
  block(g,.64,.41,.58,x,y,z,0xb57846);
  for(const a of [-1,1])block(g,.071,.456,.625,x+a*.24,y,z,0x65432e);
 }
 function flag(g,x,y,z,width,height){
  const tag=new T.Mesh(res(new T.PlaneGeometry(width,height)),res(new T.MeshStandardMaterial({color:neutral,side:T.DoubleSide})));
  tag.position.set(x,y,z);tag.name='Компания · флаг';g.add(tag);
 }
 function ship(){
  const g=new T.Group(),s=new T.Shape();
  s.moveTo(0,-2.61);s.quadraticCurveTo(-.89,-1.47,-.91,.54);
  s.quadraticCurveTo(-.80,1.77,0,2.52);
  s.quadraticCurveTo(.8,1.77,.91,.54);s.quadraticCurveTo(.89,-1.47,0,-2.61);
  const hull=new T.Mesh(res(new T.ExtrudeGeometry(s,{depth:.42,bevelEnabled:true,bevelThickness:.14,bevelSize:.08,bevelSegments:1,curveSegments:5})),material(0x613a28));
  hull.rotation.x=Math.PI/2;hull.position.y=.36;g.add(hull);
  const deck=new T.Mesh(res(new T.ShapeGeometry(s,4)),new T.MeshStandardMaterial({color:0xc38d5c,roughness:.89,side:T.DoubleSide}));
  res(deck.material);deck.rotation.x=Math.PI/2;deck.position.y=.38;g.add(deck);
  block(g,.089,2.49,.115,-.02,1.40,.31,0x53392a);block(g,2.43,.068,.071,0,2.45,.31,0x6d462e);
  const sail=new T.Mesh(res(new T.PlaneGeometry(2.21,1.59,6,3)),res(new T.MeshStandardMaterial({color:0xe9d8a4,side:T.DoubleSide,roughness:1})));
  const v=sail.geometry.attributes.position;
  for(let i=0;i<v.count;i++)v.setZ(i,.32*(1-Math.abs(v.getX(i))/1.12)*(1-.18*Math.abs(v.getY(i))));
  sail.geometry.computeVertexNormals();sail.position.set(0,1.67,.31);g.add(sail);
  saleBox(g,-.34,.59,-.76);saleBox(g,.35,.59,-.76);barrel(g,.24,1.07);
  block(g,.95,.092,.127,0,.49,-1.74,0x3e6555);
  flag(g,.305,2.77,.31,.64,.27);
  return g;
 }
 function cart(){
  const g=new T.Group();block(g,1.23,.20,1.48,0,.40,0,0x6b4c39);block(g,1.12,.10,1.36,0,.54,0,0x39785d);
  for(const x of [-.68,.68])for(const z of [-.50,.50]){
   const m=new T.Mesh(res(new T.CylinderGeometry(.31,.31,.16,10)),material(0x292d2b));m.rotation.z=Math.PI/2;m.position.set(x,.31,z);g.add(m);
   const pin=new T.Mesh(res(new T.CylinderGeometry(.144,.144,.17,8)),material(0xa48657));pin.rotation.z=Math.PI/2;pin.position.copy(m.position);g.add(pin);
  }
  saleBox(g,0,.82,-.26);saleBox(g,0,.82,.39);
  block(g,.045,.67,.045,.56,.83,-.59,0x5f432d);flag(g,.34,1.14,-.59,.43,.20);return g;
 }
 function remove(e){e.obj.removeFromParent();e.mark?.dispose();}
 function draw(dt,pos,orgs){
  timer-=dt;
  if(timer<=0){
   timer=.34;
   const near=[];
   for(const [i,org] of orgs.entries())for(const r of org?.routes??[]){
    const q=routePosition(r);if(!q)continue;
    const d=Math.hypot(pos.x-q.x,pos.z-q.z);if(d<far)near.push({key:i+':'+r.id,q,d,color:/^#[0-9a-f]{6}$/i.test(org.color??'')?org.color:neutral});
   }
   near.sort((a,b)=>a.d-b.d);near.length=Math.min(near.length,cap);
   const keep=new Set(near.map(x=>x.key));
   for(const [key,e] of active)if(!keep.has(key)){remove(e);active.delete(key);}
   for(const {key,q,color} of near){
    const ground=world.height(q.x,q.z),water=ground<-.32;
    const y=water?.085:Math.max(.05,ground);
    let e=active.get(key);
    if(!e||e.water!==water){
     if(e)remove(e);
     if(water)shipping??=ship();else wagon??=cart();
     const obj=(water?shipping:wagon).clone();
     obj.position.set(q.x,y,q.z);fleet.add(obj);
     const flag=obj.getObjectByName('Компания · флаг');
     const mark=flag?.material.clone();if(mark)flag.material=mark;
     e={obj,water,mark,target:new T.Vector3(q.x,y,q.z)};active.set(key,e);
    }
    if(e.color!==color){e.color=color;e.mark?.color.set(color);}
    const a=Math.atan2(q.x-e.target.x,q.z-e.target.z);
    if(Math.hypot(q.x-e.target.x,q.z-e.target.z)>.03)e.obj.rotation.y=a;
    e.target.set(q.x,y,q.z);
   }
  }
  const k=1-Math.exp(-dt*5.6);
  for(const e of active.values())e.obj.position.lerp(e.target,k);
 }
 return {draw,dispose(){for(const e of active.values())remove(e);fleet.removeFromParent();fleet.clear();active.clear();for(const a of assets)a.dispose();assets.clear();}};
}
