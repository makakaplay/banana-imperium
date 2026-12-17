from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,os
root=Path(sys.argv[1]).resolve(); strict='--strict' in sys.argv
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=s.serve_forever,daemon=True).start()
errors=[]; problems=[]
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.environ.get('BANANA_CHROME','/tmp/lw-chrome/chromium'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=br.new_page(viewport={'width':1160,'height':815})
  p.set_default_timeout(37000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text else None)
  p.add_init_script('''localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.65,adaptive:false,shadows:false}));''')
  p.goto(f'http://127.0.0.1:{s.server_port}/?test=1')
  def btn(title):return p.get_by_role('button',name=title,exact=True)
  def bounds():return p.evaluate('''()=>{
    const s=document.querySelector('.sheet'), b=s.querySelector('.sheet-body'), h=s.querySelector('.sheet-head'), c=h.querySelector('button.close');const r=s.getBoundingClientRect(),q=c.getBoundingClientRect();
    const focused=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);
    return {within:r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5,fit:b.scrollWidth<=b.clientWidth+1,visibleClose:c.contains(focused),frame:getComputedStyle(s).borderRadius};
  }''')
  btn('Новая игра').click()
  for w,h in [(1160,815),(768,440),(390,780),(320,580)]:
   p.set_viewport_size({'width':w,'height':h})
   for label in ('События мира','Моя империя','Карта','Наш дом'):
    btn(label).click()
    p.get_by_role('heading',name={'Карта':'Карта мира'}.get(label,label),exact=True).wait_for()
    out=bounds();print((w,h),label,out,flush=True)
    if not all(out[x] for x in ('within','fit','visibleClose')):problems.append(((w,h),label,out))
    if label=='Моя империя':
     a=p.locator('[data-tab="production"]')
     a.wait_for()
     rows=a.evaluate('''e=>{const n=[...e.childNodes].find(x=>x.nodeType===3&&x.textContent.trim());if(!n)return 0;const r=new Range();r.selectNodeContents(n);return r.getClientRects().length;}''')
     if rows>1:problems.append(((w,h),label,'label line breaks',rows))
    p.keyboard.press('Escape')
  print('PROBLEMS',problems,'JS',errors,flush=True)
  assert not errors,errors
  if strict:assert not problems,problems
finally:s.shutdown()
