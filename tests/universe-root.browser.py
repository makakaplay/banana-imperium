"""Headless Chromium smoke via the browser entry point; no physical-device claims."""
from pathlib import Path
import json,os,sys,subprocess,time,socket
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa/universe-root'
OUT.mkdir(parents=True,exist_ok=True)
PORT=42103
runtime=ROOT.parent/'banana-browser-runtime'
url=f'http://127.0.0.1:{PORT}/'
server=[str(ROOT/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(PORT)]
if len(sys.argv)>1:
 dist=Path(sys.argv[1]).resolve();assert (dist/'index.html').is_file(),dist
 server=['node','--input-type=module','-e',"import {createRelay} from './server/coop.mjs'; createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')",str(dist),str(PORT)]
with subprocess.Popen(server,cwd=ROOT,stdout=(OUT/'server.log').open('w'),stderr=subprocess.STDOUT) as proc:
 try:
  for i in range(120):
   try:
    with socket.create_connection(('127.0.0.1',PORT),.3): break
   except OSError: time.sleep(.2)
  with sync_playwright() as pw:
   br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME',str(runtime/'chromium')),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   ctx=br.new_context(viewport={'width':960,'height':650})
   ctx.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false,bindings:{map:"KeyL"},miniMap:true}));')
   p=ctx.new_page();errors=[]
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('pageerror',lambda e: print('pageerror',str(e),flush=True))
   def console(msg):
    if msg.type=='error' and 'favicon' not in msg.text:
     errors.append(msg.text);print('console error',msg.text,flush=True)
   p.on('console',console)
   p.goto(url+'?test=1')
   p.get_by_role('button',name='Новая игра',exact=True).click()
   try:p.wait_for_function('!!window.__banana',timeout=45000)
   except Exception:
    print('failure UI',p.locator('body').inner_text()[-1000:],flush=True);raise
   p.wait_for_timeout(250)
   p.locator('.universe-mini').wait_for(timeout=60000)
   p.keyboard.press('m');p.wait_for_timeout(100)
   assert not p.get_by_role('searchbox',name='Поиск места на карте').is_visible()
   p.keyboard.press('l')
   search=p.get_by_role('searchbox',name='Поиск места на карте')
   search.wait_for()
   search.fill('Форум');assert p.locator('.map-results').get_by_role('button',name='Форум',exact=True).is_visible()
   search.fill('Теперь ничего');assert p.get_by_text('Ничего не найдено').is_visible()
   p.keyboard.press('Escape')
   p.get_by_role('button',name='Открыть карту мира').click(timeout=15000)
   search.wait_for()
   p.keyboard.press('Escape')
   assert p.evaluate("()=>{const c=document.querySelector('#viewport');const e=new Event('webglcontextlost',{cancelable:true});c.dispatchEvent(e);return e.defaultPrevented}")
   p.get_by_text('Браузер потерял связь с графикой',exact=False).wait_for()
   p.evaluate("document.querySelector('#viewport').dispatchEvent(new Event('webglcontextrestored'))")
   assert p.locator('.universe-gpu-notice').count()==0
   # Deliberately lose this context using the real WebGL extension when available.
   available=p.evaluate("""()=>{const gl=__banana.renderer.getContext();const ext=gl.getExtension('WEBGL_lose_context');
    window.qaRestore=ext?()=>ext.restoreContext():null;if(ext)ext.loseContext();return !!ext}""")
   if available:
    p.locator('.universe-gpu-notice').wait_for(timeout=15000)
    p.evaluate('window.qaRestore()')
    p.locator('.universe-gpu-notice').wait_for(state='detached',timeout=20000)
    count=p.evaluate('__banana.stats().frames')
    p.wait_for_function('count=>__banana.stats().frames>count',arg=count)
   p.screenshot(path=str(OUT/'desktop-game.png'),timeout=20000)
   assert errors==[], errors
   print(json.dumps({'browser':br.version,'passed':['new world rendered','minimap','remapped M to L','map search','context events pause and restore'],'realWebglContextLoss':available,'errors':errors},ensure_ascii=False))
   br.close()
 finally:
  proc.terminate()
