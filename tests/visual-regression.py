"""Verify 1.0 -> 2.0 save continuity on one local origin and check all render paths."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse, json, mimetypes, threading
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('old',type=Path);ap.add_argument('new',type=Path);ap.add_argument('out',type=Path)
ap.add_argument('--chromium',default='/tmp/chromium')
a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True)
class Host(BaseHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  p=urlparse(self.path).path;old=p.startswith('/old/');d=a.old if old else a.new
  f=d/(p[5:] if old else p[5:] if p.startswith('/new/') else p.strip('/'))
  if p.endswith('/'):f=f/'index.html'
  if p.endswith('favicon.ico'):self.send_response(204);self.end_headers();return
  if d.resolve() not in f.resolve().parents or not f.is_file():self.send_error(404);return
  content=f.read_bytes();self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(f.name)[0] or 'application/octet-stream');self.send_header('Content-Length',str(len(content)));self.end_headers();self.wfile.write(content)
srv=ThreadingHTTPServer(('127.0.0.1',0),Host);threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
errors=[];results={};checks=[]
def verify(k,value):
 assert value,k
 checks.append(k);print('PASS',k,flush=True)
STATS='''()=>{const {ec,controller,boat}=__banana,s=ec.state;
 return {money:s.money,bag:s.containers.bag,cargo:s.containers.cargo,farms:s.farm,rank:s.rank,
    x:controller.position.x,z:controller.position.z,boat:boat.vessel,yaw:boat.yaw,boatX:boat.x};}'''
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=br.new_context(viewport={'width':640,'height':408},device_scale_factor=1)
 ctx.add_init_script('if(!localStorage.getItem("banana-imperium/settings")) localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false}));')
 pg=ctx.new_page()
 pg.on('pageerror',lambda e: errors.append(str(e)))
 pg.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and 'favicon' not in msg.text else None)
 pg.goto(url+'/old/?mode=normal&test=1',wait_until='domcontentloaded')
 pg.wait_for_function('window.__banana?.stats().frames>1',timeout=90000)
 pg.evaluate('''()=>{const b=__banana,node=b.world.interactions.find(n=>n.type==='banana');
  b.warp(node.x,node.z);b.interact();b.save(true);}''')
 before=pg.evaluate(STATS)
 verify('1.0.0 saved an actual harvested bunch',sum(before['bag'].values())>0)
 raw=pg.evaluate('localStorage.getItem("banana-imperium/normal")')
 verify('1.0.0 wrote schema 1',json.loads(raw)['version']==1)
 pg.goto(url+'/new/?mode=normal&test=1',wait_until='domcontentloaded')
 pg.wait_for_function('window.__banana?.stats().frames>1',timeout=90000)
 after=pg.evaluate(STATS)
 verify('2.0.0 recovered 1.0.0 inventory, farm, ship, position and status without conversion',before==after)
 pg.evaluate("__banana.save()")
 pg.goto(url+'/new/?mode=survey&test=1',wait_until='domcontentloaded')
 pg.wait_for_function('window.__banana?.stats().frames>1',timeout=90000)
 normal=pg.evaluate('localStorage.getItem("banana-imperium/normal")')
 pg.evaluate("__banana.save()")
 verify('Saving survey does not write to the normal slot',normal==pg.evaluate('localStorage.getItem("banana-imperium/normal")'))
 results['version1']=before;results['version2']=after
 for quality in ('low','medium','high','ultra'):
  pg.evaluate('quality=>{let s=JSON.parse(localStorage.getItem("banana-imperium/settings"));s.quality=quality;localStorage.setItem("banana-imperium/settings",JSON.stringify(s));}',quality)
  pg.reload(wait_until='domcontentloaded');pg.wait_for_function('window.__banana?.stats().frames>1',timeout=90000)
  data=pg.evaluate('''()=>{const b=__banana,r=b.renderer,g=r.getContext();
    return {settings:b.perf.limits,frames:b.stats().frames,dpr:r.getPixelRatio(),calls:r.info.render.calls,error:g.getError()};}''')
  verify(f'{quality} starts, renders at least 2 frames and has no GL error',data['frames']>=2 and data['error']==0 and data['calls']>0)
  results[quality]=data
 pg.evaluate("__banana.open('settings')")
 pg.get_by_role('heading',name='Настройки',exact=True).wait_for(timeout=45000)
 matrix=[
  ('Разрешение рендера',.65),('Дальность прорисовки',585),('Детали воды',.35),
  ('Отражения',.3),('Растительность',.5),('Плотность жителей',.45),('Осадки и частицы',.25)
 ]
 actual={}
 for label,value in matrix:
  actual[label]=pg.get_by_role('slider',name=label,exact=True).evaluate('(el,v)=>{el.value=String(v);el.dispatchEvent(new Event("input",{bubbles:true}));return el.valueAsNumber;}',value)
 telemetry=pg.evaluate('''()=>{const b=__banana,u=b.scene.getObjectByName('Mare • shelf and open sea').material.uniforms;
  return {dpr:b.renderer.getPixelRatio(),distance:b.camera.far,water:u.uWaterDetail.value,reflection:u.uReflect.value,limits:b.perf.limits};
 }''')
 same=lambda left,right: abs(left-right)<.007
 verify('Settings actually change the framebuffer scale',same(telemetry['dpr'],actual['Разрешение рендера']))
 verify('Settings actually change camera far distance',telemetry['distance']==actual['Дальность прорисовки'])
 verify('Settings reach separate live water and reflection shader controls',same(telemetry['water'],actual['Детали воды']) and same(telemetry['reflection'],actual['Отражения']))
 verify('Settings reach vegetation, population and particle budgets',all(same(telemetry['limits'][key],value) for key,value in [('vegetation',actual['Растительность']),('npcDensity',actual['Плотность жителей']),('particles',actual['Осадки и частицы'])]))
 results['liveControls']=telemetry
 pg.evaluate('''()=>{const b=__banana,r=b.renderer,render=r.render.bind(r);
  window.__testPasses={scene:0,finish:0};r.render=(...args)=>{
   window.__testPasses[args[0]===b.scene?'scene':'finish']++;return render(...args);
  };
 }''')
 def passes():
  return pg.evaluate('''async()=>{Object.assign(window.__testPasses,{scene:0,finish:0});
    for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r));return window.__testPasses;}''')
 aa=pg.get_by_label('Сглаживание',exact=True);post=pg.get_by_label('Постобработка',exact=True)
 post.select_option('off');aa.select_option('off')
 raw_pass=passes()
 aa.select_option('fxaa');aa_pass=passes()
 aa.select_option('off');post.select_option('natural');post_pass=passes()
 verify('AA and postprocessing independently enable a real render pass',raw_pass['scene']>0 and raw_pass['finish']==0 and aa_pass['finish']>0 and post_pass['finish']>0)
 results['renderPasses']={'raw':raw_pass,'aa':aa_pass,'grade':post_pass}
 br.close()
verify('No browser exceptions or WebGL shader errors',not errors)
(a.out/'visual-regression.json').write_text(json.dumps({'checks':checks,'results':results,'errors':errors},ensure_ascii=False,indent=2))
srv.shutdown()
