"""2.7 browser acceptance, two isolated profiles, local room + 2.6.0 migration.
Run: VITE_QA=1 npm run build
BANANA_CHROME=... python tests/living-coop.browser.py dist /path/to/old-host.json
Generate the legacy fixture with living-legacy.browser.py against v2.6.0.
Test hooks move characters and skip time; interactions use production HUD,
keyboard, guest touch, shared API and the LAN relay, not synthetic rewards.
No physical networks, physical mobile devices or GPU FPS are assessed here.
"""
import json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
dist=Path(sys.argv[1]).resolve(); legacy=Path(sys.argv[2]).read_text()
assert (dist/'index.html').is_file()
old=json.loads(legacy)
slot='banana-imperium/coop/host'
port=os.getenv('LW_BROWSER_PORT','5494')
origin=f'http://127.0.0.1:{port}/'
server=subprocess.Popen(['node','--input-type=module','-e',
 """import {createRelay} from './server/coop.mjs';
 createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')""",str(dist),port],cwd=base)
errors=[]
samples=[]
def inspect_room(request):
 if request.method!='POST' or not request.url.endswith('/api/coop'):return
 packet=request.post_data_json['payload'].get('state')
 if not packet:return
 # Never record room tokens or full frames. Count PostgreSQL's extra spaces
 # around separators too, even though the LAN relay does not need them.
 raw=json.dumps(packet,ensure_ascii=False,separators=(',',':'))
 samples.append((len(raw.encode())+raw.count(',')+raw.count(':'),'lv' in packet))
def ok(msg):print('PASS',msg,flush=True)
def btn(p,name):return p.get_by_role('button',name=name,exact=True)
def wait(p,expr,seconds=25):
 try:p.wait_for_function(expr,timeout=seconds*1000)
 except Exception:
  print('CONDITION',expr,flush=True)
  print('STATE',p.evaluate('''()=>window.__banana&&[__banana.controller.position.toArray(),__banana.ec.state.money,
    __banana.living.error,__banana.living.ready,__banana.living.state,__banana.livingAPI.nearAnimal,__banana.livingAPI.climate.id,
    __banana.team?.packet.teamCommand,__banana.team?.packet.teamReply,document.querySelector('.prompt')?.textContent,
    document.querySelector('.toast')?.textContent,document.querySelector('.modal:not([hidden]) h2')?.textContent]'''),flush=True)
  print(errors,flush=True)
  raise
def host_world(h):
 btn(h,'Играть вдвоём').click()
 btn(h,'Продолжить мир').click()
 link=h.get_by_label('Приглашение').input_value(timeout=90000)
 btn(h,'Вернуться в игру').click(timeout=90000)
 wait(h,'window.__banana?.living?.ready && __banana.town && __banana.fauna',65)
 return link
def connect(g,link):
 g.goto(link+'&test=1')
 btn(g,'Войти по коду').tap(timeout=90000)
 wait(g,'window.__banana?.tycoon?.ready && __banana.sweet?.ready && __banana.adventure?.ready && __banana.living?.ready && __banana.town && __banana.fauna',90)
def warp(p,x,z):
 p.evaluate('([x,z])=>__banana.warp(x,z)',[x,z])
 if p==g:wait(h,f'Math.hypot(__banana.coop.peer?.x-({x}),__banana.coop.peer?.z-({z}))<1.6')
def guest(op,*args,expected=True):
 result=g.evaluate('''([op,a])=>{
  const r=__banana.living.run(op,a)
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
def observed(p):
 return p.evaluate('''()=>{const t=__banana, l=t.livingAPI;return [l.state.seed,l.climate.id,l.climate.season,l.events.map(e=>e.id),l.time];}''')
def same_clock():
 a=observed(h);b=observed(g)
 assert a[:-1]==b[:-1] and abs(a[-1]-b[-1])<2.1,(a,b)
 return a
def open_book(p):
 if p==g:btn(g,'События мира').tap()
 else:p.keyboard.press('KeyG')
 wait(p,'!!document.querySelector(".modal:not([hidden]) .lw-timeline")')
 if p==g:btn(g,'Журнал натуралиста').tap()
 else:btn(p,'Журнал натуралиста').click()
 wait(p,'!!document.querySelector(".modal:not([hidden]) [data-species]")')
 assert p.evaluate('''[...document.querySelectorAll(".modal:not([hidden]) .sheet-body")].every(e=>e.scrollWidth<=e.clientWidth+2)''')
def close(p):
 p.keyboard.press('Escape')
 wait(p,'!!document.querySelector(".modal[hidden]")')
def verify_assets(p):
 a=p.evaluate('''()=>{const t=__banana,org=t.tycoon.state.orgs.shared;return [
 t.adventure.state.garage.fleet.quad.paint, t.sweet.state.life.pets.capybara?.name, t.sweet.state.life.purse.host,
 t.sweet.state.build.owned.jungle.objects.some(o=>o.kind==="chair"),
 t.ec.state.ships.includes("canoe"),t.ec.state.ships.includes("trade"),
 org.name,Object.keys(org.sites).length,org.staff.length,org.routes[0]?.vehicle];}''')
 assert a==[3,'Лея',155,True,True,True,'Зелёный берег',3,1,'trade'],a
def weather_time(seed):
 query="""import {weatherAt} from './src/living-weather.js';
 const seed=+process.argv[1];
 for(let t=65*40+23;t<65*560;t+=65){
  const w=weatherAt(t,seed,'sea');if(w.id==='storm'){console.log(t);break}
 }"""
 return int(subprocess.check_output(['node','--input-type=module','-e',query,str(seed)],cwd=base))
def jump(t):
 h.evaluate('t=>__banana.flags.dayOffset=t-__banana.ec.state.time',t)
 for p in (h,g):wait(p,'__banana.living.state.time>='+str(t))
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
   # CI may throttle draw calls to keep two software-rendered tabs responsive.
   # The simulation, input, networking, validation and storage are not mocked.
   throttle=int(os.getenv('LW_RENDER_INTERVAL','0'))
   if throttle:
    p.add_init_script('''Object.defineProperty(window,'__banana',{configurable:true,set(v){
     Object.defineProperty(window,'__banana',{configurable:true,value:v});const render=v.renderer.render.bind(v.renderer);
     let last=-Infinity;v.renderer.render=(...args)=>{if(performance.now()-last>'''+str(throttle)+'''){
     try{return render(...args)}finally{last=performance.now()}}}}});''')
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('request',inspect_room)
   p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   return p
  h,g=client(),client(True)
  h.goto(origin+'?test=1')
  h.evaluate('([k,d])=>{localStorage.setItem(k,d);localStorage.setItem("banana-imperium/normal","sentinel")}',[slot,legacy])
  first=host_world(h)
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-living")',slot)==legacy
  assert h.evaluate('__banana.ec.state.money')==old['data']['economy']['money']
  connect(g,first)
  for p in (h,g):verify_assets(p)
  ok('2.6.0 migrated + pinned, household, pet, quad, boats, three businesses, staff and assigned route on both profiles.')
  warp(h,-425,30);warp(g,-429,34)
  initial=same_clock()
  ev=h.evaluate('__banana.livingAPI.events.find(e=>e.kind==="bananaFest")')
  assert ev and ev['id'] in initial[3]
  cash=h.evaluate('__banana.ec.state.money')
  guest('event.claim',ev['id'],expected=False)
  for i,q in enumerate(ev['stations']):
   p=g if i%2 else h
   warp(p,q['x'],q['z'])
   press(p,q['label'].split(' • ')[0])
   for c in (h,g):wait(c,'__banana.living.state.events["'+ev['id']+'"]?.step==='+str(i+1))
  assert h.evaluate('__banana.ec.state.money')==cash+ev['reward']+3
  failed=guest('event.claim',ev['id'],expected=False)
  h.evaluate('cmd=>__banana.team.receive({...__banana.coop.peer,teamCommand:cmd})',failed)
  assert h.evaluate('__banana.ec.state.money')==cash+ev['reward']+3
  assert g.evaluate('__banana.living.state.rewards.town_bananaFest')==1
  assert g.evaluate('__banana.living.state.reputation.jungle')==3
  ok('Guest touch + host E completed 4 physical stations. One reward plus duo bonus, premature/repeated claim rejected.')
  warp(g,-416.5,29.8)
  wait(g,'__banana.livingAPI.nearAnimal?.id==="village"')
  open_book(g)
  btn(g,'Угостить своим бананом').tap()
  for p in (h,g):wait(p,'__banana.living.state.wildlife.village?.fed===1 && __banana.living.state.discoveries.macaque?.by==="guest"')
  wait(g,'__banana.ec.state.containers.bag.ordinary===11')
  close(g)
  guest('wild.feed','village',expected=False)
  assert h.evaluate('__banana.ec.state.containers.bag.ordinary')==11
  guest('nature.observe','thermal',expected=False)
  ok('Touch-accessed naturalist menu: one banana consumed for wildlife, cooldown and remote spring rejected.')
  assert g.evaluate('__banana.sweet.run("play",["capybara"]).queued')
  for p in (h,g):wait(p,'__banana.sweet.state.life.pets.capybara.bond>0')
  ok('Played with pre-upgrade capybara; affection synchronized.')
  assert g.evaluate('__banana.save(true)')
  g.goto('about:blank')
  wait(h,'!__banana.coop.peer')
  assert h.evaluate('__banana.living.state.rewards.town_bananaFest')==1
  connect(g,first)
  verify_assets(g)
  assert g.evaluate('__banana.living.state.wildlife.village.fed')==1
  assert g.evaluate('__banana.living.state.rewards.town_bananaFest')==1
  ok('Guest-alone disconnect + rejoin on the same live invitation restored both guest and host state.')
  jump(500)
  same_clock()
  open_book(g)
  btn(g,'Записать: Звёздное небо').tap()
  for p in (h,g):wait(p,'__banana.living.state.discoveries.nature_stars?.by==="guest"')
  close(g)
  h.evaluate('__banana.wake()')
  wait(g,'__banana.livingAPI.climate.day===1')
  same_clock()
  ok('Night observations, host wake to morning, guests received the same visual clock, climate and daily schedule.')
  assert h.evaluate('__banana.save(true)')
  assert g.evaluate('__banana.save(true)')
  assert g.evaluate('!JSON.parse(localStorage.getItem("banana-imperium/coop/guest/"+__banana.coop.campaign)).data.living')
  exported=json.loads(h.evaluate('__banana.sweet.export()'))
  assert exported['data']['living']['rewards']['town_bananaFest']==1 and exported['data']['living']['wildlife']['village']['fed']==1
  assert 'writer' not in exported and 'room' not in exported
  g.goto('about:blank');h.goto('about:blank')
  h.goto(origin+'?test=1')
  btn(h,'Играть вдвоём').click()
  with h.expect_download() as downloaded:btn(h,'Скачать сохранение').click()
  file=downloaded.value.path().read_bytes()
  assert json.loads(file)['data']['living']['rewards']['town_bananaFest']==1
  h.once('dialog',lambda dialog:dialog.accept())
  with h.expect_file_chooser() as picker:btn(h,'Импортировать мир').click()
  picker.value.set_files({'name':'living.banana.json','mimeType':'application/json','buffer':file})
  wait(h,'!!localStorage.getItem("banana-imperium/coop/host/pre-import")')
  close(h)
  second=host_world(h);assert first!=second
  connect(g,second)
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-living")',slot)==legacy
  assert g.evaluate('__banana.coop.campaign')==old['campaign']
  for p in (h,g):
   verify_assets(p)
   assert p.evaluate('__banana.living.state.discoveries.nature_stars.by')=='guest'
   assert p.evaluate('__banana.living.state.wildlife.village.fed')==1
   assert p.evaluate('__banana.living.state.rewards.town_bananaFest')==1
   assert p.evaluate('__banana.sweet.state.life.pets.capybara.bond')>0
   assert p.evaluate('__banana.ec.state.money')==cash+ev['reward']+3
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")==="sentinel"')
  assert h.evaluate('__banana.living.state.seed')==initial[0]
  guest('event.claim',ev['id'],expected=False)
  ok('Actual lobby download + import, rejoined same campaign on new invitation. Journal intact, no replay, solo slot untouched.')
  for p in (h,g):
   warp(p,-169,0);p.evaluate('__banana.board()');wait(p,'__banana.isAboard()')
  storm_at=weather_time(initial[0])
  jump(storm_at)
  h.evaluate('__banana.testSail(5,0,1)')
  wait(h,'__banana.boat.x>-143 && __banana.boat.climate?.storm>.5')
  wait(g,'__banana.boat.x>-144 && __banana.boat.climate?.storm>.5')
  final=same_clock()
  assert final[1]=='storm',final
  assert h.evaluate('__banana.ec.state.ships.includes("canoe")')
  assert not errors,errors
  ok('Both aboard in storm, matching region/season/clock after time jump and steering. No page/console errors.')
  peak=max(n for n,chunk in samples);chunks=sum(chunk for n,chunk in samples)
  assert peak<=6000 and 0<chunks<len(samples)
  ok(f'{len(samples)} LAN state packets; {chunks} included a living chunk. Padded peak {peak} B.')
  br.close()
finally:
 server.terminate();server.wait()
