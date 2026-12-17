"""Capture consistent camera poses from the actual QA build; no art composites."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import argparse, functools, json, threading

ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('dist',type=Path);ap.add_argument('out',type=Path)
ap.add_argument('--chromium',default='/tmp/chromium')
ap.add_argument('--only',default='')
ap.add_argument('--quality',default='medium')
ap.add_argument('--gate',action='store_true',help='Pause redundant WebGL paints between camera captures')
args=ap.parse_args();args.out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
flags=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
settings={'quality':args.quality,'resolution':.75,'adaptive':False,'weather':'clear','dayTime':.31}
# x,z, dx,dy,dz, focal dx,dy,dz, avatar yaw. Heights relative to player sample.
shots=[
 ('02-face',-420,32,1.96,1.4,.51,0,1.41,0,1.32),
 ('03-player',-420,32,-4.8,2.1,1.15,3,1.75,0,1.6),
 ('04-jungle',-410,22,-11,6,6,10,5,0,1.3),
 ('05-village',-425,31,-12,9,13,7,3,-7,1.25),
 ('06-farm',-335,63,-13,10,17,7,3,-9,1.25),
 ('07-waterfall',-440,-105,10,2,6,-13,15,-.5,-1.5),
 ('08-highlands',-396,115,24,18,32,0,7,0,1.26),
 ('09-ruins',-488,-73,15,7,15,-6,5,-11,-1.7),
 ('10-jungle-port',-169,0,13,7,14,-20,5,1,-1.3),
 ('11-ocean',-58,15,-6,6.8,-19,8,2,1,1.6),
 ('12-ship',-100,0,-12,4.5,-13,0,1.2,0,1.55),
 ('13-island',-43,-82,-27,10,24,0,4,0,1.6),
 ('14-roman-port',150,0,-16,9,12,26,4,0,1.6),
 ('15-streets',263,14,-10,5,14,18,4,2,1.7),
 ('16-market',245,-6,-10,6,19,3,4,-1,1.8),
 ('17-forum',290,7,-24,9,18,11,4,1,1.7),
 ('18-colosseum',335,-57,-34,18,37,0,7,0,1.7),
 ('19-palace',404,17,-22,13,26,13,7,1,1.7),
 ('20-rome-night',290,7,-24,9,18,11,4,1,1.7)
]
# Hand-checked sightlines that do not cut through trees or interiors.
framing={
  '06-farm':[-335,10,47,-335,4,66,55],
  '13-island':[-65,12,-52,-43,4,-82,55],
  '15-streets':[222,4.7,-40,250,6,-43,55],
  '17-forum':[279,5,4,288,7,-16,55],
  '18-colosseum':[375,17,-20,335,11,-57,55],
  '19-palace':[363.5,6.6,20,395,10,17,55],
  '20-rome-night':[279,5,4,288,7,-16,55]
}
want=lambda s: not args.only or any(s.startswith(k) for k in args.only.split(','))
errors=[]; results=[]
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=args.chromium,headless=True,args=flags)
 def context(w=1120,h=680,mobile=False):
  c=br.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
  c.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify('+json.dumps(settings)+'))')
  return c
 def page(c):
  p=c.new_page();p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m: errors.append(m.text[:9000]) if m.type=='error' and 'favicon' not in m.text else None)
  return p
 def snap(p,name):
  p.screenshot(path=str(args.out/(name+'.jpg')),type='jpeg',quality=89,timeout=90000)
  results.append(name);print(name,flush=True)
 cc=context();p=page(cc)
 if want('01-menu'):
  p.goto(url,wait_until='networkidle');snap(p,'01-menu')
 if any(want(s[0]) for s in shots) or any(want(n) for n in ('21-map','22-inventory','23-trade')):
  p.goto(url+'/?mode=survey&test=1',wait_until='domcontentloaded')
  p.wait_for_function('window.__banana?.stats().frames>3',timeout=120000)
  p.evaluate("()=>{__banana.pause(true);document.querySelector('.hud').style.visibility='hidden';document.querySelector('.toast').style.display='none'}")
  if args.gate:
   p.evaluate("""()=>{const r=__banana.renderer,orig=r.render.bind(r);
    let remaining=0;window.__paintWanted=(n=3)=>{remaining=n;};
    r.render=(...v)=>{if(remaining<=0)return;remaining--;return orig(...v);};
   }""")

  for name,*v in shots:
   if not want(name):continue
   p.evaluate('''async ([name,x,z,dx,dy,dz,tx,ty,tz,yaw,frame])=>{
      const b=__banana; if(x<-120)await b.world.ensure('jungle'); if(x>110)await b.world.ensure('rome');
      b.warp(x,z);
      if(name==='06-farm'){
       for(let i=0;i<4;i++){if(!b.ec.buy('land').ok)throw Error('Cannot upgrade farm');}
       if(!b.ec.plant().ok)throw Error('Cannot plant');
       b.advance(25);
       if(b.ec.state.farm.level!==4||!b.ec.state.farm.available)throw Error('Farm not ready');
      }
      b.pause(false);
      // Let registered actors enter the current scene before freezing the pose.
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      if(name==='06-farm'){
       for(let i=0;i<120 && b.scene.getObjectByName('Jungle • Посадка • урожай')?.count!==22;i++)await new Promise(r=>requestAnimationFrame(r));
       if(b.scene.getObjectByName('Jungle • Посадка • урожай')?.count!==22)throw Error('Missing ripe plants');
      }
      b.pause(true);const py=Math.max(b.controller.position.y,.3);
      if(name==='12-ship'){b.boat.x=x;b.boat.z=z;b.boat.yaw=1.30;}
      b.controller.yaw=yaw;b.camera.position.set(x+dx,Math.max(py+dy,b.world.height(x+dx,z+dz)+1.2),z+dz);
      b.camera.lookAt(x+tx,py+ty,z+tz);b.camera.fov=52;
      if(frame){b.camera.position.set(...frame.slice(0,3));b.camera.lookAt(...frame.slice(3,6));b.camera.fov=frame[6];}
      b.camera.updateProjectionMatrix();
      if(name==='20-rome-night')localStorage.setItem('banana-imperium/visual-capture-night','1');
      window.__paintWanted?.();
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   }''',[name,*v,framing.get(name)])
   if name=='20-rome-night':
    p.evaluate("localStorage.setItem('banana-imperium/settings',JSON.stringify({...JSON.parse(localStorage.getItem('banana-imperium/settings')),dayTime:.84}));")
    # Change time through the ordinary survey setting (init_script seeds default on reload).
    p.evaluate("__banana.open('settings')")
    p.get_by_role('slider',name='Время суток',exact=True).evaluate("(e)=>{e.value='.84';e.dispatchEvent(new Event('input',{bubbles:true}));}")
    p.evaluate("__banana.close();__banana.pause(true);window.__paintWanted?.(4)")
   snap(p,name)
  if any(want(n) for n in ('21-map','22-inventory','23-trade')):
   p.evaluate('''()=>{__banana.warp(245,-6);__banana.pause(true);document.querySelector('.hud').style.visibility='visible';
    const b=__banana,y=b.controller.position.y;b.camera.position.set(232,y+5,5);b.camera.lookAt(252,y+2,-9);window.__paintWanted?.(3);
   }''')
   for name,id,title in (('21-map','map','Карта мира'),('22-inventory','inventory','Сумка'),('23-trade','merchant','Торговля')):
    if not want(name): continue
    p.evaluate("([id])=>__banana.open(id,id==='merchant'?{merchant:'market'}:{})",[id])
    p.get_by_role('heading',name=title,exact=True).wait_for(timeout=45000);snap(p,name)
   p.close()
 if want('24-mobile'):
  mobile=context(412,852,True);p=page(mobile)
  p.goto(url+'/?mode=survey&test=1',wait_until='domcontentloaded')
  p.wait_for_function('window.__banana?.stats().frames>3',timeout=120000)
  snap(p,'24-mobile')
 br.close()
(args.out/'capture.json').write_text(json.dumps({'screenshots':results,'settings':settings,'errors':errors},ensure_ascii=False,indent=2))
if errors: raise SystemExit(1)
