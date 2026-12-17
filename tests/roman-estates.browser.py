"""Furnished deed, 3D editor placement, save & restore. VITE_QA=1, pass dist and output folders."""
import functools, json, os, pathlib, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
d,dest=(pathlib.Path(a).resolve() for a in sys.argv[1:3])
dest.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(d)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/?test=1'
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':1050,'height':710},has_touch=True)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
  p.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.7,shadows:false,adaptive:false}))')
  p.set_default_timeout(22000)
  p.goto(url)
  def shot(name):p.screenshot(path=str(dest/(name+'.jpg')),type='jpeg',quality=90)
  def wait(expr):p.wait_for_function(expr)
  def tap(s):p.locator(s).tap()
  def button(name):p.get_by_role('button',name=name,exact=True).tap()
  own='__banana.sweet.state.build.owned.pompei'
  try:
   button('Новая игра')
   wait('window.__banana?.sweet?.ready && __banana.stats().frames>1')
   p.evaluate('''async()=>{const t=__banana;t.ec.state.money=1800;await t.world.ensure("pompei");t.warp(532,129);t.sweet.open("realty","pompei")}''')
   tap('.sh-lot[data-region="pompei"] .gold-button')
   wait(own+'?.estate==="pompei"')
   assert p.evaluate('__banana.ec.state.money')==860
   tap('.sh-lot[data-region="pompei"] .gold-button')
   p.locator('.cb-stage canvas').wait_for()
   tap('[data-action="home"]');tap('[data-action="top"]')
   tap('[data-cat="roman"]');tap('[data-card="rLamp"]')
   b=p.locator('.cb-stage canvas').bounding_box()
   w,h=b['width'],b['height']
   scale=h/(1.026*max(18+.95,18*h/w+.45))
   p.touchscreen.tap(b['x']+w/2-5.5*scale,b['y']+h/2-4.5*scale)
   shot('pompei-editor')
   tap('[data-action="confirm"]')
   wait(own+'.objects.at(-1)?.kind==="rLamp"')
   assert p.evaluate('__banana.ec.state.money')==844
   purchased=p.evaluate(own)
   tap('[data-action="exit"]')
   wait('!document.querySelector(".modal:not([hidden]) .cb-stage")')
   p.evaluate('__banana.warp(532,132);__banana.controller.snapCamera(Math.PI,.27,5.6)')
   p.wait_for_timeout(480);shot('pompei-villa')
   assert p.evaluate('__banana.save(true)')
   p.reload();button('Продолжить')
   wait('window.__banana?.sweet?.ready && '+own+'?.estate==="pompei"')
   assert purchased==p.evaluate(own)
   assert p.evaluate('__banana.ec.state.money')==844
   assert not errors,errors
   print(json.dumps({'estate':'pompei','items':len(purchased['objects']),'balance':844,'pointer':'touch','persisted':True,'errors':errors}))
  except Exception:
   print(errors,p.evaluate('''()=>[document.querySelector(".cb-hint")?.textContent,document.querySelector(".sh-lot")?.textContent,window.__banana?.ec?.state.money]'''),flush=True)
   shot('error');raise
  finally:br.close()
finally:server.shutdown()
