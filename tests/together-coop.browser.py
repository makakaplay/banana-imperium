"""2.9 co-op acceptance: isolated desktop host + Chromium emulated touch guest.
Build with VITE_QA=1. Use tests/together-legacy.browser.py against v2.8.x first:
BANANA_CHROME=... python tests/together-coop.browser.py dist /tmp/tf-old-2.8.1.json
Real invitation / loopback relay / storage / game reducers. QA hooks position
avatars, inspect state, press actions and optionally throttle software GPU draws.
This is not a physical mobile device, public-network or FPS benchmark.
"""
import base64, json, os, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
dist=Path(sys.argv[1]).resolve(); legacy=Path(sys.argv[2]).read_text()
assert (dist/'index.html').is_file()
old=json.loads(legacy)
assert old['data']['roman']['clothes']['host']['wear']=='civicTunic' and 'together' not in old['data']
slot='banana-imperium/coop/host'
port=os.getenv('TF_BROWSER_PORT','5846')
origin=f'http://127.0.0.1:{port}/'
shots=os.getenv('TF_SHOTS')
quick=os.getenv('TF_QUICK')=='1'
host_count=sum(old['data']['economy']['containers']['bag'].values())
guest_count=sum(old['data']['economy'].get('guestBag',{}).values())
orig_cash=old['data']['economy']['money']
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
 samples.append((len(raw.encode())+raw.count(',')+raw.count(':'),'tf' in packet))
def picture(p,name,yaw=2.35,pitch=.21,distance=4):
 if not shots:return
 Path(shots).mkdir(exist_ok=True,parents=True)
 image=p.evaluate('''params=>{
  const t=__banana;t.controller.snapCamera(...params);
  (t.qaDraw||t.renderer.render.bind(t.renderer))(t.scene,t.camera);
  return t.renderer.domElement.toDataURL('image/png').split(',')[1];
 }''',[yaw,pitch,distance])
 (Path(shots)/(name+'.png')).write_bytes(base64.b64decode(image))
def ok(msg):print('PASS',msg,flush=True)
def btn(p,name):return p.get_by_role('button',name=name,exact=True)
def status(p):
 return p.evaluate('''()=>{const t=window.__banana;if(!t)return [document.body.innerText.slice(-300)];
  return [t.controller.position.toArray(),t.coop?.peer&&[t.coop.peer.x,t.coop.peer.y,t.coop.peer.z],
    t.together?.ready,t.together?.error,t.together?.state.bond,t.together?.state.home.game,
    t.duo?.pending,t.duo?.incoming,t.duo?.action,t.team?.packet.teamCommand,t.team?.packet.teamReply,
    document.querySelector('.prompt')?.textContent,document.querySelector('.toast')?.textContent,
    document.querySelector('.modal:not([hidden]) h2')?.textContent]}''')
def wait(p,expr,seconds=15):
 try:p.wait_for_function(expr,polling=40,timeout=seconds*1000)
 except Exception:
  print('CONDITION',expr,flush=True)
  print('STATE',status(p),flush=True)
  print(errors[:4],flush=True)
  raise
def both(expr,seconds=15):
 for p in (h,g):wait(p,expr,seconds)
def host_world(h):
 btn(h,'Играть вдвоём').click()
 btn(h,'Продолжить мир').click()
 link=h.get_by_label('Приглашение').input_value(timeout=90000)
 btn(h,'Вернуться в игру').click(timeout=90000)
 wait(h,'window.__banana?.roman?.ready && __banana.tycoon.ready && __banana.living.ready && __banana.together.ready',65)
 return link
def connect(g,link):
 g.goto(link+'&test=1')
 g.get_by_label('Розовая',exact=True).check()
 btn(g,'Войти по коду').tap(timeout=90000)
 wait(g,'window.__banana?.tycoon?.ready && __banana.sweet?.ready && __banana.adventure?.ready && __banana.living?.ready && __banana.roman?.ready && __banana.together?.ready',90)
def warp(p,x,z):
 pos=p.evaluate('''([x,z])=>{const t=__banana;t.warp(x,z);return t.controller.position.toArray()}''',[x,z])
 assert (x-pos[0])**2+(z-pos[2])**2<=4,(x,z,pos,errors)
 wait(p,'!__banana.controller.state.airborne')
def walk_pair(x,z,dx=1.25):
 warp(h,x,z);warp(g,x+dx,z)
 wait(g,f'Math.hypot(__banana.coop.peer?.x-({x}),__banana.coop.peer?.z-({z}))<.7')
 wait(h,f'Math.hypot(__banana.coop.peer?.x-({x+dx}),__banana.coop.peer?.z-({z}))<.7')
 both('__banana.duo.possible("hug")')
def guest(op,*args,expected=True):
 wait(g,'!__banana.team.packet.teamCommand')
 result=g.evaluate('''([op,a])=>{
  const r=__banana.together.run(op,a)
  return [r,__banana.team.packet.teamCommand];
 }''',[op,args])
 assert result[0].get('queued') and result[1],(op,args,result)
 wait(g,'!__banana.team.packet.teamCommand')
 reply=h.evaluate('__banana.team.packet.teamReply')
 assert reply and reply['id']==result[1]['id'] and reply['result']['ok']==expected,(op,args,reply,status(h))
 return result[1]
def host(op,*args,expected=True):
 r=h.evaluate('([op,a])=>__banana.together.run(op,a)',[op,args])
 assert r.get('ok')==expected,(op,args,r,status(h))
 return r
def click(p,locator):
 if p==g:locator.tap()
 else:locator.click()
def close(p):
 p.keyboard.press('Escape')
 wait(p,'!!document.querySelector(".modal[hidden]")')
def verify_assets(p,host_purse=155,guest_purse=0):
 a=p.evaluate('''()=>{const t=__banana,org=t.tycoon.state.orgs.shared;return [
 t.adventure.state.garage.fleet.quad.paint, t.sweet.state.life.pets.capybara?.name, t.sweet.state.life.purse.host,t.sweet.state.life.purse.guest,
 t.sweet.state.build.owned.jungle.objects.some(o=>o.kind==="chair"),
 t.ec.state.ships.includes("canoe"),t.ec.state.ships.includes("trade"),
 org.name,Object.keys(org.sites).length,org.staff.length,org.routes[0]?.vehicle,
 t.living.state.discoveries.macaque.by,t.living.state.wildlife.village.fed,t.sweet.state.life.pets.capybara?.bond>0,
 t.roman.state.clothes.host.wear,t.ec.count('bag'),t.ec.state.money,t.together.state.world];}''')
 assert a==[3,'Лея',host_purse,guest_purse,True,True,True,'Зелёный берег',3,1,'trade','host',1,True,'civicTunic',guest_count if p==g else host_count,orig_cash,old['campaign']],a
def accepted(kind,choice='yes'):
 both(f'__banana.together.state.bond.request?.kind==="{kind}"')
 req=h.evaluate('__banana.together.state.bond.request.id')
 guest('bond.reply',req,choice)
 if choice!='later':both(f'__banana.together.state.bond.request?.id!=={req}')
 return req
def scene(kind,actor=None):
 actor=actor or h
 other=g if actor==h else h
 assert actor.evaluate('k=>__banana.duo.request(k)',kind),[kind,status(actor)]
 wait(other,'__banana.duo.incoming?.kind==='+json.dumps(kind))
 assert other.evaluate('__banana.duo.respond(true)')
 both('__banana.duo.action==='+json.dumps(kind))
 both('__banana.duo.elapsed>500')
 a,b=[p.evaluate('__banana.duo.anchor') for p in (h,g)]
 assert a==b,(a,b,kind)
def cancel_scene(p):
 assert p.evaluate('__banana.duo.cancel()')
 both('!__banana.duo.busy&&!__banana.duo.pending&&!__banana.duo.incoming')
def idle():
 both('!__banana.duo.busy&&!__banana.duo.pending&&!__banana.duo.incoming&&(!__banana.together.state.bond.cue||__banana.togetherAPI.time>=__banana.together.state.bond.cue.at+__banana.together.state.bond.cue.secs)',32)
def game():
 both('__banana.together.state.home.game?.phase==="invite"')
 gid=h.evaluate('__banana.together.state.home.game.id')
 guest('game.join',gid)
 both('__banana.together.state.home.game?.phase==="play"')
 return gid
try:
 for i in range(90):
  try:urllib.request.urlopen(origin,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
  def client(mobile=False):
   p=br.new_context(viewport={'width':390,'height':783} if mobile else {'width':800,'height':550},has_touch=mobile,is_mobile=mobile).new_page()
   p.set_default_timeout(15000)
   p.add_init_script('''if(location.protocol==='http:')localStorage.setItem("banana-imperium/settings",JSON.stringify({
    quality:'low',resolution:.55,adaptive:false,shadows:false,post:'off',aa:'off'}));''')
   # Optional CI GPU draw throttle only. World simulation, save, input and
   # networking are unchanged. Neither this run nor the throttle measures FPS.
   throttle=int(os.getenv('TF_RENDER_INTERVAL','0'))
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
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-together")',slot)==legacy
  connect(g,first)
  for p in (h,g):verify_assets(p)
  ids=h.evaluate('__banana.together.state.participants')
  assert g.evaluate('__banana.together.state.participants')==ids
  ok(f'Prior save pinned; host bag {host_count}, guest bag {guest_count}, home, pet, Roman clothes, boats, company, staff, freight, wallet and discoveries intact.')
  walk_pair(-416.5,29.8)
  if not quick and not os.getenv('TF_WEDDING_FIRST'):
   h.keyboard.press('KeyH')
   h.locator('[data-tf-action="hug"]').click()
   wait(g,'__banana.duo.incoming?.kind==="hug"')
   click(g,g.locator('.together-notice').get_by_role('button',name='Отклонить',exact=True))
   both('!__banana.duo.busy&&!__banana.duo.pending&&!__banana.duo.incoming')
   click(g,g.locator('.bi-duo-button'))
   click(g,g.locator('[data-tf-action="hug"]'))
   wait(h,'__banana.duo.incoming?.kind==="hug"')
   click(h,h.locator('.together-notice').get_by_role('button',name='Принять',exact=True))
   both('__banana.duo.action==="hug"&&__banana.duo.elapsed>550')
   picture(h,'hug')
   both('!__banana.duo.busy')
   scene('kiss');cancel_scene(g)
   # A market stall can block forward input after the optional camera shot.
   # Pick an unobstructed direction; keep the game collision rules intact.
   scene('hands')
   x0=g.evaluate('__banana.controller.position.toArray()')
   start=h.evaluate('__banana.controller.position.toArray()')
   for direction in ['KeyW','KeyS','KeyA','KeyD']:
    h.keyboard.down(direction);h.wait_for_timeout(490);h.keyboard.up(direction)
    pos=h.evaluate('__banana.controller.position.toArray()')
    if (pos[0]-start[0])**2+(pos[2]-start[2])**2>.65:break
   both('__banana.duo.action==="hands"')
   wait(g,f'Math.hypot(__banana.controller.position.x-({x0[0]}),__banana.controller.position.z-({x0[2]}))>.5')
   cancel_scene(g)
   walk_pair(-416.5,29.8)
   scene('carry',g);cancel_scene(h)
   scene('waltz')
   phase=[p.evaluate('__banana.duo.elapsed') for p in (h,g)]
   assert abs(phase[0]-phase[1])<500,phase
   picture(h,'waltz')
   cancel_scene(g)
   ok('Touch + H, decline → accept, hug, kiss, walking hand in hand, carry + dance cancellation. Sampled waltz elapsed (ms): '+str(phase))
   walk_pair(-439.7,40.5)
   scene('sit');cancel_scene(g)
   walk_pair(-443.5,38.2)
   both('__banana.duo.possible("sleep")')
   initial=h.evaluate('__banana.flags.dayOffset||0')
   for p in (h,g):assert p.evaluate('__banana.duo.request("sleep")')
   both('__banana.duo.action==="sleep"')
   wait(h,'__banana.flags.dayOffset>'+str(initial))
   idle()
   ok('Shared seating and consensual joint sleep in the furnished legacy hut, clock advanced.')
  walk_pair(-412,34)
  click(g,g.locator('.bi-duo-button'))
  click(g,g.locator('[data-tf-tab="chat"]'))
  g.get_by_label('Сообщение напарнику').fill('До встречи у маяка')
  btn(g,'Отправить').tap()
  both('__banana.together.state.chat.some(m=>m.text==="До встречи у маяка"&&m.role==="guest")')
  assert g.evaluate('''[...document.querySelectorAll(".modal:not([hidden]) .sheet-body")].every(e=>e.scrollWidth<=e.clientWidth+2)''')
  close(g)
  host('chat.mark',-420,28,'Цветочная лавка')
  both('__banana.together.state.marker?.x===-420')
  guest('calendar.add','Наш праздник','real','2024-02-29')
  host('goal.add','Маяк на закате')
  both('__banana.together.state.home.goals.length===1')
  guest('goal.set',h.evaluate('__banana.together.state.home.goals[0].id'),True)
  both('__banana.together.state.home.goals[0].done')
  guest('memory.add','Прогулка после дождя')
  ok('Touch chat, shared route pin, calendar, goal completed by the second player, memory added.')
  host('game.invite','tic');gid=game()
  for i,square in enumerate([0,3,1,4,2]):
   (guest if i%2 else host)('game.play',gid,i,square)
   both(f'__banana.together.state.home.game?.moves.length==={i+1}')
  both('__banana.together.state.home.game?.phase==="done"')
  guest('game.play',gid,4,2,expected=False)
  ok('Completed paired board game; duplicate move rejected.')
  if not quick and not os.getenv('TF_WEDDING_FIRST'):
   host('game.invite','rhythm','waltz','easy')
   dance_id=game()
   for p in (h,g):
    # Synthetic timing inputs through the same guest Team queue and host
    # reducer as the arrow buttons; neither scores nor clocks are injected.
    p.evaluate("""id=>{
     let i=0;
     const pressed=[];
     function hit(){
      const t=__banana,q=t.together.state.home.game;
      if(q?.id!==id||q.phase!=='play'||i===12){window.tfBeats=pressed;return;}
      if(t.togetherAPI.time>=q.start+(i+1)*q.duration/13){
       const arrow=(Math.imul(q.seed^(i+1)*0x9e3779b1,0x45d9f3b)>>>19)%4;
       pressed.push(t.together.run('game.play',[id,i,arrow]));i++;
      }
      requestAnimationFrame(hit);
     }
     requestAnimationFrame(hit);
    }""",dance_id)
   both('__banana.duo.action==="waltz"&&__banana.duo.elapsed>400')
   both('__banana.together.state.home.game?.phase==="done"',35)
   scores=[p.evaluate('__banana.together.state.home.record') for p in (h,g)]
   assert scores[0]==scores[1] and scores[0]['both']>=6,scores
   idle()
   ok('Rhythm challenge: two browser inputs, equal recorded result '+str(scores[0]))
  guest('gift.buy','ring',expected=False)
  host('gift.buy','pendant')
  both('__banana.sweet.state.life.purse.host===139')
  gift=h.evaluate('__banana.together.state.bond.gifts.host[0].id')
  host('gift.send',gift,'paper','gold','Наш подарок',True)
  req=accepted('gift')
  guest('bond.reply',req,'yes',expected=False)
  both('__banana.together.state.bond.gifts.guest.length===1 && __banana.together.state.bond.gifts.host.length===0')
  both('__banana.together.state.bond.gifts.guest[0].note==="Наш подарок"')
  idle()
  host('bond.ask','couple');accepted('couple')
  host('gift.buy','ring')
  both('__banana.sweet.state.life.purse.host===127')
  ring=h.evaluate('__banana.together.state.bond.gifts.host[0].id')
  host('bond.ask','proposal',ring);accepted('proposal')
  both('__banana.duo.action==="proposal"')
  picture(h,'proposal')
  accepted('answer','later')
  both('__banana.together.state.bond.request.later')
  accepted('answer')
  both('__banana.together.state.bond.status==="engaged"')
  idle()
  for p in (h,g):verify_assets(p,127)
  ok('Rejected empty personal wallet, gift accepted precisely once, proposal → later → engaged, ring now carried by guest; treasury unchanged.')
  if not quick:
   host('date.ask','walk');accepted('date')
   did=h.evaluate('__banana.together.state.bond.date.id')
   host('date.step',did,0,expected=False)
   walk_pair(-420,28);host('date.step',did,0)
   both('__banana.together.state.bond.date?.stage===1')
   walk_pair(-412,34);guest('date.step',did,1)
   both('__banana.together.state.bond.datesDone===1')
   idle()
   ok('Date verified two physical stops; distant completion was refused.')
   host('wedding.plan','waterfall','simple','any')
   wid=h.evaluate('__banana.together.state.bond.wedding.id')
   walk_pair(-467,-94)
   guest('wedding.move',wid,0,'turn',1)
   host('wedding.start',wid);accepted('wedding')
   host('wedding.step',wid,'vows')
   host('wedding.step',wid,'vows',expected=False)
   guest('wedding.step',wid,'vows')
   for stage in ['rings','hug','slow','photo']:
    both('__banana.together.state.bond.wedding?.stage==='+json.dumps(stage))
    both('__banana.duo.action==='+json.dumps(stage))
    if stage=='slow':picture(h,'wedding',2.55,.27,5.3)
    idle()
    guest('wedding.step',wid,stage)
   both('__banana.together.state.bond.status==="married" && __banana.together.state.bond.weddings===1')
   host('wedding.step',wid,'photo',expected=False)
   ok('Free ceremony, guest decoration edit, separate vows, synchronized ring/hug/dance/photo scenes, unique certificate and no replay.')
  mystery=h.evaluate('__banana.together.state.bond.status')
  after_purses=(127,0)
  if not quick:
   walk_pair(-412,34)
   assert h.evaluate('__banana.sweet.run("give",[20]).ok')
   both('__banana.sweet.state.life.purse.guest===20&&__banana.sweet.state.life.purse.host===107')
   guest('gift.buy','ring','Наш дом')
   both('__banana.sweet.state.life.purse.guest===8&&__banana.together.state.bond.gifts.guest.length===3')
   item=g.evaluate('__banana.together.state.bond.gifts.guest.at(-1).id')
   guest('gift.send',item,'linen','jade','Твоё кольцо',True)
   both('__banana.together.state.bond.request?.kind==="gift"')
   req=g.evaluate('__banana.together.state.bond.request.id')
   host('bond.reply',req,'yes')
   both('__banana.together.state.bond.gifts.host[0]?.inscription==="Наш дом"')
   both('__banana.together.state.bond.gifts.guest.length===2')
   idle()
   after_purses=(107,8)
   ok('Explicit personal transfer then guest purchase and reverse gift. Shared treasury unchanged.')
  walk_pair(-416.5,29.8)
  scene('hands')
  assert g.evaluate('__banana.save(true)');g.goto('about:blank')
  wait(h,'!__banana.coop.peer&&!__banana.duo.busy')
  assert h.evaluate('__banana.together.state.chat.length===0&&!__banana.together.state.marker')
  connect(g,first)
  wait(g,'__banana.together.state.bond.gifts.guest.length===2')
  for p in (h,g):verify_assets(p,*after_purses)
  ok('Disconnect cancels live action and clears ephemeral chat; existing invitation rejoined with gifts and bags intact.')
  assert h.evaluate('__banana.save(true)');assert g.evaluate('__banana.save(true)')
  assert g.evaluate('!JSON.parse(localStorage.getItem("banana-imperium/coop/guest/"+__banana.coop.campaign)).data.together')
  g.goto('about:blank');h.goto('about:blank')
  h.goto(origin+'?test=1')
  btn(h,'Играть вдвоём').click()
  with h.expect_download() as downloaded:btn(h,'Скачать сохранение').click()
  file=downloaded.value.path().read_bytes()
  exported=json.loads(file)
  assert exported['data']['together']['bond']['status']==mystery
  assert 'chat' not in exported['data']['together'] and 'marker' not in exported['data']['together']
  assert 'До встречи у маяка' not in file.decode() and 'Прогулка после дождя' in file.decode()
  h.once('dialog',lambda dialog:dialog.accept())
  with h.expect_file_chooser() as picker:btn(h,'Импортировать мир').click()
  picker.value.set_files({'name':'together.banana.json','mimeType':'application/json','buffer':file})
  wait(h,'!!localStorage.getItem("banana-imperium/coop/host/pre-import")')
  close(h)
  second=host_world(h);assert first!=second
  connect(g,second)
  assert h.evaluate('(k)=>localStorage.getItem(k+"/pre-together")',slot)==legacy
  for p in (h,g):
   verify_assets(p,*after_purses)
   assert p.evaluate('__banana.together.state.participants')==ids
   assert p.evaluate('__banana.together.state.bond.status')==mystery
   assert p.evaluate('__banana.together.state.bond.gifts.guest.length')==2
   assert p.evaluate('__banana.together.state.home.goals[0].done')
   assert p.evaluate('__banana.together.state.home.calendar[0].label')=='Наш праздник'
   if not quick and not os.getenv('TF_WEDDING_FIRST'):assert p.evaluate('__banana.together.state.home.record')==scores[0]
  assert h.evaluate('localStorage.getItem("banana-imperium/normal")==="sentinel"')
  ok('Real download, import, repeat invite with unchanged world/participant IDs, purchases, goals, calendar, rings and both bags. Solo slot untouched.')
  assert not errors,errors
  peak=max(n for n,chunk in samples);chunks=sum(chunk for n,chunk in samples)
  assert peak<=6000 and 0<chunks<len(samples)
  ok(f'{len(samples)} loopback state packets; {chunks} included a Together fragment. Padded peak {peak} B. No page/console errors.')
  br.close()
finally:
 server.terminate();server.wait()
