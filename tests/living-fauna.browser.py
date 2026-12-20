"""QA build: VITE_QA=1 npm run build
BANANA_CHROME=... python tests/living-fauna.browser.py dist /tmp/bi-fauna
The QA hook seeds a bag and a plot, and warps to the habitat. The real touch
controls and keyboard perform observation, pet adoption, play and walk.
"""
import json, os, sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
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
  p=br.new_page(viewport={'width':860,'height':520},has_touch=True)
  p.set_default_timeout(21500)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
  p.add_init_script('''localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.79,adaptive:false,shadows:false,reduceFlashes:true,reduceMotion:true}));''')
  p.goto(url)
  def wait(js):p.wait_for_function(js,timeout=29000)
  def js(expr):return p.evaluate('()=>'+expr)
  def warp(x,z,yaw=0):
   p.evaluate('''async ([x,z,yaw])=>{if(x< -130||x>110)await __banana.world.ensure(x< -130?"jungle":"rome");__banana.warp(x,z);__banana.controller.snapCamera(yaw,.145,4.35);}''',[x,z,yaw])
   p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))')
  def shot(name):p.screenshot(path=str(out/(name+'.jpg')),quality=91)
  def btn(title):return p.get_by_role('button',name=title,exact=True)
  try:
   btn('Новая игра').click()
   wait('window.__banana?.fauna && __banana.living?.ready')
   js('''{__banana.ec.state.containers.bag.ordinary=2;__banana.ec.state.money=700}''')
   warp(-416.7,30.8)
   wait('__banana.livingAPI.nearAnimal?.species==="macaque"')
   print('Village:',js('[__banana.livingAPI.nearAnimal,__banana.fauna.stats(),document.querySelector(".prompt")?.textContent]'),flush=True)
   shot('village')
   p.keyboard.press('KeyE')
   wait('!!__banana.living.state.discoveries.macaque')
   p.keyboard.press('Shift+KeyG')
   btn('Угостить своим бананом').tap()
   wait('__banana.living.state.wildlife.village?.fed===1')
   assert js('__banana.ec.state.containers.bag.ordinary')==1
   btn('Погладить').tap()
   wait('__banana.living.state.wildlife.village?.pet===1')
   p.keyboard.press('Escape')
   warp(-422.25,34.8)
   p.keyboard.press('Shift+KeyG')
   btn('Собрать цветок').tap()
   wait('__banana.living.state.wildlife.blossom?.picked===1')
   p.keyboard.press('Escape')
   print('Wildlife: keyboard observation, feed debit, touch pet, herbarium OK',flush=True)
   warp(-441,42.5)
   assert js("__banana.sweet.run('plotBuy',['jungle']).ok")
   assert js("__banana.sweet.run('kitBuy',['jungle','hut']).ok")
   wait('__banana.sweetScene.sheltered(__banana.sweetScene.coord("jungle"))')
   assert not js('__banana.sweetScene.sheltered(__banana.sweetScene.coord("jungle",5.2,0))')
   js("__banana.sweet.open('pets','jungle')")
   wait('document.querySelectorAll("[data-life-op=adopt]").length===7')
   p.set_viewport_size({'width':390,'height':820})
   p.locator('[data-life-op=adopt]').nth(3).tap()
   wait('!!__banana.sweet.state.life.pets.cat')
   p.locator('[data-life-op=play]').first.tap()
   wait('__banana.sweet.state.life.pets.cat.bond===3')
   shot('care')
   p.locator('[data-life-op=walk]').first.tap()
   wait('__banana.sweet.state.life.pets.cat.walker==="host"')
   p.keyboard.press('Escape')
   p.set_viewport_size({'width':860,'height':520})
   warp(-419,33)
   wait('__banana.scene.getObjectByName("На прогулке · cat")?.visible')
   shot('walk')
   assert js('__banana.save(true)')
   print('Touch adoption, play, walk and indoor shelter checks OK',flush=True)
   p.reload();btn('Продолжить').click()
   wait('window.__banana?.fauna && __banana.living?.ready')
   assert js('__banana.sweet.state.life.pets.cat.walker==="host"')
   assert js('__banana.living.state.wildlife.village.fed===1 && __banana.living.state.wildlife.blossom.picked===1')
   assert not errors,errors
   print('Saved + loaded with no errors',flush=True)
  finally:
   print('Errors',errors,flush=True)
   if not p.is_closed():
    print('Last',js('''[window.__banana?.controller.position.toArray(),window.__banana?.livingAPI.nearAnimal,document.querySelector('.prompt')?.textContent]'''),flush=True)
    shot('last')
   br.close()
finally:server.shutdown()
