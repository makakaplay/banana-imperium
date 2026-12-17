import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.getenv('BANANA_URL','http://127.0.0.1:4184')
out=Path('qa/business');out.mkdir(exist_ok=True)
steps=[];errors=[]
def check(s,v):
 assert v,s
 steps.append(s);print('PASS',s,flush=True)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=br.new_context(viewport={'width':1000,'height':660},device_scale_factor=1)
 pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.add_init_script("if(!localStorage.getItem('banana-imperium/settings'))localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.7}));")
 pg.goto(base+'/?test=1');pg.get_by_role('button',name='Новая игра',exact=True).click()
 pg.wait_for_function('window.__banana&&__banana.stats().frames>4',timeout=90000)
 pg.evaluate("()=>Promise.all([__banana.world.ensure('jungle'),__banana.world.ensure('rome')])")
 run=pg.evaluate("""async()=>{
  const t=__banana,rows=[];
  for(let n=0;n<3;n++){
   await t.world.ensure('jungle');t.advance(180);
   for(const p of t.world.interactions.filter(v=>v.type==='banana')){
    if(t.ec.count('bag')>=30)break;
    t.warp(p.x,p.z);t.interact();
   }
   const load=t.ec.moveAll('bag','cargo');if(!load.ok||t.ec.count('cargo')<26)return {error:'load '+n,load};
   t.warp(-169,0);t.board();if(!t.isAboard())return {error:'board '+n};
   const voyageStart=t.boat.x;t.testSail(35);if(t.boat.x<125)return {error:'east '+n,boat:t.boat.x};
   t.boat.speed=0;t.dock();if(t.isAboard()||t.controller.position.x<145)return {error:'east dock '+n};
   t.ec.moveAll('cargo','bag');
   await t.world.ensure('rome');const p=t.world.interactions.find(v=>v.type==='merchant'&&v.data.merchant==='market');
   t.warp(p.x,p.z);t.interact();t.close();
   let sold=0;for(const g of ['ordinary','choice','gold']){const r=t.ec.sell('market',g);if(r.ok)sold+=r.amount;}
   if(sold<15)return {error:'sale '+n,sold};
   t.warp(150,0);t.board();t.testSail(35);if(t.boat.x>-142)return {error:'west '+n,boat:t.boat.x};
   t.boat.speed=0;t.dock();if(t.isAboard()||t.controller.position.x>-158)return {error:'west dock '+n};
   rows.push({sold,money:t.ec.state.money,eastStart:voyageStart,economyTime:t.ec.state.time});
  }
  return {rows,flags:t.flags,money:t.ec.state.money};
 }""")
 check('Три оплаченных рейса туда и обратно',len(run.get('rows',[]))==3)
 print('voyages',run,flush=True)
 pg.evaluate("""()=>{let t=__banana,p=t.world.interactions.find(v=>v.type==='farm');t.warp(p.x,p.z);t.interact()}""")
 pg.get_by_role('heading',name='Плантация').wait_for(timeout=15000)
 pg.get_by_role('button',name='Купить участок',exact=False).click()
 pg.get_by_role('button',name='Посадить',exact=True).click()
 pg.evaluate('()=>__banana.advance(90)')
 pg.get_by_role('button',name='Собрать в сумку',exact=True).click()
 check('Участок куплен, посажен и даёт урожай',pg.evaluate('()=>__banana.ec.state.farm.level===1&&__banana.ec.count("bag")>0'))
 pg.get_by_role('button',name='Нанять: Сборщик',exact=True).click()
 check('Работник нанят',pg.evaluate('()=>__banana.ec.state.workers.length===1'))
 pg.keyboard.press('Escape')
 ship=pg.evaluate("""()=>{const t=__banana;t.warp(-169,0);t.interact();return t.ec.state.money}""")
 pg.get_by_role('heading',name='Порт и корабль').wait_for(timeout=15000)
 if ship>=160: pg.get_by_role('button',name='160 ден.',exact=True).click()
 else: raise AssertionError('not enough for owned ship after three loops')
 check('Куплена собственная лодка',pg.evaluate('()=>__banana.ec.state.ships.includes("fishing")'))
 pg.keyboard.press('Escape')
 pg.evaluate("""()=>{let t=__banana,p=t.world.interactions.find(v=>v.type==='farm');t.warp(p.x,p.z);t.interact()}""")
 pg.get_by_role('button',name='Назначить:',exact=False).click()
 check('Автоматический маршрут назначен',pg.evaluate('()=>!!__banana.ec.state.route'))
 pg.evaluate('()=>{__banana.advance(440);__banana.save(true)}')
 check('Автоматика продала товар',pg.evaluate('()=>__banana.ec.state.stats.contracts>=1&&__banana.ec.state.stats.autoSold>0'))
 pg.screenshot(path=str(out/'automation.png'))
 data=pg.evaluate('()=>({money:__banana.ec.state.money,contracts:__banana.ec.state.stats.contracts})')
 pg.reload();pg.get_by_role('button',name='Продолжить',exact=True).click();pg.wait_for_function('window.__banana&&__banana.stats().frames>4',timeout=90000)
 check('Сохранение восстановило производство и доход',pg.evaluate('v=>__banana.ec.state.money===v.money&&__banana.ec.state.stats.contracts===v.contracts&&__banana.ec.state.farm.level===1&&__banana.ec.state.route!=null',data))
 br.close()
check('Не было необработанных JavaScript ошибок',not errors)
(out/'report.json').write_text(json.dumps({'steps':steps,'voyages':run['rows'],'recovered':data,'errors':errors},ensure_ascii=False,indent=2))
