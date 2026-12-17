"""Run after VITE_QA=1 npm run build. This test uses a QA-only test purse and
approach points, accelerated game clocks; crop and commerce operations still run through the host.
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
  p=br.new_page(viewport={'width':874,'height':548},has_touch=True,device_scale_factor=1)
  p.on('pageerror',error); p.on('console',lambda msg:error(msg.text) if msg.type=='error' else None)
  p.add_init_script('''if(location.protocol==='http:')localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.7,adaptive:false,shadows:false,aa:'off'}));''')
  p.goto('http://127.0.0.1:'+str(server.server_port)+'/?test=1')
  p.get_by_role('button',name='Новая игра',exact=True).click()
  p.wait_for_function('window.__banana?.tycoonWorld && __banana.stats().frames>1',timeout=120000)
  p.evaluate('''()=>{
   const t=__banana;t.ec.state.money=10000;
   window.ty=(op,...args)=>{const r=t.tycoonAPI.run(op,['shared',...args]);if(!r.ok)throw Error(op+' '+args+': '+r.message)};
   window.org=()=>t.tycoon.state.orgs.shared;
   window.warp=async (region,x,z,dir=0,pitch=.21,d=5.75)=>{
    t.close();await t.world.ensure(region);t.warp(x,z);t.controller.snapCamera(dir,pitch,d);t.tycoonWorld.frame(0,0);
   };
   ty('fund','wallet',9000);
  }''')
  def snap(id):
   p.screenshot(path=str(out/(id+'.jpg')),quality=91,timeout=60000);log('SCREEN:',id)
  def check_fit():
   assert p.evaluate("()=>{const el=document.querySelector('.sheet-body');return el.scrollWidth-el.clientWidth<=1}")
  p.set_viewport_size({'width':390,'height':844})
  p.evaluate('''async()=>{await warp("capua",517,-114);__banana.open("tycoon",{tab:"storage",site:"capuaWorks"})}''')
  p.locator('[data-op=buy][data-subject=capuaWorks]').tap()
  p.locator('[data-field=capuaWorkssource]').select_option('cream')
  p.locator('[data-op=procure]').tap()
  check_fit()
  assert p.evaluate('org().sites.capuaWorks.stock.cream===4')
  log('PASS: touch purchase of regional workshop and deliveries')
  p.evaluate('''async()=>{
   const t=__banana;ty('buy','capuaFarm');await warp('capua',555,-93);
   ty('prepare','capuaFarm',0);ty('plant','capuaFarm',0,'grape');ty('water','capuaFarm',0);
   t.tycoon.step(62);ty('harvest','capuaFarm',0);
   ty('load','capuaFarm','grape',org().sites.capuaFarm.stock.grape,'hand');
   await warp('capua',517,-114);ty('unload','capuaWorks');ty('produce','capuaWorks','grapeJuice');t.tycoon.step(19);
   ty('load','capuaWorks','grapeJuice',2,'hand');
   await warp('pompei',503,95);ty('buy','pompeiHotel');ty('unload','pompeiHotel');ty('shelf','pompeiHotel','grapeJuice',2);
   t.open("tycoon",{tab:"shops",site:"pompeiHotel"});
  }''')
  p.locator('[data-field=pompeiHotelservice]').select_option('cafe')
  p.locator('[data-op=offer]').tap()
  check_fit();snap('service-ui')
  assert p.evaluate('org().sites.pompeiHotel.offer==="cafe"')
  p.locator('[data-op=open]').tap()
  p.set_viewport_size({'width':960,'height':604})
  p.evaluate('''async()=>{
   const t=__banana;await warp('pompei',503,103.3,Math.PI,.108,8.35);
   for(let i=0;i<30&&!org().sites.pompeiHotel.customer;i++)t.tycoon.step(1)
   if(!org().sites.pompeiHotel.customer)throw Error("no tourists");
  }''')
  p.wait_for_timeout(1200);snap('hotel')
  p.evaluate('''async()=>{
   const t=__banana;await warp('pompei',504.01,95.12,Math.PI,.26,4.35);
   const v=t.tycoonWorld.nearest(t.controller.position);if(!v||v.action!=="checkout")throw Error("Wrong till: "+JSON.stringify(v))
   t.interact();
   if(org().sites.pompeiHotel.served!==1||org().sites.pompeiHotel.shelf.grapeJuice!==1)throw Error("service did not consume juice")
  }''')
  p.wait_for_timeout(650);snap('till')
  assert p.evaluate('!__banana.scene.getObjectByName("Доска · pompeiHotel").visible')
  log("PASS: grape cultivation and harvest, pressing, shipping, tourist order, one sale at the physical till")
  p.evaluate('''async()=>{await warp('jungle',-164.94,-2.75,1.57);__banana.interact()}''')
  assert p.evaluate('__banana.romanAPI.stop==="junglePier"')
  before=p.evaluate('__banana.ec.state.money')
  p.get_by_role('button',name='· Билет').first.tap(timeout=7500)
  p.get_by_role('button',name='Занять место',exact=True).tap(timeout=7500)
  p.wait_for_function('__banana.romanDrive?.boarded')
  assert p.evaluate('__banana.ec.state.money')<before
  p.evaluate('__banana.advance(__banana.romanDrive.depart-__banana.romanAPI.time+10)')
  p.wait_for_function('__banana.romanDrive?.stage==="moving" && __banana.romanDrive.marine')
  p.wait_for_timeout(1100);snap('ferry')
  assert p.evaluate('Math.abs(__banana.controller.position.x)<90 && __banana.romanDrive.fare===14')
  p.evaluate('__banana.advance(__banana.romanDrive.arrive-__banana.romanAPI.time+1)')
  p.wait_for_function('!__banana.romanDrive&&!__banana.romanAPI.ride')
  assert p.evaluate('__banana.romanAPI.stop==="romePier" && __banana.roman.state.transit.routes["junglePier:romePier"]')
  log('PASS: direct jetty interaction, paid ferry, ocean passage, automatic exit and express discovery')
  p.evaluate('__banana.save()')
  p.reload()
  p.get_by_role('button',name='Продолжить',exact=True).click(timeout=15000)
  p.wait_for_function('window.__banana?.tycoonWorld && __banana.stats().frames>1',timeout=120000)
  assert p.evaluate('''()=>{
   const t=__banana,o=t.tycoon.state.orgs.shared,h=o.sites.pompeiHotel;
   return t.roman.state.transit.routes['junglePier:romePier']&&h.offer==='cafe'&&h.served===1&&h.shelf.grapeJuice===1&&o.sites.capuaWorks.stock.cream===4;
  }''')
  log('PASS: reload service, earnings, order supplies and transit ledger')
  assert not errors,errors
  br.close()
finally:
 server.shutdown()
