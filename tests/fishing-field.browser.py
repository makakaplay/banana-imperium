"""QA build: VITE_QA=1 npm run build; serve the build and pass URL.
Set FISHING_PHOTOS=1 for an extra in-world screenshot pass; render and timeline remain unmodified.
"""
import os,sys,pathlib
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173/'
target=pathlib.Path(os.environ.get('ACTIVITY_CAPTURES','/tmp'))
target.mkdir(exist_ok=True,parents=True)
errors=[]
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/usr/bin/chromium'),headless=True,
  args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
 p=br.new_page(viewport={'width':960,'height':640},has_touch=True)
 p.set_default_timeout(34000)
 p.on('pageerror',lambda e: (errors.append(str(e)),print('Page error',str(e),flush=True)))
 p.on('console',lambda m: (errors.append(m.text),print('Console error',m.text,flush=True)) if m.type=='error' and 'favicon' not in m.text else None)
 p.add_init_script('''if(location.protocol==='http:'||location.protocol==='https:')localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false,shadows:false}));''')
 p.goto(base+'?test=1')
 def btn(name):return p.get_by_role('button',name=name,exact=True)
 def wait(js):p.wait_for_function(js,timeout=30000)
 def warp(x,z):
  p.evaluate('([x,z])=>__banana.warp(x,z)',[x,z]);p.wait_for_timeout(480)
 def capture(name):p.screenshot(path=str(target/('fishing-'+name+'.png')))
 def report():
  print(p.evaluate('''() => {let g=__banana,s=g.adventure.state,r=g.scene.getObjectByName('Рыбалка · host');return {
    pos:g.controller.position.toArray(),near:g.adventureField.nearest(g.controller.position)?.id,
    board:g.isAboard(), stage:document.querySelector('.ia-angler')?.dataset.stage, catch:s.lastCatch.host,
    current:s.live.cast.host, rig:r?.visible, modal:!document.querySelector('.modal').hidden,
    count:Object.values(s.fish).reduce((a,c)=>a+c.count,0)}
  }'''),flush=True)
 def caught(n):
  wait("Object.values(__banana.adventure.state.fish).reduce((a,c)=>a+c.count,0)==="+str(n))
  report()
  wait("!__banana.scene.getObjectByName('Рыбалка · host')?.visible")
 try:
  btn('Новая игра').click()
  wait('window.__banana && __banana.stats().frames>1')
  warp(-166,2.4);report()
  p.keyboard.press('KeyE')
  wait("__banana.adventure.state.live.cast.host?.water==='shore'")
  assert p.evaluate("document.querySelector('.modal').hidden")
  wait("__banana.scene.getObjectByName('Рыбалка · host')?.visible")
  wait("__banana.adventure.now()>__banana.adventure.state.live.cast.host.start+1.23")

  wait("document.querySelector('.ia-angler')?.dataset.stage==='bite'")
  p.keyboard.press('KeyE');caught(1)
  print('PASS: E at dock casts, fish swims and E reels; no modal',flush=True)
  btn('Журнал').tap();btn('Журнал исследователя').tap();btn('Рыбалка').tap()
  btn('Морская').tap()
  assert not p.locator('.ia-ledger').get_by_role('button',name='Забросить',exact=True).count()
  btn('Вернуться в мир').tap()
  p.set_viewport_size({'width':390,'height':780})
  warp(-441,-102);report()
  btn('Забросить').tap()
  wait("__banana.adventure.state.live.cast.host?.water==='fresh'")
  assert p.evaluate("__banana.adventure.state.live.cast.host.rod==='line'")
  wait("__banana.adventure.now()>__banana.adventure.state.live.cast.host.start+1.1")

  pos=p.wait_for_function("""()=>{const el=document.querySelector('.ia-angler[data-stage=bite]');if(!el)return false;
    const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];}""").json_value()
  p.touchscreen.tap(*pos);caught(2)
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  print('PASS: journal changes rod, touch cast and hook in stream without overflow',flush=True)
  p.set_viewport_size({'width':960,'height':620})
  warp(-166,2.4)
  p.evaluate('()=>{__banana.board();}')
  wait('__banana.isAboard()')
  p.wait_for_timeout(400);report();p.keyboard.press('KeyR')
  wait("__banana.adventure.state.live.cast.host?.water==='deep'")
  wait("__banana.adventure.now()>__banana.adventure.state.live.cast.host.start+1")

  wait("document.querySelector('.ia-angler')?.dataset.stage==='bite'")
  p.keyboard.press('KeyE');caught(3)
  assert p.evaluate("__banana.isAboard()")
  print('PASS: R casts aboard, E reels without docking',flush=True)
  if os.environ.get('FISHING_PHOTOS'):
   # Capture separately so software rasterizer readback cannot consume a bite window.
   for name,x,z in [('boat',0,0),('shore',-166,2.4),('stream',-441,-102)]:
    if name=='shore':
     p.evaluate('__banana.dock()');wait('!__banana.isAboard()')
    if name!='boat':
     if name=='stream':p.set_viewport_size({'width':390,'height':780})
     warp(x,z)
    wait("document.querySelector('.ia-angler')?.dataset.stage==='cast'")
    p.keyboard.press('KeyR')
    wait("__banana.scene.getObjectByName('Рыбалка · host')?.visible && __banana.adventure.now()>__banana.adventure.state.live.cast.host.start+1.6")
    capture(name);report()
    wait("!__banana.scene.getObjectByName('Рыбалка · host')?.visible")
  assert not errors,errors
 except Exception:
  capture('error')
  if p.evaluate('!!window.__banana'):report()
  raise
 finally:br.close()
