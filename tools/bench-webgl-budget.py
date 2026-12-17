"""Tally storage requested from the game's WebGL2 context (QA only).
This is a logical allocation count, not physical video RAM. Shader programs,
driver bookkeeping and the browser framebuffer are deliberately not estimated.
python tools/bench-webgl-budget.py qa/rc2 --chromium /tmp/chromium
"""
import argparse,functools,json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('dist',type=Path)
ap.add_argument('--chromium',default=os.getenv('CHROMIUM_BIN') or None)
ap.add_argument('--quality',choices=['low','medium','high','ultra'],default='low')
args=ap.parse_args()
assert (args.dist/'index.html').is_file()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/favicon.ico':
   self.send_response(204);self.end_headers();return
  super().do_GET()
# Only this loopback QA document is instrumented, not the production bundle.
probe="""(()=>{
  const p=WebGL2RenderingContext.prototype, live=new Set(), byHandle=new WeakMap();
  const formats=new Map(), unsupported={};
  for(const [bytes,keys] of [
    [1,'R8 R8UI R8I STENCIL_INDEX8'],
    [2,'RG8 R16F RGB565 RGB5_A1 RGBA4 DEPTH_COMPONENT16'],
    [3,'RGB8 SRGB8 DEPTH_COMPONENT24'],
    [4,'RGB10_A2 RGBA8 SRGB8_ALPHA8 RG16F R32F DEPTH24_STENCIL8 DEPTH_COMPONENT32F R11F_G11F_B10F'],
    [6,'RGB16F'],[8,'RGBA16F RG32F DEPTH32F_STENCIL8'],[12,'RGB32F'],[16,'RGBA32F']
  ])for(const k of keys.split(' '))if(p[k]!=null)formats.set(p[k],bytes);
  const omit=key=>{unsupported[key]=(unsupported[key]||0)+1;};
  function track(handle,kind,size){
    if(!handle||!Number.isFinite(size)){omit(kind);return;}
    const old=byHandle.get(handle);
    if(old)live.delete(old);
    const rec={ref:new WeakRef(handle),kind,size};
    byHandle.set(handle,rec);live.add(rec);
  }
  function tap(method,observe){
    const original=p[method];
    p[method]=function(...args){
      const ret=original.apply(this,args);observe.apply(this,args);return ret;
    };
  }
  // bindBuffer immediately precedes each allocation in Three. Query the actual
  // binding anyway, including VAO-dependent element arrays.
  tap('bufferData',function(target,source,usage,offset=0,length=0){
    const binding=target===this.ARRAY_BUFFER?this.ARRAY_BUFFER_BINDING:
      target===this.ELEMENT_ARRAY_BUFFER?this.ELEMENT_ARRAY_BUFFER_BINDING:
      target===this.UNIFORM_BUFFER?this.UNIFORM_BUFFER_BINDING:0;
    if(!binding){omit('buffer target '+target);return;}
    const bytes=typeof source==='number'?source:length?
      length*(source.BYTES_PER_ELEMENT||1):source.byteLength-offset*(source.BYTES_PER_ELEMENT||1);
    track(this.getParameter(binding),'buffer',bytes);
  });
  tap('texStorage2D',function(target,levels,format,w,h){
    const bpp=formats.get(format);
    if(!bpp){omit('texture format '+format);return;}
    const cube=target===this.TEXTURE_CUBE_MAP;
    let bytes=0;
    for(let i=0;i<levels;i++){
      bytes+=w*h*bpp*(cube?6:1);w=Math.max(1,w>>1);h=Math.max(1,h>>1);
    }
    const handle=this.getParameter(cube?this.TEXTURE_BINDING_CUBE_MAP:this.TEXTURE_BINDING_2D);
    track(handle,'texture',bytes);
  });
  function attachment(gl,format,w,h,samples){
    const bpp=formats.get(format);
    if(!bpp){omit('renderbuffer format '+format);return;}
    track(gl.getParameter(gl.RENDERBUFFER_BINDING),'renderbuffer',bpp*w*h*Math.max(1,samples));
  }
  tap('renderbufferStorage',function(t,f,w,h){attachment(this,f,w,h,1);});
  tap('renderbufferStorageMultisample',function(t,s,f,w,h){attachment(this,f,w,h,s);});
  for(const key of ['deleteBuffer','deleteTexture','deleteRenderbuffer'])
    tap(key,function(obj){live.delete(byHandle.get(obj));byHandle.delete(obj);});
  for(const key of ['texImage2D','texImage3D','texStorage3D','compressedTexImage2D','compressedTexImage3D'])
    tap(key,()=>omit(key));
  window.readStorage=()=>{
    const sizes={buffer:0,texture:0,renderbuffer:0},counts={buffer:0,texture:0,renderbuffer:0};
    for(const entry of live){
      if(!entry.ref.deref()){live.delete(entry);continue;}
      sizes[entry.kind]+=entry.size;counts[entry.kind]++;
    }
    return {sizes,counts,logicalBytes:sizes.buffer+sizes.texture+sizes.renderbuffer,
      otherCalls:{...unsupported}};
  };
})();"""
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info','--disable-dev-shm-usage'])
  pg=br.new_page(viewport={'width':640,'height':400},device_scale_factor=1)
  cdp=pg.context.new_cdp_session(pg);errors=[]
  pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and 'favicon' not in msg.text else None)
  pg.add_init_script(probe+';localStorage.setItem("banana-imperium/settings",JSON.stringify('+json.dumps({'quality':args.quality,'resolution':.65,'adaptive':False})+'));')
  pg.goto(f'http://127.0.0.1:{srv.server_port}/?mode=survey&test=1')
  pg.wait_for_function('window.__banana?.stats().frames>1',timeout=120000)
  samples=[]
  for key,x,z in [('jungle',-420,32),('sea',-25,0),('rome',245,-6),('far-rome',499,-64),('jungle',-420,32)]:
   pg.evaluate('''async ([id,x,z])=>{
    const b=window.__banana;
    b.close();if(id==='jungle'||id==='rome')await b.world.ensure(id);
    b.warp(x,z);b.pause(true);
    const y=Math.max(b.world.height(x,z),.4);
    b.camera.position.set(x-6,y+3.1,z+.8);b.camera.lookAt(x+8,y+1,z);
    for(let i=0;i<2;i++)await new Promise(fn=>requestAnimationFrame(fn));
   }''',[key,x,z])
   cdp.send('HeapProfiler.collectGarbage')
   data=pg.evaluate('''()=>{
    const r=__banana.renderer,g=r.getContext();
    return {...readStorage(),buffer:[g.drawingBufferWidth,g.drawingBufferHeight],renderer:{...r.info.memory},glError:g.getError()};
   }''')
   samples.append({'zone':key,**data})
  print(json.dumps({'browser':br.version,'quality':args.quality,'method':'SwiftShader WebGL2, GC before sampling. Live buffers, immutable texture mip chains, renderbuffer requests. Excludes mutable/other calls listed, driver allocations, programs, framebuffer, padding and compression. Not physical VRAM.', 'samples':samples,'errors':errors},ensure_ascii=False,indent=2))
  br.close()
  if errors or any(s['glError'] for s in samples):raise SystemExit(1)
finally:
 srv.shutdown()
