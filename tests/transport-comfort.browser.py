"""QA build isolated browser, no external network. Usage:
BANANA_CHROME=... python tests/transport-comfort.browser.py /tmp/cbt-dist
The fixture injects starting funds and uses QA warps; all store actions are UI clicks.
"""
from functools import partial
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,sys,json
class Server(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
dir=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
src=partial(Server,directory=str(dir))
srv=ThreadingHTTPServer(('127.0.0.1',0),src)
Thread(target=srv.serve_forever,daemon=True).start()
errors=[]
def ok(*s):print('PASS',*s,flush=True)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/cb-chrome/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=br.new_page(viewport={'width':1020,'height':865},has_touch=True)
 p.set_default_timeout(18500)
 p.on('pageerror',lambda e:(print('JS ERR',str(e),flush=True),errors.append(str(e))))
 p.on('console',lambda m:(print('CONSOLE ERR',m.text,flush=True),errors.append(m.text)) if m.type=='error' and 'favicon' not in m.text else None)
 p.add_init_script('''if(location.protocol==='http:')localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false,shadows:false}));''')
 slow='CBT_FULL' in os.environ
 mute="Object.defineProperty(window,'__banana',{configurable:true,set(v){Object.defineProperty(window,'__banana',{configurable:true,value:v});v.renderer.render=()=>{};}});"
 if not slow:p.add_init_script(mute)
 p.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/?test=1')
 def btn(name):return p.get_by_role('button',name=name,exact=True)
 def wait(js):p.wait_for_function(js,timeout=70000)
 def warp(x,z):p.evaluate('([x,z])=>__banana.warp(x,z)',[x,z]);p.wait_for_timeout(220)
 def frame(name):p.screenshot(path='/tmp/cbt-'+name+'.png')
 def checkfit(w,h):
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(190)
  assert p.evaluate("()=>{const b=document.querySelector('.sheet-body');return b.scrollWidth<=b.clientWidth+1;}"),(w,h)
 try:
  btn('Новая игра').click()
  wait('window.__banana && __banana.stats().frames>1')
  # Keep the actual turntable WebGL renderer; mute background only.
  warp(-418.35,33.52)
  p.keyboard.press('KeyV')
  p.locator('.cg-stage canvas').wait_for()
  assert not p.evaluate('__banana.transport.mounted')
  assert btn('Купить · 150 ден.').is_disabled()
  if slow:frame('showroom')
  p.evaluate('__banana.renderer.render=()=>{}')
  for w,h in [(390,780),(320,652),(732,390),(1020,865)]:
   checkfit(w,h)
   if w==390 and slow:frame('mobile')
  ok('unowned display opens showroom, insufficient cash blocked, responsive at 320/390/732/1020')
  btn('Все').tap()
  p.get_by_label('Сортировка транспорта').select_option('speed')
  wait("document.querySelector('.cg-strip button')?.dataset.vehicle==='jetski'")
  assert p.locator('.cg-strip button').count()==17
  p.get_by_label('Сортировка транспорта').select_option('price')
  wait("document.querySelector('.cg-strip button')?.dataset.vehicle==='bike'")
  btn('Повернуть влево').tap()
  btn('Тест-драйв · 20 с').tap()
  p.locator('.cg-clock').wait_for()
  p.keyboard.down('KeyW')
  wait("document.querySelector('.cg-clock')?.textContent?.match(/[1-9][0-9]* км/) !== null && !!document.querySelector('.cg-clock')")
  message=p.locator('.cg-clock').text_content()
  p.keyboard.up('KeyW')
  print('trial',message,flush=True);assert '·  0 км/ч' not in message
  frame('trial')
  btn('Закончить тест-драйв').tap()
  assert not p.evaluate('__banana.transport.mounted')
  assert p.evaluate('__banana.ec.state.money')==0
  ok('17-model catalogue sorted, 3D turntable, land test-drive has speed and no state gains')
  p.keyboard.press('Escape')
  p.evaluate('__banana.ec.state.money=1000')
  p.keyboard.press('KeyV')
  btn('Купить · 150 ден.').tap()
  wait('__banana.adventure.state.garage.fleet.bike?.owner==="host"')
  assert p.evaluate('__banana.ec.state.money')==850
  p.get_by_label('Цвет: Лагуна').tap()
  wait('__banana.adventure.state.garage.fleet.bike.paint===1')
  btn('Установить вымпел').tap()
  wait('__banana.adventure.state.garage.fleet.bike.trim===true')
  btn('Скорость +10% · 45 ден.').tap()
  wait('__banana.adventure.state.garage.fleet.bike.speed===true')
  btn('Найти на карте').click()
  p.locator('svg.map').wait_for()
  assert p.get_by_label('Магазины и транспорт').is_visible()
  p.keyboard.press('Escape')
  p.keyboard.press('KeyV')
  wait('__banana.transport.id==="bike"');assert p.evaluate('__banana.transport.speed')==11
  p.keyboard.down('KeyW');p.wait_for_timeout(570);p.keyboard.up('KeyW')
  p.keyboard.press('KeyV')
  wait('!__banana.transport.mounted&&__banana.adventure.state.garage.parked[18]')
  old=p.evaluate('()=>{__banana.save(true);return __banana.adventure.state.garage}')
  if slow:p.add_init_script(mute)
  p.reload();btn('Продолжить').click()
  wait('window.__banana && __banana.stats().frames>1')
  assert p.evaluate('__banana.adventure.state.garage')==old
  assert p.evaluate('__banana.ec.state.money')==805
  ok('bike purchase, paint, pennant, tune, atlas, ride, park and restore exact garage')
  p.evaluate('__banana.renderer.render=()=>{}')
  warp(241,-5.27)
  p.keyboard.press('KeyV');btn('Вызвать сюда').click()
  wait('__banana.adventure.state.garage.fleet.bike.hub===4')
  p.keyboard.press('Escape')
  p.keyboard.press('KeyI');btn('Мой транспорт').tap()
  btn('Продать · 105 ден.').tap();btn('Подтвердить продажу').click()
  wait('!__banana.adventure.state.garage.fleet.bike')
  assert p.evaluate('__banana.ec.state.money')==910
  p.keyboard.press('Escape')
  ok('summon to Rome, My Transport, confirmed refund at original price, tuning not sold twice')
  warp(-169,0);p.keyboard.press('KeyE')
  p.locator('.row').filter(has_text='Каноэ').get_by_role('button',name='Осмотр',exact=True).click()
  btn('Тест-драйв · 20 с').click()
  p.locator('.cg-clock').wait_for()
  p.keyboard.down('KeyW')
  wait("document.querySelector('.cg-clock')?.textContent?.match(/[1-9][0-9]* км/) !== null && !!document.querySelector('.cg-clock')")
  message=p.locator('.cg-clock').text_content()
  p.keyboard.up('KeyW')
  print('trial',message,flush=True);assert '·  0 км/ч' not in message
  frame('water-trial');btn('Закончить тест-драйв').click()
  btn('Купить · 350 ден.').click()
  wait('__banana.ec.state.shipPapers.canoe?.paid===350')
  p.get_by_label('Название судна').fill('Ласточка')
  btn('Назвать').click()
  wait('__banana.adventure.state.garage.fleet.canoe?.name==="Ласточка"')
  btn('Продать · 245 ден.').click();btn('Подтвердить продажу').click()
  wait('__banana.ec.state.loan&&!__banana.ec.state.ships.includes("canoe")')
  assert p.evaluate('__banana.ec.state.money')==805
  assert not errors,errors
  ok('canoe sea test, buy, name, return to loan after sale, exact funds; no JS errors')
 except:
  frame('fail');print('FAILED STATE',p.evaluate('()=>[document.querySelector(".modal")?.hidden,document.querySelector(".sheet-body")?.innerText?.slice(0,800),window.__banana?.controller?.position?.toArray(),window.__banana?.adventure?.state?.garage]'),flush=True);raise
 finally:br.close();srv.shutdown()
