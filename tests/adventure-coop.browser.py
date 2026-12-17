"""Island Adventures targeted browser integration test. Usage:
 VITE_QA=1 npm run build
 BANANA_CHROME=... python tests/adventure-coop.browser.py [. or build root] [optional 2.4.1 QA build root]
The optional previous build makes a real pre-upgrade owner slot. The harness
copies it to the same storage key on the new local origin. Scripted positions
shorten long transfers, not the command, inventory or reward logic. GPU draws
are suppressed in this test only; use adventure-perf.browser.py for WebGL."""
from playwright.sync_api import sync_playwright
import json,os,sys,subprocess,pathlib,time,urllib.request,re
from contextlib import contextmanager
port=int(os.environ.get('BANANA_QA_PORT','4294'))
origin=f'http://127.0.0.1:{port}/'
slot='banana-imperium/coop/host'
errors=[];packets=[];checks=[]
def wire(req):
 if req.method!='POST' or not req.url.startswith(origin):return
 state=(req.post_data_json or {}).get('payload',{}).get('state')
 if state:
  # Extra jsonb spaces count against the remote 6000-byte payload ceiling.
  packets.append(len(json.dumps(state,ensure_ascii=False).encode('utf-8')))
@contextmanager
def serve(root):
 proc=subprocess.Popen(['node','server/coop.mjs','--port',str(port)],cwd=root,stdout=subprocess.DEVNULL)
 try:
  for _ in range(100):
   try:urllib.request.urlopen(origin,timeout=.25).close();break
   except OSError:time.sleep(.12)
  yield
 finally:
  proc.terminate();proc.wait()
def say(msg):checks.append(msg);print('PASS:',msg,flush=True)
def error(e):print('ERROR:',e,flush=True);errors.append(str(e))
def btn(p,name):return p.get_by_role('button',name=name,exact=True)
def wait(p,where,ms=18000):
 try:p.wait_for_function(where,timeout=ms)
 except Exception:
  print('CONDITION:',where,'TEXT:',p.locator('body').inner_text()[-950:],flush=True)
  print('DEBUG:',p.evaluate('''()=>{const t=window.__banana;return t&&[t.controller.position.toArray(),t.adventure?.state,t.adventure?.ready,t.adventure?.error,t?.coop?.status,t?.coop?.peer?.x,t?.team?.packet?.teamCommand,t?.world?.nearby(t.controller.position.x,t.controller.position.z,8)?.type]}'''),flush=True)
  raise
def page(mobile=False):
 c=br.new_context(viewport={'width':390,'height':783} if mobile else {'width':900,'height':560},has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
 c.add_init_script('''if(location.protocol==='http:')localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false}));
  Object.defineProperty(window,'__banana',{configurable:true,set(value){
   Object.defineProperty(window,'__banana',{value,configurable:true,writable:true});
   const draw=value.renderer.render.bind(value.renderer);
   value.renderer.render=(...args)=>{if(window.__qaRender)draw(...args)};
  }});''')
 p=c.new_page();p.on('request',wire);p.on('pageerror',error);p.on('console',lambda msg:error(msg.text) if msg.type=='error' else None);p.set_default_timeout(21000)
 return p
def warp(p,x,z):p.evaluate('([x,z])=>__banana.warp(x,z)',[x,z])
def run(p,op,*args):return p.evaluate('([op,args])=>__banana.adventure.run(op,args)',[op,args])
def join(p,inv,nick=None):
 p.goto(inv+'&test=1')
 if nick:p.get_by_label('Ник',exact=True).fill(nick)
 btn(p,'Войти по коду').click()
 wait(p,'window.__banana?.sweet?.ready&&__banana?.adventure?.ready',65000)
def host(p,resume=True):
 btn(p,'Продолжить мир' if resume else 'Создать комнату').click()
 inv=p.get_by_label('Приглашение').input_value(timeout=65000);btn(p,'Вернуться в игру').click()
 return inv
def oldSlot(h):
 h.goto(origin+'?test=1')
 btn(h,'Играть вдвоём').click()
 h.get_by_label('Ник',exact=True).fill('Маринус')
 host(h,False)
 h.evaluate('''()=>{
 const t=__banana;t.ec.state.money=3200;t.warp(-441,42.5);
 t.sweet.run('plotBuy',['jungle']);t.sweet.run('kitBuy',['jungle','hut']);
 t.sweet.run('place',['jungle','palm',5,0,0,'#657a55']);
 t.sweet.run('adopt',['capybara','jungle','Лея']);
 t.save(true);
 }''')
 h.goto('about:blank');h.goto(origin+'?test=1')
 raw=h.evaluate('localStorage.getItem("banana-imperium/coop/host")')
 data=json.loads(raw)['data']
 assert data['sweet']['build']['owned']['jungle']['kit']=='hut'
 assert data['sweet']['life']['pets']['capybara']['name']=='Лея'
 assert 'adventure' not in data
 h.goto('about:blank')
 return raw
def runSuite(h,g,raw):
 h.goto(origin+'?test=1');h.evaluate('localStorage.setItem("banana-imperium/normal","sentinel")')
 if raw:h.evaluate('s=>localStorage.setItem("banana-imperium/coop/host",s)',raw)
 btn(h,'Играть вдвоём').click();h.get_by_label('Ник',exact=True).fill('Маринус')
 link=host(h,bool(raw))
 if raw:
  data=json.loads(raw)['data']
  assert h.evaluate('__banana.ec.state.money')==data['economy']['money']
  assert h.evaluate('__banana.sweet.state.build.owned.jungle.objects.some(o=>o.kind==="palm")')
  assert h.evaluate('localStorage.getItem("banana-imperium/coop/host/pre-adventure")')==raw
  say('2.4.1 owner save migrated once with exact backup, funds, furnished hut and pet')
 else:h.evaluate('__banana.ec.state.money=3200')
 join(g,link,'Роза')
 wait(h,'__banana?.coop?.peer?.profile?.name==="Роза"')
 if raw:wait(g,'__banana.sweet.state.life.pets.capybara?.name==="Лея"')
 say('Two isolated profiles connected from invitation, including mobile viewport and host state')
 for p in (h,g):warp(p,-169,0)
 wait(h,'Math.abs(__banana.coop.peer.x+169)<1')
 dollars=h.evaluate('__banana.ec.state.money')
 assert run(g,'garage.acquire','quad')['queued']
 wait(h,'!!__banana.adventure.state.garage.fleet.quad')
 wait(g,'!!__banana.adventure.state.garage.fleet.quad')
 assert h.evaluate('__banana.ec.state.money')==dollars-1400
 assert run(h,'garage.paint','quad',3)['ok']
 wait(g,'__banana.adventure.state.garage.fleet.quad?.paint===3')
 assert run(g,'marker',-100,88)['queued']
 wait(h,'__banana.adventure.state.marker?.x===-100')
 say('Guest garage purchase debited once; paint and shared marker replicated')
 # Buy a new boat via economy, board through the normal controls, sail and land.
 h.keyboard.press('KeyE')
 wait(h,'document.querySelector(".modal")?.hidden===false')
 h.locator('.row').filter(has_text='Каноэ').get_by_role('button',name='350 ден.',exact=True).click()
 wait(h,'__banana.ec.state.vessel==="canoe"')
 wait(g,'__banana.boat.vessel==="canoe"')
 btn(h,'Взойти на борт').click()
 wait(h,'__banana.isAboard()')
 g.keyboard.press('KeyE');btn(g,'Взойти на борт').click()
 wait(g,'__banana.isAboard()')
 wait(h,'__banana.coop.peer?.aboard===true')
 assert h.evaluate('__banana.piloting()') and not g.evaluate('__banana.piloting()')
 # Set course, then drive the actual water physics rather than warping the boat.
 h.evaluate('__banana.boat.yaw=Math.atan2(15,86)')
 h.keyboard.down('KeyW');h.wait_for_timeout(300);h.keyboard.up('KeyW')
 wait(h,'__banana.boat.speed>0')
 h.evaluate('()=>{__banana.testSail(7.85,0,1); __banana.testSail(2,0,0)}')
 wait(g,'__banana.boat.z>72 && __banana.boat.speed<4')
 h.keyboard.press('KeyE')
 wait(h,'!__banana.isAboard()')
 wait(g,'!__banana.isAboard()')
 for p in (h,g):
  wait(p,'__banana.controller.position.z>65 && __banana.controller.position.x< -120')
 say('Real canoe, driver and passenger, physics-assisted voyage from jungle port to lagoon, E for both to land')
 wait(h,'__banana.adventure.state.visited.lagoon===true')
 wait(g,'__banana.adventure.state.visited.lagoon===true')
 for p in (h,g):warp(p,-100,128)
 wait(g,'__banana.controller.state.swimming')
 g.get_by_role('button',name='Нырнуть').wait_for()
 tap=btn(g,'Нырнуть').bounding_box(); assert tap
 cdp=g.context.new_cdp_session(g)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':tap['x']+tap['width']/2,'y':tap['y']+tap['height']/2}]})
 h.keyboard.down('KeyQ')
 wait(g,'__banana.controller.state.diving&&__banana.controller.position.y< -5.15')
 wait(h,'__banana.partner.target?.diving&&__banana.partner.target?.y< -5')
 wait(h,'__banana.controller.position.y< -5.15')
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});h.keyboard.up('KeyQ')
 before=h.evaluate('__banana.ec.state.money')
 h.keyboard.press('KeyE');btn(g,'Взаимодействовать').tap()
 wait(h,'__banana.adventure.state.found.shell===true')
 wait(g,'__banana.adventure.state.found.shell===true')
 h.wait_for_timeout(550);assert h.evaluate('__banana.ec.state.money')==before+11
 assert run(h,'discover','shell')['ok']==False
 assert h.evaluate('__banana.ec.state.money')==before+11
 say('Mobile CDP dive below −5m, keyboard dive, remote underwater pose and simultaneous one-time shell')
 for p in (h,g):p.keyboard.down('Space')
 for p in (h,g):wait(p,'!__banana.controller.state.diving');p.keyboard.up('Space')
 warp(h,-111,-158);warp(g,-97,-158)
 wait(h,'Math.abs(__banana.coop.peer.x+97)<1')
 h.keyboard.press('KeyE')
 wait(g,'!!__banana.adventure.state.live.switches.gate')
 btn(g,'Взаимодействовать').tap()
 wait(h,'!!__banana.adventure.state.puzzles.gate');wait(g,'!!__banana.adventure.state.duets.gate')
 say('Two different players activated two controls at the temple; shared quest and puzzle persisted')
 for p in (h,g):warp(p,-166,2.4)
 wait(h,'Math.abs(__banana.coop.peer.x+166)<1')
 btn(g,'Взаимодействовать').tap()
 assert g.evaluate("document.querySelector('.modal').hidden")
 wait(g,'!!__banana.adventure.state.live.cast.guest')
 wait(g,'__banana.adventure.now()>=__banana.adventure.state.live.cast.guest.bite+.25')
 btn(g,'Подсечь!').tap()
 wait(h,'!!__banana.adventure.state.lastCatch.guest')
 wait(g,'!!__banana.adventure.state.lastCatch.guest')
 assert h.evaluate('Object.values(__banana.adventure.state.fish).reduce((a,c)=>a+c.count,0)')==1
 assert g.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 say('Real-time guest fishing in the world via touch synchronized one catch')
 for p in (h,g):warp(p,-113,98)
 wait(h,'Math.abs(__banana.coop.peer.x+113)<1')
 btn(g,'Взаимодействовать').tap()
 wait(h,'!!__banana.adventure.state.camps.lagoon')
 wait(g,'!!__banana.adventure.state.camps.lagoon')
 h.keyboard.press('KeyE')
 h.get_by_role('button',name=re.compile('^Сварить · ')).click()
 wait(g,'__banana.adventure.state.plates===2')
 assert g.evaluate('Object.values(__banana.adventure.state.fish).every(f=>!f.stock)')
 btn(g,'Взаимодействовать').tap()
 btn(g,'Съесть порцию').tap()
 wait(h,'__banana.adventure.state.plates===1')
 btn(h,'Съесть порцию').click()
 wait(g,'__banana.adventure.state.plates===0')
 assert not run(h,'eatFish')['ok']
 for p in (g,h):p.keyboard.press('Escape')
 say('Guest camp, host cooked the catch; both ate one portion, third serving refused')
 # Timed challenge with real gate order, scripted transfers only between points.
 path=[[3,-173],[8,-165],[19,-165],[29,-173],[24,-182],[16,-181]]
 warp(h,*path[0])
 h.keyboard.press('KeyJ');btn(h,'Журнал исследователя').click()
 btn(h,'Гонки').click();btn(h,'Старт').click()
 wait(h,'!!__banana.adventure.state.live.race.host')
 wait(h,'__banana.adventure.now()>__banana.adventure.state.live.race.host.start+.45')
 for i,coords in enumerate(path[1:],1):
  warp(h,*coords)
  if i==len(path)-1:wait(h,'!!__banana.adventure.state.best.parkour?.host')
  else:wait(h,'__banana.adventure.state.live.race.host.next==='+str(i+1))
  h.wait_for_timeout(390)
 wait(g,'!!__banana.adventure.state.best.parkour?.host')
 say('Ordered timed checkpoints reached and host result mirrored')
 # Return to the canoe, then follow the real hull route back to the port.
 bx,bz=h.evaluate('[__banana.boat.x,__banana.boat.z]')
 for p in (h,g):warp(p,bx+1,bz)
 h.keyboard.press('KeyE');wait(h,'__banana.isAboard()')
 wait(g,'__banana.coop.peer.boat.helm==="host"')
 btn(g,'Взаимодействовать').tap();wait(g,'__banana.isAboard()')
 wait(h,'__banana.coop.peer.aboard')
 h.evaluate('()=>{const t=__banana;t.boat.yaw=Math.atan2(-156-t.boat.x,-t.boat.z); t.testSail(7.85,0,1);t.testSail(1.7,0,0)}')
 wait(g,'Math.abs(__banana.boat.z)<14&&__banana.boat.speed<5.5')
 h.keyboard.press('KeyE')
 for p in (h,g):
  wait(p,'!__banana.isAboard() && __banana.controller.position.x< -160')
  warp(p,-441,42.5)
 say('Reboarded the parked canoe together, simulated return voyage and both disembarked at the original harbor')
 # The guest leaves; the same invite should still work with the host online.
 g.goto('about:blank');wait(h,'!__banana.coop.peer')
 join(g,link)
 wait(h,'!!__banana.coop.peer')
 wait(g,'__banana.adventure.state.cooked===1&&__banana.adventure.state.plates===0')
 assert g.evaluate('!!__banana.adventure.state.camps.lagoon && !!__banana.adventure.state.found.shell && !__banana.adventure.state.live.cast.guest')
 say('Guest left and rejoined the same live invitation, with shared camp and cooked fish preserved')
 h.evaluate('__banana.save(true)')
 h.evaluate('__banana.sweet.open("realty","jungle")')
 with h.expect_download() as dl:btn(h,'Скачать резервную копию мира').click()
 backup=dl.value.path();saved=json.loads(open(backup).read())
 assert saved['data']['adventure']['found']['shell'] and saved['data']['adventure']['puzzles']['gate']
 h.keyboard.press('Escape')
 g.goto(origin+'?test=1');h.goto(origin+'?test=1&resume=1')
 btn(h,'Играть вдвоём').click()
 h.once('dialog',lambda dialog:dialog.accept())
 h.locator('input[type=file]').set_input_files(backup)
 wait(h,'!!localStorage.getItem("banana-imperium/coop/host/pre-import")')
 newer=host(h);assert newer!=link
 join(g,newer);wait(g,'!!__banana.adventure.state.found.shell')
 assert g.evaluate('!!__banana.adventure.state.puzzles.gate && !!__banana.adventure.state.best.parkour.host && !!__banana.adventure.state.lastCatch.guest && __banana.adventure.state.garage.fleet.quad.paint===3')
 if raw:wait(g,'__banana.sweet.state.life.pets.capybara?.name==="Лея"')
 assert h.evaluate('localStorage.getItem("banana-imperium/normal")')=='sentinel'
 assert g.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 say('Downloaded world, rejoined new invitation, '+('2.4.1 house/pet & ' if raw else '')+'2.5 possessions/rewards retained; solo slot unaffected')
 assert not errors,errors
 assert packets and max(packets)<=6000
 print('LAN state packets:',len(packets),'max bytes including JSON spaces:',max(packets))
 if os.environ.get('BANANA_REPORT'):
  report={'runtime':'Chromium '+br.version,'relay':'Node server/coop.mjs on loopback; not a WAN or physical-device test','clients':['desktop 900x560','mobile emulation 390x783, touch'],'method':'VITE_QA=1. Real app clients with world WebGL draws suppressed after startup. QA warp between landmarks and parkour checkpoints; selected canoe heading and advanced sailing physics; live timers, game and inventory commands, UI, network and saves.','source_fixture':'previous release' if raw else 'new slot','checks':checks,'errors':errors,'state_requests':len(packets),'max_state_bytes_incl_spaces':max(packets)}
  pathlib.Path(os.environ['BANANA_REPORT']).write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')

with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME') or ('/tmp/ia-browser/chromium' if pathlib.Path('/tmp/ia-browser/chromium').is_file() else None),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
 h=page();g=page(True);raw=None
 if len(sys.argv)>2:
  with serve(sys.argv[2]):
   raw=oldSlot(h)
   if os.environ.get('BANANA_OLD_FIXTURE'):pathlib.Path(os.environ['BANANA_OLD_FIXTURE']).write_text(raw)
 elif os.environ.get('BANANA_OLD_FIXTURE'):raw=pathlib.Path(os.environ['BANANA_OLD_FIXTURE']).read_text()
 if os.environ.get('BANANA_FIXTURE_ONLY')!='1':
  with serve(sys.argv[1] if len(sys.argv)>1 else '.'):runSuite(h,g,raw)
 br.close()
