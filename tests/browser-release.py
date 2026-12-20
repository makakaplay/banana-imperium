import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.getenv('BANANA_URL','http://127.0.0.1:4189')
d=Path('qa/release');d.mkdir(exist_ok=True)
errs=[]; http=[]; passes=[]
def ok(s,b=True):
 assert b,s
 passes.append(s);print('PASS',s,flush=True)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=br.new_context(viewport={'width':960,'height':590},device_scale_factor=1)
 ctx.add_init_script("if(!localStorage.getItem('banana-imperium/settings'))localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.7}));")
 pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
 pg.goto(base,wait_until='domcontentloaded',timeout=90000);pg.get_by_role('button',name='Новая игра',exact=True).wait_for(timeout=25000)
 pg.screenshot(path=str(d/'menu.png'),timeout=90000)
 pg.get_by_role('button',name='Новая игра',exact=True).click()
 pg.get_by_text('Великие джунгли',exact=True).first.wait_for(timeout=90000)
 pg.get_by_text('Осмотрись в деревне',exact=True).wait_for(timeout=90000)
 ok('Обычная production-сборка запускает мир с первой задачей')
 pg.keyboard.press('KeyI');pg.get_by_role('heading',name='Сумка').wait_for(timeout=40000);pg.keyboard.press('Escape')
 ok('Сумка открывается с клавиатуры')
 pg.screenshot(path=str(d/'jungle.png'),timeout=90000)
 pg.close()
 s=ctx.new_page();s.on('pageerror',lambda e:errs.append(str(e)));s.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
 s.goto(base+'/?mode=survey',wait_until='domcontentloaded',timeout=90000)
 s.get_by_text('Свободный осмотр мира',exact=True).wait_for(timeout=90000)
 ok('Production-сборка открывает отдельный режим осмотра без QA API',s.evaluate('()=>window.__banana===undefined'))
 s.keyboard.press('KeyM');s.get_by_role('heading',name='Карта мира').wait_for(timeout=50000)
 s.screenshot(path=str(d/'survey-map.png'),timeout=90000)
 s.get_by_role('button',name='Римский рынок',exact=True).last.click(timeout=55000)
 s.get_by_text('Римская империя',exact=True).first.wait_for(timeout=90000)
 ok('Из карты осмотра можно переместиться на рынок')
 s.screenshot(path=str(d/'market.png'),timeout=90000)
 s.close();br.close()
ok('Нет ошибок JavaScript и HTTP',not errs and not http)
(d/'report.json').write_text(json.dumps({'checks':passes,'errors':errs,'http':http},ensure_ascii=False,indent=2))
