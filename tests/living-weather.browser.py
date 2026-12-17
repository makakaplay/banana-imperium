"""Real UI/rendering regression check. Build with VITE_QA=1 before running:
BANANA_CHROME=... python tests/living-weather.browser.py dist /tmp/weather-shots

QA helpers position the boat and advance the local world clock; weather,
cloud shader, audio, HUD, input, and movement use the normal-game code.
No external service, prior save or physical device required.
"""
import json, os, sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright

dist=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve();out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(dist)))
url=f'http://127.0.0.1:{server.server_port}/?test=1'
Thread(target=server.serve_forever,daemon=True).start()
errors=[]; samples=[]
def ok(*s):print('PASS',*s,flush=True)
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME'),args=[
   '--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':924,'height':552})
  p.set_default_timeout(62000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
  p.add_init_script('''if(!localStorage.getItem('banana-imperium/settings'))localStorage.setItem('banana-imperium/settings',JSON.stringify({
    quality:'low',resolution:.77,adaptive:false,shadows:false,particles:.75,water:.7,
    volume:.65,music:0,effects:0,ambient:.77,reduceFlashes:false,reduceMotion:false}));
    // Count actual Web Audio nodes; use the browser implementation unchanged.
    window.oscillatorCount=0;
    const oscillator=AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator=function(){oscillatorCount++;return oscillator.call(this)};
  ''')
  p.goto(url)
  def wait(js):return p.wait_for_function(js,timeout=43000)
  def run(js):return p.evaluate('()=>'+js)
  def btn(title):return p.get_by_role('button',name=title,exact=True)
  def advance(t):
   p.evaluate('t=>__banana.advance(t-__banana.ec.state.time)',t)
   wait('__banana.livingAPI.time>='+str(t))
  def shot(name):
   p.screenshot(path=str(out/(name+'.jpg')),quality=91)
   r=run('''({weather:__banana.livingAPI.climate.id, time:__banana.livingAPI.time,
    sky:sky.uClimate.value.toArray(),coverage:sky.uWeather.value.toArray(),
    arc:sky.uLiving.value.x, rain:rain.visible, count:rain.geometry.drawRange.count,
    stats:__banana.stats()})''')
   samples.append(r);print(name,r,flush=True)
  btn('Новая игра').click()
  wait('window.__banana?.living?.ready && __banana?.stats().frames>3')
  run('''{const t=__banana;t.living.state.seed=57;
   window.sky=t.scene.getObjectByName('Небо • Mare incognitum').material.uniforms;
   window.rain=t.scene.getObjectByName('Дождь');
   window.ocean=t.scene.getObjectByName('Mare • shelf and open sea').material.uniforms;}''')
  p.keyboard.press('KeyW')
  wait('__banana.livingAPI.climate.id==="clear"')
  assert not errors,errors
  assert run('sky.uWeather.value.w')==1
  shot('01-village')
  run('''{__banana.livingAPI.cue('animal',{species:'frog',distance:2,pan:.15});}''')
  wait('window.oscillatorCount>0')
  ok('Audible animal oscillator scheduled with both music and action effects muted')
  advance(155)
  wait('__banana.livingAPI.climate.id==="downpour" && sky.uWeather.value.y>.67 && rain.visible')
  shot('02-downpour')
  assert run("!!__banana.scene.getObjectByName('Лепестки • дождевые всплески').visible")
  p.keyboard.press('Escape');btn('Настройки').click()
  def slider(label,value):
   w=p.get_by_role('slider',name=label,exact=True)
   w.evaluate('(el,v)=>{el.value=String(v);el.dispatchEvent(new Event("input",{bubbles:true}))}',value)
  slider('Интенсивность погоды',0)
  slider('Качество облаков',.8)
  slider('Окружающие звуки',0)
  p.get_by_role('checkbox',name='Ослабить вспышки молний').check()
  p.keyboard.press('Escape')
  wait('sky.uWeather.value.w===4&&!rain.visible')
  assert run('__banana.livingAPI.climate.rain')>.6
  assert run('JSON.parse(localStorage.getItem("banana-imperium/settings")).ambient')==0
  ok('Visible settings hide rain but retain physical rainfall; independent cloud quality and ambient levels')
  p.keyboard.press('Escape');btn('Настройки').click()
  slider('Интенсивность погоды',1);slider('Окружающие звуки',.73)
  p.keyboard.press('Escape')
  wait('rain.visible')
  run('''{const t=__banana;t.warp(-169,0);t.board();t.testSail(7);}''')
  wait('__banana.isAboard() && __banana.livingAPI.region==="sea"')
  advance(799)
  wait('__banana.livingAPI.climate.id==="rainbow" && sky.uLiving.value.x>.85')
  run('''{const t=__banana,s=sky.uSun.value;
    t.boat.yaw=t.controller.yaw=Math.atan2(-s.x,-s.z);t.controller.snapCamera(t.boat.yaw,-.183,7.8);}''')
  wait('sky.uLiving.value.x>.93')
  shot('03-rainbow')
  advance(1065)
  wait('__banana.livingAPI.climate.id==="storm" && ocean.uClimate.value.y>.8 && sky.uWeather.value.y>.84')
  run('''{__banana.boat.yaw=__banana.controller.yaw=1.5708;__banana.controller.snapCamera(1.5708,.039,8.2);}''')
  x=run('__banana.boat.x')
  p.keyboard.down('w')
  wait('__banana.boat.x>'+str(x+1.25))
  p.keyboard.up('w')
  assert run('sky.uClimate.value.z')==0
  assert run('__banana.boat.climate.cruise')==.84
  assert run('ocean.uRain.value')>.7
  shot('04-squall')
  assert not errors,errors
  ok('Sailed under the actual storm sky with reduced flashes and matching ocean uniforms')
  assert run('__banana.save(true)')
  p.reload();btn('Продолжить').click()
  wait('window.__banana?.living?.ready && __banana?.stats().frames>3')
  assert run('__banana.living.state.seed')==57
  assert run('__banana.livingAPI.climate.id')=='storm'
  assert run('JSON.parse(localStorage.getItem("banana-imperium/settings")).reduceFlashes')
  assert not errors,errors
  ok('Weather and accessibility setting restored from the saved game, no script or shader errors')
  br.close()
finally:
 (out/'results.json').write_text(json.dumps({'samples':samples,'errors':errors},ensure_ascii=False,indent=2))
 server.shutdown()
