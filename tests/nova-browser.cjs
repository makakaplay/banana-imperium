/** Build with VITE_QA=1 and pass the output folder. Playwright and local Chromium required. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const port=42186,org='http://127.0.0.1:'+port,dir=path.resolve('qa/nova')
fs.mkdirSync(dir,{recursive:true})
const slot='banana-imperium/normal'
;(async()=>{
 const {createRelay}=await import('../server/coop.mjs')
 const server=createRelay({root:path.resolve(process.argv[2]||'qa/check')}).listen(port,'127.0.0.1')
 const browser=await chromium.launch({executablePath:process.env.BANANA_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
 const errors=[]
 const page=await browser.newPage({viewport:{width:980,height:660},locale:'ru-RU'})
 const files={},ev=(fn,arg)=>page.evaluate(fn,arg),wait=ms=>page.waitForTimeout(ms)
 const shot=async label=>{
  await wait(220)
  const detail=await ev(()=>{const t=__banana;return {xyz:t.controller.position.toArray(),mode:t.nova.person.mode,stats:t.stats(),heap:performance.memory?.usedJSHeapSize,geometry:t.renderer.info.memory,clock:t.nova.time,notice:document.querySelector('.toast')?.textContent}})
  files[label]=detail;console.log(label,JSON.stringify(detail))
  await page.screenshot({path:path.join(dir,label+'.png'),timeout:30000})
 }
 page.on('pageerror',e=>{errors.push(e.message);console.error(String(e.stack).slice(0,800))})
 page.on('console',m=>{if(m.type()==='error'&&!m.location().url.includes('favicon')){errors.push(m.text());console.error(m.text().slice(0,700))}})
 const run=async (...args)=>{
  const reply=await ev(a=>__banana.nova.run(...a),args)
  if(!reply?.ok)console.error('STATE',await ev(()=>[__banana.nova.person.mode,__banana.nova.time,__banana.nova.pose.toArray()]))
  assert.ok(reply?.ok,JSON.stringify([args,reply]))
  await ev(()=>new Promise(r=>requestAnimationFrame(()=>r(1))))
 }
 const warp=async(x,z)=>{await ev(([x,z])=>{__banana.warp(x,z-1110);__banana.controller.snapCamera(Math.PI,.16,5.3)},[x,z]);await wait(220)}
 try{
  await page.addInitScript(({slot,raw})=>{
   localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.7,miniMap:true,adaptive:false,post:'off',aa:'off',volume:0}))
   if(raw&&!localStorage.getItem(slot))localStorage.setItem(slot,raw)
  },{slot,raw:fs.existsSync('qa/base-world.json')?fs.readFileSync('qa/base-world.json','utf8'):null})
  await page.goto(org+'/?test=1&mode=normal')
  const ready=()=>page.waitForFunction(()=>window.__banana?.nova?.ready,null,{timeout:85000})
  await ready()
  await shot('jungle')
  await page.keyboard.press('n');await page.locator('.nv-grid').waitFor()
  await shot('link');await page.keyboard.press('Escape')
  const sail=async route=>ev(route=>{
   const t=__banana
   const leg=(x,z)=>{
    const b=t.boat
    b.yaw=Math.atan2(x-b.x,z-b.z)
    let i=0
    while(Math.hypot(x-b.x,z-b.z)>1.9&&i++<950){
     t.testSail(.12)
     if(b.grounded)throw Error('grounded '+[b.x,b.z,x,z])
    }
    if(i>949)throw Error('course failure '+JSON.stringify([b.x,b.z,b.aboard,t.isAboard(),x,z,t.controller.position.toArray()]))
    return [b.x,b.z]
   }
   const marks=route.map(a=>leg(...a))
   t.testSail(6,0,0);t.dock()
   return {marks,x:t.boat.x,z:t.boat.z,aboard:t.isAboard()}
  },route)
  await ev(()=>{const t=__banana;t.ec.harvest({id:'voyage',grade:'ordinary',amount:12,regrow:80});t.ec.transfer('bag','cargo','ordinary',12);t.warp(-169,0);t.board()})
  const leg=await sail([[-153,-266],[240,-470],[240,-603]])
  console.log(leg);assert.ok(!leg.aboard&&leg.z<-575)
  await page.waitForFunction(()=>__banana.scene.getObjectByName('NOVARIUS')!=null)
  await shot('port')
  await ev(()=>{__banana.open('nova',{tab:'map'})});await shot('map');await ev(()=>__banana.close())
  await warp(220,470.4)
  await run('cargo')
  assert.equal(await ev(()=>__banana.ec.count('cargo')),0)
  await ev(()=>{__banana.ec.state.money=27000})
  await warp(229,425);await run('platform',14,1);await shot('platform')
  await ev(()=>{const t=__banana;t.advance(224-t.nova.time%224+101)})
  await page.waitForFunction(()=>__banana.nova.time%224>=101)
  await page.keyboard.press('n')
  await page.getByRole('button',{name:'Ждать и сесть',exact:true}).click()
  await page.waitForFunction(()=>__banana.nova.person.mode?.kind==='train',null,{timeout:75000})
  assert.equal(await ev(()=>__banana.nova.person.mode.car),1)
  await shot('train')
  await ev(()=>__banana.advance(224-__banana.nova.time%224+161));await page.waitForFunction(()=>__banana.nova.info?.v?.id===4 && __banana.nova.info.v.open)
  console.log('before transfer',await ev(()=>[__banana.nova.time,__banana.nova.info?.v.id]))
  await run('out');console.log('arrived',await ev(()=>[__banana.nova.person.mode,__banana.nova.pose.toArray()]));await run('platform',4,0);await shot('transfer')
  await run('out');await warp(24,18);await shot('square')
  await warp(60,70.4);await run('deed','condo','both');await run('visit','condo')
  await run('decor',0,0,0,1,1,0);await shot('room')
  await ev(()=>__banana.open('nova',{tab:'edit'}));await shot('editor')
  await ev(()=>{__banana.close();__banana.save()})
  console.log('pinned original',await ev(key=>localStorage.getItem(key+'/pre-novarius')?.length,slot))
  await page.reload();await ready();await wait(700)
  assert.deepEqual(await ev(()=>__banana.nova.state.rooms.condo.items),[[0,1,1,0]])
  await run('use','balcony');await shot('balcony');await run('out')
  await warp(-300,270.4);await run('visit','bowl');await run('play');await wait(320);await run('play')
  await shot('bowling');assert.equal(await ev(()=>__banana.nova.person.shot.key),'bowl');await run('out')
  await warp(60,110.4);await run('visit','moka');await run('meal',1);await shot('cafe');await run('out')
  await warp(-700,-210);await run('visit','park');await shot('wheel');await ev(()=>__banana.advance(25));await page.waitForFunction(()=>!__banana.nova.person.mode)
  await ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
  await warp(240,488);console.log('board',await ev(()=>{const t=__banana;t.board();return [t.boat.x,t.boat.z,t.isAboard(),t.nova.pose.toArray()]}))
  const back=await sail([[240,-465],[-153,-265],[-154,-6]])
  assert.ok(!back.aboard&&back.x<0&&back.z===0);console.log('return',back)
  await page.setViewportSize({width:390,height:844});await ev(()=>__banana.open('nova',{tab:'metro'}));await shot('mobile')
  assert.equal(await ev(()=>document.documentElement.scrollWidth>innerWidth),false)
  assert.deepEqual(errors,[])
 }finally{
  fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify({files,errors},null,2))
  await browser.close();server.close()
 }
})().catch(err=>{console.error(err);process.exit(1)})
