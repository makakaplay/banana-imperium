"""Generate genuine v2.8.x co-op fixture for roman-coop.browser.py.
Usage: BANANA_CHROME=... python tests/together-legacy.browser.py /path/to/old-tree /tmp/old.json
The old tree must have server/coop.mjs and dist/ built with VITE_QA=1.
Test hooks provide starting denarii and position, not property/gear ownership.
"""
import json, os, sys, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(sys.argv[1]).resolve(); output=Path(sys.argv[2]).resolve()
release=json.loads((base/'package.json').read_text())['version']
assert release in ('2.8.0','2.8.1')
port=os.getenv('TF_LEGACY_PORT','5845')
origin=f'http://127.0.0.1:{port}/'
proc=subprocess.Popen(['node','server/coop.mjs','--port',port],cwd=base,stdout=subprocess.DEVNULL)
try:
 for i in range(90):
  try:urllib.request.urlopen(origin,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':770,'height':520})
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  p.add_init_script('''localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.55,adaptive:false}));''')
  p.goto(origin+'?test=1')
  def key(name):return p.get_by_role('button',name=name,exact=True)
  key('Играть вдвоём').click()
  key('Создать комнату').click()
  key('Вернуться в игру').click(timeout=90000)
  old=p.evaluate('''async () => {
   const t=__banana;
   const check=r=>{if(!r?.ok)throw Error('Legacy setup failed: '+JSON.stringify(r))};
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
   check(t.ec.buy('canoe'));
   check(t.ec.buy('trade'));
   check(t.ec.selectShip('canoe'));
   check(t.ec.buy('land'));
   check(t.ec.harvest({id:'test-harvest',grade:'ordinary',amount:12,regrow:80}));
   const company=(op,...args)=>check(t.tycoon.run(op,['shared',...args]));
   company('brand','Зелёный берег','#246b62','☀');
   company('fund','wallet',5000);
   company('buy','farm'); company('buy','factory'); company('buy','romeShop');
   company('hire','factory','sailor');
   company('route','factory','romeShop','juice','trade',2,15);
   t.warp(-416.5,29.8);
   check(t.living.run('wild.feed',['village']));
   check(t.sweet.run('play',['capybara']));
   if(t.ec.forGuest)check(t.ec.forGuest().harvest({id:'partner-harvest',grade:'choice',amount:7,regrow:80}));
   await t.world.ensure('rome');
   t.warp(416,-14);
   check(t.roman.run('wardrobe.buy',['civicTunic']));
   check(t.roman.run('wardrobe.equip',['civicTunic']));
   t.warp(-416.5,29.8);
   if(!t.save())throw Error('failed to save');
   return localStorage.getItem('banana-imperium/coop/host');
  }''')
  data=json.loads(old)['data']
  assert data['roman']['clothes']['host']['wear']=='civicTunic' and 'together' not in data and data['living']['wildlife']['village']['fed']==1 and data['living']['discoveries']['macaque']['by']=='host' and data['comfort']==1
  org=data['tycoon']['orgs']['shared']
  assert len(org['staff'])==1 and org['routes'][0]['vehicle']=='trade'
  assert org['name']=='Зелёный берег' and len(org['sites'])==3
  assert data['sweet']['life']['purse']['host']==155
  assert data['adventure']['garage']['fleet']['quad']['paint']==3
  if release=='2.8.1':assert data['economy']['guestBag']['choice']==7
  else:assert 'guestBag' not in data['economy']
  assert not errors,errors
  output.write_text(old)
  print('PASS',release,'world built, furnished, pet, companies, staff, freight and vehicle purchases saved. Denarii:',data['economy']['money'],flush=True)
  br.close()
finally:
 proc.terminate();proc.wait()
