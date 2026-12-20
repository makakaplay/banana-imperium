"""Run after VITE_QA=1 npm run build. This test uses a QA-only test purse and
approach points; crop and commerce operations still run through the host.
Pass the build dir and screenshot output dir as the two arguments."""
import sys, pathlib, os, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
source=pathlib.Path(sys.argv[1]).resolve();out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(source)))
threading.Thread(target=server.serve_forever,daemon=True).start()
errors=[]
def log(*msg):print(*msg,flush=True)
def error(e):errors.append(str(e));log('ERROR:',str(e))
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/ty-chrome/chromium'), args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':1160,'height':815},has_touch=True,device_scale_factor=1)
  p.on('pageerror',error); p.on('console',lambda msg:error(msg.text) if msg.type=='error' else None)
  p.add_init_script('''if(location.protocol==='http:')localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:1,adaptive:false,shadows:false,aa:'off'}));''')
  p.goto('http://127.0.0.1:'+str(server.server_port)+'/?test=1')
  p.get_by_role('button',name='Новая игра',exact=True).click()
  p.wait_for_function('window.__banana?.tycoonWorld && __banana.stats().frames>1',timeout=120000)
  p.evaluate('''()=>{const t=__banana;t.ec.state.money=10000;
   window.ty=(op,...args)=>{const r=t.tycoonAPI.run(op,['shared',...args]);if(!r.ok)throw Error(op+' '+args+': '+r.message)};
   window.org=()=>t.tycoon.state.orgs.shared;
   window.warp=async (x,z,dir=0,pitch=.21,d=5.75)=>{await t.world.ensure(x<-150?'jungle':'rome');t.warp(x,z);t.controller.snapCamera(dir,pitch,d);t.tycoonWorld.frame(0,0)};
  }''')
  def snap(id):
   p.screenshot(path=str(out/(id+'.jpg')),quality=91,timeout=60000);log('SCREEN:',id)
  p.evaluate('__banana.open("tycoon")')
  p.locator('[data-op=brand]').click()
  p.locator('[data-tab=finance]').click()
  p.locator('[data-field=transfer]').fill('9000')
  p.get_by_role('button',name='Внести',exact=True).click()
  p.get_by_role('button',name='Подтвердить',exact=True).click()
  assert p.evaluate('org().cash===9000')
  p.locator('[data-tab=farms]').click()
  p.locator('[data-op=buy][data-subject=farm]').click()
  assert p.evaluate('!!org().sites.farm')
  p.evaluate('__banana.close()')
  p.evaluate('''async()=>{for(const id of ['factory','shop','romeShop','port','romePort'])ty('buy',id);
   ty('hire','romeShop','seller');ty('hire','factory','producer');
   await warp(-371.71,30.48);
   for(const cmd of ['prepare','plant','water']){
    let pt=__banana.tycoonWorld.nearest(__banana.controller.position);if(!pt||pt.action!=='plot')throw Error('wrong plot: '+JSON.stringify(pt));
    __banana.interact();
   }
   if(!org().sites.farm.plots?.[0]?.watered)throw Error('E field water');
   ty('prepare','farm',1);ty('plant','farm',1,'mango');ty('water','farm',1);__banana.tycoon.step(70);
   __banana.interact();if(!org().sites.farm.stock.banana)throw Error('E harvest');
   ty('prepare','farm',0);ty('plant','farm',0,'banana');ty('water','farm',0);__banana.tycoon.step(42);
   await warp(-371.16,29.62);__banana.interact();if(!org().loads.host?.amount)throw Error('E cargo');
   await warp(-357.16,55.62);__banana.interact();if(!org().sites.factory.stock.banana)throw Error('E unload');
   await warp(-359,58.54);__banana.interact();if(!org().sites.factory.job)throw Error('E press');
   await warp(-359.2,54.1,.035,.23,5.75);
  }''')
  log('PASS: touch-capable dashboard and manual E: cultivate, harvest, load, unload, start press.')
  p.wait_for_timeout(1200);snap('workshop')
  p.evaluate('''async()=>{__banana.tycoon.step(14);
   ty('load','factory','juice',2,'hand');await warp(-373,27,.02,.26,6.32);}''')
  p.wait_for_timeout(800);snap('farm')
  p.evaluate('''async()=>{await warp(217.84,10.62);__banana.interact();if(!org().sites.romeShop.stock.juice)throw Error('E unload in Rome');
   await warp(218.64,13.87);__banana.interact();if(!org().sites.romeShop.shelf.juice)throw Error('E shelf');
   await warp(214.99,12.88);__banana.interact();if(!org().sites.romeShop.open)throw Error('E open shop');
   await warp(216,9,.01,.21,5.28);__banana.tycoon.step(6);
  }''')
  p.wait_for_timeout(1150);snap('emporium')
  p.evaluate('''async()=>{const t=__banana,s=()=>org().sites.romeShop;
   await warp(214.99,12.88);
   for(let i=0;i<30&&!s().customer;i++)t.tycoon.step(1);
   t.interact();if(s().salesCount!==1)throw Error('E serve');
   t.open('tycoon',{tab:'overview'});
  }''')
  log('PASS: manual E shelf, shop opening, real buyer, checkout.')
  p.locator('[data-tab=finance]').click()
  snap('finance')
  p.locator('[data-tab=overview]').click()
  snap('overview')
  p.set_viewport_size({'width':390,'height':844})
  for name in ['overview','finance','farms','production','shops','staff','storage','logistics','contracts','growth']:
   p.locator('[data-tab='+name+']').tap()
   assert p.locator('[data-tab='+name+']').get_attribute('aria-pressed')=='true',name
   overflow=p.evaluate('''()=>{const e=document.querySelector('.sheet-body');return e.scrollWidth-e.clientWidth}''')
   assert overflow<=1,(name,overflow)
   if name=='farms':snap('mobile-farm')
  assert not errors,errors
  log('PASS: all ten sections on Chromium touch emulation, no body overflow or JS errors.')
  br.close()
finally:server.shutdown()
