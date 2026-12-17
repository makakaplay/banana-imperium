"""Build with VITE_QA=1 npm run build, then run with Python Playwright and Chromium."""
import os, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
proc=subprocess.Popen(['node','server/coop.mjs','--port','4241'],stdout=subprocess.DEVNULL)
url='http://127.0.0.1:4241/'
try:
 for _ in range(60):
  try:
   urllib.request.urlopen(url,timeout=.5).close();break
  except OSError:time.sleep(.12)
 errors=[]
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME','/tmp/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  def open_page(nick,hat,wear,link):
   c=br.new_context(viewport={'width':610,'height':414})
   c.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.55,adaptive:false}));')
   p=c.new_page();p.on('pageerror',lambda e: errors.append(str(e)))
   p.goto(link,timeout=90000)
   if '?room=' not in link:p.get_by_role('button',name='Играть вдвоём').click()
   p.get_by_label('Ник',exact=True).fill(nick)
   p.get_by_label('Головной убор',exact=True).select_option(hat)
   p.get_by_label('Одежда и аксессуары',exact=True).select_option(wear)
   return c,p
  hc,h=open_page('Капитан','captain','scarf',url+'?test=1')
  h.get_by_role('button',name='Создать комнату',exact=True).click()
  invite=h.get_by_label('Приглашение').input_value(timeout=90000)
  invite+='&test=1'
  gc,g=open_page('Проводник','laurel','satchel',invite)
  g.get_by_role('button',name='Войти по коду',exact=True).click()
  g.wait_for_function("window.__banana?.partner?.target?.profile?.name==='Капитан'",timeout=90000)
  h.wait_for_function("window.__banana?.partner?.target?.profile?.name==='Проводник'",timeout=90000)
  assert h.evaluate("__banana.partner.target.profile.wear")== 'satchel'
  assert g.evaluate("__banana.partner.target.profile.hat")== 'captain'
  print('PASS actual game: two nicks and outfits cross network',flush=True)
  h.get_by_role('button',name='Вернуться в игру').click()
  assert h.evaluate('''()=>{const t=__banana;t.ec.state.money=150;return t.adventure.run('garage.acquire',['bike']).ok}''')
  h.wait_for_function('__banana.transport.near(__banana.controller.position)?.startsWith("Сесть")')
  assert h.evaluate('__banana.ride()')
  g.wait_for_function("window.__banana.partner.target.ride==='bike'",timeout=20000)
  before=h.evaluate('__banana.controller.position.x')
  h.keyboard.down('KeyW');h.wait_for_timeout(1700);h.keyboard.up('KeyW')
  h.wait_for_function('(x)=>Math.abs(__banana.controller.position.x-x)>2',arg=before,timeout=14000)
  g.wait_for_function('(x)=>Math.abs(__banana.partner.target.x-x)>2',arg=before,timeout=14000)
  print('PASS mount movement replicated to partner',flush=True)
  h.evaluate('()=>{__banana.warp(-169,0);__banana.board()}')
  g.wait_for_function('window.__banana.partner.target.aboard',timeout=20000)
  g.evaluate('()=>{__banana.warp(-169,0);__banana.board()}')
  g.wait_for_function('window.__banana.isAboard()',timeout=20000)
  h.evaluate('__banana.testSail(10)')
  g.wait_for_function('window.__banana.boat.x> -130 && __banana.isAboard()',timeout=20000)
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")===null')
  print('PASS shared vessel and untouched single-player save',flush=True)
  gc.close();hc.close();br.close()
 assert not errors,errors
finally:
 proc.terminate();proc.wait()
