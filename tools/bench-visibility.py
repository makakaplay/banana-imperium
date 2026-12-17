"""Frozen camera A/B for regional compaction. Run a VITE_QA=1 build, not production.
python tools/bench-visibility.py qa/current --chromium /tmp/chromium --quality low --frames 4
Renderer submissions are color pass only on Three r180. Forced synchronous
readback timings include software rasterization; not display or hardware FPS.
"""
import argparse,functools,json,threading,os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('dist',type=Path)
ap.add_argument('--chromium',default=os.getenv('CHROMIUM_BIN') or None)
ap.add_argument('--frames',type=int,default=3)
ap.add_argument('--quality',choices=['low','medium'],default='low')
ap.add_argument('--points',default='village,canopy,sea,market,forum,arena')
args=ap.parse_args()
points={
 'village':[-420,32,1,-.10], 'canopy':[-444,-80,.66,-.74],
 'sea':[-25,0,1,-.10], 'market':[245,-6,1,-.10],
 'market-west':[245,-6,-1,.05], 'forum':[290,7,.6,-.8],
 'arena':[335,-57,-.3,.96], 'palace':[404,17,1,0],
}
assert args.frames>=1 and (args.dist/'index.html').is_file()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/favicon.ico':
   self.send_response(204);self.end_headers();return
  super().do_GET()
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info','--disable-dev-shm-usage'])
  pg=br.new_page(viewport={'width':640,'height':400},device_scale_factor=1)
  cdp=pg.context.new_cdp_session(pg);errors=[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and 'favicon' not in msg.text else None)
  pg.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify('+json.dumps({'quality':args.quality,'resolution':1,'adaptive':False})+'));')
  pg.goto(f'http://127.0.0.1:{srv.server_port}/?mode=normal&test=1')
  pg.wait_for_function('window.__banana?.stats().frames>1',timeout=90000)
  samples=[]
  for key in args.points.split(','):
   result=pg.evaluate('''async ([x,z,dx,dz,frames])=>{
    const b=window.__banana,r=b.renderer,c=b.camera,gl=r.getContext();
    b.close();
    if(x<-100||x>100)await b.world.ensure(x>0?'rome':'jungle');
    b.warp(x,z);b.pause(true);
    const y=Math.max(b.world.height(x,z),.4);
    c.position.set(x-5.15*dx,y+2.28,z-5.15*dz);
    c.lookAt(x,y+1.15,z);
    for(let i=0;i<3;i++)await new Promise(fn=>requestAnimationFrame(fn));
    // All comparisons occur synchronously within this evaluation: no game tick
    // or weather changes between renders. Compare *every* RGBA byte twice.
    const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
    const px=new Uint8Array(4),a=new Uint8Array(W*H*4),d=new Uint8Array(W*H*4);
    const sun=b.scene.children.find(l=>l.isDirectionalLight&&l.castShadow);
    const draw=(dst=px,forceShadow=false)=>{
      if(sun&&forceShadow)sun.shadow.needsUpdate=true;
      r.render(b.scene,c);
      gl.readPixels(0,0,dst===px?1:W,dst===px?1:H,gl.RGBA,gl.UNSIGNED_BYTE,dst);
    };
    const stats=()=>({calls:r.info.render.calls,triangles:r.info.render.triangles,...r.info.memory});
    const measure=()=>{
      const values=[];
      for(let i=0;i<frames;i++){const t=performance.now();draw();values.push(+(performance.now()-t).toFixed(2));}
      values.sort((a,b)=>a-b);
      return {...stats(),ms:values,medianMs:+((values[(frames-1)>>1]+values[frames>>1])/2).toFixed(2)};
    };
    const gpu=gl.getExtension('WEBGL_debug_renderer_info');
    const renderer=gpu?gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    const info={renderer,buffer:[W,H],eye:c.position.toArray(),quaternion:c.quaternion.toArray(),sunShadow:!!sun};
    const toggle=b.perf?.setCulling;
    toggle?.(false);draw(px,true);draw(a,true);
    info.unfiltered=measure();
    if(toggle){
      toggle(true);draw(d,true);
      const diff=()=>{let changed=0,maximum=0;
        for(let i=0;i<a.length;i+=4){
          const delta=Math.max(Math.abs(a[i]-d[i]),Math.abs(a[i+1]-d[i+1]),Math.abs(a[i+2]-d[i+2]),Math.abs(a[i+3]-d[i+3]));
          if(delta)changed++;maximum=Math.max(maximum,delta);
        }
        return {changed,maximum};
      };
      info.refreshedShadowDiff=diff();draw(d);info.cachedShadowDiff=diff();
      info.filtered=measure();info.lastFrame=b.perf.snapshot().culled;
    }
    info.glError=gl.getError();return info;
   }''',points[key]+[args.frames])
   cdp.send('HeapProfiler.collectGarbage')
   mem=cdp.send('Runtime.getHeapUsage')
   result['jsHeapUsedBytes']=mem['usedSize'];result['externalBackingBytes']=mem.get('backingStorageSize')
   samples.append({'pose':key,**result})
  print(json.dumps({'browser':br.version,'quality':args.quality,'method':'640x400 DPR 1, adaptive off. Direct scene, color draws; forced readback wall times on shared software rasterizer, not GPU FPS. GC before V8 heap/external backing sizes, not VRAM.', 'samples':samples,'errors':errors},ensure_ascii=False,indent=2))
  br.close()
  if errors or any(s['glError'] for s in samples):raise SystemExit(1)
finally:
 srv.shutdown()
