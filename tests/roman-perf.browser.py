"""Comparable local WebGL2 runs: VITE_QA=1 npm run build; python tests/roman-perf.browser.py dist out-file.json.
Run both releases on the same host/browser. Frames include a 1px synchronous readback
to include software GPU work, NOT a measurement of production/mobile FPS."""
import os,sys,pathlib,time,json,threading,statistics
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
source=pathlib.Path(sys.argv[1]).resolve(); out=pathlib.Path(sys.argv[2])
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(source)))
threading.Thread(target=server.serve_forever,daemon=True).start()
report={'engine':'Chromium, SwiftShader, readback 1×1 each frame','viewport':[640,400],'errors':[],'scenes':[]}
def error(e): report['errors'].append(str(e));print('ERROR',e,flush=True)
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
  p=br.new_page(viewport={'width':640,'height':400},device_scale_factor=1)
  p.on('pageerror',error); p.on('console',lambda msg:error(msg.text) if msg.type=='error' else None)
  p.add_init_script('''localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.65,adaptive:false,shadows:false,post:'off',aa:'off'}))''')
  p.goto('http://127.0.0.1:'+str(server.server_port)+'/?test=1')
  start=time.monotonic()
  p.get_by_role('button',name='Новая игра',exact=True).click()
  p.wait_for_function('window.__banana && __banana.stats().frames>=1',timeout=120000)
  start_elapsed=round(time.monotonic()-start,3)
  if p.evaluate('!!__banana.living'):
   p.wait_for_function('window.__banana?.town && window.__banana?.fauna',timeout=120000)
  report.update(version=br.version,start_s=start_elapsed,config=p.evaluate('''()=>{const r=__banana.renderer,g=r.getContext();return {GPU:g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),canvas:[g.drawingBufferWidth,g.drawingBufferHeight],dpr:r.getPixelRatio()}}'''))
  p.evaluate("""()=>{const t=__banana;t.ec.state.money=10000;if(t.tycoon?.ready){t.tycoon.run('brand',['shared','Navis Aurea','#4c7e71','☀']);t.tycoon.run('fund',['shared','wallet',8000]);for(const id of ['farm','factory','romeShop','port','romePort'])t.tycoon.run('buy',['shared',id]);}}""")
  for label,x,z,yaw,region in [('Roman market',244,-5,1.55,'rome'),('Imperial forum',290,7,1.55,'rome'),('Colosseum gates',335,-28,0,'rome'),('Ostia',236,111,1.57,'rome'),('Pompei',532,105,1.57,'rome'),('Capua',541,-104,1.57,'rome')]:
   row=p.evaluate('''async ([x,z,yaw,region])=>{
    const t=__banana, r=t.renderer, gl=r.getContext(), px=new Uint8Array(4), tick=()=>new Promise(requestAnimationFrame);
    if(region)await t.world.ensure(region);t.warp(x,z);t.controller.snapCamera(yaw,.21,5.3);
    const stamp=()=>{gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()};
    for(let i=0;i<6;i++){await tick();stamp()}
    let last=stamp(),ms=[],tris=[],calls=[];
    for(let i=0;i<9;i++){
      await tick();const now=stamp(),s=t.stats();ms.push(+(now-last).toFixed(2));last=now;
      tris.push(s.triangles);calls.push(s.drawCalls);
    }
    return {ms,tris,calls,position:t.controller.position.toArray(),memory:{...r.info.memory},heap:performance.memory?.usedJSHeapSize};
   }''',[x,z,yaw,region])
   row.update(label=label,median_ms=statistics.median(row['ms']),median_tris=statistics.median(row['tris']),median_calls=statistics.median(row['calls']))
   print(label,row['median_ms'],row['median_tris'],row['median_calls'],flush=True)
   report['scenes'].append(row)
  if os.environ.get('LW_SUSTAIN'):
   report['sustain']=p.evaluate('''async () => {
    const t=__banana,r=t.renderer,read=()=>({calls:r.info.render.calls,geometry:r.info.memory.geometries,textures:r.info.memory.textures,
      heap:performance.memory?.usedJSHeapSize,frame:t.stats().frames,fauna:t.fauna?.stats?.()});
    await t.world.ensure('rome');t.warp(294,7);await new Promise(r=>setTimeout(r,2000));
    const a=read();await new Promise(r=>setTimeout(r,10500));return {first:a,last:read()}
   }''')
  br.close()
finally:
 server.shutdown()
 out.write_text(json.dumps(report,indent=2))
assert not report['errors']
