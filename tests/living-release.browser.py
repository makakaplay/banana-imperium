"""Playable v2.7 checkpoints. Requires the 2.6.0 host fixture from
living-legacy.browser.py. Test movement helpers position the player at the
start of roaming and festival segments; actual E/touch handlers mutate the
world. SwiftShader is used for screenshots, not physical-device claims."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,os,json
dist=Path(sys.argv[1]).resolve(); legacy=json.loads(Path(sys.argv[2]).read_text())
out=Path(sys.argv[3]).resolve();out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(dist)))
url=f'http://127.0.0.1:{server.server_port}/?test=1'
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
def ok(*s):print('PASS',*s,flush=True)
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':1020,'height':660},has_touch=True)
  p.set_default_timeout(39000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
  p.add_init_script('''localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.7,adaptive:false,shadows:false,reduceFlashes:true,reduceMotion:true}));''')
  p.goto(url)
  original=json.dumps({'version':1,'savedAt':legacy['savedAt'],'data':legacy['data']},separators=(',',':'),ensure_ascii=False)
  p.evaluate('value=>localStorage.setItem("banana-imperium/normal",value)',original);p.reload()
  def btn(title):return p.get_by_role('button',name=title,exact=True)
  def wait(js):
   try:return p.wait_for_function(js,timeout=42000)
   except Exception:
    print('WAIT',js,'JS',errors,flush=True)
    print(p.evaluate('''()=>window.__banana&&[__banana.controller.position.toArray(),__banana.livingAPI.phenomena,__banana.livingAPI.nearAnimal,__banana.living.state.discoveries,document.querySelector('.prompt')?.textContent]'''),flush=True)
    raise
  def js(expr):return p.evaluate('()=>'+expr)
  def warp(x,z,yaw=0):
   p.evaluate('async ([x,z,yaw])=>{if(x< -130||x>110)await __banana.world.ensure(x< -130?"jungle":"rome");__banana.warp(x,z);__banana.controller.snapCamera(yaw,.21,5.4);}',[x,z,yaw])
  def shot(name):p.screenshot(path=str(out/(name+'.jpg')),quality=87)
  def advance(n):p.evaluate('s=>__banana.advance(s)',n);p.wait_for_timeout(300)
  btn('Продолжить').click()
  wait('window.__banana?.fauna && __banana?.town && __banana?.living?.ready')
  assert js('localStorage.getItem("banana-imperium/normal/pre-living")')==original
  assert js('__banana.sweet.state.life.pets.capybara?.name')=='Лея'
  assert js('!!__banana.tycoon.state.orgs.shared.sites.farm')
  assert js('__banana.ec.state.ships.includes("trade")')
  ok('migrated genuine v2.6.0 slot; bytes, company, boat, pet')
  p.keyboard.press('KeyG');p.get_by_role('heading',name='События мира',exact=True).wait_for()
  p.get_by_text('Банановый фестиваль',exact=True).first.wait_for()
  shot('calendar')
  p.keyboard.press('Escape')
  ev=js('__banana.livingAPI.events.find(x=>x.kind==="bananaFest")')
  assert ev,js('__banana.livingAPI.events.map(x=>x.kind)')
  before=js('__banana.ec.state.money')
  for i,q in enumerate(ev['stations']):
   warp(q['x'],q['z'],.1)
   wait('document.querySelector(".prompt:not([hidden]) span")?.textContent?.includes('+json.dumps(q['label'].split(' • ')[0])+')')
   if i==0:shot('festival')
   p.keyboard.press('KeyE')
   wait('__banana.living.state.events['+json.dumps(ev['id'])+']?.step==='+str(i+1))
  assert js('__banana.ec.state.money')==before+ev['reward']
  assert js('__banana.living.run("event.claim",['+json.dumps(ev['id'])+']).ok')==False
  ok('world props + keyboard E completed festival, one payout and reputation')
  # Thermal spring is an existing seaside exploration landmark, not a menu-only achievement.
  warp(-4,-170)
  wait('__banana.livingAPI.phenomena.includes("thermal")')
  p.keyboard.press('Shift+KeyG');p.get_by_role('heading',name='Журнал натуралиста',exact=True).wait_for()
  btn('Записать: Тёплый источник').click()
  wait('!!__banana.living.state.discoveries.nature_thermal')
  p.get_by_text('Тёплый источник',exact=True).wait_for()
  p.keyboard.press('Escape')
  warp(-416.5,29.8,-1.34)
  wait('!!__banana.livingAPI.nearAnimal')
  hit=js('__banana.livingAPI.nearAnimal')
  assert hit['actions'] and 'wild.observe' in hit['actions'],hit
  before=js('Object.keys(__banana.living.state.discoveries).length')
  p.set_viewport_size({'width':390,'height':810})
  btn('События мира').tap();btn('Журнал натуралиста').tap()
  btn('Наблюдать').tap()
  wait('Object.keys(__banana.living.state.discoveries).length>'+str(before))
  assert p.evaluate('''()=>{const el=document.querySelector('[data-panel=living].sheet-body');return el.scrollWidth-el.clientWidth<=1;}''')
  shot('mobile-naturalist')
  p.keyboard.press('Escape')
  for _ in range(24):
   if js('__banana.livingAPI.climate.rain')>=.64:break
   advance(55)
  assert js('__banana.livingAPI.climate.rain')>=.64
  p.set_viewport_size({'width':1020,'height':660});shot('rain')
  assert js('__banana.save(true)')
  p.reload();btn('Продолжить').click()
  wait('window.__banana?.living?.ready')
  assert js('!!__banana.living.state.discoveries.nature_thermal')
  assert js('__banana.living.state.rewards.town_bananaFest')==1
  assert js('__banana.sweet.state.life.pets.capybara?.name')=='Лея'
  assert not errors,errors
  ok('weather advances, touch journal works in 390px, season and finds persist, no JS errors')
  br.close()
finally: server.shutdown()
