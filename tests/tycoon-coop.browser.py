"""QA integration on two isolated Chromium profiles via the local LAN protocol.
VITE_QA=1 npm run build
BANANA_CHROME=... python tests/tycoon-coop.browser.py dist /path/to/old-host.json
Generate the old fixture with tycoon-legacy.browser.py. Test hooks warp players,
accelerate the business clock and send commands through the same game API
used by the UI. Physical stations use the keyboard and emulated touch button.
No external relay/account; this is not a test of two physical networks/devices.
"""
from pathlib import Path
import json, os, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
dist=Path(sys.argv[1]).resolve(); legacy=Path(sys.argv[2]).read_text()
assert (dist/'index.html').is_file()
old=json.loads(legacy)
slot='banana-imperium/coop/host'
port=os.getenv('TY_BROWSER_PORT','4494')
origin=f'http://127.0.0.1:{port}/'
build_stations="""
import {SITES} from './src/tycoon-catalog.js';
import {stations} from './src/tycoon-fixtures.js';
console.log(JSON.stringify(Object.fromEntries(['farm','factory','romeShop'].map(k=>[k,stations(SITES[k],{level:1,layout:0})]))));
"""
stations=json.loads(subprocess.check_output(['node','--input-type=module','-e',build_stations],cwd=base))
server=subprocess.Popen(['node','--input-type=module','-e',
 """import {createRelay} from './server/coop.mjs';
 createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')""",str(dist),port],cwd=base)
errors=[]
def ok(msg):print('PASS',msg,flush=True)
def btn(p,name):return p.get_by_role('button',name=name,exact=True)
def wait(p,expr,seconds=28):
 try:p.wait_for_function(expr,timeout=seconds*1000)
 except Exception:
  print('CONDITION',expr,flush=True)
  print('STATE',p.evaluate('''()=>window.__banana&&[__banana.controller.position.toArray(),__banana.ec.state.money,
    __banana.tycoon.error,__banana.tycoon.ready,__banana.tycoon.state.orgs.shared.sites,__banana.tycoon.state.orgs.shared.routes,
    __banana.team?.packet.teamCommand,__banana.team?.packet.teamReply,document.querySelector('.prompt')?.textContent,
    document.querySelector('.toast')?.textContent]'''),flush=True)
  print(errors,flush=True)
  raise
def host_world(h):
 btn(h,'Играть вдвоём').click()
 btn(h,'Продолжить мир').click()
 link=h.get_by_label('Приглашение').input_value(timeout=90000)
 btn(h,'Вернуться в игру').click(timeout=90000)
 wait(h,'window.__banana?.tycoon?.ready',60)
 return link
def connect(g,link):
 g.goto(link+'&test=1')
 btn(g,'Войти по коду').tap(timeout=90000)
 wait(g,'window.__banana?.tycoon?.ready && __banana.sweet?.ready && __banana.adventure?.ready',90)
def warp(p,x,z):p.evaluate('([x,z])=>__banana.warp(x,z)',[x,z])
def where(p,site,action):
 q=next(m for m in stations[site] if m['action']==action)
 warp(p,q['x'],q['z'])
 wait(p,f"""__banana.tycoonWorld?.nearest(__banana.controller.position)?.action==='{action}'""")
 return q
def host(op,*args,allow=False):
 r=h.evaluate('([op,a])=>__banana.tycoon.run(op,["shared",...a])',[op,args])
 assert r.get('ok')!=allow,(op,args,r)
 return r
def guest(op,*args,expected=True,scope='shared'):
 r=g.evaluate('''([op,a])=>{
  const r=__banana.tycoon.run(op,a)
  return [r,__banana.team.packet.teamCommand?.id];
 }''',[op,[scope,*args]])
 assert r[0].get('queued') and r[1],(op,args,r)
 wait(g,'!__banana.team.packet.teamCommand')
 reply=h.evaluate('__banana.team.packet.teamReply')
 assert reply and reply['id']==r[1] and reply['result']['ok']==expected,(op,args,reply)
 return reply
def org(p,expr):return p.evaluate('(()=>{const o=__banana.tycoon.state.orgs.shared;return '+expr+'})()')
def expect(p,expr):wait(p,'(()=>{const o=__banana.tycoon.state.orgs.shared;return '+expr+'})()')
def step(t):h.evaluate('(t)=>__banana.tycoon.step(t)',t)
def press(p,hint):
 wait(p,'document.querySelector(".prompt:not([hidden]) span")?.textContent?.includes('+json.dumps(hint)+')')
 if p==g:btn(p,'Взаимодействовать').tap()
 else:p.keyboard.press('KeyE')
try:
 for i in range(90):
  try:urllib.request.urlopen(origin,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
  def client(mobile=False):
   p=br.new_context(viewport={'width':390,'height':783} if mobile else {'width':800,'height':550},has_touch=mobile,is_mobile=mobile).new_page()
   p.add_init_script('''if(location.protocol==='http:')localStorage.setItem("banana-imperium/settings",JSON.stringify({
    quality:'low',resolution:.55,adaptive:false,shadows:false,post:'off',aa:'off'}));''')
   # Optional software-renderer throttle for very slow CI. Logic/physics and
   # the actual cross-tab relay continue to run; no FPS claims from this test.
   throttle=int(os.getenv('TY_RENDER_INTERVAL','0'))
   if throttle:
    p.add_init_script('''Object.defineProperty(window,'__banana',{configurable:true,set(v){
     Object.defineProperty(window,'__banana',{configurable:true,value:v});const render=v.renderer.render.bind(v.renderer);
     let last=-Infinity;v.renderer.render=(...args)=>{if(performance.now()-last>'''+str(throttle)+'''){
     try{return render(...args)}finally{last=performance.now()}}}}});''')
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   return p
  h,g=client(),client(True)
  h.goto(origin+'?test=1')
  h.evaluate('([k,d])=>{localStorage.setItem(k,d);localStorage.setItem("banana-imperium/normal","sentinel")}',[slot,legacy])
  first=host_world(h)
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-tycoon")',slot)==legacy
  assert h.evaluate('__banana.ec.state.money')==old['data']['economy']['money']
  assert h.evaluate('__banana.ec.selectShip("canoe").ok')
  connect(g,first)
  wait(g,'__banana.ec.state.vessel==="canoe" && __banana.ec.state.ships.includes("trade")')
  assert g.evaluate('__banana.adventure.state.garage.fleet.quad.paint')==3
  assert g.evaluate('__banana.sweet.state.life.pets.capybara?.name')=='Лея'
  assert g.evaluate('__banana.sweet.state.build.owned.jungle.objects.some(o=>o.kind==="chair")')
  ok('2.5.1 migration: pinned bytes, legacy property, fleet, pet and personal balance; guest joined by invitation')
  assert g.evaluate('__banana.sweet.run("withdraw",[50]).queued')
  wait(g,'__banana.sweet.personal===50')
  btn(g,'Моя империя').tap()
  wait(g,'document.querySelector("[role=dialog]")?.textContent?.includes("Обзор")')
  btn(g,'Перевести средства').tap()
  g.locator('select[data-field=source]').select_option('personal')
  g.locator('input[data-field=transfer]').fill('50')
  btn(g,'Внести').tap()
  assert org(h,'o.cash')==0
  btn(g,'Подтвердить').tap()
  wait(g,'__banana.sweet.personal===0')
  expect(g,'o.cash===50')
  g.keyboard.press('Escape')
  wait(g,'!!document.querySelector(".modal[hidden]")')
  ok('Touch dashboard: 50 transferred only after explicit confirmation')
  host('brand','Тихая бухта','#246b62','☀')
  host('fund','wallet',5000)
  host('split',20)
  wait(g,'__banana.sweet.personal===10')
  guest('fund','personal',5,scope='guest')
  wait(h,'__banana.tycoon.state.orgs.guest.cash===5 && __banana.sweet.state.life.purse.guest===5')
  assert g.evaluate('__banana.tycoon.run("fund",["host","wallet",50]).ok')==False
  assert h.evaluate('__banana.ec.state.money')==old['data']['economy']['money']-5050
  cash=org(h,'o.cash')
  cmd=g.evaluate('''()=>{__banana.tycoon.run('buy',['shared','farm']);return __banana.team.packet.teamCommand}''')
  h.evaluate('__banana.tycoon.run("buy",["shared","farm"])')
  wait(g,'!__banana.team.packet.teamCommand')
  expect(g,'!!o.sites.farm')
  h.evaluate('c=>__banana.team.receive({...__banana.coop.peer,teamCommand:c})',cmd)
  assert org(h,'o.cash')==cash-145
  host('buy','factory');guest('buy','romeShop')
  expect(g,'!!o.sites.romeShop && !!o.sites.factory')
  ok('Shared, personal, household balances; simultaneous farm purchase with replay charged once')
  warp(g,216,13)
  wait(h,'Math.abs(__banana.coop.peer?.x-216)<2')
  where(h,'farm','plot')
  press(h,'Подготовить');expect(h,'o.sites.farm.plots?.[0]?.prepared')
  press(h,'Посадить');expect(h,'o.sites.farm.plots[0].crop==="banana"')
  press(h,'Полить');expect(h,'o.sites.farm.plots[0].watered')
  step(40)
  press(h,'Собрать');expect(h,'o.sites.farm.stock.banana===7')
  where(h,'farm','dock')
  press(h,'Взять в руки');expect(h,'o.loads.host?.amount===7')
  where(h,'factory','dock')
  press(h,'Выгрузить');expect(h,'o.sites.factory.stock.banana===7')
  guest('produce','factory','juice',expected=False)
  where(h,'factory','machine')
  press(h,'Сделать');expect(h,'o.sites.factory.job?.qty===2')
  step(15);expect(g,'o.sites.factory.stock.juice===2')
  ok('Host used keyboard E for soil, planting, watering, harvesting, loading, unloading and production; remote press rejected')
  host('hire','factory','sailor')
  guest('route','factory','romeShop','juice','trade',2,15)
  guest('route','factory','romeShop','juice','trade',2,15,expected=False)
  step(1);expect(g,'o.routes[0]?.cargo===2')
  assert not h.evaluate('__banana.ec.selectShip("trade").ok')
  assert h.evaluate('__banana.save(true)')
  assert g.evaluate('__banana.save(true)')
  assert g.evaluate('!JSON.parse(localStorage.getItem("banana-imperium/coop/guest/"+__banana.coop.campaign)).data.tycoon')
  file=json.loads(h.evaluate('__banana.sweet.export()'))
  assert file['data']['tycoon']['orgs']['shared']['routes'][0]['cargo']==2
  assert 'writer' not in file and 'room' not in file
  ok('Guest booked real 2.5.1 ship; prevented double scheduling and selecting it at dock. In-flight export and guest-save isolation')
  g.goto('about:blank');h.goto('about:blank')
  h.goto(origin+'?test=1')
  second=host_world(h);assert first!=second
  connect(g,second)
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-tycoon")',slot)==legacy
  assert g.evaluate('__banana.coop.campaign')==old['campaign']
  for p in (h,g):
   assert org(p,'(o.sites.romeShop.stock.juice||0)+o.routes[0].cargo')==2
   assert p.evaluate('__banana.sweet.state.life.purse.guest')==5
   assert p.evaluate('__banana.adventure.state.garage.fleet.quad.paint')==3
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")==="sentinel"')
  step(60)
  expect(g,'o.routes[0].trips===1 && o.sites.romeShop.stock.juice===2')
  ok('Both profiles rejoined the same world on a new invite; shipment arrived once and remained accounted for')
  where(g,'romeShop','shelf')
  wait(h,'Math.abs(__banana.coop.peer?.x-216)<5')
  press(g,'На полку');expect(g,'o.sites.romeShop.shelf.juice===2')
  where(g,'romeShop','checkout')
  press(g,'Открыть');expect(g,'o.sites.romeShop.open')
  step(12)
  expect(g,'!!o.sites.romeShop.customer')
  cash=org(h,'o.cash');price=org(g,'o.sites.romeShop.customer.price')
  press(g,'Обслужить');expect(h,'o.sites.romeShop.salesCount===1')
  expect(g,'o.sites.romeShop.salesCount===1')
  assert org(h,'o.income')==price and org(h,'o.sites.romeShop.shelf.juice')==1
  ok('Partner on emulated touchscreen stocked, opened and served the Roman shop; recorded one checkout for '+str(price)+' denarii')
  for s,job in [('farm','farmer'),('farm','picker'),('farm','driver'),('factory','producer'),('romeShop','seller'),('romeShop','cashier')]:host('hire',s,job)
  where(h,'farm','plot')
  # Replace the first small trial consignment with economical batch sizes.
  host('stopRoute',org(h,'o.routes[0].id'));step(70)
  for i in [0,1]:
   host('prepare','farm',i);host('plant','farm',i,'banana');host('autoFarm','farm',i)
  host('route','farm','factory','banana','quad',12,15)
  guest('route','factory','romeShop','juice','trade',10,15)
  host('auto','factory','juice')
  step(1800)
  expect(g,'o.routes.length===2 && o.routes[0].trips>=2 && o.routes[1].trips>=1 && o.sites.romeShop.salesCount>=3')
  data=org(h,'[o.routes.map(r=>r.trips),o.sites.romeShop.salesCount,o.income,o.expenses,o.staff.length]')
  expect(g,'o.income==='+str(data[2]))
  assert data[-1]==7 and data[2]>data[3],data
  assert h.evaluate('__banana.save()')
  assert not errors,errors
  ok('Staff automation, quad + vessel routes [trips], sales, revenue, expenses, headcount: '+str(data)+'; no page/console errors')
  br.close()
finally:
 server.terminate();server.wait()
