"""Comfort & Balance two-profile household regression. Build with VITE_QA=1.
Use BANANA_CHROME to select Chromium and CB_LEGACY_SLOT for a genuine 2.5.0
owner JSON (record made by old game's normal transactions). Test-only warps
shorten movement; authority, purchases, seating and storage are real."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, subprocess, time, urllib.request
PORT=os.environ.get('CB_QA_PORT','4366')
url=f'http://127.0.0.1:{PORT}/'
slot='banana-imperium/coop/host'
legacy=Path(os.environ.get('CB_LEGACY_SLOT','/tmp/cb-legacy-world.json')).read_text()
state=json.loads(legacy)['data']
server=subprocess.Popen(['node','server/coop.mjs','--port',PORT],stdout=subprocess.DEVNULL)
errors=[]
def check(p,expr,seconds=25):
 try:p.wait_for_function(expr,timeout=seconds*1000)
 except Exception:
  print('CONDITION',expr,flush=True)
  print('STATE',p.evaluate('''()=>window.__banana&&[__banana.controller.position.toArray(),__banana.ec.state.money,__banana.sweet.partnerFocus,__banana.sweet.state.build.owned,__banana.adventure.state.garage,__banana.team?.packet]'''),flush=True)
  raise
def act(p,system,method,*args):
 return p.evaluate('([s,m,a])=>__banana[s][m](...a)',[system,method,args])
def key(p,name):return p.get_by_role('button',name=name,exact=True)
def warp(p,x,z):p.evaluate('([x,z])=>__banana.warp(x,z)',[x,z])
def report(s):print('PASS',s,flush=True)
def load(p):
 key(p,'Играть вдвоём').click()
 key(p,'Продолжить мир').click()
 inv=p.get_by_label('Приглашение').input_value(timeout=65000)
 key(p,'Вернуться в игру').click(timeout=65000)
 return inv
def join(p,inv):
 p.goto(inv+'&test=1')
 key(p,'Войти по коду').click(timeout=65000)
 check(p,'window.__banana?.sweet?.ready&&__banana?.adventure?.ready',70)
try:
 for _ in range(100):
  try:urllib.request.urlopen(url,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/cb-chrome/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  def client(mobile=False):
   p=br.new_context(viewport={'width':390,'height':783} if mobile else {'width':850,'height':560},has_touch=mobile,is_mobile=mobile).new_page()
   p.add_init_script('''if(location.protocol==='http:'||location.protocol==='https:')localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false}));
    Object.defineProperty(window,'__banana',{configurable:true,set(v){Object.defineProperty(window,'__banana',{configurable:true,value:v});v.renderer.render=()=>{};}});''')
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   return p
  h,g=client(),client(True)
  h.goto(url+'?test=1')
  h.evaluate('([k,d])=>localStorage.setItem(k,d)',[slot,legacy])
  inv=load(h)
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-comfort")',slot)==legacy
  assert h.evaluate('__banana.ec.state.money')==state['economy']['money']
  assert h.evaluate('__banana.ec.state.ships.includes("canoe")')
  assert h.evaluate('__banana.adventure.state.garage.fleet.quad.paint')==3
  join(g,inv)
  check(g,'__banana.sweet.state.life.pets.capybara?.name==="Лея"')
  report('Genuine 2.5.0 furnished/pet/painted-quad/canoe save migrated with byte-for-byte backup')
  for p in (h,g):warp(p,-441,42.5)
  check(h,'Math.abs(__banana.coop.peer.x+441)<1')
  if not os.environ.get('CB_SKIP_EDITOR'):
   key(h,'Строить').click()
   key(g,'Строить').tap()
   h.locator('.cb-stage canvas').wait_for()
   g.locator('.cb-stage canvas').wait_for()
   report('Strong owned-plot entry opens standalone visual studio in both desktop and touch contexts')
  price_before=h.evaluate('__banana.ec.state.money')
  assert act(h,'sweet','run','place',['jungle','chair',2.5,0,0,'#376e65'])['ok']
  check(g,'__banana.sweet.state.build.owned.jungle.objects.some(o=>o.kind==="chair"&&o.x===2.5)')
  assert act(g,'sweet','run','place',['jungle','chair',2.5,0,0,'#376e65'])['queued']
  g.wait_for_timeout(800)
  assert h.evaluate('__banana.ec.state.money')==price_before-5
  item=h.evaluate('__banana.sweet.state.build.owned.jungle.objects.find(o=>o.kind==="chair"&&o.x===2.5).id')
  assert act(h,'sweet','focus','jungle',item)
  check(g,'__banana.sweet.partnerFocus?.id==="'+item+'"')
  assert act(g,'sweet','run','move',['jungle',item,2.5,.5,0])['queued']
  g.wait_for_timeout(700)
  assert h.evaluate('(id)=>__banana.sweet.state.build.owned.jungle.objects.find(o=>o.id===id).z',item)==0
  act(h,'sweet','focus',None)
  check(g,'!__banana.sweet.partnerFocus')
  assert act(g,'sweet','run','move',['jungle',item,2.5,.5,0])['queued']
  check(h,'__banana.sweet.state.build.owned.jungle.objects.some(o=>o.id==="'+item+'"&&o.z===.5)')
  assert act(h,'sweet','run','surface',['jungle','floor','#805a35'])['ok']
  check(g,'__banana.sweet.state.build.owned.jungle.floor==="#805a35"')
  report('Both actors build, conflicting place charged once, object locked until release, material synchronized')
  if not os.environ.get('CB_SKIP_EDITOR'):
   h.locator('[data-action="exit"]').click();g.locator('[data-action="exit"]').tap()
  for p in (h,g):warp(p,-169,0)
  check(h,'Math.abs(__banana.coop.peer.x+169)<1')
  money=h.evaluate('__banana.ec.state.money')
  assert act(g,'adventure','run','garage.acquire',['bike'])['queued']
  check(h,'__banana.adventure.state.garage.fleet.bike?.owner==="guest"')
  check(g,'__banana.adventure.state.garage.fleet.bike?.owner==="guest"')
  assert h.evaluate('__banana.ec.state.money')==money-150
  assert not act(h,'adventure','run','garage.sell',['bike'])['ok']
  assert act(g,'adventure','run','garage.sell',['bike'])['queued']
  check(h,'!__banana.adventure.state.garage.fleet.bike')
  assert h.evaluate('__banana.ec.state.money')==money-45
  assert act(g,'adventure','run','garage.sell',['bike'])['queued']
  g.wait_for_timeout(650)
  assert h.evaluate('__banana.ec.state.money')==money-45
  report('Guest buys and resells once at 70%; host cannot sell guest property; no resale loop')
  h.evaluate('__banana.ec.state.money=100')
  assert not act(h,'adventure','run','garage.acquire',['bike'])['ok']
  assert h.evaluate('__banana.ec.state.money')==100
  h.evaluate('(n)=>__banana.ec.state.money=n',money-45)
  check(g,'__banana.ec.state.vessel==="canoe"')
  h.evaluate('__banana.board()');check(g,'!!__banana.coop.peer.boat')
  g.evaluate('__banana.board()')
  check(h,'__banana.piloting()&&__banana.coop.peer?.aboard===true')
  check(g,'__banana.isAboard()&&!__banana.piloting()')
  h.keyboard.down('KeyW');h.wait_for_timeout(650);h.keyboard.up('KeyW')
  check(h,'__banana.boat.speed>0')
  report('Previous canoe drives with host at helm and guest on the same vessel')
  h.evaluate('__banana.save(true)')
  h.goto('about:blank');g.goto('about:blank');h.goto(url+'?test=1')
  new=load(h);assert new!=inv
  join(g,new)
  check(g,'__banana.sweet.state.build.owned.jungle.floor==="#805a35"')
  assert h.evaluate('__banana.ec.state.ships.includes("canoe")')
  assert h.evaluate('__banana.adventure.state.garage.fleet.quad.paint')==3
  assert not errors,errors
  report('New invitation restores exact upgraded world and transport; zero browser JS/console errors')
finally:
 server.terminate();server.wait()
