"""VITE_QA=1 npm run build; BANANA_CHROME=... python tests/coop-resume.browser.py"""
import math, os, subprocess, time, urllib.request
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
port=int(os.environ.get('BANANA_QA_PORT','4253'))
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
  h.evaluate('''() => {
   __banana.ec.state.money=1000;
   if(!__banana.ec.buy('land').ok||!__banana.ec.plant().ok)throw Error('farm setup failed');
   __banana.ec.harvest({id:'save-test-host',grade:'ordinary',amount:12,regrow:80});
   __banana.flags.dayOffset=780;
   __banana.warp(-169,0);__banana.board();__banana.testSail(8);
  }''')
  fruit=g.evaluate('''()=>{const t=__banana,n=t.world.interactions.find(n=>n.type==='banana'&&n.data?.grade==='ordinary');if(!n)throw Error('missing fruit');t.warp(n.x,n.z);return n.id}''')
  wait(h,'Math.hypot(__banana.coop.peer.x-('+str(g.evaluate('__banana.controller.position.x'))+'),__banana.coop.peer.z-('+str(g.evaluate('__banana.controller.position.z'))+'))<1.6')
  assert g.evaluate('id=>__banana.ec.harvest(id).queued',fruit)
  wait(g,'__banana.ec.count("bag")>0')
  guest_count=g.evaluate('__banana.ec.count("bag")')
  assert h.evaluate('__banana.ec.count("bag")')==12
  g.evaluate('''() => {
   __banana.flags.visited=true;
   __banana.warp(245,-6);
  }''')
  wait(h,'Math.abs(__banana.controller.position.x-__banana.boat.x)<.2')
  btn(h,'Меню').click();btn(h,'Сохранить мир').click()
  h.get_by_text('Мир на двоих сохранён.',exact=True).wait_for()
  btn(h,'Продолжить').click()
  btn(g,'Меню').click();btn(g,'Сохранить мою позицию').click()
  g.get_by_text('Твоя позиция сохранена.',exact=True).wait_for()
  btn(g,'Продолжить').click()
  # Make changes after manual save, then leave both actual pages.
  g.goto('about:blank')
  h.evaluate('__banana.ec.state.money=345');h.goto(origin+'?test=1&startup=resume')
  wait(h,'JSON.parse(localStorage.getItem("banana-imperium/coop/host")).data.economy.money===345')
  btn(h,'Играть вдвоём').click()
  btn(h,'Продолжить мир').wait_for()
  # Declining creation must not overwrite the existing world.
  h.once('dialog',lambda dialog: dialog.dismiss())
  btn(h,'Создать комнату').click()
  btn(h,'Продолжить мир').click()
  new=h.get_by_label('Приглашение').input_value(timeout=65000)
  assert code(old)!=code(new)
  btn(h,'Вернуться в игру').click()
  g.goto(new+'&test=1');btn(g,'Войти по коду').click()
  wait(g,'__banana?.partner?.target?.profile?.name==="Капитан"',65000)
  wait(h,'__banana.partner.target?.profile?.name==="Розочка"',65000)
  assert h.evaluate('__banana.coop.campaign')==g.evaluate('__banana.coop.campaign')==campaign
  assert h.evaluate('__banana.ec.state.money')==345
  assert g.evaluate('__banana.ec.state.money')==345
  assert h.evaluate('__banana.ec.count("bag")')==12
  assert g.evaluate('__banana.ec.count("bag")')==guest_count
  print(f'PASS: separate backpacks restored after rejoin: host 12, guest {guest_count}',flush=True)
  assert h.evaluate('__banana.ec.state.farm.level')==1
  assert h.evaluate('__banana.ec.state.farm.planted')>0
  assert h.evaluate('__banana.flags.dayOffset')==780
  assert h.evaluate('__banana.isAboard()')
  assert h.evaluate('__banana.boat.x')>-153
  assert math.isclose(g.evaluate('__banana.controller.position.x'),245,abs_tol=1.5)
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")')=='sentinel'
  assert g.evaluate('localStorage.getItem("banana-imperium/normal")')=='sentinel'
  assert not errors,errors
  print('PASS: save after navigation, new invite for the same world, shared treasury and separate bags, guest position, host farm/ship/dawn and isolated solo save',flush=True)
  hc.close();gc.close();br.close()
finally:
 proc.terminate();proc.wait()
