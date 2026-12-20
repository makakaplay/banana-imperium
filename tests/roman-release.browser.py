"""Solo Roman Empire acceptance and in-game screenshots. Usage: python FILE dist OUT."""
import functools, json, os, pathlib, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
d, dest = map(lambda value:pathlib.Path(value).resolve(),sys.argv[1:3])
dest.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(d)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/?test=1'
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=browser.new_page(viewport={'width':1024,'height':660})
  err=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.on('console',lambda msg:err.append(msg.text) if msg.type=='error' else None)
  p.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.68,shadows:false,adaptive:false}))')
  p.goto(url)
  def button(name):return p.get_by_role('button',name=name,exact=True)
  def wait(expr):
   try:p.wait_for_function(expr,timeout=18000)
   except Exception:
    print('WAIT',expr,p.evaluate('''()=>[__banana?.controller?.position.toArray(),__banana?.roman?.state.quests,document.querySelector('.prompt span')?.textContent,document.querySelector('.modal:not([hidden]) h2')?.textContent]'''),err,flush=True);raise
  def key(name):p.keyboard.press(name)
  def shot(name):p.screenshot(path=str(dest/(name+'.jpg')),type='jpeg',quality=92)
  def warp(x,z,yaw=0,region=None):
   p.evaluate('''async ([x,z,yaw,region])=>{if(region)await __banana.world.ensure(region);__banana.warp(x,z);__banana.controller.snapCamera(yaw,.18,4.7)}''',[x,z,yaw,region])
  def prompt(text):
   wait(f'document.querySelector(".prompt:not([hidden]) span")?.textContent?.includes({json.dumps(text)})')
  def enter(id,name,x,z):
   warp(x,z)
   prompt(name);key('KeyE')
   wait(f'__banana.romanRoom()==={json.dumps(id)}')
  def action(x,z,label,choice):
   warp(x,z);prompt(label);key('KeyE')
   p.locator('.modal:not([hidden]) [data-venue-choice="'+choice+'"]').click()
   wait('!!document.querySelector(".modal[hidden]")')
  def leave(id,x,z):
   warp(x,z+7.45);prompt('Выйти на улицу');key('KeyE');wait('!__banana.romanRoom()')
  button('Новая игра').click()
  wait('window.__banana?.roman?.ready && __banana.stats().frames>1')
  p.evaluate('__banana.ec.state.money=1800')
  p.evaluate('async()=>{await __banana.world.ensure("rome");return __banana.roman.state.v}')
  warp(335,-57,-1.23)
  wait('!!__banana.romanActivities && __banana.stats().drawCalls>0')
  for i,(x,z,label) in enumerate([(161,1.8,'Получить пропуск'),(239,-1,'Познакомиться'),(283,2,'Заверить пропуск')]):
   warp(x,z);prompt(label);key('KeyE')
   if i<2:wait('__banana.roman.state.quests.tasks.stranger?.step==='+str(i+1))
  wait('__banana.roman.state.quests.chapter===1')
  warp(335,-57,-1.23);shot('colosseum')
  warp(305,2,-1.55);shot('forum')
  key('KeyU')
  wait('!!document.querySelector(".re-banner")')
  p.locator('[data-re-tab=map]').click();p.get_by_label('Поиск места').fill('Колизей')
  button('Колизей · главный вход').wait_for()
  shot('map')
  p.evaluate('__banana.close()')
  wait('!!document.querySelector(".modal[hidden]")')
  print('PASS solo start, open Roman map, complete imperial chapter through three in-world objectives',flush=True)
  enter('palace','Императорский дворец',389,17)
  warp(740,-386,0)
  shot('palace')
  leave('palace',740,-390)
  enter('romeCafe','Банановое кафе',255,40)
  cash=p.evaluate('__banana.ec.state.money')
  vx,vz=p.evaluate('()=>{const p=__banana.controller.position;return [p.x,p.z-5.25]}')
  action(vx-3.6,vz+.6,'Столик I','smoothie')
  wait('__banana.roman.state.venues.served.romeCafe===1')
  assert p.evaluate('__banana.ec.state.money')==cash-5
  warp(vx,vz+4.4,0)
  shot('cafe')
  leave('romeCafe',vx,vz)
  print('PASS palace and café entry, physical table order, correct 5-denarii debit, safe exits',flush=True)
  warp(532,105,1.57,'pompei')
  wait('__banana.roman.state.cities.pompei')
  shot('pompeii')
  enter('pompeiBaths','Источники Помпей',546,111)
  vx,vz=p.evaluate('()=>{const p=__banana.controller.position;return [p.x,p.z-5.25]}')
  warp(vx+4,vz-2,0)
  wait('__banana.controller.state.swimming')
  shot('baths')
  leave('pompeiBaths',vx,vz)
  print('PASS Pompeii streamed, thermal pool enters actual swim mode, exit returns to exterior',flush=True)
  warp(236,111,1.57,'ostia');wait('__banana.roman.state.cities.ostia')
  shot('ostia')
  warp(541,-104,1.57,'capua');wait('__banana.roman.state.cities.capua')
  shot('capua')
  assert p.evaluate('__banana.save(true)')
  p.reload()
  button('Продолжить').click()
  wait('window.__banana?.roman?.state.cities.capua && __banana.roman.state.venues.served.romeCafe===1')
  assert p.evaluate('__banana.roman.state.quests.chapter')==1
  assert p.evaluate('__banana.ec.state.money')==cash-5
  assert not err,err
  print('PASS Capua and Ostia streamed, city/café/quest state and denarii restored, zero JS errors',flush=True)
  browser.close()
finally:
 server.shutdown()
