"""Interleaved same-browser sample for two local VITE_QA=1 builds.
Unlike bench-performance.py, excludes the game loop and rAF scheduling.
A,B / B,A order and synchronized readback reduce shared CPU load bias.
python tools/bench-paired.py qa/baseline qa/rc2 --chromium /tmp/chromium
"""
import argparse,functools,json,os,tempfile,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('old',type=Path);ap.add_argument('new',type=Path)
ap.add_argument('--chromium',default=os.getenv('CHROMIUM_BIN') or None)
ap.add_argument('--pairs',type=int,default=6)
args=ap.parse_args()
assert args.pairs>=2 and not args.pairs%2
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/favicon.ico':
   self.send_response(204);self.end_headers();return
  super().do_GET()
with tempfile.TemporaryDirectory() as temp:
 root=Path(temp)
 for letter,path in [('a',args.old),('b',args.new)]:
  assert (path/'index.html').is_file()
  (root/letter).symlink_to(path.resolve(),target_is_directory=True)
 (root/'index.html').write_text('<!DOCTYPE html><style>body{margin:0;display:flex}iframe{border:0;width:640px;height:400px}</style>'+
   ''.join('<iframe src="./'+d+'/?mode=normal&test=1"></iframe>' for d in ['a','b']))
 srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=temp))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   br=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
   pg=br.new_page(viewport={'width':1280,'height':400},device_scale_factor=1)
   errors=[]
   pg.on('pageerror',lambda e: errors.append(str(e)))
   pg.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and 'favicon' not in msg.text else None)
   pg.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:1,adaptive:false}));')
   pg.goto(f'http://127.0.0.1:{srv.server_port}/',timeout=120000)
   pg.wait_for_function('frames[0]?.__banana?.stats().frames>1&&frames[1]?.__banana?.stats().frames>1',timeout=120000)
   samples=[]
   for zone,x,z in [('jungle',-420,32),('sea',-25,0),('rome',245,-6)]:
    result=pg.evaluate('''async ([id,x,z,N])=>{
     const bs=[frames[0].__banana,frames[1].__banana];
     for(const b of bs)b.close();
     if(id!=='sea')await Promise.all(bs.map(b=>b.world.ensure(id)));
     for(const b of bs){
       b.warp(x,z);b.pause(true);
       // Pin each view to the original screenshots' gameplay camera. Browser
       // input focus can otherwise leave one portal/iframe paused at sea.
       b.camera.position.set(x-5.15807807786058,id==='sea'?1.7648374691843278:id==='rome'?4.624837469184327:4.674837469184328,z+.5133855367853736);
       b.camera.quaternion.set(-.07769318865688617,-.6674812136879844,-.0703442327007083,.7372138677044059);
     }
     const next=()=>new Promise(fn=>requestAnimationFrame(fn));
     for(let i=0;i<4;i++)await next();
     for(const b of bs)b.pause(true);
     const c=bs[0].camera,other=bs[1].camera;
     for(const b of bs){
       if(Math.abs(b.camera.position.x+5.15807807786-x)>.001||
         Math.abs(b.controller.position.x-x)>5)throw new Error('Warp did not settle at '+id);
     }
     other.position.copy(c.position);other.quaternion.copy(c.quaternion);
     const records=bs.map(b=>{
       const gl=b.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
       return {renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
         output:[gl.drawingBufferWidth,gl.drawingBufferHeight],ms:[]};
     });
     const px=new Uint8Array(4);
     const draw=i=>{
       const b=bs[i],r=b.renderer,gl=r.getContext();
       const start=performance.now();
       r.render(b.scene,b.camera);
       gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
       return +(performance.now()-start).toFixed(2);
     };
     // No RAF yields between measurements; neither game's clock advances.
     draw(0);draw(1);draw(1);draw(0);
     for(let n=0;n<N;n++)for(const i of n%2?[1,0]:[0,1])records[i].ms.push(draw(i));
     for(let i=0;i<2;i++){
       const r=bs[i].renderer,q=records[i],sorted=q.ms.slice().sort((a,b)=>a-b);
       q.medianMs=+((sorted[N/2-1]+sorted[N/2])/2).toFixed(2);
       q.calls=r.info.render.calls;q.triangles=r.info.render.triangles;
       q.glError=r.getContext().getError();
     }
     return {eye:c.position.toArray(),quaternion:c.quaternion.toArray(),
       fov:[c.fov,other.fov],baseline:records[0],release:records[1]};
    }''',[zone,x,z,args.pairs])
    samples.append({'zone':zone,**result})
   print(json.dumps({'browser':br.version,'method':'Two same-origin QA iframes, 640x400 Low DPR1, adaptive off. Direct scene renders only. Alternating AB, BA pairs after two warmup frames per renderer, 1px readback. Shared software rasterization; not gameplay or physical-device FPS.', 'samples':samples,'errors':errors},ensure_ascii=False,indent=2))
   br.close()
   if errors or any(s[k]['glError'] or s[k]['output']!=[640,400] or s['fov'][0]!=s['fov'][1] for s in samples for k in ['baseline','release']):raise SystemExit(1)
 finally:
  srv.shutdown()
