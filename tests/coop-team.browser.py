"""VITE_QA=1 npm run build; BANANA_CHROME=... python tests/coop-team.browser.py"""
import re, math, os, subprocess, time, urllib.request
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
port=int(os.environ.get('BANANA_QA_PORT','4255'))
origin=f'http://127.0.0.1:{port}/'
proc=subprocess.Popen(['node','server/coop.mjs','--port',str(port)],stdout=subprocess.DEVNULL)
errors=[]
try:
 for _ in range(90):
  try:
   urllib.request.urlopen(origin,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/bi23-browser/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
  def page():
   c=br.new_context(viewport={'width':670,'height':500})
   c.add_init_script('''if(location.protocol==='http:'||location.protocol==='https:')localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.55,adaptive:false}));
    Object.defineProperty(window,'__banana',{configurable:true,set(value){
     Object.defineProperty(window,'__banana',{value,configurable:true,writable:true});
     value.renderer.render=()=>{};
   }});''')
   p=c.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.on('console',lambda m: print(m.text,flush=True) if m.type=='error' else None)
   return c,p
  def btn(p,name):return p.get_by_role('button',name=name,exact=True)
  def wait(p,where,ms=20000):p.wait_for_function(where,timeout=ms)
  def code(inv):return parse_qs(urlparse(inv).query)['room'][0]
  hc,h=page()
  gc,g=page()
  for p in (h,g):
   p.goto(origin+'?test=1')
   p.evaluate('localStorage.setItem("banana-imperium/normal","sentinel")')
  btn(h,'Играть вдвоём').click()
  assert not btn(h,'Продолжить мир').is_visible()
  h.get_by_label('Ник',exact=True).fill('Капитан')
  btn(h,'Создать комнату').click()
  old=h.get_by_label('Приглашение').input_value(timeout=65000)
  btn(h,'Вернуться в игру').click()
  g.goto(old+'&test=1');g.get_by_label('Ник',exact=True).fill('Розочка')
  btn(g,'Войти по коду').click()
  wait(g,'__banana?.partner?.target?.profile?.name==="Капитан"',65000)
  wait(h,'__banana.partner.target?.profile?.name==="Розочка"',65000)
  campaign=h.evaluate('__banana.coop.campaign')
  assert g.evaluate('__banana.coop.campaign')==campaign and campaign!=code(old)
  # Both connected to a single authoritative economy.
  h.evaluate('__banana.ec.state.money=1500')
  wait(g,'__banana.ec.state.money===1500')
  h.evaluate('__banana.warp(245,-6)')
  g.evaluate('__banana.warp(-335,63)')
  g.wait_for_timeout(600)
  g.keyboard.press('KeyE')
  g.get_by_role('button',name=re.compile('Купить участок')).click()
  wait(h,'__banana.ec.state.farm.level===1')
  btn(g,'Посадить').click()
  wait(h,'__banana.ec.state.farm.planted>0')
  btn(g,'Нанять: Сборщик').click()
  wait(h,'__banana.ec.state.workers.length===1')
  wait(g,'__banana.ec.state.workers.length===1')
  g.keyboard.press('Escape')
  h.evaluate('__banana.warp(-335,63)')
  wait(h,'__banana.world.nearby(__banana.controller.position.x,__banana.controller.position.z,9)?.type==="farm"')
  h.keyboard.press('KeyE')
  btn(h,'Судно').click()
  wait(g,'__banana.ec.state.workers[0]?.role==="sailor"')
  h.keyboard.press('Escape')
  print('PASS: guest bought land, planted and hired; host reassigned the same worker',flush=True)
  h.evaluate('__banana.warp(-169,0)')
  g.evaluate('__banana.warp(-169,0)')
  wait(g,'!!__banana.coop.peer.boat')
  h.evaluate('__banana.ec.harvest({id:"temporary-dock-qa",grade:"ordinary",amount:8,regrow:80})')
  assert g.evaluate('__banana.ec.count("bag")')==0
  assert h.evaluate('__banana.ec.moveAll("bag","cargo").ok')
  wait(g,'__banana.ec.count("cargo")===8')
  assert g.evaluate('__banana.ec.moveAll("cargo","bag").queued')
  wait(g,'__banana.ec.count("bag")===8')
  assert h.evaluate('__banana.ec.count("bag")')==0
  g.keyboard.press('KeyE')
  btn(g,'Сложить всё в трюм').click()
  wait(h,'__banana.ec.count("cargo")===8')
  wait(g,'__banana.ec.count("bag")===0')
  assert g.evaluate('__banana.ec.buy("raft").queued')
  wait(h,'__banana.ec.state.ships.includes("raft")')
  assert g.evaluate('__banana.ec.selectShip("fishing").queued')
  wait(h,'__banana.ec.state.vessel==="fishing"')
  btn(g,'Взойти на борт').click()
  wait(g,'__banana.isAboard() && __banana.piloting()')
  assert not h.evaluate('__banana.piloting()')
  h.evaluate('__banana.board()')
  wait(h,'__banana.isAboard()')
  oldx=h.evaluate('__banana.boat.x')
  g.keyboard.down('KeyW');g.wait_for_timeout(1650);g.keyboard.up('KeyW')
  h.wait_for_function('(old)=>__banana.boat.x>old+1',arg=oldx,timeout=14000)
  g.keyboard.press('KeyF')
  wait(h,'__banana.coop.peer.aboard && !__banana.piloting()')
  g.wait_for_function('!__banana.piloting()')
  h.wait_for_timeout(400)
  h.keyboard.press('KeyF')
  wait(h,'__banana.piloting()')
  assert not g.evaluate('__banana.piloting()')
  print('PASS: guest managed the fleet/hold and drove; host rode as passenger and then took the helm',flush=True)
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")')=='sentinel'
  assert g.evaluate('localStorage.getItem("banana-imperium/normal")')=='sentinel'
  assert not errors,errors
  hc.close();gc.close();br.close()
finally:
 proc.terminate();proc.wait()
