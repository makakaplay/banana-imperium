"""Reproducible, offline software rasterizer benchmark, not a physical device test.

Build: VITE_QA=1 npm run build -- --outDir /tmp/banana-bench
Run:   python tools/bench-performance.py /tmp/banana-bench --chromium /tmp/chromium
Needs Playwright Python and Chromium. Tests a QA-only build, never ships in game.
"""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import argparse, functools, json, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path=="/favicon.ico":
            self.send_response(204);self.end_headers();return
        super().do_GET()

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("dist",type=Path)
parser.add_argument("--chromium",default=os.getenv("CHROMIUM_BIN") or None)
parser.add_argument("--width",type=int,default=640)
parser.add_argument("--height",type=int,default=400)
parser.add_argument("--frames",type=int,default=12)
parser.add_argument("--quality",choices=["low","medium","high","ultra"],default="low")
parser.add_argument("--zone",choices=["jungle","rome","sea"],default="jungle")
parser.add_argument("--breakdown",action="store_true")
a=parser.parse_args()
assert a.frames>=4 and (a.dist / "index.html").is_file()
srv=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(a.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=a.chromium,headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        page=browser.new_page(viewport={"width":a.width,"height":a.height},device_scale_factor=1)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("console",lambda m: errors.append(m.text) if m.type=="error" and "favicon" not in m.text else None)
        page.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify('+json.dumps({"quality":a.quality,"resolution":1,"adaptive":False})+'))')
        page.goto("http://127.0.0.1:%s/?test=1&mode=normal"%srv.server_port)
        page.wait_for_function("window.__banana?.stats().frames>1",timeout=90000)
        data=page.evaluate("""async ({zone,frames,quality,breakdown})=>{
          const b=window.__banana, r=b.renderer, c=b.camera, gl=r.getContext();
          const ext=gl.getExtension('WEBGL_debug_renderer_info');
          const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
          const results={gpu,zone,quality,viewport:[innerWidth,innerHeight],samples:[]};
          // Include CPU + GPU synchronization. A 1-pixel read at the end of the
          // render frame prevents SwiftShader command queues from giving fake 60 Hz
          // bursts. This is a conservative benchmark, not live gameplay FPS.
          const pixel=new Uint8Array(4);
          results.synchronized=true;
          const render = r.render.bind(r);
          r.render=(...args)=>{
            const result=render(...args);
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
            return result;
          };
          const next=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
          if(zone==='rome'){await b.world.ensure('rome'); b.warp(245,-6);}
          if(zone==='sea') b.warp(-25,0);
          for(let i=0;i<5;i++)await next();
          const position=c.position.toArray(),quaternion=c.quaternion.toArray();
          const sizes=[];
          if(breakdown){
            b.scene.traverseVisible(o=>{if(!o.isMesh)return;
              const n=(o.geometry?.index?.count??o.geometry?.attributes.position?.count??0)/3*(o.count??1);
              if(n>2000)sizes.push([o.name||o.parent?.name||o.type,n,o.count??1]);});
            results.largest=sizes.sort((a,b)=>b[1]-a[1]).slice(0,20);
          }
          // Freeze simulation only: render the same camera, geometry and weather.
          b.pause(true);
          results.reference=position;
          for(const scale of [1,.65,1]){
            r.setPixelRatio(scale);
            for(let i=0;i<3;i++)await next();
            const durations=[]; let last=await next(), start=b.stats().frames;
            for(let i=0;i<frames;i++){const t=await next();durations.push(t-last);last=t;}
            const elapsed=durations.reduce((s,n)=>s+n,0), rendered=b.stats().frames-start;
            durations.sort((a,b)=>a-b);
            const dpos=Math.hypot(...position.map((x,i)=>x-c.position.toArray()[i]));
            const drot=Math.hypot(...quaternion.map((x,i)=>x-c.quaternion.toArray()[i]));
            results.samples.push({dpr:scale,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],rendered,
              meanMs:+(elapsed/frames).toFixed(2),medianMs:+durations[Math.floor(frames*.5)].toFixed(2),
              p95Ms:+durations[Math.ceil(frames*.95)-1].toFixed(2),fps:+(rendered*1000/elapsed).toFixed(2),
              calls:r.info.render.calls,triangles:r.info.render.triangles,
              textures:r.info.memory.textures,geometries:r.info.memory.geometries,poseDrift:+(dpos+drot).toFixed(3)});
            if(rendered<1)throw Error('Paused game suspended rendering. Benchmark requires live rendering.');
          }
          r.render=render;
          results.glError=gl.getError();
          if(results.glError!==gl.NO_ERROR)throw new Error('GL error '+results.glError);
          return results;
        }""",{"zone":a.zone,"frames":a.frames,"quality":a.quality,"breakdown":a.breakdown})
        print(json.dumps(dict(data,browser=browser.version,errors=errors),indent=2,ensure_ascii=False))
        browser.close()
        if errors: raise SystemExit(1)
finally:
    srv.shutdown()
