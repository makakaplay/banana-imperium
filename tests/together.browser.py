"""VITE_QA=1 npm run build; BANANA_CHROME=... python tests/together.browser.py."""
from pathlib import Path
import math, os, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
port=int(os.environ.get('BANANA_QA_PORT','4247'))
url=f'http://127.0.0.1:{port}/'
proc=subprocess.Popen(['node','--input-type=module','-e',"""import {createRelay} from './server/coop.mjs';
 createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')""",str(Path(os.getenv('BANANA_DIST','dist')).resolve()),str(port)],stdout=subprocess.DEVNULL)
screens=Path(os.environ.get('BANANA_SCREENSHOTS','/tmp/bi22-screens'));screens.mkdir(parents=True,exist_ok=True)
try:
 for _ in range(90):
  try:
   urllib.request.urlopen(url,timeout=.25).close();break
  except OSError:time.sleep(.12)
 errors=[]
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/bi-outfits-browser/chromium'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
  def page(link):
   c=br.new_context(viewport={'width':650,'height':454})
   c.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.55,adaptive:false}));')
   # Slow software GPU: preserve the real loop, physics, input, and network;
   # request actual world renders only for captures. The fitting has its own canvas.
   c.add_init_script("""Object.defineProperty(window,'__banana',{configurable:true,set(value){
     Object.defineProperty(window,'__banana',{value,configurable:true,writable:true});
     const original=value.renderer.render.bind(value.renderer);
     value.renderer.render=(...args)=>{if(window.__qaRender)original(...args)};
   }});""")
   if os.getenv('DUO_AUDIO'):
    # Observe the real engine's Web Audio scheduling calls without replacing
    # either its mixer or clock. This checks timing, not hardware audio output.
    c.add_init_script("""window.duoNotes=[];
     const create=AudioContext.prototype.createOscillator;
     AudioContext.prototype.createOscillator=function(){
      const o=create.call(this),set=o.frequency.setValueAtTime.bind(o.frequency),start=o.start.bind(o);let hz=0;
      o.frequency.setValueAtTime=(value,at)=>{hz=value;return set(value,at)};
      o.start=at=>{
       const duo=window.__banana?.duo;
       if(duo?.action)window.duoNotes.push({
         track:duo.action,hz,phase:duo.elapsed+(at-this.currentTime)*1000,
         time:performance.timeOrigin+performance.now()+(at-this.currentTime)*1000,state:this.state
       });
       return start(at);
      };
      return o;
     };""")
   p=c.new_page();p.on('pageerror',lambda e: (errors.append(str(e)),print('PAGE ERROR:', e,flush=True)))
   p.on('console',lambda m: print('CONSOLE ERROR:',m.text,flush=True) if m.type=='error' else None)
   p.goto(link,timeout=60000)
   return c,p
  hc,h=page(url+'?test=1')
  h.get_by_role('button',name='Гардероб',exact=True).click()
  h.get_by_label('Ник',exact=True).fill('Маринус')
  h.get_by_label('Синяя',exact=True).check()
  h.get_by_label('Головной убор',exact=True).select_option('captain')
  h.wait_for_function("document.querySelector('.bi-fitting')?.classList.contains('is-ready')",timeout=30000)
  h.screenshot(path=str(screens/'wardrobe-blue.jpg'))
  h.get_by_role('button',name='Готово').click()
  h.get_by_role('button',name='Играть вдвоём').click()
  h.get_by_role('button',name='Создать комнату',exact=True).click()
  invite=h.get_by_label('Приглашение').input_value(timeout=90000)
  print('Host world launched and invitation visible',flush=True)
  gc,g=page(invite+'&test=1')
  g.get_by_label('Ник',exact=True).fill('Розочка')
  g.get_by_label('Розовая',exact=True).check()
  g.get_by_label('Одежда и аксессуары',exact=True).select_option('scarf')
  g.get_by_role('button',name='Войти по коду',exact=True).click()
  print('Guest starting',flush=True)
  h.get_by_role('button',name='Вернуться в игру').click(timeout=60000)
  h.wait_for_function("__banana?.partner?.target?.profile?.color==='pink'",timeout=60000)
  g.wait_for_function("__banana?.partner?.target?.profile?.color==='blue'",timeout=60000)
  print('PASS: 3D fitting, profiles and two colors synced',flush=True)
  def frame(p, filename):
   p.evaluate('()=>{window.__qaRender=true;__banana.renderer.render(__banana.scene,__banana.camera);window.__qaRender=false;}')
   p.screenshot(path=str(screens/filename))
  def warp(p,x,z):p.evaluate('([x,z])=>__banana.warp(x,z)',[x,z])
  def warp_both(x,z):warp(h,x,z);warp(g,x+.5,z+.8)
  warp_both(-420,32)
  h.get_by_role('button',name='Карта',exact=True).click()
  b=h.get_by_role('button',name='Найти напарника');b.click()
  dot=h.locator('.map-companion-point')
  assert dot.get_attribute('visibility')=='visible'
  assert dot.text_content()=='Розочка'
  before=dot.get_attribute('transform')
  warp(g,-423,34)
  h.wait_for_function('(prev)=>document.querySelector(".map-companion-point")?.getAttribute("transform")!==prev',arg=before)
  h.screenshot(path=str(screens/'companion-map.jpg'))
  h.keyboard.press('Escape')
  print('PASS: map marker locates, follows and names the guest',flush=True)
  warp_both(-424,33)
  h.wait_for_function('__banana.duo.possible("hug")')
  h.keyboard.press('KeyH')
  h.locator('[data-tf-action=hug]').click()
  g.locator('.together-notice:not([hidden])').get_by_role('button',name='Принять',exact=True).click()
  g.wait_for_function('__banana.duo.action==="hug"',timeout=10000)
  h.wait_for_function('!__banana.duo.busy',timeout=12000)
  g.wait_for_function('!__banana.duo.busy && __banana.duo.possible("kiss")',timeout=12000)
  g.keyboard.press('KeyH')
  g.locator('[data-tf-action=kiss]').click()
  h.locator('.together-notice:not([hidden])').get_by_role('button',name='Принять',exact=True).click()
  h.wait_for_function('__banana.duo.action==="kiss"',timeout=10000)
  h.wait_for_function('!__banana.duo.busy',timeout=12000)
  g.wait_for_function('!__banana.duo.busy',timeout=12000)
  print('PASS: hug and kiss cross the relay only after explicit acceptance',flush=True)
  if os.getenv('DUO_AUDIO'):
   h.wait_for_function('__banana.duo.possible("waltz")')
   h.keyboard.press('KeyH')
   h.locator('[data-tf-action=waltz]').click()
   g.locator('.together-notice:not([hidden])').get_by_role('button',name='Принять',exact=True).click()
   for p in (h,g):p.wait_for_function('__banana.duo.action==="waltz"&&__banana.duo.elapsed>2300')
   def tones(page):
    return [n for n in page.evaluate('window.duoNotes') if n['track']=='waltz' and n['state']=='running']
   hnotes,gnotes=tones(h),tones(g)
   print('Web Audio waltz sample',hnotes[:5],gnotes[:5],flush=True)
   assert min(len(hnotes),len(gnotes))>=8
   # Only compare the same synthesized notes at matching beat offsets.
   deltas=[abs(a['time']-b['time']) for a in hnotes for b in gnotes
     if abs(a['hz']-b['hz'])<.01 and abs(a['phase']-b['phase'])<32]
   assert len(deltas)>=6 and max(deltas)<220,deltas
   print('PASS: Web Audio',len(deltas),'matched onsets, max host/guest skew',round(max(deltas),1),'ms',flush=True)
   assert g.evaluate('__banana.duo.cancel()')
   for p in (h,g):p.wait_for_function('!__banana.duo.busy')
  spots=[('bike',-418.35,33.52),('moto',-415,29.03),('buggy',-412,34.5)]
  warp(h,-418.35,33.52)
  assert h.evaluate('''()=>{const t=__banana;t.ec.state.money=2850;return ['bike','moto','buggy'].every(id=>t.adventure.run('garage.acquire',[id]).ok)&&t.ec.state.money===0}''')
  g.wait_for_function('__banana.adventure.state.garage.fleet.buggy?.paid===1800')
  for i,(kind,x,z) in enumerate(spots):
   d,p=(h,g) if i!=1 else (g,h)
   warp(d,x,z);warp(p,x-.62,z-.30)
   assert d.evaluate('__banana.ride()')
   p.wait_for_function('(kind)=>__banana.partner.target?.ride===kind',arg=kind,timeout=15000)
   assert p.evaluate('__banana.ride()')
   d.wait_for_function('__banana.partner.target?.seat?.role==="passenger"',timeout=15000)
   assert p.evaluate('__banana.controller.mode')=='passenger'
   old=d.evaluate('__banana.controller.position.toArray()')
   d.keyboard.down('KeyW');d.wait_for_timeout(450);d.keyboard.up('KeyW')
   d.wait_for_function('(p)=>Math.hypot(__banana.controller.position.x-p[0],__banana.controller.position.z-p[2])>.25',arg=old,timeout=10000)
   p.wait_for_function('(p)=>Math.hypot(__banana.controller.position.x-p[0],__banana.controller.position.z-p[2])>.25',arg=old,timeout=10000)
   if i==0:frame(d,'bike-two.jpg')
   d.wait_for_timeout(650)
   assert p.evaluate('__banana.ride()')
   p.wait_for_function('__banana.controller.mode==="foot"',timeout=12000)
   assert d.evaluate('__banana.ride()')
   d.wait_for_timeout(700)
  print('PASS: both can drive; bicycle, motorcycle, and pickup all carry passenger',flush=True)
  home='jungle-lodge'
  for p in (h,g):
   door=p.evaluate('(id)=>__banana.world.interactions.find(n=>n.type==="homeDoor"&&n.data.homeId===id)',home)
   warp(p,door['x'],door['z']+.65)
   assert p.evaluate('__banana.homes.inside(__banana.controller.position)==null')
   p.keyboard.press('KeyE')
   p.wait_for_function('id=>__banana.homes.inside(__banana.controller.position)?.id===id',arg=home,timeout=15000)
   stand=p.evaluate('(id)=>__banana.homes.stand(id,0)',home)
   warp(p,stand['x'],stand['z'])
  h.wait_for_function('__banana.duo.possible("sleep")',timeout=20000)
  h.keyboard.press('KeyE')
  h.wait_for_function('__banana.duo.pending==="sleep"')
  h.wait_for_timeout(1000)
  assert not h.evaluate('__banana.duo.busy')
  g.keyboard.press('KeyE')
  h.wait_for_function('__banana.duo.action==="sleep"',timeout=15000)
  g.wait_for_function('__banana.duo.action==="sleep"',timeout=15000)
  h.wait_for_function('__banana.duo.elapsed>1000',timeout=7000)
  frame(h,'double-bed.jpg')
  h.wait_for_function('(__banana.flags.dayOffset??0)>0',timeout=15000)
  g.wait_for_function('Math.abs(__banana.coop.peer.clock.seconds/780%1-.958)<.025',timeout=15000)
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")===null')
  print('PASS: enter home with E; only two bed presses trigger shared dawn; solo save untouched',flush=True)
  gc.close();hc.close();br.close()
 assert not errors, errors
finally:
 proc.terminate();proc.wait()
