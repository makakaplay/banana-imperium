"""Gameplay QA, independent of the existing smoke scripts; local test build only.
VITE_QA=1 npm run build -- --outDir /tmp/bi-iqa-frozen
python tests/independent.py /tmp/bi-iqa-frozen /tmp/bi-iqa-results [route profiles mobile]
Requires Python Playwright, Chrome executable (BANANA_CHROME), and local WebGL2.
No debug API is required, or expected, on public game URLs.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import sys, pathlib, os, threading, traceback, json
from playwright.sync_api import sync_playwright

src = pathlib.Path(sys.argv[1]).resolve()
out = pathlib.Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=True)
class Local(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=str(src)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(srv.server_port)+'/'
report={'entry':(src/'index.html').read_text(),'checks':[],'errors':[], 'warnings':[]}
def check(name,condition,details=None):
    item=[name, bool(condition),details]
    print('PASS' if item[1] else 'FAIL',name,details if details is not None else '',flush=True)
    report['checks'].append(item)
def errors(msg):
    if msg.type in ('warning','error'):
        k='errors' if msg.type=='error' else 'warnings'
        if msg.text not in report[k]:
            report[k].append(msg.text)
            print(k,msg.text[:220],flush=True)

class Run:
    def __init__(self,mobile=False):
        self.ctx=br.new_context(viewport={'width':760,'height':390} if mobile else {'width':960,'height':610},
          device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
        self.ctx.add_init_script("""if(!localStorage.getItem('banana-imperium/settings'))
        localStorage.setItem('banana-imperium/settings', JSON.stringify({quality:'low',resolution:.55}));""")
        self.page()
    def page(self,mode=''):
        p=self.p=self.ctx.new_page()
        p.set_default_timeout(26000)
        p.on('pageerror',lambda e: (report['errors'].append(str(e)),print('PAGE ERROR:',e,flush=True)))
        p.on('console', errors)
        p.goto(base+'?test=1'+('&mode='+mode if mode else ''),wait_until='domcontentloaded')
        return p
    def ready(self):
        self.p.wait_for_function('window.__banana && __banana.stats().frames>3 && !document.querySelector(".hud").hidden',timeout=120000)
    def btn(self,name):
        return self.p.get_by_role('button',name=name,exact=True)
    def ev(self,code):
        return self.p.evaluate('()=>{const t=__banana,c=t.controller,w=t.world,e=t.ec,p=c.position,b=t.boat;'+code+'}')
    def wait(self,condition):
        return self.p.wait_for_function('()=>{const t=__banana,c=t.controller,w=t.world,e=t.ec,p=c.position,b=t.boat;return '+condition+'}')
    def key(self,name):
        self.p.keyboard.press(name)
    def menu(self,code,title):
        self.key(code)
        self.p.get_by_role('heading',name=title,exact=True).wait_for()
    def esc(self):
        self.key('Escape')
        self.p.locator('.modal').wait_for(state='hidden')
    def snap(self,name):
        self.p.screenshot(path=str(out/(name+'.png')))
    def walk(self,x,z,tol=.5):
        """Use the game controller, floor and solids, not a reposition. Advance 40 ms
        per substep while the browser is busy; time, NPCs and rendering aren't fast-forwarded."""
        details=self.ev(f"""
        const tx={x},tz={z},tol={tol};
        const before=p.toArray();
        const dist=()=>Math.hypot(tx-p.x,tz-p.z);
        const camera=()=>c.snapCamera(Math.atan2(tx-p.x,tz-p.z),.22,5.3);
        camera();
        let it=0,noMove=0,under=0,penetrates=0;
        c.press('KeyW');c.press('ShiftLeft');
        while(dist()>tol && ++it<1600 && noMove<10){{
          const d=dist();
          if(it%5===0)camera();
          c.update(.04);
          if(p.y<w.height(p.x,p.z)-.02)under++;
          if(w.solid(p.x,p.z,.31,p.y))penetrates++;
          noMove=d-dist()<.003?noMove+1:0;
        }}
        c.release('ShiftLeft');c.release('KeyW');c.clear();
        return {{tx,tz,at:p.toArray(),from:before,dist:dist(),it,under,penetrates,near:w.nearby(p.x,p.z)?.id}};
        """)
        check('walk to '+str((x,z)),details['dist']<=tol and not details['under'] and not details['penetrates'],details)
        return details
    def close(self):
        self.ctx.close()

def route(r):
    p=r.p
    check('fresh slot disabled',r.btn('Продолжить').is_disabled())
    r.btn('Об игре').click()
    p.get_by_role('dialog').wait_for()
    r.esc()
    r.btn('Новая игра').click()
    r.ready()
    check('new game',r.ev('return !e.count("bag") && !e.state.money && !c.paused'),r.ev('return t.stats()'))
    r.snap('start')
    # No relocation: regular input until the first contact.
    r.key('KeyE')
    r.wait('document.querySelector(".toast").textContent.includes("ближе")')
    check('out-of-range E does not harvest',r.ev('return e.count("bag")===0'))
    p.keyboard.down('KeyW')
    r.wait('p.x>-416.8')
    p.keyboard.up('KeyW')
    r.wait('!c.state.moving')
    check('walk to first actual contact',r.ev('return w.nearby(p.x,p.z)?.type==="banana"'),r.ev('return p.toArray()'))
    r.key('KeyE');r.wait('e.count("bag")>0')
    before=r.ev('return e.count("bag")')
    r.key('KeyE');r.wait('document.querySelector(".toast").textContent.includes("Созреет")')
    check('no repeated fruit before regrowth',before==7 and r.ev('return e.count("bag")')==before)
    r.snap('contact')
    r.btn('Инвентарь').click()
    r.btn('Выбросить 1').click()
    r.wait('e.count("bag")===6')
    # Wait for the asynchronously imported modal to paint; checking local state alone is insufficient.
    try:
        p.wait_for_function('document.querySelector(".sheet-body p")?.textContent.includes("6 из 30")',timeout=6500)
    except Exception:pass
    shown=p.locator('.sheet-body p').first.inner_text()
    check('HUD inventory redraws after discarding', '6 из 30' in shown,shown)
    r.esc()
    r.menu('KeyI','Сумка')
    check('I inventory matches live count','6 из 30' in p.locator('.sheet-body p').first.inner_text())
    r.esc()
    r.menu('KeyJ','Журнал экспедиции')
    check('journal visible',p.locator('.sheet .row').count()>5)
    r.esc()
    r.menu('KeyM','Карта мира')
    v=p.locator('svg.map')
    vb=v.get_attribute('viewBox')
    r.btn('Приблизить карту').click()
    check('map zoom',v.get_attribute('viewBox')!=vb)
    r.btn('Вся карта').click()
    check('map reset',v.get_attribute('viewBox')==vb)
    p.locator('.map-index summary').click()
    p.locator('.map-index').get_by_role('button',name='Порт джунглей',exact=True).click()
    r.esc()
    r.wait('document.querySelector(".compass").textContent.includes("ПОРТ ДЖУНГЛЕЙ")')
    check('map destination reflected in HUD',True)
    p.mouse.move(380,238);yaw=r.ev('return c.cameraYaw')
    p.mouse.down(button='right');p.mouse.move(500,267,steps=3);p.mouse.up(button='right')
    check('drag camera turns',abs(r.ev('return c.cameraYaw')-yaw)>.2)
    d=r.ev('return c.distance');p.mouse.wheel(0,-180);r.wait('c.distance<'+str(d))
    check('wheel zoom',True)
    p.mouse.click(434,277)
    r.wait('c.locked')
    r.menu('KeyI','Сумка')
    r.wait('!c.locked && !document.pointerLockElement')
    check('menu releases pointer lock',r.ev('return c.paused'))
    r.esc()
    p.keyboard.down('KeyW')
    r.wait('c.input.forward>0')
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    p.get_by_role('heading',name='Пауза',exact=True).wait_for()
    check('blur pauses and clears motion',r.ev('return !c.input.forward && c.paused && !c.locked'))
    p.keyboard.up('KeyW');r.esc()
    check('pause recovers after Escape',r.ev('return !c.paused && !c.locked && !c.input.forward'))
    for i,(x,z) in enumerate([(-413.6,29.3),(-410,30),(-409,32.2),(-405.3,27.75),(-402.8,30.4)]):
        a=r.walk(x,z)
        if a['dist']>1:raise RuntimeError('off route, not using warp')
        r.key('KeyE')
        if i==1:
            r.btn('Показать порт').click()
            check('guide opens via actual proximity',r.ev('return t.flags.guide && !c.paused'))
        else:
            r.wait('e.count("bag")==='+str([12,0,19,25,30][i]))
    check('partial bunch',r.ev('return e.state.partial["j-banana-05"]?.remaining===2'))
    r.key('KeyE')
    r.wait('document.querySelector(".toast").textContent.includes("мест") || document.querySelector(".toast").textContent.includes("заполн")')
    check('full bag neither overflows nor consumes plant',r.ev('return e.count("bag")===30 && e.state.partial["j-banana-05"].remaining===2'))
    r.walk(-400,28.6)
    r.walk(-184,.52)
    r.walk(-169,0)
    r.key('KeyE')
    r.btn('Сложить всё в трюм').click()
    r.wait('e.count("cargo")===30')
    r.btn('Сложить всё в трюм').click()
    check('double load does not duplicate cargo',r.ev('return e.count("bag")===0&&e.count("cargo")===30'))
    r.btn('Взойти на борт').click()
    r.wait('t.isAboard() && c.mode==="boat"')
    p.keyboard.down('KeyW')
    r.wait('b.x>-154')
    p.keyboard.up('KeyW')
    check('W departs from dock',r.ev('return b.speed>0&&e.count("cargo")===30'))
    # Keep normal marine physics, no warp, speed write, direct dock, or inventory injection.
    r.ev('t.testSail(14);')
    r.wait('p.x>-40')
    r.key('KeyE')
    r.wait('document.querySelector(".toast").textContent.includes("причал")')
    check('no docking in open water',r.ev('return t.isAboard() && e.count("cargo")===30'),r.ev('return b.x'))
    r.snap('crossing')
    r.ev('t.testSail(16);')
    r.wait('p.x>125 && Math.abs(b.speed)<5.5')
    p.wait_for_function('__banana.world.interactions.some(o=>o.type==="dockR")')
    r.wait('document.querySelector(".ship-status").textContent.includes("Порт Рима")')
    check('eastbound HUD keeps destination past midpoint',True,p.locator('.ship-status').inner_text())
    r.key('KeyE')
    r.wait('!t.isAboard() && c.mode==="foot"')
    check('Rome contact and solid quay',r.ev('return p.x>145 && !c.state.swimming && !w.solid(p.x,p.z,.31) && e.count("cargo")===30'),r.ev('return p.toArray()'))
    r.key('KeyE')
    r.btn('Переложить в сумку').click()
    r.wait('e.count("bag")===30 && !e.count("cargo")')
    r.esc()
    r.walk(241,0)
    r.walk(245,-4)
    r.key('KeyE')
    lot=p.get_by_role('button',name='Продать партию',exact=False).first
    lot.wait_for()
    quote=r.ev('return e.quote("market","ordinary")')
    lot.click();r.wait('e.state.stats.sold===30')
    money=r.ev('return e.state.money')
    check('sale matches quote and ledger',money==quote['total'] and r.ev('return e.count("bag")===0 && e.state.merchants.market.stock.ordinary===30'),money)
    lot.click()
    check('empty sale cannot pay twice',r.ev('return e.state.stats.sold===30&&e.state.money==='+str(money)))
    r.snap('trade')
    r.esc()
    r.menu('Escape','Пауза')
    r.btn('Сохранить').click()
    check('manual save',p.evaluate('JSON.parse(localStorage.getItem("banana-imperium/normal")).data.economy.money')==money)
    r.btn('Главное меню').click()
    r.btn('Загрузить сохранение').click()
    r.btn('Загрузить последнее').click()
    # A reload to the title screen is not equivalent to loading the slot.
    try:
        p.locator('.hud').wait_for(state='visible',timeout=16500)
        check('load from returned main menu',r.ev('return e.state.money==='+str(money)+'&&!c.paused && p.x>220'))
    except Exception as exc:
        check('load from returned main menu',False, str(exc)[:100]+p.url)
    p.reload(wait_until='domcontentloaded');r.btn('Продолжить').click();r.ready()
    check('continue after reload',r.ev('return e.state.money==='+str(money)+'&&p.x>220 && !t.isAboard() && !e.count("cargo") && !e.count("bag")'))

    # Reverse route via controller movement rather than teleporting to the jungle.
    r.walk(241,0)
    r.walk(150,0)
    r.key('KeyE')
    r.btn('Взойти на борт').click()
    r.wait('t.isAboard() && c.mode==="boat"')
    r.ev('t.testSail(17);t.testSail(6,0,0)')
    r.wait('p.x<-12 && Math.abs(b.speed)<.04')
    r.wait('document.querySelector(".ship-status").textContent.includes("Порт джунглей")')
    check('westbound HUD keeps destination past midpoint',True,p.locator('.ship-status').inner_text())
    r.menu('Escape','Пауза')
    r.btn('Сохранить').click()
    at=r.ev('return b.x')
    p.reload(wait_until='domcontentloaded');r.btn('Продолжить').click();r.ready()
    check('at sea restart retains boat, money and position',r.ev('return c.mode==="boat" && t.isAboard() && e.state.money==='+str(money)+' && Math.abs(b.x-('+str(at)+'))<.2 && !e.count("bag") && !e.count("cargo")'))
    r.ev('t.testSail(16);')
    r.wait('p.x < -148 && Math.abs(b.speed)<5.5')
    r.wait('w.interactions.some(o=>o.type==="dockJ")')
    r.key('KeyE')
    r.wait('!t.isAboard() && c.mode==="foot"')
    check('return to jungle without doubling proceeds',r.ev('return !!t.flags.return && e.state.money==='+str(money)+' && !c.state.swimming && p.x < -160'))
    for tx,tz in [(-190,0),(-216,4.7),(-369,24.7),(-355,34),(-337,45),(-335,50),(-335,61)]:
        r.walk(tx,tz,.64)
    r.key('KeyE')
    p.get_by_role('button',name='Купить участок',exact=False).click()
    r.wait('e.state.farm.level===1')
    check('paid land from first manual sale',r.ev('return e.state.money==='+str(money-95)))
    r.btn('Посадить').click()
    r.wait('e.state.farm.planted===4')
    r.btn('Собрать в сумку').click()
    check('no immature crop',r.ev('return !e.count("bag") && !e.state.stats.produced'))
    r.esc()
    r.ev('t.advance(26)')
    r.key('KeyE')
    r.btn('Собрать в сумку').click()
    r.wait('e.count("bag")===16')
    r.btn('Собрать в сумку').click()
    check('actual 16-fruit crop cannot be collected twice',r.ev('return e.count("bag")===16 && e.state.stats.produced===16'))
    r.btn('Нанять: Сборщик').click()
    r.wait('e.state.workers.length===1')
    check('paid hire',r.ev('return e.state.money==='+str(money-95-45)))
    r.esc()
    r.ev('t.advance(31)')
    check('worker deposits harvest in farm storage',r.ev('return e.count("farm")===16 && e.state.stats.produced===32 && e.state.stats.wages===3 && e.count("bag")===16'),r.ev('return {farm:e.count("farm"),bag:e.count("bag"),wages:e.state.stats.wages,money:e.state.money}'))
    # Wait for the next HUD refresh on slow renderers before capturing the scene.
    r.wait('document.querySelector(".hud-stats .pill span").textContent.startsWith(String(e.state.money)+" ")')
    r.snap('farm')

def mobile(r):
    p=r.p
    r.btn('Новая игра').tap()
    r.ready()
    cdp=r.ctx.new_cdp_session(p)
    def touch(kind,x=0,y=0):
        cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[] if kind in ['End','Cancel'] else [{'x':x,'y':y,'id':1}]})
    bb=p.locator('.stick').bounding_box()
    x,y=bb['x']+bb['width']/2,bb['y']+bb['height']/2
    touch('Start',x,y)
    touch('Move',x,y-bb['height']*.36)
    r.wait('p.x>-416.8');touch('End')
    r.wait('c.input.forward===0 && !c.state.moving')
    check('touch joystick travels, then releases',r.ev('return w.nearby(p.x,p.z)?.type==="banana"'),r.ev('return p.toArray()'))
    r.btn('Взаимодействовать').tap()
    r.wait('e.count("bag")===7')
    check('touch harvest once',True)
    r.btn('Взаимодействовать').tap()
    r.wait('document.querySelector(".toast").textContent.includes("Созреет")')
    check('touch repeat denied',r.ev('return e.count("bag")===7'))
    yaw=r.ev('return c.cameraYaw')
    touch('Start',375,140)
    touch('Move',451,160);touch('End')
    check('swipe camera',abs(r.ev('return c.cameraYaw')-yaw)>.2)
    r.btn('Прыжок').tap()
    r.wait('c.state.airborne')
    r.wait('!c.state.airborne')
    check('touch jump and landing',r.ev('return Math.abs(p.y-w.height(p.x,p.z))<.05'))
    for width,height in [(760,390),(360,740),(568,320),(800,1280),(1024,768)]:
        p.set_viewport_size({'width':width,'height':height})
        r.wait('Math.abs(t.camera.aspect-innerWidth/innerHeight)<.001')
        bad=p.evaluate("""()=>{
          const issues=[], w=innerWidth,h=innerHeight;
          const all=Array.from(document.querySelectorAll('.hud button,.stick')).filter(x=>x.getClientRects().length);
          const nm=x=>x.getAttribute('aria-label')||x.innerText;
          for(let i=0;i<all.length;i++){
            const x=all[i],a=x.getBoundingClientRect();
            const top=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);
            if(a.left<0||a.right>w+.1||a.top<0||a.bottom>h+.1||a.width<40||a.height<40||!x.contains(top))issues.push([nm(x),Math.round(a.x),Math.round(a.y),Math.round(a.width),Math.round(a.height),top?.className]);
            for(const y of all.slice(i+1)){
              const b=y.getBoundingClientRect();
              if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.2 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.2)issues.push([nm(x),nm(y),'overlap'])
            }
          }
          return issues;
        }""")
        check(f'{width}x{height}: touch hitboxes and overlap',not bad,bad)
        if width in (360,760):r.snap('controls-'+str(width))
        r.btn('Инвентарь').tap()
        p.get_by_role('dialog').wait_for()
        check(f'{width}x{height}: bag layout and crop',p.evaluate("""()=>{
          const el=document.querySelector('.sheet-body');return el.scrollWidth<=el.clientWidth+1&&el.innerText.includes('7 из 30')
        }"""))
        r.btn('Закрыть').tap()
    r.btn('Меню').tap();r.btn('Сохранить').tap()
    check('touch menu writes save',p.evaluate('JSON.parse(localStorage.getItem("banana-imperium/normal")).data.economy.containers.bag.ordinary===7'))
    r.btn('Продолжить').tap()
    check('mobile returns to gameplay after rotation',r.ev('return !c.paused && e.count("bag")===7'))

def profiles(r):
    p=r.p
    r.btn('Новая игра').click();r.ready()
    r.walk(-415.5,31.9)
    r.key('KeyE');r.wait('e.count("bag")===7')
    r.menu('Escape','Пауза')
    r.btn('Сохранить').click()
    r.btn('Главное меню').click()
    saved=p.evaluate('localStorage.getItem("banana-imperium/normal")')
    check('normal backup exists',p.evaluate('JSON.parse(localStorage.getItem("banana-imperium/normal/backup")).data.economy.containers.bag.ordinary===7'))
    r.btn('Режим осмотра').click()
    r.ready()
    check('survey starts clean, with fleet',r.ev('return e.count("bag")===0&&e.state.money>=10000&&e.state.ships.length===5'))
    player=r.ev('return p.toArray()')
    r.key('KeyF');r.wait('c.freeCamera')
    cam=r.ev('return t.camera.position.x')
    p.keyboard.down('KeyW');r.wait('t.camera.position.x>'+str(cam+1));p.keyboard.up('KeyW')
    check('free camera does not move avatar',player==r.ev('return p.toArray()'))
    r.key('KeyF');r.wait('!c.freeCamera')
    r.menu('KeyM','Карта мира')
    p.locator('.sheet-body .actions').get_by_role('button',name='Порт Рима',exact=True).click()
    r.wait('p.x>140 && !c.paused && w.interactions.some(o=>o.type==="dockR")')
    check('survey transfer to Roman port',r.ev('return w.nearby(p.x,p.z)?.type==="dockR"&&b.x>110'))
    r.menu('Escape','Пауза');r.btn('Настройки').click()
    p.get_by_label('Погода').select_option('rain')
    r.esc();r.wait('b.weather==="rain"')
    check('survey weather selection',True)
    r.menu('Escape','Пауза');r.btn('Сохранить').click();r.btn('Главное меню').click()
    check('survey save cannot change normal slot',p.evaluate('localStorage.getItem("banana-imperium/normal")')==saved)
    check('survey save persisted position separately',p.evaluate('JSON.parse(localStorage.getItem("banana-imperium/survey")).data.player[0]>140'))
    r.btn('Загрузить сохранение').click()
    r.btn('Загрузить последнее').click()
    try:
        p.locator('.hud').wait_for(state='visible',timeout=17000)
        r.ready()
        check('load normal from title after survey',r.ev('return p.x<-400 && e.count("bag")===7 && !e.state.money && !c.paused'))
    except Exception as exc:
        check('load normal from title after survey',False,str(exc)[:130])
    # Dispose the running session before corrupting test storage so pagehide cannot replace it.
    p.close()
    p=r.page()
    p.evaluate('localStorage.setItem("banana-imperium/normal","{broken")')
    p.reload(wait_until='domcontentloaded')
    r.btn('Продолжить').click()
    r.ready()
    check('corrupted slot recovers real backup',r.ev('return e.count("bag")===7 && !e.state.money && p.x<-400 && e.state.harvests["j-banana-01"]>e.state.time'))
    txt=p.locator('.toast').text_content()
    check('backup warning in UI','резервн' in txt.lower(),txt)
    r.key('KeyE')
    r.wait('document.querySelector(".toast").textContent.includes("Созреет")')
    check('loaded plant still on cooldown',r.ev('return e.count("bag")===7'))

def regression(r):
    p=r.p
    r.btn('Новая игра').click()
    r.ready()
    r.walk(-415.5,31.9)
    r.key('KeyE');r.wait('e.count("bag")===7')
    r.btn('Инвентарь').click()
    r.btn('Выбросить 1').click()
    r.wait('e.count("bag")===6')
    # Wait for the asynchronously imported modal to paint; checking local state alone is insufficient.
    try:
        p.wait_for_function('document.querySelector(".sheet-body p")?.textContent.includes("6 из 30")',timeout=6500)
    except Exception:pass
    shown=p.locator('.sheet-body p').first.inner_text()
    check('HUD inventory redraws after discarding','6 из 30' in shown,shown)
    r.esc()
    r.menu('Escape','Пауза')
    r.btn('Сохранить').click()
    r.btn('Главное меню').click()
    r.btn('Загрузить сохранение').click()
    r.btn('Загрузить последнее').click()
    r.ready()
    check('load from returned main menu restores 6 bananas',r.ev('return e.count("bag")===6 && !c.paused && p.x>-418 && !t.isAboard()'))
    r.key('KeyE')
    r.wait('document.querySelector(".toast").textContent.includes("Созреет")')
    check('primary slot restores cooldown after reloading from menu',r.ev('return e.count("bag")===6'))

def run(tests):
    global br
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME','/tmp/chromium'),headless=True,
                args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        report['chromium']=br.version
        for test in tests:
            print('----',test,flush=True)
            r=Run(mobile=test=='mobile')
            try:globals()[test](r)
            except Exception:
                detail=traceback.format_exc()
                check(test+' completed',False,detail)
                try:
                    print(r.p.locator('body').inner_text()[:620])
                    print(r.ev('return {pos:p.toArray(),mode:c.mode,paused:c.paused,near:w.nearby(p.x,p.z),bag:e.count("bag"),boat:[b.x,b.z,b.speed]}'))
                    r.snap('error-'+test)
                except Exception:pass
            finally:r.close()
        br.close()
    srv.shutdown()
    check('no JS or console errors',len(report['errors'])==0,report['errors'])
    (out/'results.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
    n=sum(bool(c[1]) for c in report['checks'])
    print(n,'/',len(report['checks']))
    if n!=len(report['checks']):sys.exit(1)
if __name__=='__main__':run(sys.argv[3:] or ['route','profiles','mobile'])
