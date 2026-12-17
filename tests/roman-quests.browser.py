"""VITE_QA=1 npm run build -- --outDir /tmp/roman-test
BANANA_CHROME=... python tests/roman-quests.browser.py /tmp/roman-test /tmp/roman-captures
Only the initial place and test purse are staged. Actual movement and race
use the game controller and time. Mute GPU draws for long input loops on
headless SwiftShader. Only live rendered frames are used for screenshots.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,os,json
dist=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(dist)))
url=f'http://127.0.0.1:{server.server_port}/?test=1'
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-renderer-backgrounding'])
  p=br.new_page(viewport={'width':830,'height':520},has_touch=True)
  p.set_default_timeout(39000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
  p.add_init_script('''localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.71,adaptive:false,shadows:false,reduceFlashes:true,reduceMotion:true}));''')
  p.goto(url)
  def js(expr):return p.evaluate('()=>'+expr)
  def trace():return js('''[__banana.controller.position.toArray(),document.querySelector('.prompt')?.textContent,document.querySelector('.toast')?.textContent,__banana.roman?.state.quests,__banana.adventure?.state.live.race]''')
  def wait(expr,timeout=24000):
   try: p.wait_for_function(expr,timeout=timeout)
   except:
    print('FAIL',expr,errors,trace(),flush=True)
    raise
  def shot(name,yaw=3.1415,pitch=.24,distance=6):
   p.evaluate('''async ([yaw,pitch,d])=>{
     const g=__banana;g.controller.snapCamera(yaw,pitch,d);g.renderer.render=window.realRender;
     for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r))
    }''',[yaw,pitch,distance])
   p.screenshot(path=str(out/(name+'.jpg')),quality=91)
   js('{__banana.renderer.render=()=>{}}')
   print('CAPTURE',name,flush=True)
  def drive(*points,race=False):
   result=p.evaluate('''async ([points,race])=>{
    const g=__banana,c=g.controller,p=c.position,hitch=g.transport.mounted
    const speed=g.transport.speed||8
    let meters=0
    for(const [x,z,r=.38] of points){
      let stalls=0,limit=900
      for(;;){
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
        if(d<=r)break
        const sy=Math.sin(c.cameraYaw),cy=Math.cos(c.cameraYaw),v=Math.min(1,d/(speed*(race?.19:hitch?.31:.11)))
        c.input.forward=v*(sy*dx+cy*dz)/d;c.input.right=v*(-cy*dx+sy*dz)/d;c.input.sprint=true
        const ox=p.x,oz=p.z
        if(race)await new Promise(r=>requestAnimationFrame(r))
        else{
         c.update(1/30)
         if(hitch)g.transport.update(1/30,{position:p,yaw:c.yaw,state:c.state,active:true,garage:g.adventure.state.garage,distance:36})
        }
        let m=Math.hypot(ox-p.x,oz-p.z);meters+=m
        stalls=m<.0005?stalls+1:0
        if(stalls>12||--limit<0){c.clear();return [false,p.toArray(),x,z,d,meters,hitch,c.rideSpeed]}
      }
    }
    c.clear();return [true,meters]
   }''',[points,race])
   assert result[0],(result,trace())
  def action(task,step,beat=False):
   active='__banana.romanActivities.nearest(__banana.controller.position)'
   wait(f'{active}?.id==="{task}" && {active}?.step==={step}')
   if step:wait(f'__banana.romanAPI.time-__banana.roman.state.quests.tasks.{task}.last>.21')
   if beat:wait(active+'?.green')
   p.keyboard.press('KeyE')
   wait(f'(__banana.roman.state.quests.tasks.{task}?.step==={step+1})||__banana.roman.state.quests.completed.{task}',6000)
  p.get_by_role('button',name='Новая игра',exact=True).click()
  wait('window.__banana?.roman?.ready && __banana.stats().frames>1',90000)
  p.evaluate('''async ()=>{const g=__banana;await g.world.ensure('rome');g.ec.state.money=560;g.warp(161,1.8);window.realRender=g.renderer.render.bind(g.renderer);g.renderer.render=()=>{};}''')
  wait('__banana.romanActivities')
  # Independent scripted sweep: area changes and legacy sold counter are
  # staged. All quest actions and both company purchases use real ledgers.
  if '--story' in sys.argv:
   import subprocess
   catalog=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {ROMAN_TASKS as a} from './src/roman-quests.js'; console.log(JSON.stringify(a))"],cwd=Path(__file__).resolve().parents[1]))
   js('''{const g=__banana,e=g.ec.state;e.money=1600;e.stats.sold=30;e.containers.bag.ordinary=17;
     for(const [op,...args] of [['fund','wallet',700],['buy','farm'],['buy','romePort']]){
       const response=g.tycoon.run(op,['shared',...args]);if(!response.ok)throw Error(response.message)
     }
   }''')
   def warp(x,z):
    p.evaluate('''async ([x,z])=>{
      const g=__banana,r=z>70&&x<300?'ostia':x>490?(z<0?'capua':'pompei'):'rome'
      await g.world.ensure(r);g.warp(x,z)
      for(let i=0;i<2;i++)await new Promise(r=>requestAnimationFrame(r))
    }''',[x,z])
   def cross(enter):
    if enter:warp(389,17)
    else:drive([740,-383.4])
    a=js("__banana.romanAPI.run('venue."+('enter' if enter else 'exit')+"',['palace'])")
    assert a['ok'],(a,trace())
    wait('__banana.romanRoom()'+('==="palace"' if enter else '==null'),19000)
   def eligible(q):
    return not q.get('trial') and all(not t.get('served') and t.get('requires') not in ('ticket','fish','race','contract') for t in q['steps'])
   ordered=[q for q in catalog if eligible(q)]
   for q in sorted(ordered,key=lambda t:t.get('chapter',5.5)):
    for i,pt in enumerate(q['steps']):
     if pt.get('room'):
      cross(True)
      if q['id']=='relic':drive([740,-390],[746.7,-390],[747,-395])
      else:drive([740,-393.7])
      if q['id']=='audience' and i==1:shot('audience',3.1415,.2,3.8)
     else:warp(pt['x'],pt['z'])
     print('STEP',q['id'],i,flush=True)
     action(q['id'],i,pt.get('beat'))
     if pt.get('room'):
      if q['id']=='relic':drive([746.7,-390],[740,-390])
      cross(False)
   assert js('__banana.roman.state.quests.chapter===8')
   assert js('Object.keys(__banana.roman.state.quests.completed).length')==len(ordered)
   assert js('__banana.save(true)')!=False
   reward=js('__banana.ec.state.money')
   p.reload();p.get_by_role('button',name='Продолжить',exact=True).click()
   wait('window.__banana?.roman?.ready')
   assert js('__banana.ec.state.money')==reward
   assert js('__banana.roman.state.quests.chapter===8')
   assert js('Object.keys(__banana.roman.state.quests.completed).length')==len(ordered)
   assert not errors,errors
   print('PASS staged travel: 8 chapters,',len(ordered)-8,'jobs, two company premises, vault, palace visits and save/reload; zero JS errors')
   br.close()
   sys.exit(0)
  js("__banana.open('roman',{tab:'quests'})")
  wait('document.querySelector(".re-orders")')
  for w,h in [(350,760),(830,520)]:
   p.set_viewport_size({'width':w,'height':h})
   for section in ['story','rome','ostia','pompei','capua','arena','circuit']:
    p.locator('[data-roman-section="'+section+'"]').tap()
    assert js('document.querySelector(".sheet-body").scrollWidth<=document.querySelector(".sheet-body").clientWidth+2')
   if w==350:p.screenshot(path=str(out/'journal.jpg'),quality=92)
  print('PASS 7 sections × 2 touch viewports',flush=True)
  p.keyboard.press('Escape')
  action('stranger',0);drive([239,-1]);action('stranger',1);drive([283,2]);action('stranger',2)
  assert js('__banana.roman.state.quests.chapter===1 && __banana.ec.state.money===576')
  print('PASS Rome harbour → market → forum via controller, 16 den.',flush=True)
  drive([310,-18],[316,-24],[335,-25],[335,-40],[335,-47])
  shot('colosseum')
  drive([329,-52]);action('coconuts',0)
  for i,t in enumerate([(329,-56),(335,-54),(341,-56)]):
   drive(t);action('coconuts',i+1,True)
  print('PASS three timed throws',flush=True)
  drive([341,-52]);action('hurdles',0)
  for i,t in enumerate([(344,-57),(335,-62),(326,-57)]):
   drive(t);wait('!__banana.controller.state.airborne')
   p.keyboard.press('Space')
   wait(f'__banana.roman.state.quests.tasks.hurdles?.step==={i+2}',4000)
   wait('!__banana.controller.state.airborne')
  drive([335,-53]);action('hurdles',4)
  print('PASS three actual Space jumps auto-recognised',flush=True)
  drive([329,-62]);action('rhythm',0)
  for i,t in enumerate([(335,-59),(340,-60),(335,-54)]):
   drive(t);action('rhythm',i+1,True)
  drive([341,-62]);action('relay',0)
  for i,t in enumerate([(327,-57),(343,-57),(335,-52)]):
   drive(t);action('relay',i+1)
  print('PASS concert and solo torch relay',flush=True)
  drive([335,-25],[316,-24],[277,14],[274,11],[254.65,-5.02])
  assert js("__banana.adventure.run('garage.acquire',['chariot']).ok")
  wait('__banana.transport.near(__banana.controller.position)?.startsWith("Сесть")')
  p.keyboard.press('KeyV');wait('__banana.transport.id==="chariot" && __banana.controller.rideSpeed>13')
  drive([255,-5],[300,11],[313,24],[348,52],[362,67],[375,78],[387,90])
  assert js('__banana.transport.mounted')
  shot('hippodrome',1.57,.14,6)
  routes={'hippodrome':[[412,90],[436,90],[444,94],[446,100],[443,107],[436,110],[409,110],[385,110],[378,107],[375,100],[378,93],[387,90]],
   'slalom':[[422,108.7],[435,111.2],[443,107],[446,100],[444,94],[436,90],[423,91.3],[410,88.7],[397,91.3],[385,90],[378,93],[375,100],[378,107],[385,110],[397,108.7],[409,110]]}
  for name,points in routes.items():
   if name=='slalom':drive([378,93],[375,100],[378,107],[385,110],[409,110])
   p.keyboard.press('KeyE');wait('__banana.adventure.state.live.race.host?.id==="'+name+'"',5000)
   wait('__banana.scene.getObjectByName("Соперница • Флавия")')
   wait('__banana.adventure.now()>=__banana.adventure.state.live.race.host.start')
   drive(*[[x,z,1.55] for x,z in points],race=True)
   wait('__banana.adventure.state.best.'+name+'?.host',4500)
   print('PASS real-time race',name,js('__banana.adventure.state.best.'+name+'.host'),'ms',flush=True)
  reward=js('__banana.ec.state.money')
  assert js('__banana.save(true)')!=False
  p.reload()
  p.get_by_role('button',name='Продолжить',exact=True).click()
  wait('window.__banana?.roman?.ready')
  assert js('__banana.ec.state.money')==reward
  assert js('Object.keys(__banana.roman.state.quests.completed).length')==5
  assert js('!!__banana.adventure.state.best.slalom?.host')
  assert not errors,errors
  print('PASS reload: balance, all four arena trials, story and course records; zero JS errors',flush=True)
  br.close()
finally:server.shutdown()
