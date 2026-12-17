"""Town render + interaction test. Build with VITE_QA=1 npm run build, then
BANANA_CHROME=... python tests/living-town.browser.py dist /tmp/town-captures
Warps and day offsets are test-only. E and the prompt use the actual game UI.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,os,json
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
  p.set_default_timeout(39000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
  p.add_init_script('''localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.86,adaptive:false,shadows:false,reduceFlashes:true,reduceMotion:true}));''')
  p.goto(url)
  def wait(js):
   try: p.wait_for_function(js,timeout=24000)
   except:
    print('FAIL',js,errors,p.evaluate('''()=>[window.__banana?.controller.position.toArray(),document.querySelector('.prompt')?.textContent,window.__banana?.livingAPI.events.map(e=>e.id)]'''),flush=True)
    raise
  def js(expr):return p.evaluate('()=>'+expr)
  def warp(x,z,yaw=0):
   p.evaluate('''async ([x,z,yaw])=>{if(x< -130||x>110)await __banana.world.ensure(x< -130?"jungle":"rome");else await __banana.world.ensure("hearts");__banana.warp(x,z);__banana.controller.snapCamera(yaw,.145,5.1);}''',[x,z,yaw])
   p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))')
  def shot(name):
   p.screenshot(path=str(out/(name+'.jpg')),quality=91)
   print(name,js('''__banana.scene.getObjectByName('Поселения • праздники').children.filter(q=>q.visible).map(q=>q.name.split('• ')[1]+':'+q.count)'''),flush=True)
  def now(t):
   p.evaluate('''t=>{__banana.flags.dayOffset=t-__banana.ec.state.time}''',t)
   wait(f'__banana.livingAPI.time>={t}')
  p.get_by_role('button',name='Новая игра',exact=True).click()
  wait('window.__banana?.town && window.__banana.living?.ready')
  shot('entry')
  warp(-425,28);shot('banana')
  warp(-411,31)
  wait('document.querySelector(".prompt:not([hidden]) span")?.textContent?.includes("Тала")')
  p.keyboard.press('KeyE')
  wait('document.querySelector(".toast")?.textContent.includes("Тала")')
  print('PASS dialogue',js('document.querySelector(".toast").textContent'),flush=True)
  warp(-409.7,31)
  wait('document.querySelector(".prompt:not([hidden]) span")?.textContent?.includes("отборный банан")')
  before=js('__banana.ec.state.money')
  p.keyboard.press('KeyE')
  wait('document.querySelector(".toast")?.textContent?.includes("денариев")')
  assert js('__banana.ec.state.money')==before
  print('PASS denied insufficient vendor money',flush=True)
  for day,x,z,name,kind in [(1,231,3,'rome','romanFair'),(2,-197,1,'ocean','oceanFest'),(3,-345,66,'harvest','harvestFest'),(4+js('__banana.livingAPI.state.seed%2'),9,171,'lantern','lanternFest')]:
   now(780*day+(403 if name=='lantern' else 41))
   warp(x,z)
   wait('__banana.livingAPI.events.some(e=>e.kind==='+json.dumps(kind)+')')
   wait('__banana.scene.getObjectByName('+json.dumps('Площадь • prop.'+kind)+')?.visible')
   shot(name)
  assert not errors,errors
  print('PASS all five festival renders and no JS error')
  br.close()
finally:server.shutdown()
