"""Migrate a real two-client 2.9.0 save, then interrupt the same pair in 3.0.
Usage: VITE_QA=1 npm run build (in both working trees), then
  BANANA_CHROME=... python tests/universe-wire.browser.py OLD_DIST NEW_DIST
A private loopback HTTP relay and two temporary Chromium contexts are used.
QA hooks grant setup denarii, move the characters and skip most WebGL draws;
game state, reducers, connection, storage, lobby and transitions are real.
No release contains this test, a saved world, room link or player identifier.
"""
import json, os, sys, tempfile, time, subprocess, urllib.request
from urllib.parse import urlparse, parse_qs
from pathlib import Path
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]
old,release=(Path(arg).resolve() for arg in sys.argv[1:3])
assert all((p/'index.html').is_file() for p in (old,release))
port=os.getenv('UNIVERSE_WIRE_PORT','42361')
origin=f'http://127.0.0.1:{port}/'
slot='banana-imperium/coop/host'
errors=[];results=[]
def passed(label):
 results.append(label);print('PASS',label,flush=True)
def btn(p,label):return p.get_by_role('button',name=label,exact=True)
def wait(p,condition,timeout=30000):
 try:p.wait_for_function(condition,timeout=timeout,polling=70)
 except Exception:
  print('CONDITION',condition,flush=True)
  print('STATE',p.evaluate("""()=>{const t=window.__banana;
   return t?[t.coop?.status,t.coop?.detail,t.team?.ready,t.sweet?.ready,t.adventure?.ready,
    t.tycoon?.ready,t.living?.ready,t.roman?.ready,t.together?.ready,t.together?.error,
    t.together?.state.bond.status,t.together?.state.bond.request?.kind,t.team?.packet.teamCommand?.op,
    t.team?.packet.teamReply?.result?.message,t.ec?.state.money,t.sweet?.state.life.purse,
    document.querySelector('.toast')?.textContent]:document.body.innerText.slice(-250);}"""),errors,flush=True)
  raise
def observe(p):
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(60000)
 p.add_init_script("""if(location.protocol==='http:'){
   localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.55,adaptive:false,post:'off',aa:'off'}));
   if(!localStorage.getItem('banana-imperium/normal'))localStorage.setItem('banana-imperium/normal',
     JSON.stringify({version:1,data:{player:[-433,3,44],boat:{x:-156,z:0,yaw:1.55},economy:{money:629}}}));
   Object.defineProperty(window,'__banana',{configurable:true,set(t){
     Object.defineProperty(window,'__banana',{configurable:true,value:t,writable:true});
     const draw=t.renderer.render.bind(t.renderer);let count=0;
     t.renderer.render=(...args)=>{if(count++<2)return draw(...args);};
   }});
   const send=window.fetch.bind(window);
   window.cases={count:0,max:0,loss:0,latency:0};
   window.fetch=async (url,options)=>{
    if(!options?.body||!String(url).endsWith('/api/coop'))return send(url,options);
    const p=JSON.parse(options.body).payload;
    if(p?.op!=='sync')return send(url,options);
    const net=window.cases,raw=JSON.stringify(p.state);
    net.count++;net.max=Math.max(net.max,new TextEncoder().encode(raw).length+(raw.match(/[,:]/g)?.length||0));
    if(net.latency>0)await new Promise(r=>setTimeout(r,net.latency));
    const reply=await send(url,options);
    if(net.drop&&p.state?.teamCommand){
      net.drop=false;net.loss++;
      // The relay has already accepted the command. Lose the response
      // *after* the host's next poll; never edit a command or award.
      await new Promise(r=>setTimeout(r,640));
      throw new TypeError('Simulated lost relay response');
    }
    return reply;
   };
  }""")
def open_host(p,fresh):
 btn(p,'Играть вдвоём').click()
 p.get_by_label('Ник',exact=True).fill('Лоцман' if fresh else 'Навигатор')
 btn(p,'Создать комнату' if fresh else 'Продолжить мир').click()
 link=p.get_by_label('Приглашение').input_value(timeout=100000)
 if not fresh:
  wait(p,"document.querySelector('.bi-confirmed-save')?.textContent.includes('Сохранено')")
 btn(p,'Вернуться в игру').click()
 return link
def open_guest(p,link,fresh):
 p.goto(link+'&test=1')
 p.get_by_label('Ник',exact=True).fill('Странник' if fresh else 'Спутник')
 if not fresh:p.get_by_label('Розовая',exact=True).check()
 btn(p,'Войти по коду').click()
 wait(p,READY,95000)
READY='''window.__banana?.coop?.status==="connected" && __banana.team.ready && __banana.tycoon.ready &&
 __banana.living.ready && __banana.roman.ready && __banana.sweet.ready && __banana.adventure.ready && __banana.together.ready'''
def world_id(link):
 fields=parse_qs(urlparse(link).query)
 assert list(fields)==['room'] and len(fields['room'][0])==32
 return fields['room'][0]
def close_enough(h,g):
 h.evaluate('__banana.warp(-416.5,29.8)')
 g.evaluate('__banana.warp(-415.4,29.8)')
 for p in (h,g):wait(p,"__banana.duo.possible('hug')")
def legacy(h,g):
 h.goto(origin+'?test=1')
 link=open_host(h,True);open_guest(g,link,True)
 wait(h,READY)
 h.evaluate("""async()=>{
  const t=__banana;
  const check=r=>{if(!r?.ok)throw Error('Legacy setup failed: '+JSON.stringify(r));};
  t.ec.state.money=32000;
  t.warp(-441,42.5);
  check(t.sweet.run('plotBuy',['jungle']));
  check(t.sweet.run('kitBuy',['jungle','hut']));
  check(t.sweet.run('place',['jungle','chair',2.5,0,0,'#376e65']));
  check(t.sweet.run('adopt',['capybara','jungle','Лея']));
  check(t.sweet.run('withdraw',[155]));
  t.warp(-169,0);
  check(t.adventure.run('garage.acquire',['quad']));
  check(t.adventure.run('garage.paint',['quad',3]));
  check(t.ec.buy('canoe'));check(t.ec.buy('trade'));check(t.ec.selectShip('canoe'));
  check(t.ec.buy('land'));
  check(t.ec.harvest({id:'fixture-harvest',grade:'ordinary',amount:12,regrow:80}));
  check(t.ec.forGuest().harvest({id:'fixture-guest',grade:'choice',amount:7,regrow:80}));
  const company=(op,...args)=>check(t.tycoon.run(op,['shared',...args]));
  company('brand','Зелёный берег','#246b62','☀');company('fund','wallet',5000);
  company('buy','farm');company('buy','factory');company('buy','romeShop');
  company('hire','factory','sailor');company('route','factory','romeShop','juice','trade',2,15);
  t.warp(-416.5,29.8);
  check(t.living.run('wild.feed',['village']));check(t.sweet.run('play',['capybara']));
  await t.world.ensure('rome');t.warp(416,-14);
  check(t.roman.run('wardrobe.buy',['civicTunic']));check(t.roman.run('wardrobe.equip',['civicTunic']));
  t.warp(-416.5,29.8);
  check(t.together.run('calendar.add',['Праздник','real','2028-02-29']));
  check(t.together.run('goal.add',['Маяк на острове']));
  check(t.together.run('memory.add',['Первое плавание']));
 }""")
 close_enough(h,g)
 assert h.evaluate("__banana.together.run('bond.ask',['couple']).ok")
 wait(g,'__banana.together.state.bond.request?.kind==="couple"')
 assert g.evaluate("__banana.together.run('bond.reply',[__banana.together.state.bond.request.id,'yes']).queued")
 for p in (h,g):
  wait(p,"__banana.together.state.bond.status==='couple'")
  assert p.evaluate('__banana.save()')
 campaign=h.evaluate('__banana.coop.campaign')
 assert campaign==g.evaluate('__banana.coop.campaign')!=world_id(link)
 g.goto('about:blank');h.goto('about:blank')
 passed('Two live 2.9.0 browsers: title, decorated plot, adopted pet, company and route, separate bags, wardrobe, accepted couple status, calendar')
 return link,campaign
def exercise(h,g,old_link,campaign):
 guest_slot='banana-imperium/coop/guest/'+campaign
 for p in (h,g):p.goto(origin+'?test=1')
 originals=[p.evaluate('k=>localStorage.getItem(k)',k) for p,k in ((h,slot),(g,guest_slot))]
 old=json.loads(originals[0])
 assert old['version']==1 and json.loads(originals[1])['version']==1
 prior=old['data'];funds=prior['economy']['money']
 assert prior['together']['bond']['status']=='couple'
 link=open_host(h,False);assert world_id(link)!=world_id(old_link)
 open_guest(g,link,False);wait(h,READY)
 for p,k,raw in ((h,slot,originals[0]),(g,guest_slot,originals[1])):
  assert p.evaluate("k=>localStorage.getItem(k+'/pre-universe')",k)==raw
  env=p.evaluate('k=>JSON.parse(localStorage.getItem(k))',k)
  assert env['version']==2 and env['revision']>=1 and len(env['checksum'])==8
  assert p.evaluate('__banana.coop.campaign')==campaign
  assert p.evaluate("JSON.parse(localStorage.getItem('banana-imperium/normal')).data.economy.money")==629
  assert p.evaluate('__banana.together.state.participants')==prior['together']['participants']
  assert p.evaluate('__banana.together.state.bond.status')=='couple'
  assert p.evaluate('__banana.together.state.home.calendar')==prior['together']['home']['calendar']
  assert p.evaluate('__banana.together.state.home.goals')==prior['together']['home']['goals']
  assert p.evaluate('__banana.together.state.home.memories')==prior['together']['home']['memories']
  assert p.evaluate('__banana.sweet.state.build.owned.jungle.objects')==prior['sweet']['build']['owned']['jungle']['objects']
  assert p.evaluate('__banana.sweet.state.life.pets.capybara.name')=='Лея'
  assert p.evaluate('__banana.adventure.state.garage.fleet.quad')==prior['adventure']['garage']['fleet']['quad']
  assert p.evaluate('__banana.roman.state.clothes.host.wear')=='civicTunic'
  assert p.evaluate('__banana.living.state.wildlife.village.fed')==1
  assert p.evaluate('__banana.ec.state.money')==funds
  expected_bag=prior['economy']['guestBag'] if p==g else prior['economy']['containers']['bag']
  assert sum(expected_bag.values())>0
  assert p.evaluate("__banana.ec.state.containers.bag")==expected_bag,(p.evaluate("__banana.ec.state.containers.bag"),expected_bag)
  company=p.evaluate('__banana.tycoon.state.orgs.shared')
  assert company['name']=='Зелёный берег' and len(company['staff'])==1 and len(company['sites'])==3
  assert company['routes'][0]['vehicle']=='trade'
 assert h.evaluate('__banana.ec.state.shipPapers')==prior['economy']['shipPapers']
 wait(h,"__banana.coop.peer?.profile?.color==='pink' && __banana.coop.peer.profile.name==='Спутник'")
 passed('Two exact byte pins; new room but stable world and players after nickname/coat change; assets, invoices, bags, leap-day date and bonds verified')
 close_enough(h,g)
 assert h.evaluate("__banana.together.run('chat.send',['Сеанс']).ok")
 wait(g,'__banana.together.state.chat.length===1')
 assert h.evaluate("__banana.duo.request('hug')")
 wait(g,"__banana.duo.incoming?.kind==='hug'")
 g.context.set_offline(True)
 wait(g,"__banana.coop.status==='reconnecting'&&!__banana.coop.peer&&!__banana.team.ready&&!__banana.duo.incoming")
 assert g.evaluate("__banana.team.request('buy','bag').ok===false")
 wait(h,"!__banana.coop.peer&&!__banana.duo.pending&&__banana.together.state.chat.length===0",22000)
 g.context.set_offline(False)
 for p in (g,h):wait(p,READY,65000)
 assert g.evaluate('__banana.together.state.chat.length')==0
 assert not h.evaluate('__banana.duo.busy') and not g.evaluate('__banana.duo.busy')
 passed('Offline guest and relay timeout cancel pending consent and transient chat, disable stale purchases, automatically reconnect all six ledgers')
 g.evaluate('''()=>{window.cases.latency=210;window.cases.drop=true;}''')
 assert g.evaluate("__banana.sweet.run('withdraw',[35]).queued")
 wait(g,'window.cases.loss===1')
 wait(h,'__banana.sweet.state.life.purse.guest===35')
 wait(g,'__banana.sweet.state.life.purse.guest===35&&!__banana.team.packet.teamCommand&&'+READY,65000)
 assert g.evaluate("__banana.sweet.run('deposit',[10]).queued")
 wait(h,'__banana.sweet.state.life.purse.guest===25')
 wait(g,'__banana.sweet.state.life.purse.guest===25&&!__banana.team.packet.teamCommand',35000)
 for p in (g,h):
  wait(p,f'__banana.ec.state.money==={funds-25}')
  assert p.evaluate('__banana.together.state.participants')==prior['together']['participants']
  assert p.evaluate('__banana.together.state.bond.status')=='couple'
  assert p.evaluate('__banana.save()')
 passed('210 ms added guest latency and one lost post-commit response: 35 withdrawn once, 10 returned, no duplicate debit')
 g.evaluate('window.cases.latency=0')
 metrics=[p.evaluate('window.cases') for p in (h,g)]
 assert all(0<net['max']<=6000 for net in metrics),metrics
 h.evaluate('__banana.coop.session.close()')
 wait(g,"__banana.coop.status==='error' && __banana.coop.detail.includes('новое приглашение') && !__banana.coop.peer")
 passed('Host closes; guest sees a reinvite prompt and retains their position')
 g.goto('about:blank');h.goto(origin+'?test=1')
 btn(h,'Играть вдвоём').click()
 library=h.locator('.bi-crew-library')
 library.locator('summary').click()
 h.get_by_label('Имя текущего мира').fill('Лагуна')
 btn(h,'Создать копию').click()
 library.locator('summary').click()
 assert library.get_by_text('Лагуна',exact=True).is_visible()
 with h.expect_download() as downloaded:btn(h,'Скачать копию').click()
 exported=json.loads(Path(downloaded.value.path()).read_text())
 assert exported['name']=='Лагуна' and exported['data']['together']['world']==campaign
 assert exported['data']['economy']['money']==funds-25
 assert 'chat' not in exported['data']['together'] and world_id(link) not in json.dumps(exported)
 assert h.evaluate("k=>localStorage.getItem(k+'/pre-universe')",slot)==originals[0]
 passed('Lobby archives and exports the updated checksum-protected host world without room link or session chat')
 return metrics

with tempfile.TemporaryDirectory(prefix='banana-wire-') as tmp:
 active=Path(tmp)/'active'
 def serve(folder):
  link=Path(tmp)/'next';link.symlink_to(folder,target_is_directory=True);os.replace(link,active)
 serve(old)
 proc=subprocess.Popen(['node','--input-type=module','-e',
  "import {createRelay} from './server/coop.mjs';createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')",str(active),port],cwd=base)
 try:
  for i in range(100):
   if proc.poll() is not None:raise RuntimeError('relay stopped')
   try:urllib.request.urlopen(origin,timeout=.25).close();break
   except OSError:time.sleep(.12)
  with sync_playwright() as pw:
   br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME',str(base.parent/'banana-browser-runtime/chromium')),
      headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
   h=br.new_context(viewport={'width':930,'height':650}).new_page()
   g=br.new_context(viewport={'width':390,'height':790},has_touch=True,is_mobile=True).new_page()
   for p in (h,g):observe(p)
   old_link,world=legacy(h,g)
   serve(release)
   metrics=exercise(h,g,old_link,world)
   assert not errors,errors
   print(json.dumps({'chromium':br.version,'relay':'HTTP loopback','scope':'two isolated Chromium contexts; emulated guest; QA draw throttling',
    'checks':results,'guest_added_latency_ms':210,'dropped_responses':metrics[1]['loss'],
    'sample_count':sum(x['count'] for x in metrics),'max_state_bytes_incl_padding':max(x['max'] for x in metrics),'page_errors':errors},ensure_ascii=False),flush=True)
   br.close()
 finally:
  proc.terminate();proc.wait()
