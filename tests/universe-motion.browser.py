"""Offline GLB + production motion inspector. No camera/rig modifications.
BANANA_CHROME=... BANANA_SCREENSHOTS=/tmp/universe python tests/universe-motion.browser.py
A local render fixture, not a physical-device benchmark or a world capture.
"""
from functools import partial
from pathlib import Path
from base64 import b64decode
from tempfile import TemporaryDirectory
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,json,subprocess
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('BANANA_SCREENSHOTS','/tmp/universe-motion'))
OUT.mkdir(parents=True,exist_ok=True)
SCRIPT=r"""
import * as T from 'three';
import {createAvatar} from './src/avatar.js';
import {createWardrobe} from './src/wardrobe.js';
import {createLandVehicle,placeLandRider,poseRider,animateLandVehicle} from './src/land-transport.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(478,478);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,30);
scene.background=new T.Color(0xe4ebe9);
scene.add(new T.HemisphereLight(0xfff9ea,0x897965,1.9));
const sun=new T.DirectionalLight(0xfff6df,2.7);sun.position.set(6,7,2);scene.add(sun);
const fill=new T.DirectionalLight(0xc9e3ff,1.7);fill.position.set(-2,4,0);scene.add(fill);
scene.add(new T.GridHelper(25,50,0x8cad9a,0xd1dad9));
const car=['bike','moto','quad','jeep','chariot','dune','buggy'];
const stats={};
import {resident} from './src/npc-models.js';
import {residentMaterials,rig} from './src/npc-pose.js';
import {geometryFor,faunaMaterial} from './src/living-fauna-models.js';
const people=residentMaterials(),wild=faunaMaterial();
function liveModel([id,quality,t],angles,ctx,row){
 const human=quality==='resident',near=!id.startsWith('far/'),k=id.split('/').pop();
 const geo=human?rig(resident(k,near),1):geometryFor(k,near,1);
 const mesh=new T.InstancedMesh(geo,human?(near?people.portrait:people.street):wild,1);
 mesh.setMatrixAt(0,new T.Matrix4());
 const aquatic=['seaTurtle','dolphin','whale','ray'].includes(k);
 mesh.position.y=aquatic?.62:0;
 scene.add(mesh);
 const [y,d]=human?[1.269,2.52]:k==='deer'?[.86,3.98]:k==='seaTurtle'?[.72,2.69]:k==='tapir'?[.48,3.18]:[.67,6];
 for(const [col,angle] of angles.entries()){
  const phase=col===0?-.95:col===1?0:1.55;
  if(human){
   geo.attributes.npcFace.setXYZW(0,.11,.015,col===1?1:0,(k==='potter'?3:2)+t);
   geo.attributes.npcLife.setXYZW(0,phase,0,0,0);
   geo.attributes.npcPose.setXYZW(0,0,0,0,.53);
  }else geo.attributes.npcPose.setXYZW(0,phase,.89,1,0);
  for(const name of ['npcLife','npcPose','npcFace'])if(geo.attributes[name])geo.attributes[name].needsUpdate=true;
  camera.position.set(d*Math.sin(angle),y+d*(human?.062:.233),d*Math.cos(angle));
  camera.lookAt(0,y,0);renderer.render(scene,camera);
  const {calls,triangles}=renderer.info.render;
  stats[id+'-'+quality+'-'+t]={calls,triangles};
  if(!Number.isFinite(triangles)||triangles<50)throw Error('Missing living model');
  ctx.drawImage(renderer.domElement,col*478,row*478);ctx.fillStyle='#153835';
  ctx.fillText(id+' · '+t,col*478+12,row*478+24);
 }
 mesh.removeFromParent();mesh.dispose();geo.dispose();
}

async function draw([id,quality,t],angles,ctx,row){
 if(quality==='resident'||quality==='fauna')return liveModel([id,quality,t],angles,ctx,row);
 const ride=car.includes(id);
 const actors=await Promise.all(Array.from({length:ride?2:1},()=>createAvatar()));
 const vehicle=ride?createLandVehicle(id):null;if(vehicle)scene.add(vehicle);
 const wardrobe=actors.map((a,i)=>{
   const w=createWardrobe(a,{showName:false});
   w.apply({color:i||id.includes('rose')?'pink':'blue',
    hat:id==='laurel'?'laurel':ride?'straw':id==='cape'?'captain':'none',
    wear:id==='cape'?'cape':id==='laurel'?'scarf':'none'});
   a.setQuality(quality);scene.add(a.group);
   const m={walk:{speed:1.4},run:{speed:4.4},sprint:{speed:8.3,sprint:true},cargo:{speed:2.4,carrying:true},
    climb:{climbing:true,verticalSpeed:2.5},swim:{swimming:true},jump:{airborne:true}}[id]||{};
   if(id==='happy')a.act('happy');
   if(ride)placeLandRider(a.group,vehicle,id,!!i);
   for(let j=0;j<Math.round(60*t);j++){
    a.update(1/60,ride?{mode:'boat',speed:4}:m);
    if(ride){poseRider(a.group,id,1/60,4,!!i,true);if(!i)animateLandVehicle(vehicle,1/60,4);}
   }
   return w;
 });
 const portrait=id.includes('face')||id==='happy';
 const y=portrait?1.46:id==='swim'? .7:ride?1:.92;
 const d=portrait?1.81:ride?7.2:id==='cape'?4.68:4.18;
 for(const [col,angle] of angles.entries()){
   camera.position.set(d*Math.sin(angle),y+(portrait?.055:ride?.99:.36),d*Math.cos(angle));
   camera.lookAt(0,y,0);renderer.render(scene,camera);
   const {calls,triangles}=renderer.info.render;
   stats[id+'-'+quality]={calls,triangles};
   if(!Number.isFinite(triangles)||triangles<10000)throw Error('Missing GLB');
   ctx.drawImage(renderer.domElement,col*478,row*478);ctx.fillStyle='#153835';
   ctx.fillText(id+' · '+quality,col*478+12,row*478+24);
 }
 actors.forEach((a,i)=>{wardrobe[i].dispose();a.dispose();a.group.removeFromParent()});
 if(vehicle){vehicle.removeFromParent();vehicle.traverse(p=>{p.geometry?.dispose();p.material?.dispose()})}
}
window.sheet=async([items,angles])=>{
 const c=document.createElement('canvas'),s=478;c.width=angles.length*s;c.height=items.length*s;
 const ctx=c.getContext('2d');ctx.font='16px sans-serif';
 for(const [row,v] of items.entries())await draw(v,angles,ctx,row);
 return {stats,data:c.toDataURL('image/jpeg',.965).split(',')[1]};
};
"""
class Local(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
sheets={
 'residents':([('citizen','resident',.12),('citizen','resident',.93),('matron','resident',.78),('potter','resident',.26),('far/citizen','resident',.43)],[-.3,0,.83]),
 'wild':([(id,'fauna',1) for id in ['deer','tapir','seaTurtle','dolphin','whale']],[.93,1.56,2.33]),
 'portrait':([('face', 'high',.35),('face-rose','high',.35),('happy','high',.45)],[0,.78,1.53]),
 'low':([('face','low',.35),('face-rose','low',.35)],[0,.78,1.53]),
 'studio':([('blue','high',.35),('rose','high',.35),('laurel','high',.35),('cape','high',.35)],[0,1.1,2.95]),
 'motion':([('walk','medium',.38),('run','medium',.44),('sprint','medium',.35),('cargo','medium',.45)],[0,1.5,2.94]),
 'action':([('climb','medium',.29),('swim','medium',.48),('jump','medium',.35)],[-.35,1.57,2.94]),
 'rides':([(i,'low',.43) for i in ['bike','moto','quad','chariot']],[.5,1.3,2.65]),
 'coach':([(i,'low',.43) for i in ['jeep','dune','buggy']],[.5,1.3,2.65]),
}
with TemporaryDirectory() as td:
 path=Path(td)
 (path/'assets').symlink_to(ROOT/'public/assets',target_is_directory=True)
 (path/'index.html').write_text('<!doctype html><meta charset="utf-8"><script type="module" src="./rig.js"></script>')
 subprocess.run(['node_modules/.bin/esbuild','--bundle','--format=esm',f'--outfile={path}/rig.js'],input=SCRIPT,text=True,cwd=ROOT,check=True)
 srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=td))
 Thread(target=srv.serve_forever,daemon=True).start()
 errors=[]
 try:
  with sync_playwright() as pw:
   br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   p=br.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   p.goto(f'http://127.0.0.1:{srv.server_port}/');p.wait_for_function('!!window.sheet')
   for name,items in sheets.items():
    only=os.environ.get('MOTION_SHEETS')
    if only and name not in only.split(','):continue
    view=p.evaluate('items=>sheet(items)',items)
    (OUT/(name+'.jpg')).write_bytes(b64decode(view['data']))
    (OUT/'motion.json').write_text(json.dumps(view['stats'],indent=2))
    print(name,len(items[0])*len(items[1]),'views',flush=True)
   br.close()
 finally:srv.shutdown()
 assert not errors,errors
