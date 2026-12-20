"""VITE_QA=1 npm run build; BANANA_CHROME=... python tests/rome-capital.browser.py dist /tmp/rome-captures
Warps start on public streets only. The real controller walks every doorway,
stair and checkpoint in the loaded world. Captures are live WebGL frames."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
from math import atan2,pi
import os,sys,json

dist=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(dist)))
url=f'http://127.0.0.1:{server.server_port}/?test=1'
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':960,'height':590})
  p.set_default_timeout(94000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
  p.add_init_script('''localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.86,adaptive:false,shadows:false,reduceFlashes:true,reduceMotion:true}));''')
  p.goto(url)
  p.get_by_role('button',name='Новая игра',exact=True).click()
  p.wait_for_function('window.__banana?.controller && window.__banana.living?.ready')
  p.evaluate('''async ()=>{await __banana.world.ensure('rome');await __banana.world.ensure('roman-vault')}''')
  def frames():
   p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))')
  def street(x,z,yaw=0):
   p.evaluate('''([x,z,yaw])=>{__banana.warp(x,z);__banana.controller.snapCamera(yaw,.15,5.25);}''',[x,z,yaw]);frames()
  def walk(*points):
   results=p.evaluate('''points=>{
    const c=__banana.controller, result=[]; c.clear();
    for(const [x,z] of points){
      const yaw=Math.atan2(x-c.position.x,z-c.position.z);
      c.snapCamera(yaw,.18,4.35);c.input.forward=1;c.input.sprint=true;
      for(let f=0; f<1400&&Math.hypot(x-c.position.x,z-c.position.z)>.17; f++) c.update(1/60);
      c.clear();for(let i=0;i<36;i++)c.update(1/60);
      const reached=Math.hypot(x-c.position.x,z-c.position.z)<.22;
      result.push({reached,pos:c.position.toArray(),target:[x,z]});if(!reached)break;
    } return result;
   }''',points)
   assert all(r['reached'] for r in results),results
   return results[-1]['pos']
  def shot(name,yaw,pitch=.15,d=5):
   p.evaluate('''([yaw,pitch,d])=>__banana.controller.snapCamera(yaw,pitch,d)''',[yaw,pitch,d]);frames()
   p.screenshot(path=str(out/(name+'.jpg')),quality=95)
   print(name,p.evaluate('''()=>[__banana.controller.position.toArray(),document.querySelector('.prompt:not([hidden])')?.textContent]'''),flush=True)
  street(335,-5,pi)
  walk((335,-25));shot('entry',pi,-.235,6.6)
  walk((335,-57));shot('arena',-.41,-.112,6)
  q=.798
  position=walk((335+q*29.4/2**.5,-57+q*23.2/2**.5))
  assert position[1]>13.6,position
  shot('stand',-2.24,.42,4)
  street(381,-57)
  shot('pantheon',.08,-.25,8.941)
  walk((381,-39));shot('oculus',.95,-.464,6.4)
  walk((381,-26),(381,-14),(416,-14));shot('gallery',-.5,.005,3.8)
  street(355,44)
  walk((355,70),(358.6,76),(358.6,100),(375,100),(378,93),(385,90),(387,90));shot('start',1.45,.071,7.53)
  walk((412,90),(436,90),(444,94),(446,100),(443,107),(436,110),(409,110),(385,110),(378,107),(375,100),(378,93),(385,90),(387,90))
  print('PASS lap on foot, real controller (not a chariot race)',flush=True)
  assert not errors,errors
  br.close()
finally:server.shutdown()
