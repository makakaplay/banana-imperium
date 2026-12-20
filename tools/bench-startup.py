"""Factory-cold browser contexts, Windows/phone behavior is not inferred."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import argparse,functools,json,threading,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('dist',type=Path);ap.add_argument('--chromium',default='/tmp/chromium');ap.add_argument('--trials',type=int,default=3);a=ap.parse_args()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
errors=[];samples=[]
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for i in range(a.trials):
  c=br.new_context(viewport={'width':768,'height':465},device_scale_factor=1);p=c.new_page()
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and 'favicon' not in msg.text else None)
  c.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false}));')
  p.goto(f'http://127.0.0.1:{srv.server_port}',wait_until='domcontentloaded')
  p.get_by_role('button',name='Новая игра',exact=True).wait_for(timeout=90000)
  menu=p.evaluate('''async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const p=performance.getEntriesByName('first-contentful-paint')[0];return p?.startTime??performance.now();}''')
  p.evaluate('''()=>document.querySelector('.menu .gold-button').addEventListener('click',()=>performance.mark('bi-user-start'),{once:true})''')
  p.get_by_role('button',name='Новая игра',exact=True).click(timeout=90000)
  p.get_by_text('Осмотрись в деревне',exact=True).wait_for(timeout=90000)
  game=p.evaluate('''()=>performance.now()-(performance.getEntriesByName('bi-user-start')[0]?.startTime??0)''')
  samples.append({'menuMs':round(menu,2),'fromClickToQuestMs':round(game,2)})
  c.close()
 print(json.dumps({'browser':br.version,'method':'loopback, 768×465, low .65 DPR, Chromium SwiftShader; clean browser contexts','bundleBytes':sum(f.stat().st_size for f in a.dist.rglob('*') if f.is_file()),'samples':samples,'median':{k:statistics.median(s[k] for s in samples) for k in samples[0]},'errors':errors},indent=2))
 br.close()
 if errors:raise SystemExit(1)
srv.shutdown()
