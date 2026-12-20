"""Visual studio regression. Build with VITE_QA=1, set BANANA_CHROME if needed.
No preview internals or fake backend: pointer placement, paint, history, sale,
and camera gestures use the rendered editor. QA hooks only supply starting
capital, teleport to a plot and read resulting authoritative state.
"""
import json, math, os, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
port=int(os.environ.get("BANANA_QA_PORT","4381"))
origin=f"http://127.0.0.1:{port}/"
proc=subprocess.Popen(["node","server/coop.mjs","--port",str(port)],stdout=subprocess.DEVNULL)
out=Path(os.environ.get("CB_OUT","/tmp/biedit-qa"))
out.mkdir(exist_ok=True,parents=True)
errors=[]
def run(br,touch=False):
 c=br.new_context(viewport={"width":390 if touch else 1180,"height":812 if touch else 750},has_touch=touch,is_mobile=touch)
 c.add_init_script('''localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false}));
 Object.defineProperty(window,'__banana',{configurable:true,set(v){Object.defineProperty(window,'__banana',{configurable:true,value:v});v.renderer.render=()=>{};}});''')
 p=c.new_page();p.set_default_timeout(36000)
 p.on('pageerror',lambda e: (errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)))
 p.on('console',lambda m:(errors.append(m.text),print('CONSOLE ERROR',m.text,flush=True)) if m.type=='error' else None)
 tag='touch' if touch else 'desktop'
 def shot(label):
  p.wait_for_timeout(450)
  p.screenshot(path=str(out/f'{tag}-{label}.png'))
 def click(selector):
  q=p.locator(selector)
  print(tag,selector,flush=True)
  q.tap(timeout=6500) if touch else q.click(timeout=6500)
 def action(name):click('[data-action="'+name+'"]')
 def cat(name):click('[data-cat="'+name+'"]')
 def card(name):click('[data-card="'+name+'"]')
 def js(expression):return p.evaluate('()=>'+expression)
 def own():return js('__banana.sweet.state.build.owned.jungle')
 def money():return js('__banana.ec.state.money')
 def at(x,z):
  # Top-down orthographic construction camera after reset.
  b=p.locator('.cb-stage canvas').bounding_box();w=b['width'];h=b['height']
  scale=h/(1.026*max(14*math.sin(1.568)+.95,14*h/w+.45))
  return b['x']+w/2+x*scale,b['y']+h/2+z*scale
 def tap(x,z):
  if touch:p.touchscreen.tap(*at(x,z))
  else:p.mouse.click(*at(x,z))
 def confirm():
  q=p.locator('[data-action="confirm"]')
  assert q.is_enabled(),p.locator('.cb-hint').text_content()
  action('confirm')
 try:
  p.goto(origin+'?mode=normal&test=1')
  p.wait_for_function('window.__banana?.sweet?.ready',timeout=65000)
  js('''{const t=__banana;t.ec.state.money=10000;t.warp(-441,42.5);t.sweet.run('plotBuy',['jungle']);}''')
  b=p.get_by_role('button',name='Строить',exact=True)
  b.wait_for(state='visible',timeout=65000)
  b.tap(force=True) if touch else b.click(force=True)
  p.locator('.cb-stage canvas').wait_for()
  p.wait_for_timeout(950);shot('start')
  card('hut');action('rotate');shot('project');confirm()
  assert own()['kit']=='hut' and own()['kitRot']==1
  assert money()==9877
  p.wait_for_timeout(3040);shot('furnished')
  action('home');action('top');p.wait_for_timeout(180)
  cat('kitchen');card('chair');tap(0,0);confirm()
  chair=own()['objects'][-1]
  assert chair['kind']=='chair' and chair['x']==0 and chair['z']==0,chair
  tap(0,0);action('rotate');confirm()
  assert own()['objects'][-1]['rot']==1
  if not touch:
   p.mouse.move(*at(0,0));p.mouse.down();p.mouse.move(*at(1.5,.5),steps=7);p.mouse.up()
  else:
   tap(0,0);action('move');tap(1.5,.5)
  confirm()
  chair=own()['objects'][-1]
  assert (chair['x'],chair['z'])==(1.5,.5),chair
  tap(1.5,.5);action('paint');click('[data-mat="linen"]');click('[data-color="#376e65"]');confirm()
  assert own()['objects'][-1]['material']=='linen' and own()['objects'][-1]['color']=='#376e65'
  click('[data-surface="wall"]');click('[data-mat="brick"]');confirm()
  click('[data-surface="floor"]');click('[data-mat="tile"]');shot('palette');confirm()
  assert own()['wallMat']=='brick' and own()['floorMat']=='tile'
  tap(1.5,.5);action('copy');tap(0,0);confirm()
  before=money();tap(0,0);action('sell');confirm();assert money()==before+3
  action('undo');assert money()==before
  action('redo');assert money()==before+3
  cat('sets');card('isla');confirm()
  assert len(own()['objects'])==9
  action('grid');cat('bedroom');card('nightstand');tap(5.21,1.67);confirm()
  assert own()['objects'][-1].get('free')==True
  action('grid')
  action('fold');assert not p.locator('.cb-row').is_visible()
  action('fold')
  before=own()
  if touch:
   session=c.new_cdp_session(p)
   for event,coords in [('touchStart',[(150,300),(230,300)]),('touchMove',[(100,250),(270,340)]),('touchEnd',[])]:
    session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(coords)]})
   p.wait_for_timeout(200)
   assert not p.locator('[data-action="confirm"]').count()
  else:
   p.mouse.move(*at(0,0));p.mouse.wheel(0,-150);action('left');action('right')
  assert own()==before
  shot('camera');action('exit')
  js('__banana.save(true)')
  p.reload();p.wait_for_function('window.__banana?.sweet?.ready',timeout=65000)
  assert own()==before,(before,own())
  print(tag,'PASS: prefab, camera, move, paint wall/floor/chair, sale history, bundle, no-grid, reload',flush=True)
  js("""{const t=__banana;t.warp(313,90);t.sweet.run('plotBuy',['rome']);}""")
  p.get_by_role('button',name='Строить',exact=True).click()
  p.locator('.cb-stage canvas').wait_for();cat('build');action('home');action('top');p.wait_for_timeout(130)
  def rome(x,z):
   b=p.locator('.cb-stage canvas').bounding_box();w=b['width'];h=b['height']
   scale=h/(1.026*max(18*math.sin(1.568)+.95,18*h/w+.45))
   args=b['x']+w/2+x*scale,b['y']+h/2+z*scale
   p.touchscreen.tap(*args) if touch else p.mouse.click(*args)
  card('area');rome(-3,-2);rome(3,2);confirm()
  for a,b in [((-3,-2),(3,-2)),((3,-2),(3,2)),((3,2),(-3,2)),((-3,2),(-3,-2))]:
   card('line');rome(*a);rome(*b);confirm()
  card('door');rome(0,2);confirm();card('window');rome(0,-2);confirm()
  card('cover');rome(0,0);confirm()
  now=js('__banana.sweet.state.build.owned.rome')
  kinds=[v['kind'] for v in now['objects']]
  assert kinds.count('roof')==kinds.count('floor')==6 and kinds.count('door')==kinds.count('window')==1,kinds
  action('home');p.wait_for_timeout(3040);shot('free-build')
  if touch:
   p.set_viewport_size(dict(width=812,height=375));shot('landscape')
   assert p.locator('.cb-stage').bounding_box()['height']>170
  p.keyboard.press('Escape')
  assert not p.get_by_role('dialog').is_visible()
  print(tag,'PASS: free floor, four wall lines, openings, roof, escape',flush=True)
 except Exception:
  shot('failure');print('FAILED',p.locator('body').inner_text()[-1600:],errors,flush=True);raise
 finally:c.close()
try:
 for i in range(100):
  try:urllib.request.urlopen(origin,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/cb-chrome/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  run(br);run(br,True);assert not errors,errors
finally:proc.terminate();proc.wait()

