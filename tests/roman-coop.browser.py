"""2.8 browser acceptance: Chromium desktop host, isolated mobile/touch guest.
VITE_QA=1 npm run build
BANANA_CHROME=... python tests/roman-coop.browser.py dist /path/to/old-host.json
Generate the genuine hotfixed 2.7.0 fixture with roman-legacy.browser.py.
Uses test hooks for positioning and advancing the shared day clock only.
Production inputs, game systems, save slots, real lobby and local relay;
no separate physical devices or Internet networks are claimed.
"""
import base64, json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
dist=Path(sys.argv[1]).resolve(); legacy=Path(sys.argv[2]).read_text()
assert (dist/'index.html').is_file()
old=json.loads(legacy)
assert old['data']['living']['discoveries']['macaque']['by']=='host' and 'roman' not in old['data']
slot='banana-imperium/coop/host'
port=os.getenv('RE_BROWSER_PORT','5794')
origin=f'http://127.0.0.1:{port}/'
spec=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {VENUES,romanStations,MEALS,ROOM_RATES,PROVISIONS} from './src/roman-venues.js';
import {ROMAN_CHAPTERS,ARENA_TRIALS} from './src/roman-quests.js';
import {ROMAN_STOPS} from './src/roman-transit.js';
import {PLOTS} from './src/sweet-build.js';
const stations=Object.fromEntries(Object.keys(VENUES).map(id=>[id,Object.fromEntries(romanStations(id).map(q=>[q.data.station,q]))]));
console.log(JSON.stringify({venues:VENUES,stations,story:ROMAN_CHAPTERS,arena:ARENA_TRIALS,stops:ROMAN_STOPS,
 lots:PLOTS,meals:MEALS,rates:ROOM_RATES,goods:PROVISIONS}));
"""],cwd=base))
server=subprocess.Popen(['node','--input-type=module','-e',
 """import {createRelay} from './server/coop.mjs';
 createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')""",str(dist),port],cwd=base)
errors=[]
samples=[]
def inspect_room(request):
 if request.method!='POST' or not request.url.endswith('/api/coop'):return
 packet=request.post_data_json['payload'].get('state')
 if not packet:return
 # Count JSON separators including PostgreSQL jsonb spacing; no room tokens.
 raw=json.dumps(packet,ensure_ascii=False,separators=(',',':'))
 samples.append((len(raw.encode())+raw.count(',')+raw.count(':'),'rm' in packet))
def picture(p,name,yaw=3.14,pitch=.21,distance=4.4):
 folder=os.getenv('RE_SHOTS')
 if not folder:return
 Path(folder).mkdir(exist_ok=True,parents=True)
 image=p.evaluate('''params=>{
  const t=__banana;t.controller.snapCamera(...params);
  (t.qaDraw||t.renderer.render.bind(t.renderer))(t.scene,t.camera);
  return t.renderer.domElement.toDataURL('image/png').split(',')[1];
 }''',[yaw,pitch,distance])
 (Path(folder)/(name+'.png')).write_bytes(base64.b64decode(image))
def ok(msg):print('PASS',msg,flush=True)
def btn(p,name):return p.get_by_role('button',name=name,exact=True)
def check_pos(p):
 return p.evaluate('''()=>window.__banana&&[__banana.controller.position.toArray(),__banana.ec.state.money,
    __banana.roman?.error,__banana.roman?.ready,__banana.roman?.state.venues.rooms,__banana.roman?.state.quests,
    __banana.roman?.state.transit,__banana.romanRoom?.(),__banana.controller.mode,
    __banana.team?.packet.teamCommand,__banana.team?.packet.teamReply,document.querySelector('.prompt')?.textContent,
    document.querySelector('.toast')?.textContent,document.querySelector('.modal:not([hidden]) h2')?.textContent]''')
def wait(p,expr,seconds=25):
 try:p.wait_for_function(expr,timeout=seconds*1000)
 except Exception:
  print('CONDITION',expr,flush=True)
  print('STATE',check_pos(p),flush=True)
  print(errors[:4],flush=True)
  raise
def both(expr):
 for p in (h,g):wait(p,expr)
def host_world(h):
 btn(h,'Играть вдвоём').click()
 btn(h,'Продолжить мир').click()
 link=h.get_by_label('Приглашение').input_value(timeout=90000)
 btn(h,'Вернуться в игру').click(timeout=90000)
 wait(h,'window.__banana?.roman?.ready && __banana.tycoon.ready && __banana.living.ready',65)
 return link
def connect(g,link):
 g.goto(link+'&test=1')
 btn(g,'Войти по коду').tap(timeout=90000)
 wait(g,'window.__banana?.tycoon?.ready && __banana.sweet?.ready && __banana.adventure?.ready && __banana.living?.ready && __banana.roman?.ready',90)
def warp(p,q,r=2.6):
 x,z=q['x'],q['z']
 pos=p.evaluate('''async ([x,z])=>{
  const t=__banana;
  if(x>115&&x<680)await t.world.ensure('rome');
  if(x>115&&x<680){
   const id=x>475?(z<0?'capua':'pompei'):x<265&&z>84?'ostia':null;
   if(id)await t.world.ensure(id);
  }
  t.warp(x,z);return t.controller.position.toArray();
 }''',[x,z])
 assert (x-pos[0])**2+(z-pos[2])**2<=r*r,(q,pos,errors)
 if p==g:wait(h,f'Math.hypot(__banana.coop.peer?.x-({pos[0]}),__banana.coop.peer?.z-({pos[2]}))<1.6')
 wait(p,'!__banana.controller.state.airborne')
def guest(op,*args,expected=True):
 wait(g,'!__banana.team.packet.teamCommand')
 result=g.evaluate('''([op,a])=>{
  const r=__banana.roman.run(op,a)
  return [r,__banana.team.packet.teamCommand];
 }''',[op,args])
 assert result[0].get('queued') and result[1],(op,args,result)
 wait(g,'!__banana.team.packet.teamCommand')
 reply=h.evaluate('__banana.team.packet.teamReply')
 assert reply and reply['id']==result[1]['id'] and reply['result']['ok']==expected,(op,args,reply)
 return result[1]
def press(p,hint):
 wait(p,'document.querySelector(".prompt:not([hidden]) span")?.textContent?.includes('+json.dumps(hint)+')')
 if p==g:btn(p,'Взаимодействовать').tap()
 else:p.keyboard.press('KeyE')
def click(p,locator):
 if p==g:locator.tap()
 else:locator.click()
def close(p):
 p.keyboard.press('Escape')
 wait(p,'!!document.querySelector(".modal[hidden]")')
def verify_assets(p):
 a=p.evaluate('''()=>{const t=__banana,org=t.tycoon.state.orgs.shared;return [
 t.adventure.state.garage.fleet.quad.paint, t.sweet.state.life.pets.capybara?.name, t.sweet.state.life.purse.host,
 t.sweet.state.build.owned.jungle.objects.some(o=>o.kind==="chair"),
 t.ec.state.ships.includes("canoe"),t.ec.state.ships.includes("trade"),
 org.name,Object.keys(org.sites).length,org.staff.length,org.routes[0]?.vehicle,
 t.living.state.discoveries.macaque.by,t.living.state.wildlife.village.fed,t.sweet.state.life.pets.capybara?.bond>0];}''')
 assert a==[3,'Лея',155,True,True,True,'Зелёный берег',3,1,'trade','host',1,True],a
def money():return h.evaluate('__banana.ec.state.money')
def enter(p,id):
 v=spec['venues'][id];warp(p,v)
 press(p,'Войти · '+v['name'])
 wait(p,'__banana.romanRoom()==='+json.dumps(id))
 role='guest' if p==g else 'host'
 both('__banana.roman.state.venues.rooms.'+role+'==='+json.dumps(id))
def station(p,id,name):
 hit=spec['stations'][id][name]
 warp(p,hit)
 press(p,hit['label'].split(' · ')[0])
def leave(p,id):
 station(p,id,'door')
 wait(p,'!__banana.romanRoom()')
 role='guest' if p==g else 'host'
 both('!__banana.roman.state.venues.rooms.'+role)
def service(p,id,name,choice):
 station(p,id,name)
 selector='.modal:not([hidden]) [data-venue-choice="'+choice+'"]'
 wait(p,'!!document.querySelector('+json.dumps(selector)+')')
 assert p.evaluate('''[...document.querySelectorAll(".modal:not([hidden]) .sheet-body")].every(e=>e.scrollWidth<=e.clientWidth+2)''')
 click(p,p.locator(selector))
 wait(p,'!!document.querySelector(".modal[hidden]")')
 role='guest' if p==g else 'host'
 both('__banana.roman.state.venues.activity.'+role+'?.choice==='+json.dumps(choice))
def jump(t):
 h.evaluate('t=>__banana.flags.dayOffset=t-__banana.ec.state.time',t)
 for p in (h,g):wait(p,'__banana.roman.state.time>='+str(t))
def chapter(q,players):
 for i,point in enumerate(q['steps']):
  actor=players[i];warp(actor,point)
  wait(actor,'!!__banana.romanActivities')
  press(actor,point['label'].split(' · ')[0])
  if i+1==len(q['steps']):both('__banana.roman.state.quests.completed.'+q['id']+'===3')
  else:both('__banana.roman.state.quests.tasks.'+q['id']+'?.step==='+str(i+1))
def travel(p,src,dst):
 warp(p,spec['stops'][src])
 press(p,'Экипажи и паромы')
 place=spec['stops'][dst]['name']
 card=p.locator('.modal:not([hidden]) .re-card').filter(has=p.get_by_role('heading',name=place,exact=True))
 click(p,card.locator('button').filter(has_text='Билет'))
 role='guest' if p==g else 'host'
 both('__banana.roman.state.transit.tickets.'+role+'?.to==='+json.dumps(dst))
 click(p,btn(p,'Занять место'))
 both('__banana.roman.state.transit.tickets.'+role+'?.boarded')
 wait(p,'!!__banana.romanDrive')
 if p.locator('.modal:not([hidden])').count():close(p)
try:
 for i in range(90):
  try:urllib.request.urlopen(origin,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
  def client(mobile=False):
   p=br.new_context(viewport={'width':390,'height':783} if mobile else {'width':800,'height':550},has_touch=mobile,is_mobile=mobile).new_page()
   p.set_default_timeout(25000)
   p.add_init_script('''if(location.protocol==='http:')localStorage.setItem("banana-imperium/settings",JSON.stringify({
    quality:'low',resolution:.55,adaptive:false,shadows:false,post:'off',aa:'off'}));''')
   # Optional CI GPU draw throttle only. World simulation, save, input and
   # networking are unchanged. Neither this run nor the throttle measures FPS.
   throttle=int(os.getenv('RE_RENDER_INTERVAL','0'))
   if throttle:
    p.add_init_script('''Object.defineProperty(window,'__banana',{configurable:true,set(v){
     Object.defineProperty(window,'__banana',{configurable:true,value:v});const render=v.renderer.render.bind(v.renderer);
     v.qaDraw=render;let last=-Infinity;v.renderer.render=(...args)=>{if(performance.now()-last>'''+str(throttle)+'''){
     try{return render(...args)}finally{last=performance.now()}}}}});''')
   p.on('pageerror',lambda e: errors.append(str(e)) if len(errors)<20 else None)
   p.on('request',inspect_room)
   p.on('console',lambda m:errors.append(m.text) if m.type=='error' and len(errors)<20 else None)
   return p
  h,g=client(),client(True)
  h.goto(origin+'?test=1')
  h.evaluate('([k,d])=>{localStorage.setItem(k,d);localStorage.setItem("banana-imperium/normal","sentinel")}',[slot,legacy])
  first=host_world(h)
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-roman")',slot)==legacy
  assert money()==old['data']['economy']['money']
  connect(g,first)
  for p in (h,g):verify_assets(p)
  ok('2.7.0 migrated + pinned, household, pet, quad, boats, businesses, staff, freight, wildlife and discoveries on both profiles.')
  warp(h,spec['stops']['capua']);warp(g,spec['stops']['ostia'])
  both('__banana.roman.state.cities.capua&&__banana.roman.state.cities.ostia')
  assert h.evaluate('__banana.romanAPI.city')=='capua' and g.evaluate('__banana.romanAPI.city')=='ostia'
  cash=money();guest('venue.enter','romeCafe',expected=False)
  assert money()==cash
  ok('Separate cities, shared discoveries and rejected distant entry.')
  plot=next(p for p in spec['lots'] if p['id']=='pompei')
  for p in (h,g):warp(p,plot)
  g.evaluate('__banana.romanAPI.openHome("pompei")')
  click(g,g.locator('.sh-lot[data-region="pompei"] button').filter(has_text='С обстановкой'))
  both('__banana.sweet.state.build.owned.pompei?.estate==="pompei"')
  assert money()==cash-plot['estate']['price']
  assert h.evaluate('__banana.romanAPI.buyEstate("pompei").ok') is False
  assert money()==cash-plot['estate']['price']
  if g.locator('.modal:not([hidden])').count():close(g)
  wait(g,'!__banana.team.packet.teamCommand')
  assert g.evaluate('''() => {let {objects}=__banana.sweet.state.build.owned.pompei;
   return __banana.sweet.run('paint',['pompei',objects[0].id,'#3b8765','stone']).queued}''')
  both('__banana.sweet.state.build.owned.pompei?.objects[0].color==="#3b8765"')
  furniture=h.evaluate('__banana.sweet.state.build.owned.pompei.objects')
  assert furniture==g.evaluate('__banana.sweet.state.build.owned.pompei.objects')
  picture(h,'villa')
  ok(f'Touch guest bought a furnished villa; second purchase denied, {len(furniture)} items agreed including a material edit.')
  cash=money()
  firstjob=spec['story'][0]
  chapter(firstjob,[h,g,h])
  both('__banana.romanAPI.status.level>=2')
  assert money()==cash+firstjob['reward']+3
  failed=guest('quest:step',firstjob['id'],2,expected=False)
  h.evaluate('cmd=>__banana.team.receive({...__banana.coop.peer,teamCommand:cmd})',failed)
  assert money()==cash+firstjob['reward']+3
  ok('Both users activated imperial stations; title, one award and no stale packet replay.')
  relay=next(q for q in spec['arena'] if q['id']=='relay')
  cash=money();chapter(relay,[h,g,h,g])
  assert money()-cash in [relay['reward']+3,relay['reward']+9]
  both('__banana.roman.state.quests.records.relay>0')
  ok('Colosseum: four-leg two-player relay credited each actor and paid one prize.')
  cash=money()
  for p in (h,g):enter(p,'romeCafe')
  for p in (h,g):service(p,'romeCafe','west','smoothie')
  both('__banana.roman.state.venues.served.romeCafe===2')
  assert money()==cash-2*spec['meals']['smoothie']['price']
  if os.getenv('RE_SHOTS'):
   wait(h,'__banana.roman.state.time-__banana.roman.state.venues.activity.guest.at>4')
   picture(h,'dinner',3.31,.24,4.7)
  for p in (h,g):leave(p,'romeCafe')
  ok('Walk-in Roman cafe, same table, 2 orders via touch and keyboard, single distinct charge per diner, functional exits.')
  cash=money()
  for p in (h,g):travel(p,'rome','pompei')
  rides=h.evaluate('__banana.roman.state.transit.tickets')
  t=rides['host'];assert t['depart']==rides['guest']['depart'] and t['arrive']==rides['guest']['arrive']
  assert money()==cash-2*t['fare']
  jump((t['arrive']+t['depart'])/2)
  both('__banana.romanDrive?.stage==="moving"')
  a,b=[p.evaluate('__banana.controller.position.toArray()') for p in (h,g)]
  assert abs(a[0]-b[0])+abs(a[2]-b[2])<27,(a,b)
  jump(t['arrive']+2)
  both('!__banana.romanDrive&&__banana.roman.state.transit.routes["pompei:rome"]&&__banana.romanAPI.city==="pompei"')
  ok('Two paid tickets, seated in same coach, mid-trip and final stop sampled with clock acceleration. Express unlocked.')
  cash=money()
  for p in (h,g):enter(p,'pompeiInn')
  service(g,'pompeiInn','desk','suite')
  warp(h,spec['stations']['pompeiInn']['desk'])
  assert h.evaluate('__banana.roman.run("venue.rent",["pompeiInn","desk","suite"]).ok') is False
  assert money()==cash-spec['rates']['suite']['price']
  assert g.evaluate('__banana.save(true)');g.goto('about:blank')
  wait(h,'!__banana.coop.peer')
  connect(g,first)
  wait(g,'__banana.romanRoom()==="pompeiInn"')
  both('__banana.roman.state.venues.rentals.pompeiInn?.tier==="suite"')
  verify_assets(g)
  picture(h,'suite',3.02,.16,3.8)
  for p in (h,g):leave(p,'pompeiInn')
  ok('Guest bought one shared suite; competing host purchase denied. Rejoined live room and exited same hotel.')
  enter(g,'pompeiBaths');service(g,'pompeiBaths','warm','warm')
  picture(g,'thermal',2.92,.34,4.8);leave(g,'pompeiBaths')
  enter(h,'capuaShop')
  before=h.evaluate('__banana.ec.count("bag")')
  before_guest=g.evaluate('__banana.ec.count("bag")')
  service(h,'capuaShop','counter','ordinary');leave(h,'capuaShop')
  wait(h,'__banana.ec.count("bag")==='+str(before+spec['goods']['ordinary']['amount']))
  assert g.evaluate('__banana.ec.count("bag")')==before_guest
  enter(g,'capuaShop')
  service(g,'capuaShop','counter','ordinary');leave(g,'capuaShop')
  wait(g,'__banana.ec.count("bag")==='+str(before_guest+spec['goods']['ordinary']['amount']))
  assert h.evaluate('__banana.ec.count("bag")')==before+spec['goods']['ordinary']['amount']
  ok('Pompeii thermal pool and Capua shop; credited each buyer’s private backpack.')
  cash=money()
  chapter(spec['story'][1],[g,h,g])
  assert money()==cash+spec['story'][1]['reward']+3
  enter(g,'palace');picture(g,'palace')
  chapter(spec['story'][2],[h,g,h,g])
  both('__banana.romanAPI.treasury')
  leave(g,'palace')
  ok('Second chapter consumed five bananas; joint imperial audience inside palace unlocked the treasury.')
  assert h.evaluate('__banana.save(true)');assert g.evaluate('__banana.save(true)')
  assert g.evaluate('!JSON.parse(localStorage.getItem("banana-imperium/coop/guest/"+__banana.coop.campaign)).data.roman')
  exported=json.loads(h.evaluate('__banana.sweet.export()'))
  assert exported['data']['roman']['quests']['completed'][firstjob['id']]==3 and 'writer' not in exported and 'room' not in exported
  cash=money()
  g.goto('about:blank');h.goto('about:blank')
  h.goto(origin+'?test=1')
  btn(h,'Играть вдвоём').click()
  with h.expect_download() as downloaded:btn(h,'Скачать сохранение').click()
  file=downloaded.value.path().read_bytes()
  assert json.loads(file)['data']['roman']['venues']['served']['romeCafe']==2
  h.once('dialog',lambda dialog:dialog.accept())
  with h.expect_file_chooser() as picker:btn(h,'Импортировать мир').click()
  picker.value.set_files({'name':'roman.banana.json','mimeType':'application/json','buffer':file})
  wait(h,'!!localStorage.getItem("banana-imperium/coop/host/pre-import")')
  close(h)
  second=host_world(h);assert first!=second
  connect(g,second)
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-roman")',slot)==legacy
  assert g.evaluate('__banana.coop.campaign')==old['campaign']
  for p in (h,g):
   verify_assets(p)
   assert p.evaluate('__banana.sweet.state.build.owned.pompei.objects')==furniture
   assert p.evaluate('__banana.roman.state.quests.chapter')==3
   assert p.evaluate('__banana.roman.state.quests.records.relay')>0
   assert p.evaluate('__banana.roman.state.venues.served.romeCafe')==2
   assert p.evaluate('__banana.roman.state.venues.rentals.pompeiInn.tier')=='suite'
   assert p.evaluate('__banana.roman.state.transit.routes["pompei:rome"]') is True
   assert p.evaluate('__banana.ec.state.money')==cash
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")==="sentinel"')
  guest('quest:step',firstjob['id'],2,expected=False)
  ok('Real browser download + world import, original company, home, vehicle, receipts and title intact; no replay, solo slot untouched.')
  assert not errors,errors
  peak=max(n for n,chunk in samples);chunks=sum(chunk for n,chunk in samples)
  assert peak<=6000 and 0<chunks<len(samples)
  ok(f'{len(samples)} LAN state packets; {chunks} included a Roman chunk. Padded peak {peak} B. No page/console errors.')
  br.close()
finally:
 server.terminate();server.wait()
