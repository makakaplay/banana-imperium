"""Title and renderer-independent settings; catalog and touch HUD use real QA builds.
Run: BANANA_CHROME=... python tests/universe-ui.browser.py dist qa/universe-ui/verified
Add --before for a matched 2.9.0 reference or --title for a light menu-only smoke.
"""
import argparse,json,os,sys,threading,functools
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('dist');ap.add_argument('out',type=Path);ap.add_argument('--before',action='store_true');ap.add_argument('--title',action='store_true');ap.add_argument('--url')
args=ap.parse_args();out=args.out;out.mkdir(parents=True,exist_ok=True)
class Host(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
if args.url:origin=args.url
else:
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Host,directory=str(Path(args.dist).resolve())))
 threading.Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}/'
root=Path(__file__).resolve().parents[2]
chrome=Path(os.environ.get('BANANA_CHROME',str(root/'banana-browser-runtime/chromium')))
os.environ['LD_LIBRARY_PATH']=str(chrome.parent)+':'+os.environ.get('LD_LIBRARY_PATH','')
errors=[];checks=[]
def verify(test,label):
 if not args.before:assert test,label
 print('PASS' if test else 'BASELINE',label,flush=True)
 if test:checks.append(label)
def shot(page,name):
 page.wait_for_timeout(225)
 page.screenshot(path=str(out/(name+'.png')),animations='disabled')
def visible(p,sel):
 return p.evaluate("""sel=>[...document.querySelectorAll(sel)].filter(n=>n.getClientRects().length).map(n=>{const r=n.getBoundingClientRect();return [n.textContent||n.getAttribute('aria-label'),...[r.x,r.y,r.width,r.height].map(Math.round)]})""",sel)
def boxes(buttons,w,h):
 for i,(_,x,y,a,b) in enumerate(buttons):
  if x < -1 or y < -1 or x+a>w+1 or y+b>h+1 or a<43 or b<43:return False
  for _,l,t,c,d in buttons[i+1:]:
   if min(x+a,l+c)-max(x,l)>1 and min(y+b,t+d)-max(y,t)>1:return False
 return True
def btn(p,name):return p.get_by_role('button',name=name,exact=True)
def no_three(p):
 return not p.evaluate(r"performance.getEntriesByType('resource').some(e=>/three-|three\.js|\.glb|\/game[.-]/i.test(e.name))")
def check_archive(p,touch,w):
 btn(p,'Меню').click();btn(p,'Сохранить').click()
 verify('Последнее сохранение' in p.locator('.sheet-body').inner_text(),'Pause reports last save')
 btn(p,'Главное меню').click();btn(p,'Продолжить').wait_for()
 for width,height in ([(390,844),(320,568),(844,390),(568,320)] if touch else [(1280,720),(1366,768)]):
  p.set_viewport_size(dict(width=width,height=height));shot(p,'resume-'+str(width))
  controls=visible(p,'.menu button')
  verify(len(controls)==8 and boxes(controls,width,height),'Returning menu fits '+str((width,height)))
 p.set_viewport_size(dict(width=w,height=844 if touch else 720))
 btn(p,'Новая игра').click()
 p.get_by_label('Название мира').fill('Новый порт')
 btn(p,'Отмена').click()
 p.keyboard.press('Escape')
 btn(p,'Сохранённые миры').click()
 latest=p.locator('.world-card.latest')
 latest.wait_for()
 verify('Дата неизвестна' not in latest.inner_text(),'Save has date')
 latest.get_by_role('button',name='Переименовать').click()
 name='Лазурь <b>первая</b>'
 p.get_by_label('Название мира').fill(name);btn(p,'Сохранить имя').click()
 latest.locator('strong').filter(has_text=name).wait_for()
 verify(latest.locator('strong b').count()==0,'Renamed world treated as text')
 with p.expect_download(timeout=32000) as transfer:latest.get_by_role('button',name='Скачать копию').click()
 raw=transfer.value.path().read_bytes();saved=json.loads(raw)
 verify(saved.get('name')==name and saved.get('kind')=='normal','Exported local world')
 latest.get_by_role('button',name='Переименовать').click()
 p.get_by_label('Название мира').fill('Мраморная бухта');btn(p,'Сохранить имя').click()
 latest.locator('strong').filter(has_text='Мраморная бухта').wait_for()
 p.once('dialog',lambda dialog:dialog.accept())
 p.locator('.world-create input[type=file]').set_input_files({'name':'test.json','mimeType':'application/json','buffer':raw})
 latest.locator('strong').filter(has_text=name).wait_for()
 verify(name in latest.inner_text(),'Imported world restored the exported name')
 btn(p,'Создать копию').click()
 p.get_by_label('Название копии').fill('Отдельная копия')
 btn(p,'В архив').click()
 p.locator('.world-card strong').filter(has_text='Отдельная копия').wait_for()
 verify('Отдельная копия' in p.locator('.world-shelf').inner_text(),'Named archive snapshot created')
 p.locator('.world-backups summary').click()
 verify(p.locator('.world-backups .world-card').count()>0,'Recovery choices visible')
 shot(p,'world-library-'+str(w))
 p.locator('.world-backups summary').click()
 p.locator('.world-card').filter(has_text='Отдельная копия').get_by_role('button',name='Удалить',exact=True).click()
 btn(p,'Отмена').click()
 verify(p.locator('.world-confirm').count()==0 and 'Отдельная копия' in p.locator('.world-shelf').inner_text(),'Cancel deletion preserves the archived copy')
 p.keyboard.press('Escape')
 verify(p.locator('.sheet-body').evaluate('el=>el.childElementCount===0'),'Closing a panel releases its children')

with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 def client(w,h,touch,world=False):
  p=br.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion='reduce').new_page()
  p.set_default_timeout(32000 if world else 16000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and 'favicon' not in msg.text and '404' not in msg.text else None)
  if world:
   p.add_init_script("""localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.85,adaptive:false,shadows:"off",post:"off",aa:"off",reduceMotion:true}));""")
  return p
 for touch,sizes in [(False,[(1440,900),(1024,768),(1280,720)]),(True,[(390,844),(320,568),(360,640),(768,1024),(844,390),(568,320)])]:
  p=client(*sizes[0],touch);p.goto(origin+'?test=1');p.locator('.menu').wait_for()
  for w,h in sizes:
   p.set_viewport_size(dict(width=w,height=h));shot(p,'title-'+str(w))
   buttons=visible(p,'.menu button')
   verify(len(buttons)>=7 and boxes(buttons,w,h),'Menu taps visible, non-overlapping and >=44px '+str((w,h))+' '+str(buttons))
  verify(no_three(p),'No 3D in title')
  p.set_viewport_size(dict(width=sizes[0][0],height=sizes[0][1]))
  btn(p,'Настройки').click();p.get_by_role('heading',name='Настройки',exact=True).wait_for()
  shot(p,'settings-'+str(sizes[0][0]))
  verify(p.get_by_label('Качество графики',exact=True).locator('option[value=cinematic]').count()==1,'Cinematic preset')
  if not args.before:
   verify(no_three(p),'No 3D in settings')
   verify(p.locator('.binding-row').count()==14,'Movement, camera actions and shortcuts remappable')
   p.get_by_label('Качество графики',exact=True).select_option('cinematic')
   p.wait_for_function('document.querySelector("select[aria-label=Постобработка]").value==="cinematic"')
   p.get_by_label('Минимальный интерфейс',exact=True).check()
   p.get_by_label('Инверсия камеры по вертикали',exact=True).check()
   for label,x in [('Размер кнопок',1.25),('Непрозрачность кнопок',.45),('Окружающие звуки',.2)]:
    p.get_by_label(label,exact=True).evaluate('(el,x)=>{el.value=x;el.dispatchEvent(new Event("input",{bubbles:true}))}',x)
   btn(p,'Переназначить: Карта').click();p.keyboard.press('KeyW')
   verify(p.locator('.binding-note').inner_text()!='','Reserved movement key rejected')
   btn(p,'Переназначить: Карта').click();p.keyboard.press('KeyL')
   s=p.evaluate("JSON.parse(localStorage.getItem('banana-imperium/settings'))")
   verify(s['bindings']['map']=='KeyL' and s['ambient']==.2 and s['minimalHud'] and s['invertCamera'] and s['touchScale']==1.25 and s['touchOpacity']==.45,'Preferences and valid remap persisted')
   p.keyboard.press('Escape');btn(p,'Сохранённые миры').click()
   p.locator('.sheet[data-panel=load]').wait_for();shot(p,'saves-'+str(sizes[0][0]))
   verify(p.locator('.sheet-body').evaluate('(n)=>n.scrollWidth<=n.clientWidth+1'),'Saved worlds fit')
   p.keyboard.press('Escape')
   verify(p.evaluate("document.activeElement.textContent.includes('Сохранённые миры')"),'Menu focus restored')
  p.context.close()
 if not args.title:
  for w,h,touch in [(1280,720,False),(390,844,True)]:
   p=client(w,h,touch,True);p.goto(origin+'?mode=normal&test=1')
   p.wait_for_function('window.__banana?.stats().frames>1 && window.__banana?.sweet?.ready',timeout=120000)
   for width,height in ([(w,h),(320,568),(844,390),(568,320)] if touch else [(w,h),(900,580)]):
    p.set_viewport_size(dict(width=width,height=height));shot(p,'hud-'+str(width))
    buttons=visible(p,'.hud-buttons button,.touch-actions button,.stick,.prompt,.comfort-build-hud')
    verify(boxes(buttons,width,height),'HUD target sizes and overlap '+str(width)+' '+str(buttons))
   p.set_viewport_size(dict(width=w,height=h))
   p.evaluate("""()=>{const t=__banana;t.ec.state.money=10000;t.warp(-441,42.5);t.sweet.run('plotBuy',['jungle']);}""")
   btn(p,'Строить').wait_for(timeout=40000);btn(p,'Строить').click()
   p.locator('.cb-stage canvas').wait_for();p.wait_for_timeout(900);shot(p,'studio-'+str(w))
   if not args.before:
    def action(name):p.locator('[data-action="'+name+'"]').click()
    action('search');field=p.get_by_label('Поиск по каталогу')
    field.fill('xyzнебывает')
    verify(p.locator('.cb-empty').is_visible(),'Empty catalog results explained')
    field.fill('СтУЛ')
    p.locator('[data-card="chair"]').wait_for()
    p.locator('[data-card="chair"]').click();action('favorite');action('cancel');action('favorites')
    verify(p.locator('[data-card="chair"]').count()==1,'Search and favorite across categories')
    shot(p,'favorites-'+str(w))
    action('exit');btn(p,'Строить').click();action('favorites')
    verify(p.locator('[data-card="chair"]').count()==1,'Favorite persists across studio sessions')
    p.locator('[data-card="chair"]').click();action('confirm')
    verify(p.evaluate("__banana.sweet.state.build.owned.jungle.objects[0].kind==='chair'"),'Placement from favorites uses the real ledger')
    action('undo')
    verify(p.evaluate("__banana.sweet.state.build.owned.jungle.objects.length===0"),'Undo restored ledger')
    action('exit')
    check_archive(p,touch,w)
   p.context.close()
 br.close()
verify(not errors,'No browser errors '+str(errors))
(out/'ui-checks.json').write_text(json.dumps({'checks':checks,'errors':errors},indent=2,ensure_ascii=False))
if not args.url:server.shutdown()
