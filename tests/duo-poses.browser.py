"""Render contact sheets from the production rig, two clients' poses and GLB.
Requires Python Playwright, Chromium and the checkout's existing dependencies.
No animation keyframes or bones are injected. This is a studio rig fixture,
not a device benchmark or a screenshot of the world."""
import http.server,os,pathlib,tempfile,threading,subprocess,base64,json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=pathlib.Path(os.environ.get("BANANA_SCREENSHOTS","/tmp/duo-poses"))
OUT.mkdir(exist_ok=True,parents=True)
SCRIPT=r"""
import * as T from 'three';
import {createAvatar} from './src/avatar.js';
import {createWardrobe} from './src/wardrobe.js';
import {createDuo,DUO_DANCES} from './src/duo.js';
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,0.07,30);
const h=new T.HemisphereLight(0xfff9ea,0x897965,1.9);scene.add(h);
const sun=new T.DirectionalLight(0xfff6df,2.7);sun.position.set(6,7,2);scene.add(sun);
scene.background=new T.Color(0xe8edeb);
const sun2=new T.DirectionalLight(0xc9e3ff,1.7);sun2.position.set(-2,4,0);scene.add(sun2);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(300,300);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const avatars=await Promise.all([createAvatar(),createAvatar()]);
const hall=new T.GridHelper(25,50,0x8cad9a,0xd1dad9);scene.add(hall);
avatars.forEach((v,i)=>{
 const wardrobe=createWardrobe(v,{showName:false});
 wardrobe.apply({color:i?'pink':'blue',wear:'none',hat:'none'});
 v.setQuality('low');scene.add(v.group);
});
function draw(kind,time,angle){
 const A={x:0,y:0,z:-.58,yaw:0},B={x:0,y:0,z:.58,yaw:Math.PI};
 if(['hands','piggyback','carry','photo','sunset','picnic'].includes(kind))angle+=Math.PI/2;
 let t=1000;
 const opt={now:()=>t,bed:()=>({id:'J',x:0,y:.73,z:0,yaw:0}),fixture:k=>({id:'B',x:0,y:k==='sit'?.48:.64,z:0,yaw:0})};
 const host=createDuo({...opt,role:'host',local:()=>A,peer:()=>B});
 const guest=createDuo({...opt,role:'guest',local:()=>B,peer:()=>A});
 function sync(){A.duo=host.snapshot();B.duo=guest.snapshot();host.update();guest.update();}
 sync();sync();
 if(['gift','proposal','rings'].includes(kind)){host.play(kind,'cue','host');}
 else{
  if(!host.request(kind))throw new Error('Request '+kind);
  sync();if(kind==='sleep')guest.request(kind);else if(!guest.respond(true))throw new Error('Accept '+kind);
  sync();sync();sync();sync();
 }
 if(!host.busy)throw new Error('Not busy: '+kind);
 t+=time*1000-host.elapsed;sync();
 avatars.forEach((v,i)=>{
  const p=i?B:A;v.group.position.copy(p);v.group.rotation.set(0,p.yaw,0);
  v.update(.016,{speed:0,carrying:false});
  host.postPose(v,i?'remote':'local');
 });
 const y=kind==='piggyback'?1.16:['sit','lean','picnic','sunset'].includes(kind)?.72:.91;
 const distance=kind==='piggyback'?5.15:4.43;
 if(['sleep','hammock'].includes(kind))camera.position.set(distance*.53*Math.cos(angle),y+distance*.88,distance*.53*Math.sin(angle));
 else camera.position.set(distance*Math.cos(angle),y+.51,distance*Math.sin(angle));
 camera.lookAt(0,y,0);
 renderer.render(scene,camera);
}
window.renderSheet=(items,angles=[0,.85,2.25])=>{
 const c=document.createElement('canvas'),s=300;c.width=angles.length*s;c.height=items.length*s;
 const g=c.getContext('2d');g.font='16px sans-serif';g.fillStyle='#153835';
 for(const [row,[k,t]] of items.entries())for(const [col,angle] of angles.entries()){
   draw(k,t,angle);g.drawImage(renderer.domElement,col*s,row*s);g.fillText(k+' '+t+' s',col*s+8,row*s+21);
 }
 return c.toDataURL('image/jpeg',.91).split(',')[1];
};
window.styles=DUO_DANCES;
"""
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
with tempfile.TemporaryDirectory() as td:
 path=pathlib.Path(td)
 (path/'assets').symlink_to(ROOT/'public/assets',target_is_directory=True)
 (path/'index.html').write_text('<!doctype html><meta charset="utf-8"><script type="module" src="./rig.js"></script>')
 subprocess.run(['node_modules/.bin/esbuild','--bundle','--format=esm',f'--outfile={path}/rig.js'],input=SCRIPT,text=True,cwd=ROOT,check=True)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *a,**kw:Handler(*a,directory=td,**kw))
 thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 errors=[]
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   p=browser.new_page();p.on('pageerror',lambda e:(errors.append(str(e)),print('Page error:',e,flush=True)))
   p.on('console',lambda m:print(m.text,flush=True) if m.type in ['error','warning'] else None)
   p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('!!window.renderSheet')
   styles=p.evaluate('window.styles')
   sheets={'contact':[('hug',1.4),('kiss',1.28),('cheek',1.38),('forehead',1.51),('backhug',2)],
    'journey':[('hands',2),('piggyback',2),('carry',1.56),('highfive',.97),('photo',1.13)],
    'bond':[('proposal',2.45),('gift',2),('rings',2),('pat',1.15),('stroke',1.47)],
    'home':[('sit',3),('lean',2),('sleep',2),('hammock',2),('picnic',2)],
    'dances':[(k,1.42) for k in styles[:5]],'latin':[(k,1.42) for k in styles[5:]]}
   for name,items in sheets.items():
    if os.environ.get('DUO_SHEETS') and name not in os.environ['DUO_SHEETS'].split(','):continue
    data=p.evaluate('items=>renderSheet(items)',items)
    (OUT/(name+'.jpg')).write_bytes(base64.b64decode(data))
    print(name,len(items)*3,'views',flush=True)
   browser.close()
 finally:server.shutdown()
 assert not errors,errors
