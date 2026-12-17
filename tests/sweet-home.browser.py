"""VITE_QA=1 npm run build; BANANA_CHROME=... python tests/sweet-home.browser.py"""
import json, os, re, subprocess, time, urllib.request
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
port=int(os.environ.get('BANANA_QA_PORT','4264'))
origin=f'http://127.0.0.1:{port}/'
proc=subprocess.Popen(['node','server/coop.mjs','--port',str(port)],stdout=subprocess.DEVNULL)
errors=[]
try:
 for _ in range(90):
  try:
   urllib.request.urlopen(origin,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/sh-browser/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
  def page(w=760,h=560):
   c=br.new_context(viewport={'width':w,'height':h})
   c.add_init_script('''if(location.protocol==='http:'||location.protocol==='https:')localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false}));
    Object.defineProperty(window,'__banana',{configurable:true,set(value){
     Object.defineProperty(window,'__banana',{value,configurable:true,writable:true});
     const old=value.renderer.render.bind(value.renderer);
     value.renderer.render=(...args)=>{if(window.__qaRender)old(...args)};
    }});''')
   p=c.new_page();p.on('pageerror',lambda e: (errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)));p.on('console',lambda m:(errors.append(m.text),print('CONSOLE ERROR',m.text,flush=True)) if m.type=='error' else None)
   return c,p
  def btn(p,name):return p.get_by_role('button',name=name,exact=True)
  def wait(p,where,ms=24000):p.wait_for_function(where,timeout=ms)
  def room(inv):return parse_qs(urlparse(inv).query)['room'][0]
  def join(p,inv,nick=None):
   p.goto(inv+'&test=1')
   if nick:p.get_by_label('Ник',exact=True).fill(nick)
   btn(p,'Войти по коду').click()
   wait(p,'__banana?.sweet?.ready',65000)
  def go(p,tab):p.evaluate('(tab)=>__banana.sweet.open(tab,"jungle")',tab)
  hc,h=page()
  gc,g=page(390,783)
  h.goto(origin+'?test=1')
  h.evaluate('localStorage.setItem("banana-imperium/normal","sentinel")')
  btn(h,'Играть вдвоём').click()
  h.get_by_label('Ник',exact=True).fill('Маринус')
  btn(h,'Создать комнату').click()
  link=h.get_by_label('Приглашение').input_value(timeout=65000)
  btn(h,'Вернуться в игру').click()
  join(g,link,'Роза')
  wait(h,'__banana?.coop?.peer?.profile?.name==="Роза"')
  h.evaluate('__banana.ec.state.money=1800')
  for p in (h,g):p.evaluate('__banana.warp(-441,42.5)')
  go(h,'realty')
  h.locator('[data-region="jungle"]').get_by_role('button',name='Купить участок').click()
  wait(g,'!!__banana.sweet.state.build.owned.jungle')
  go(g,'realty')
  g.get_by_role('button',name='Строить',exact=True).click()
  g.locator('[data-card="hut"]').click()
  g.locator('[data-action="confirm"]').click()
  wait(h,'__banana.sweet.state.build.owned.jungle.kit==="hut"')
  assert h.evaluate('__banana.ec.state.money')==1677
  print('PASS: host buys, guest builds, shared budget is exact',flush=True)
  h.keyboard.press('Escape');g.keyboard.press('Escape')
  go(h,'furniture')
  h.locator('[data-cat="bedroom"]').click()
  h.locator('[data-card="nightstand"]').click()
  h.get_by_role('button',name=re.compile(r'^Разместить')).click()
  wait(g,'__banana.sweet.state.build.owned.jungle.objects.some(o=>o.kind==="nightstand")')
  h.keyboard.press('Escape')
  if g.get_by_role('dialog').is_visible():g.keyboard.press('Escape')
  h.evaluate('()=>__banana.sweet.run("place",["jungle","palm",5,0,0,"#657a55"])')
  g.evaluate('()=>__banana.sweet.run("place",["jungle","palm",5,0,0,"#657a55"])')
  wait(g,'__banana.sweet.state.build.owned.jungle.objects.filter(o=>o.kind==="palm").length===1')
  assert h.evaluate('__banana.ec.state.money')==1660
  g.evaluate('()=>__banana.sweet.run("plant",["jungle",0,"banana"])')
  wait(h,'__banana.sweet.state.life.beds.jungle?.[0]?.crop==="banana"')
  g.evaluate('()=>__banana.sweet.run("water",["jungle",0])')
  wait(h,'__banana.sweet.state.life.beds.jungle[0].water')
  h.evaluate('__banana.advance(600)')
  h.evaluate('()=>__banana.sweet.run("harvest",["jungle",0])')
  wait(g,'__banana.sweet.state.life.stock.banana>0')
  print('PASS: furniture synced, conflicting edits charged once, watered crop harvested',flush=True)
  # Walkable bought house and the existing two-press shared sleep rule.
  for p in (h,g):
   p.evaluate('''() => {let x=__banana.sweetScene.coord("jungle",-2,0),b=__banana.controller; b.setPosition(x.x,x.z,x.y);}''')
  wait(g,'__banana.bedAt(__banana.controller.position)?.id.startsWith("jungle/")')
  h.keyboard.press('KeyE')
  wait(h,'__banana.duo.pending==="sleep"')
  assert not h.evaluate('__banana.duo.busy')
  g.keyboard.press('KeyE')
  wait(h,'__banana.duo.action==="sleep"')
  wait(h,'(__banana.flags.dayOffset??0)>0')
  print('PASS: both use the same installed bed, dawn syncs',flush=True)
  wait(g,'!__banana.duo.busy')
  for p in (h,g):
   p.evaluate('''() => {let x=__banana.sweetScene.coord("jungle",2,2.4),b=__banana.controller; b.setPosition(x.x,x.z,x.y);}''')
  wait(h,'!!__banana.sweetScene.nearest(__banana.controller.position,"sit",2.4)')
  h.keyboard.press('KeyE')
  wait(g,'__banana.duo.action==="sit"')
  g.wait_for_timeout(700)
  g.keyboard.press('KeyW',delay=120)
  wait(h,'!__banana.duo.busy')
  wait(g,'!__banana.duo.busy')
  h.evaluate('()=>__banana.sweet.run("prepare",["smoothie"])')
  wait(g,'__banana.sweet.state.life.prep?.recipe==="smoothie"')
  g.evaluate('()=>__banana.sweet.run("finish",["smoothie"])')
  wait(h,'__banana.sweet.state.life.stock.smoothie===1')
  g.evaluate('()=>__banana.sweet.run("adopt",["capybara","jungle","Тиша"])')
  wait(h,'__banana.sweet.state.life.pets.capybara?.name==="Тиша"')
  print('PASS: paired bench interrupted cleanly, split cooking synced, pet adopted',flush=True)
  go(h,'realty')
  with h.expect_download() as dl:btn(h,'Скачать резервную копию мира').click()
  backup=dl.value.path()
  data=open(backup,encoding='utf-8').read()
  assert json.loads(data)
  h.keyboard.press('Escape')
  g.goto(origin+'?test=1')
  h.goto(origin+'?test=1&reopen=1')
  btn(h,'Играть вдвоём').click()
  h.once('dialog',lambda dialog:dialog.accept())
  h.locator('input[type=file]').set_input_files(backup)
  wait(h,'!!localStorage.getItem("banana-imperium/coop/host/pre-import")')
  btn(h,'Продолжить мир').click()
  newer=h.get_by_label('Приглашение').input_value(timeout=65000)
  assert room(newer)!=room(link)
  btn(h,'Вернуться в игру').click()
  join(g,newer)
  wait(g,'__banana.sweet.state.build.owned.jungle?.objects.some(o=>o.kind==="nightstand")')
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")')=='sentinel'
  assert h.evaluate('__banana.sweet.state.life.stock.banana')>0
  go(g,'garden')
  assert g.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  go(h,'realty')
  if os.environ.get('BANANA_SH_SCREEN'):h.screenshot(path=os.environ['BANANA_SH_SCREEN'])
  print('PASS: exported backup, closed both tabs, restored world using a new invite; mobile UI kept viewport',flush=True)
  assert not errors,errors
  hc.close();gc.close();br.close()
finally:
 proc.terminate();proc.wait()
