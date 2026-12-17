"""Desktop + touch UI checks for actual Together action requests and costume captures.
VITE_QA=1 npm run build
BANANA_CHROME=... python tests/together-ui.browser.py dist /tmp/tf-ui
Only the approach and camera are staged; no animation/reply packets are injected.
"""
import json,os,subprocess,sys,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
dist=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
port=os.getenv('TF_UI_PORT','5811');url=f'http://127.0.0.1:{port}/';errors=[]
s=subprocess.Popen(['node','--input-type=module','-e',"""import {createRelay} from './server/coop.mjs';
 createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')""",str(dist),port],cwd=base)
def button(p,t):return p.get_by_role('button',name=t,exact=True)
def wait(p,where,ms=23000):p.wait_for_function(where,timeout=ms)
def warp(p,x,z):p.evaluate('([x,z])=>__banana.warp(x,z)',[x,z])
def stage(h,g,x=-424,z=33):
 warp(h,x,z);warp(g,x+.06,z+1.16)
 for p in (h,g):wait(p,"__banana.duo.possible('hug')")
def camera(p,yaw=0):
 p.evaluate('yaw=>{const t=__banana;t.controller.snapCamera(yaw,.15,3.8)}',yaw)
def shot(p,name):
 p.evaluate('()=>{window.tfDraw=true;const t=__banana;t.renderer.render(t.scene,t.camera);window.tfDraw=false;}')
 p.screenshot(path=str(out/(name+'.jpg')),type='jpeg',quality=92)
def note(p,text):return p.locator('.together-notice:not([hidden])').get_by_role('button',name=text,exact=True)
try:
 for _ in range(90):
  try:urllib.request.urlopen(url,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
  def client(mobile=False):
   p=br.new_context(viewport={'width':390,'height':783} if mobile else {'width':900,'height':570},has_touch=mobile,is_mobile=mobile).new_page()
   p.add_init_script('''localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.7,adaptive:false,post:"off",shadows:false}));
    Object.defineProperty(window,"__banana",{configurable:true,set(v){
     Object.defineProperty(window,"__banana",{value:v,writable:true,configurable:true});
     const draw=v.renderer.render.bind(v.renderer);v.renderer.render=(...args)=>{if(window.tfDraw)draw(...args)};
    }});''')
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   return p
  h,g=client(),client(True)
  h.goto(url+'?test=1')
  button(h,'Гардероб').click()
  h.get_by_label('Головной убор',exact=True).select_option('tfBloom')
  h.get_by_label('Одежда и аксессуары',exact=True).select_option('tfLinen')
  button(h,'Примерить вдвоём').click()
  h.locator('.bi-fitting.is-ready').wait_for()
  h.wait_for_timeout(300)
  h.screenshot(path=str(out/'wardrobe.jpg'),type='jpeg',quality=92)
  button(h,'Готово').click()
  button(h,'Играть вдвоём').click();button(h,'Создать комнату').click()
  link=h.get_by_label('Приглашение').input_value(timeout=60000)
  button(h,'Вернуться в игру').click(timeout=65000)
  g.goto(link+'&test=1')
  g.get_by_label('Розовая',exact=True).check()
  g.get_by_label('Одежда и аксессуары',exact=True).select_option('tfGala')
  button(g,'Войти по коду').tap()
  for p in (h,g):wait(p,"window.__banana?.together?.ready && __banana.coop?.peer?.duo",90000)
  stage(h,g)
  wait(h,"__banana.partner.target.profile.wear==='tfGala'")
  wait(g,"__banana.partner.target.profile.wear==='tfLinen'")
  h.keyboard.press('KeyH')
  h.locator('.modal:not([hidden]) summary').filter(has_text='Управление и согласие').click()
  h.locator('.together-key select').select_option('KeyR')
  wait(h,"__banana.togetherAPI.prefs.key==='KeyR'")
  h.keyboard.press('Escape');h.keyboard.press('KeyR')
  h.locator('[data-tf-tab=actions]').wait_for()
  h.locator('[data-tf-action=hug]').click()
  note(g,'Отклонить').wait_for()
  assert not h.evaluate('__banana.duo.busy')
  assert not g.evaluate('__banana.duo.busy')
  g.screenshot(path=str(out/'touch-invite.jpg'),type='jpeg',quality=92)
  note(g,'Отклонить').tap()
  wait(h,'!__banana.duo.pending')
  print('PASS: new outfits synced; remapped hotkey; mobile invitation declined with no animation',flush=True)
  h.keyboard.press('KeyR');h.locator('[data-tf-action=hug]').click()
  note(g,'Принять').tap()
  for p in (h,g):wait(p,"__banana.duo.action==='hug'")
  camera(h,.65);camera(g,2.77);h.wait_for_timeout(540)
  shot(h,'hug-portrait')
  shot(g,'hug-alternate')
  for p in (h,g):wait(p,'!__banana.duo.busy')
  stage(h,g)
  button(g,'Вместе').tap()
  # Touch viewport is narrow; nav must not make the sheet scroll horizontally.
  assert g.evaluate('''() => {const e=document.querySelector('.modal:not([hidden]) .sheet-body');return e.scrollWidth<=e.clientWidth+2}''')
  g.locator('[data-tf-action=kiss]').tap()
  note(h,'Принять').click()
  for p in (h,g):wait(p,"__banana.duo.action==='kiss'")
  h.wait_for_timeout(400);camera(h,1.42);shot(h,'kiss')
  for p in (h,g):wait(p,'!__banana.duo.busy')
  stage(h,g)
  h.keyboard.press('KeyR');h.locator('[data-tf-action=hands]').click()
  note(g,'Принять').tap()
  for p in (h,g):wait(p,"__banana.duo.action==='hands'")
  note(g,'Отменить').tap()
  for p in (h,g):wait(p,'!__banana.duo.busy')
  print('PASS: explicit acceptance for front hug and kiss, cancellation ends the same action on both browsers; screenshots from both clients',flush=True)
  h.keyboard.press('KeyR');button(h,'Сделать фото').click()
  h.evaluate('window.tfDraw=true')
  button(h,'Снимок').click()
  wait(h,'async ()=> (await __banana.togetherAPI.album.list()).length===1')
  assert g.evaluate('async ()=> (await __banana.togetherAPI.album.list()).length===0')
  button(h,'Выйти').click()
  h.evaluate('window.tfDraw=false')
  h.keyboard.press('KeyR');h.locator('[data-tf-tab=album]').click()
  wait(h,'()=>[...document.querySelectorAll(".modal:not([hidden]) img")].some(img=>img.complete&&img.naturalWidth>0)')
  h.screenshot(path=str(out/'album.jpg'),type='jpeg',quality=92)
  print('PASS: actual game camera writes one visible IndexedDB photo; none was sent to guest',flush=True)
  assert not errors,errors
  br.close()
finally:
 s.terminate();s.wait()
