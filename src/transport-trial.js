// Private miniature test track. This module has no game-state, command bridge,
// save handle or rewards. The turntable's model and WebGL context are borrowed.
import * as T from 'three';
import {createController} from './engine.js';
import {navigation} from './marine/navigation.js';
import {animateLandVehicle} from './land-transport.js';
import {metrics} from './adventure-garage.js';
import {VESSELS} from './economy-config.js';

function floorMap(land) {
 const cv=document.createElement('canvas');cv.width=512;cv.height=1024;
 const g=cv.getContext('2d');
 g.fillStyle=land?'#698352':'#158da0';g.fillRect(0,0,512,1024);
 g.fillStyle=land?'#b18a5c':'#167589';
 g.fillRect(55,40,402,944);
 g.strokeStyle=land?'#f1dea5':'#84d8ca';
 g.lineWidth=7;g.strokeRect(54,36,404,952);
 g.setLineDash([23,20]);g.lineWidth=4;
 for(const x of [154,358]){g.beginPath();g.moveTo(x,42);g.lineTo(x,981);g.stroke();}
 for(let i=0;i<1800;i++){
  const x=(i*89)%509,y=(i*647)%1021;
  g.fillStyle=i%2?'#ffffff1d':'#14151515';g.fillRect(x,y,land?2:11,land?2:1.6);
 }
 for(let i=0;i<32;i++)for(let j=0;j<2;j++){
  g.fillStyle=(i+j)%2?'#2f4037':'#ead09f';
  g.fillRect(64+i*12,154+j*12,12,12);g.fillRect(64+i*12,845+j*12,12,12);
 }
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
export function trial({host,renderer,object,id,land,edition,onDone}) {
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(54,1,.05,320);
 const ground=land?1:0,width=land?88:120,depth=land?172:210;
 const sky=scene.background=new T.Color(land?'#dce4c2':'#a8def1');
 scene.fog=new T.Fog(sky,35,147);
 const light=new T.DirectionalLight('#fff2ce',2.45);light.position.set(-46,31,-24);
 scene.add(new T.HemisphereLight('#fffbe5','#a6c1a8',1.8),light);
 const texture=floorMap(land),floor=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map:texture}));
 floor.rotation.x=-Math.PI/2;floor.position.y=ground-.02;scene.add(floor);
 const marker=new T.CylinderGeometry(.13,.25,1.35,8);
 const posts=new T.InstancedMesh(marker,new T.MeshStandardMaterial({roughness:.65}),76);
 const mat=new T.Matrix4();let n=0;
 function add(x,z){
  mat.makeTranslation(x,ground+.60,z);posts.setMatrixAt(n,mat);posts.setColorAt(n,new T.Color(n%2?0xb64d29:0xfabf44));n++;
 }
 for(let i=-12;i<=12;i++)for(const x of [-1,1])add(width*x*.40,i*depth/26);
 for(let i=-6;i<=6;i++)for(const z of [-1,1])add(i*width/16,depth*z*.46);
 scene.add(posts,object);
 const start=-depth*.30;
 const outside=(x,z)=>Math.abs(x)>width*.40-1.6||Math.abs(z)>depth*.46-1.6;
 const rider=land?createController({camera:eye,height:()=>1,solid:outside,position:new T.Vector3(0,1,start),yaw:0}):null;
 const water=land?null:navigation((x,z)=>outside(x,z)?1:-9);
 const boat=land?null:{x:0,z:start,yaw:0,vessel:id,speed:0,aboard:true,garage:{fleet:{[id]:edition}}};
 if(rider){rider.rideSpeed=metrics(id,edition).speed;rider.snapCamera(0,.35,6.8);}
 const surface=renderer.domElement;
 const status=document.createElement('output'),pad=document.createElement('div');
 status.className='cg-clock';pad.className='cg-pad';host.append(status,pad);host.classList.add('cg-driving');
 const pressed=new Set(),bindings={'ArrowUp':'KeyW','ArrowDown':'KeyS','ArrowLeft':'KeyA','ArrowRight':'KeyD'};
 function key(e){
  const code=bindings[e.code]||e.code;if(!['KeyW','KeyS','KeyA','KeyD'].includes(code))return;
  e.preventDefault();e.stopPropagation();
  if(e.type==='keydown')pressed.add(code);else pressed.delete(code);
 }
 for(const [code,icon,title]of [['KeyA','←','Влево'],['KeyW','↑','Вперёд'],['KeyS','↓','Назад'],['KeyD','→','Вправо']]){
  const el=document.createElement('button');el.type='button';el.textContent=icon;el.setAttribute('aria-label',title);
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture?.(e.pointerId);pressed.add(code);};
  el.onpointerup=el.onlostpointercapture=el.onpointercancel=()=>pressed.delete(code);pad.append(el);
 }
 const clear=()=>pressed.clear();
 window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);window.addEventListener('blur',clear);
 const begin=performance.now(),duration=20000;
 let frame=0,last=begin,hidden=false;
 function stop(){
  if(hidden)return;
  hidden=true;cancelAnimationFrame(frame);clear();window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);window.removeEventListener('blur',clear);
  status.remove();pad.remove();host.classList.remove('cg-driving');
  rider?.dispose();scene.remove(object);texture.dispose();floor.geometry.dispose();floor.material.dispose();posts.dispose();marker.dispose();posts.material.dispose();
  onDone();
 }
 function step(now){
  if(!host.isConnected||host.closest('[hidden]')||now>=begin+duration)return stop();
  const dt=Math.max(.001,Math.min(.1,(now-last)/1000));last=now;
  const forward=Number(pressed.has('KeyW'))-Number(pressed.has('KeyS')),right=Number(pressed.has('KeyD'))-Number(pressed.has('KeyA'));
  const ratio=surface.clientWidth/Math.max(1,surface.clientHeight);
  if(ratio>0&&eye.aspect!==ratio){eye.aspect=ratio;eye.updateProjectionMatrix();}
  let speed;
  if(rider){
   Object.assign(rider.input,{forward,right});
   rider.update(dt);speed=rider.state.speed;
   object.position.copy(rider.position);object.rotation.y=rider.yaw;animateLandVehicle(object,dt,speed);
  }else{
   water.stepBoat(dt,boat,{forward,right,sprint:true});speed=Math.abs(boat.speed);
   const length=VESSELS[id].length,dist=Math.max(9,length*1.58);
   object.position.set(boat.x,Math.sin(now*.0018)*.04,boat.z);object.rotation.y=boat.yaw;
   object.billow?.(now*.001,.3);
   eye.position.set(boat.x-Math.sin(boat.yaw)*dist,dist*.52,boat.z-Math.cos(boat.yaw)*dist);
   eye.lookAt(boat.x,Math.max(1,length*.13),boat.z);
  }
  status.value=Math.ceil((begin+duration-now)/1000)+' с  ·  '+Math.round(speed*3.6)+' км/ч  ·  WASD';
  renderer.render(scene,eye);frame=requestAnimationFrame(step);
 }
 frame=requestAnimationFrame(step);
 return stop;
}
