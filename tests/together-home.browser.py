"""2.9 shared home UI checks against VITE_QA=1. Real localhost invitation and
IndexedDB. WebGL draws on demand; keyboard/arrow taps are synthetic browser
events, not injected reducer scores. No real mobile or latency benchmark."""
import json,os,subprocess,sys,time,urllib.request,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
dist=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
port=os.getenv('TF_HOME_PORT','5862');url=f'http://127.0.0.1:{port}/';errors=[]
s=subprocess.Popen(['node','--input-type=module','-e',"""import {createRelay} from './server/coop.mjs';
 createRelay({root:process.argv[1]}).listen(+process.argv[2],'127.0.0.1')""",str(dist),port],cwd=base)
def button(p,t):return p.get_by_role('button',name=t,exact=True)
def wait(p,where,ms=23000):p.wait_for_function(where,timeout=ms)
def album(p,expr):
 for _ in range(120):
  if p.evaluate('async ()=>(await __banana.togetherAPI.album.list())'+expr):return
  p.wait_for_timeout(100)
 raise AssertionError('Album UI not ready: '+expr)
def both(expr):
 for p in (h,g):wait(p,expr)
def tap(p,t):
 a=button(p,t)
 if p==g:a.tap()
 else:a.click()
def thumb(p,tab):
 p.locator('[data-tf-tab='+tab+']').click()
 p.locator('[data-tf-home='+tab+']').wait_for()
 assert p.evaluate('''() => {const e=document.querySelector('.modal:not([hidden]) .sheet-body');return e.scrollWidth<=e.clientWidth+2}''')
def shot(p,name):
 p.evaluate('()=>{window.tfDraw=true;const t=__banana;t.renderer.render(t.scene,t.camera);window.tfDraw=false;}')
 p.screenshot(path=str(out/(name+'.jpg')),type='jpeg',quality=92)
def log(*a):print('PASS',*a,flush=True)
try:
 for _ in range(90):
  try:urllib.request.urlopen(url,timeout=.25).close();break
  except OSError:time.sleep(.12)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling'])
  def client(mobile=False):
   p=br.new_context(viewport={'width':390,'height':783} if mobile else {'width':1024,'height':680},has_touch=mobile,is_mobile=mobile).new_page()
   p.set_default_timeout(10000)
   p.add_init_script('''localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.7,adaptive:false,post:"off",shadows:false}));
    Object.defineProperty(window,"__banana",{configurable:true,set(v){
     Object.defineProperty(window,"__banana",{value:v,writable:true,configurable:true});
     const draw=v.renderer.render.bind(v.renderer);v.renderer.render=(...args)=>{if(window.tfDraw)draw(...args)};
    }});''')
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   return p
  h,g=client(),client(True)
  try:
   h.goto(url+'?test=1')
   tap(h,'Играть вдвоём');tap(h,'Создать комнату')
   link=h.get_by_label('Приглашение').input_value(timeout=60000)
   button(h,'Вернуться в игру').click(timeout=65000)
   g.goto(link+'&test=1');g.get_by_label('Розовая',exact=True).check()
   button(g,'Войти по коду').tap(timeout=60000)
   for p in (h,g):
    wait(p,"window.__banana?.together?.ready && __banana.coop?.peer?.duo",90000)
    p.evaluate('([x,z])=>__banana.warp(x,z)',[-424,33 if p==h else 34.16])
   both("__banana.duo.possible('hug')")
   h.keyboard.press('KeyH');tap(g,'Вместе')
   thumb(h,'goals');h.locator('.tfh-form input').fill('Вечер на террасе');tap(h,'Добавить цель')
   both('__banana.together.state.home.goals.length===1')
   thumb(g,'goals');tap(g,'Готово');both('__banana.together.state.home.goals[0].done')
   thumb(g,'calendar');g.locator('.tfh-form .tfh-entry').fill('Своё событие')
   g.get_by_label('Календарь',exact=True).select_option('day')
   g.get_by_label('Дата события').fill('2');tap(g,'Добавить')
   both('__banana.together.state.home.calendar[0]?.date==="2"')
   thumb(h,'history');h.locator('.tfh-form input').fill('Первые каникулы в джунглях');tap(h,'Записать')
   both('__banana.together.state.home.memories.some(m=>m.note)')
   shot(g,'calendar-mobile')
   log('Custom goal host → guest completion; guest calendar; manual note.')
   if not os.getenv('TF_HOME_FAST'):
    thumb(h,'games');thumb(g,'games')
    h.locator('[data-tf-game=tic]').click();tap(g,'Сыграть')
    for i,x in enumerate([0,3,1,4,2]):
     p=g if i%2 else h
     target=p.locator('[data-tf-cell="'+str(x)+'"]:enabled')
     if p==g:target.tap()
     else:target.click()
     both(f'__banana.together.state.home.game?.moves.length==={i+1}')
    both('__banana.together.state.home.game?.phase==="done"')
    tap(h,'Другая игра');both('!__banana.together.state.home.game')
    log('5 alternating keyboard/mouse + touch turns to victory.')
    h.locator('[data-tf-tab=dance]').click();tap(h,'Открыть танцевальное испытание')
    h.get_by_label('Танец',exact=True).select_option('waltz')
    tap(h,'Вызвать на танец');tap(g,'Сыграть')
    both('__banana.together.state.home.game?.phase==="play"')
    for p in (h,g):
     p.locator('.tfh-rhythm-live').wait_for()
     p.evaluate("""mobile=>{
      let i=0;
      function hit(){
       const t=__banana,q=t.together.state.home.game;
       if(!q||q.phase!=='play'||i===12){return;}
       if(t.togetherAPI.time>=q.start+(i+1)*q.duration/13){
        const b=document.querySelector('.tfh-now[data-tf-arrow]');
        if(b){
         if(mobile)b.click();
         else window.dispatchEvent(new KeyboardEvent('keydown',{code:['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'][+b.dataset.tfArrow],bubbles:true}));
         i++;
        }
       }
       requestAnimationFrame(hit);
      }
      requestAnimationFrame(hit);
     }""",p==g)
    wait(h,'__banana.duo.action==="waltz"&&__banana.duo.elapsed>400')
    shot(h,'dance-pad');shot(g,'dance-touch')
    for p in(h,g):wait(p,'__banana.together.state.home.game?.phase==="done"',36000)
    result=[p.evaluate('__banana.together.state.home.record') for p in (h,g)]
    assert result[0]==result[1] and result[0]['both']>=6,result
    log('Shared rhythm score',result[0])
   thumb(g,'album');tap(g,'Войти в фоторежим');tap(g,'В кадр')
   g.locator('.tfh-photo-more summary').tap()
   g.get_by_label('Категория снимка',exact=True).select_option('pets')
   g.get_by_label('Цветовой фильтр').select_option('honey')
   g.get_by_label('Мягкие края на фото').check()
   g.get_by_label('Таймер снимка').select_option('3')
   g.locator('.tfh-photo-more summary').tap()
   g.evaluate('window.tfDraw=true');tap(g,'Снимок')
   album(g,'.length===1')
   g.evaluate('window.tfDraw=false')
   tap(g,'Выйти');tap(g,'Вместе');thumb(g,'album');tap(g,'Изменить')
   g.get_by_label('Подпись',exact=True).fill('Пара путешественников')
   g.get_by_label('Рамка',exact=True).select_option('1')
   g.get_by_label('Связать с записью').select_option(label='Первые каникулы в джунглях')
   tap(g,'Сохранить')
   album(g,'[0]?.caption==="Пара путешественников"')
   assert h.evaluate('async ()=>!(await __banana.togetherAPI.album.list()).length')
   shot(g,'album-mobile')
   with g.expect_download() as save:
    tap(g,'Скачать альбом · ZIP')
   save.value.save_as(out/'archive.zip')
   with zipfile.ZipFile(out/'archive.zip') as archive:
    assert not archive.testzip()
    idx=json.loads(archive.read('album.json'))['photos'][0]
    assert idx['caption']=='Пара путешественников' and idx['memory']>0 and idx['frame']==1
    assert idx['category']=='Питомцы'
    assert archive.read(idx['file']).startswith(b'\xff\xd8')
   thumb(g,'history')
   wait(g,'()=>[...document.querySelectorAll(".tfh-stamps img")].some(img=>img.complete&&img.naturalWidth>0)')
   shot(g,'history-mobile')
   thumb(g,'album');tap(g,'Изменить');tap(g,'Удалить');tap(g,'Удалить навсегда?')
   album(g,'.length===0')
   log('Touch timer, auto-frame, color & lens, IndexedDB, local note attachment, ZIP + JPEG, deletion.')
   assert not errors,errors
  except Exception:
   print('ERRORS:',errors,flush=True)
   for i,p in enumerate((h,g)):
    print(p.locator('body').inner_text()[-900:],flush=True)
    p.screenshot(path=str(out/f'error{i}.jpg'))
   raise
  finally:br.close()
finally:
 s.terminate();s.wait()
