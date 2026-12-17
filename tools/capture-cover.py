"""Render three potential lightweight menu backgrounds from the actual game."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import argparse,functools,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('dist',type=Path);ap.add_argument('out',type=Path);ap.add_argument('--chromium',default='/tmp/chromium');args=ap.parse_args();args.out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
cameras=[
 [-245,72,-3.15,1.66,1.4,2.4,1.5,-2.62,-1.19,56],
 [-213,67,-3.8,1.9,1.85,3.8,1.1,-3.66,-1.1,57],
 [-234,-84,-3.56,2.0,1.20,4.0,1.2,-3.06,-1.24,55]
]
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=br.new_page(viewport={'width':1500,'height':860},device_scale_factor=1)
 err=[];page.on('pageerror',lambda e:err.append(str(e)))
 page.on('console',lambda msg:err.append(msg.text) if msg.type=='error' and 'favicon' not in msg.text else None)
 page.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"high",resolution:1,adaptive:false,weather:"clear",dayTime:.298,aa:"off",post:"off",reflections:.7,particles:.3}));')
 page.goto(f'http://127.0.0.1:{srv.server_port}/?mode=survey&test=1',wait_until='domcontentloaded')
 page.wait_for_function('window.__banana?.stats().frames>1',timeout=120000)
 page.evaluate('''()=>{const b=__banana;b.pause(true);
  for(const node of document.querySelectorAll('.hud,.toast,.modal'))node.style.display='none';
  const draw=b.renderer.render.bind(b.renderer);let budget=0;
  window.__coverBudget=()=>budget=5;b.renderer.render=(...v)=>{if(budget<=0)return;budget--;return draw(...v);};
 }''')
 for i,coords in enumerate(cameras):
  page.evaluate('''async ([x,z,dx,dy,dz,tx,ty,tz,yaw,fov])=>{
   const b=__banana;b.warp(x,z);b.pause(true);b.controller.yaw=yaw;
   const y=b.controller.position.y;
   b.camera.position.set(x+dx,Math.max(y+dy,b.world.height(x+dx,z+dz)+1.2),z+dz);
   b.camera.lookAt(x+tx,y+ty,z+tz);b.camera.fov=fov;b.camera.updateProjectionMatrix();window.__coverBudget();
   for(let i=0;i<4;i++)await new Promise(r=>requestAnimationFrame(r));
 }''',coords)
  page.screenshot(path=str(args.out/f'cover-{i}.jpg'),type='jpeg',quality=95,timeout=120000)
 print(json.dumps({'cameras':cameras,'errors':err},ensure_ascii=False))
 br.close()
 if err:raise SystemExit(1)
srv.shutdown()
