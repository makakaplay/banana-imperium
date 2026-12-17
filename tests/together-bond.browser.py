"""Desktop + touch Together Forever panel acceptance on an isolated local relay.
VITE_QA=1 npm run build
BANANA_CHROME=... python tests/together-bond.browser.py dist /tmp/tf-bond-shots
Staged QA treasury and positions. Multiplayer exchanges and UI are live.
Software GPU renders only for screenshots; this is not an FPS benchmark.
"""
import base64, json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
dist=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
port=os.getenv('TF_BOND_PORT','5848');url=f'http://127.0.0.1:{port}/';errors=[]
s=subprocess.Popen(['node','--input-type=module','-e',"""import {createRelay} from './server/coop.mjs';
 createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')""",str(dist),port],cwd=base)
def button(p,t):return p.get_by_role('button',name=t,exact=True)
def wait(p,where,ms=20000):p.wait_for_function(where,timeout=ms)
def both(where):
 for p in (h,g):wait(p,where)
def walk(x,z):
 for p,dx in ((h,-.64),(g,.64)):p.evaluate('([x,z])=>__banana.warp(x,z)',[x+dx,z])
 both('__banana.duo.possible("hug")');h.wait_for_timeout(200)
def snap(p,name,yaw=3.1415926,pitch=.18,distance=4):
 p.evaluate('a=>__banana.controller.snapCamera(...a)',[yaw,pitch,distance])
 p.wait_for_timeout(90)
 image=p.evaluate('''() => {const t=__banana;t.qaDraw(t.scene,t.camera);return t.renderer.domElement.toDataURL('image/png').split(',')[1]}''')
 (out/(name+'.png')).write_bytes(base64.b64decode(image))
def use(p,locator):
 if p==g:locator.tap()
 else:locator.click()
def control(p,key):
 use(p,p.locator('[data-tfb="'+key+'"]'))
def modal(p):
 return p.locator('.modal:not([hidden])')
def close(p):
 if modal(p).count():p.keyboard.press('Escape')
 wait(p,'!!document.querySelector(".modal[hidden]")')
def tab(p,k):
 if not modal(p).count():
  if p==g:button(p,'Вместе').tap()
  else:p.keyboard.press('KeyH')
 use(p,p.locator('[data-tf-tab='+k+']'))
 p.locator('[data-tfb-tab="'+k+'"]').wait_for()
 assert p.evaluate('''()=>{const e=document.querySelector('.modal:not([hidden]) .sheet-body');return e.scrollWidth<=e.clientWidth+2}''')
def invited(kind,choice='yes'):
 both(f'__banana.together.state.bond.request?.kind==="{kind}"')
 if not modal(g).count():button(g,'Посмотреть').tap()
 g.locator('[data-tfb="'+choice+'"]').wait_for()
 control(g,choice)
 both(f'__banana.together.state.bond.request?.kind!=="{kind}"')
def idle():
 both('!__banana.duo.busy&&(!__banana.together.state.bond.cue||__banana.togetherAPI.time>=__banana.together.state.bond.cue.at+__banana.together.state.bond.cue.secs)')
try:
 for _ in range(90):
  try:urllib.request.urlopen(url,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
  def client(mobile=False):
   p=br.new_context(viewport={'width':390,'height':783} if mobile else {'width':900,'height':570},has_touch=mobile,is_mobile=mobile).new_page()
   p.set_default_timeout(12000)
   p.add_init_script('''localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.85,adaptive:false,post:"off",shadows:false}));
    Object.defineProperty(window,"__banana",{configurable:true,set(v){
     Object.defineProperty(window,"__banana",{value:v,writable:true,configurable:true});
     v.qaDraw=v.renderer.render.bind(v.renderer);v.renderer.render=()=>{};
    }});''')
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   return p
  h,g=client(),client(True)
  try:
   h.goto(url+'?test=1')
   button(h,'Играть вдвоём').click();button(h,'Создать комнату').click()
   link=h.get_by_label('Приглашение').input_value(timeout=65000)
   button(h,'Вернуться в игру').click(timeout=65000)
   g.goto(link+'&test=1');g.get_by_label('Розовая',exact=True).check();button(g,'Войти по коду').tap()
   for p in (h,g):wait(p,"window.__banana?.together?.ready && __banana.coop?.peer?.duo",90000)
   walk(-423,29.2)
   h.evaluate('()=>{__banana.ec.state.money=100}')
   tab(h,'gifts');control(h,'purse')
   h.get_by_label('Сумма в денариях').fill('80')
   button(h,'В кошелёк').click()
   both('__banana.sweet.state.life.purse.host===80');close(h)
   snap(h,'florist',2.93,.19,4.7)
   h.keyboard.press('KeyE')
   h.locator('[data-tfb-tab=gifts]').wait_for()
   tab(g,'gifts')
   for p in (h,g):
    p.locator('.tfb-bouquet').scroll_into_view_if_needed()
    p.screenshot(path=str(out/('shop-mobile.jpg' if p==g else 'shop.jpg')))
   close(g)
   control(h,'add-orchid')
   h.locator('[data-tfb=pack]').select_option('silk')
   h.locator('[data-tfb=ribbon]').select_option('berry')
   control(h,'bouquet')
   both('__banana.together.state.bond.gifts.host.length===1')
   both('__banana.sweet.state.life.purse.host===66')
   h.locator('.tfb-fold summary').filter(has_text='Букет').click()
   h.get_by_placeholder('Записка, до 64 знаков').fill('К тёплому вечеру')
   h.locator('button[data-tfb^="send-"]').click()
   invited('gift')
   both('__banana.duo.action==="gift"');snap(h,'gift')
   both('__banana.together.state.bond.gifts.guest[0]?.note==="К тёплому вечеру"')
   idle()
   print('PASS: E at florist; real purse withdrawal and bouquet quote, gift transferred from desktop to touch by consent, note and cue validated')
   walk(-412,31.25);snap(h,'jeweller',2.55,.16,4.1)
   h.keyboard.press('KeyE');h.locator('[data-tfb-tab=gifts]').wait_for()
   h.get_by_placeholder('Короткая гравировка · до 20 знаков').fill('Сияние')
   control(h,'buy-ring');both('__banana.sweet.state.life.purse.host===54')
   tab(h,'bond');control(h,'couple');invited('couple');close(g)
   both('__banana.together.state.bond.status==="couple"')
   control(h,'proposal');control(h,'proposal');invited('proposal')
   both('__banana.duo.action==="proposal"');h.wait_for_timeout(930);snap(h,'kneel',3.65,.17,3.2)
   idle();tab(g,'bond');control(g,'later');both('__banana.together.state.bond.request?.later')
   close(g);tab(g,'bond');control(g,'yes')
   both('__banana.together.state.bond.status==="engaged"');close(g)
   print('PASS: ring and engraving, couple, proposal, delayed answer, engagement')
   tab(h,'bond')
   h.locator('[data-tfb=place]').select_option('hearts')
   h.locator('[data-tfb=theme]').select_option('floral')
   control(h,'wedding.plan');both('__banana.together.state.bond.wedding?.stage==="plan"')
   close(h);walk(14,178);snap(h,'arch',3.09,.21,6.2)
   tab(h,'bond');tab(g,'bond')
   g.locator('.tfb-fold summary').filter(has_text='Оформить площадку').tap()
   control(g,'layer1');both('!(__banana.together.state.bond.wedding.decor&2)')
   close(g);control(h,'wedding.start');invited('wedding')
   both('__banana.together.state.bond.wedding.stage==="vows"')
   control(h,'stage-vows');both('__banana.together.state.bond.wedding.votes===1')
   control(g,'stage-vows');both('__banana.duo.action==="rings"')
   snap(h,'rings',2.95,.16,4.6)
   for step in ('rings','hug','slow','photo'):
    idle()
    tab(g,'bond')
    control(g,'stage-'+step)
    both(f'__banana.together.state.bond.wedding.stage!=="{step}"')
    if step=='hug':
     both('__banana.duo.action==="slow"');snap(h,'first-dance',2.49,.28,5.2)
   both('__banana.together.state.bond.status==="married"')
   g.locator('.tfb-certificate').scroll_into_view_if_needed()
   g.screenshot(path=str(out/'certificate.jpg'))
   assert not errors,errors
   print('PASS: six-step UI from wedding planner to vows, decor from touch guest, rings and first dance, shared certificate, zero console errors')
  except Exception:
   print('ERRORS:',errors)
   for p in (h,g):print(p.evaluate('''()=>[window.__banana?.together?.state.bond,document.body.innerText.slice(-1300)]'''))
   raise
  finally:br.close()
finally:
 s.terminate();s.wait()
