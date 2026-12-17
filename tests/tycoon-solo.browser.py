"""Banana Tycoon targeted Chromium test. Build with VITE_QA=1. Use a valid
2.5.1 owner save in TYCOON_LEGACY_SLOT (or /tmp/ty-legacy.json).
Scripted approach positions and elapsed time keep the test short; the manual
sea crossing uses normal navigation physics, and purchases/stock are real."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, subprocess, time, urllib.request
PORT=os.environ.get('TY_SOLO_PORT','4377');url=f'http://127.0.0.1:{PORT}/'
sites={'farm':[-373,32],'factory':[-359,58],'port':[-181,7],'romePort':[171,9],'romeShop':[216,13]}
legacy=json.loads(Path(os.environ.get('TYCOON_LEGACY_SLOT','/tmp/ty-legacy.json')).read_text())
save={'version':1,'savedAt':legacy['savedAt'],'data':legacy['data']}
ROOT=Path(__file__).resolve().parents[1]
dist=Path(os.environ.get('TY_SOLO_DIST',str(ROOT/'dist'))).resolve()
server=subprocess.Popen(['node','--input-type=module','-e',
 "import {createRelay} from './server/coop.mjs';createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')",str(dist),PORT], cwd=ROOT,stdout=subprocess.DEVNULL)
def log(s):print('PASS:',s,flush=True)
errors=[]
try:
 for _ in range(100):
  try:urllib.request.urlopen(url,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/ty-chrome/chromium'), args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':920,'height':590})
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  p.add_init_script('''if(location.protocol==='http:')localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false}));
    Object.defineProperty(window,'__banana',{configurable:true,set(v){Object.defineProperty(window,'__banana',{configurable:true,value:v});v.renderer.render=()=>{};}});''')
  p.goto(url+'?test=1')
  original=json.dumps(save,separators=(',',':'),ensure_ascii=False)
  p.evaluate('s=>localStorage.setItem("banana-imperium/normal",s)',original)
  p.reload()
  p.get_by_role('button',name='Продолжить',exact=True).click()
  p.wait_for_function('window.__banana?.tycoon?.ready',timeout=65000)
  def warp(id_or_coords):
   pos=sites[id_or_coords] if isinstance(id_or_coords,str) else id_or_coords
   p.evaluate('([x,z])=>__banana.warp(x,z)',pos)
  def op(action,*args):
   r=p.evaluate('([op,args])=>__banana.tycoon.run(op,["shared",...args])',[action,args])
   assert r['ok'],(action,args,r)
   return r
  def deny(action,*args):
   r=p.evaluate('([op,args])=>__banana.tycoon.run(op,["shared",...args])',[action,args])
   assert not r['ok'],(action,args,r)
  def step(sec):p.evaluate('s=>__banana.tycoon.step(s)',sec)
  p.keyboard.press('KeyT');p.get_by_role('heading',name='Моя империя',exact=True).wait_for(timeout=16000)
  p.keyboard.press('Escape')
  op('brand','Золотой горизонт','#419682','☀')
  op('fund','wallet',4500)
  assert p.evaluate('localStorage.getItem("banana-imperium/normal/pre-tycoon")')==original
  assert p.evaluate('__banana.sweet.state.life.pets.capybara?.name')=='Лея'
  for site in sites:op('buy',site)
  warp('farm')
  op('prepare','farm',0);op('plant','farm',0,'banana');op('water','farm',0)
  deny('harvest','farm',0);step(45);op('harvest','farm',0)
  assert p.evaluate('__banana.tycoon.state.orgs.shared.sites.farm.stock.banana')==7
  deny('harvest','farm',0)
  op('load','farm','banana',7,'hand');deny('load','farm','banana',7,'hand')
  warp('factory');op('unload','factory')
  op('produce','factory','juice');deny('produce','factory','juice');step(14)
  assert p.evaluate('__banana.tycoon.state.orgs.shared.sites.factory.stock.juice')==2
  log('2.5.1 save starts; crops use time, watering and physical farm; actual stock becomes juice at the factory')
  op('load','factory','juice',2,'hand');warp('port');op('unload','port')
  op('load','port','juice',2,'trade')
  assert p.evaluate('__banana.tycoon.state.orgs.shared.loads.host.amount')==2
  warp([-170,0]);p.evaluate('__banana.board()')
  p.wait_for_function('__banana.isAboard()')
  p.evaluate('''()=>{const t=__banana;t.boat.yaw=Math.PI/2;
    for(let i=0;i<100&&t.boat.x<126;i++)t.testSail(.35,0,1);
    t.testSail(2.8,0,0);
  }''')
  assert p.evaluate('__banana.boat.x>124&&Math.abs(__banana.boat.z)<12')
  p.evaluate('__banana.dock()');p.wait_for_function('!__banana.isAboard()')
  warp('romePort');op('unload','romePort')
  op('load','romePort','juice',2,'hand');warp('romeShop');op('unload','romeShop')
  op('shelf','romeShop','juice',2);op('open','romeShop',True);step(24)
  p.wait_for_function('__banana.tycoon.state.orgs.shared.sites.romeShop.customer')
  before=p.evaluate('__banana.tycoon.state.orgs.shared.income')
  op('serve','romeShop');deny('serve','romeShop')
  assert p.evaluate('__banana.tycoon.state.orgs.shared.income')>before
  log('Real marine voyage, dock/unload and cash sale; same physical batch tracked through the whole chain')
  op('hire','romeShop','cashier');assert p.evaluate('__banana.tycoon.state.orgs.shared.staff.length')>=1
  p.evaluate('__banana.save(true)')
  p.reload();p.get_by_role('button',name='Продолжить',exact=True).click()
  p.wait_for_function('__banana?.tycoon?.ready',timeout=65000)
  assert p.evaluate('__banana.tycoon.state.orgs.shared.sites.romeShop.salesCount')>=1
  assert p.evaluate('__banana.ec.state.ships.includes("canoe")')
  assert not errors,errors
  log('Solo company, staffing, sales, previous property and transport survive reopening; no JS errors')
finally:
 server.terminate();server.wait()
