const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const {createRelay}=await import('../server/coop.mjs')
 const server=createRelay({root:path.resolve(process.argv[2]||'qa/check')}).listen(42189,'127.0.0.1')
 const browser=await chromium.launch({executablePath:process.env.BANANA_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling']})
 const errors=[]
 const make=async()=>{
  const page=await browser.newPage({viewport:{width:720,height:570}})
  page.setDefaultTimeout(75000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(String(e.stack).slice(0,480))})
  await page.addInitScript(()=>{
   if(location.protocol!=='http:')return
   localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.55,adaptive:false,post:'off',aa:'off',volume:0}))
   Object.defineProperty(window,'__banana',{configurable:true,set(t){
    Object.defineProperty(window,'__banana',{configurable:true,value:t,writable:true})
    // Deterministic two-tab network exercise. Rendering is measured separately.
    t.renderer.render=()=>{}
   }})
   window.testnet={drop:false,loss:0,delay:0,peak:0,sent:0,maxSecond:0,since:performance.now(),bins:{}}
   const send=window.fetch.bind(window)
   window.fetch=async (url,options)=>{
    if(!options?.body||!String(url).endsWith('/api/coop'))return send(url,options)
    const p=JSON.parse(options.body).payload
    if(p?.op!=='sync')return send(url,options)
    const net=window.testnet,raw=JSON.stringify(p.state)
    const bytes=new TextEncoder().encode(raw).length
    net.peak=Math.max(net.peak,bytes)
    const sec=Math.floor((performance.now()-net.since)/1000)
    net.sent+=bytes;net.bins[sec]=(net.bins[sec]||0)+bytes
    net.maxSecond=Math.max(net.maxSecond,net.bins[sec])
    if(net.delay)await new Promise(r=>setTimeout(r,net.delay))
    const reply=await send(url,options)
    if(net.drop&&p.state?.teamCommand){
     net.drop=false;net.loss++;await new Promise(r=>setTimeout(r,570));throw TypeError('Test response lost')
    }
    return reply
   }
  })
  return page
 }
 const btn=(p,name)=>p.getByRole('button',{name,exact:true}).click()
 const wait=(p,expr)=>p.waitForFunction(expr,null,{timeout:45000,polling:100})
 const [h,g]=await Promise.all([make(),make()])
 const state=p=>p.evaluate(()=>{let t=window.__banana;return t?[t.coop?.status,t.nova.ready,t.nova.time,t.controller.position.toArray(),t.nova.state.host.mode,t.nova.state.guest.mode,t.nova.state.deeds,t.ec?.state.money,t.team.packet.teamReply?.result?.message,document.querySelector('.toast')?.textContent,testnet]:document.body.innerText.slice(-250)})
 const both=async fn=>Promise.all([h,g].map(fn))
 const action=(p,...args)=>p.evaluate(a=>__banana.nova.run(...a),args)
 try{
  await h.goto('http://127.0.0.1:42189/?test=1')
  await btn(h,'Играть вдвоём');await h.getByLabel('Ник',{exact:true}).fill('Нова')
  await btn(h,'Создать комнату')
  let link=await h.getByLabel('Приглашение').inputValue()
  await btn(h,'Вернуться в игру')
  const enter=async()=>{
   await g.goto(link+'&test=1')
   await g.getByLabel('Ник',{exact:true}).fill('Лира')
   await btn(g,'Войти по коду')
   await wait(g,'window.__banana?.nova.ready && __banana.roman.ready && __banana.together.ready && __banana.coop.status==="connected"')
  }
  await enter();console.log('connected')
  await h.evaluate(()=>{__banana.ec.state.money=10000;__banana.warp(60,-1039.6)})
  await wait(g,'__banana.coop.peer?.z< -1000')
  assert.ok(await g.evaluate(()=>__banana.controller.position.z> -300))
  console.log('independent regions')
  await g.evaluate(()=>{__banana.warp(60,-1039.6);testnet.delay=85;testnet.drop=true})
  await wait(h,'__banana.coop.peer?.z< -1000')
  await both(p=>action(p,'deed','condo','both'))
  await wait(g,'!!__banana.nova.state.deeds.condo && testnet.loss===1 && !__banana.team.packet.teamCommand')
  assert.equal(await h.evaluate(()=>__banana.ec.state.money),8200)
  await both(p=>action(p,'visit','condo'))
  await wait(g,'__banana.nova.person.mode?.key==="condo"')
  await action(g,'decor',0,0,1,-1,2,1)
  await wait(h,'__banana.nova.state.rooms.condo.items.length===1')
  await wait(g,'__banana.nova.state.rooms.condo.items.length===1')
  console.log('double purchase, dropped reply, decor OK')
  await action(h,'invite','cook');await wait(g,'__banana.nova.state.invite?.act==="cook"')
  await action(g,'accept');await wait(h,'__banana.nova.person.pairs===1')
  await both(p=>action(p,'out'));await wait(g,'!__banana.nova.person.mode')
  await both(p=>p.evaluate(()=>__banana.warp(229,-685)))
  await wait(h,'__banana.coop.peer?.x>220')
  await both(p=>action(p,'platform',14,1));await wait(g,'__banana.nova.person.mode?.id===14')
  await h.evaluate(()=>{const t=__banana;t.advance(224-t.nova.time%224+113)})
  await wait(g,'__banana.nova.time%224>112 && __banana.nova.time%224<116')
  await both(p=>action(p,'train',0,1))
  await wait(g,'__banana.nova.state.host.mode?.kind==="train"&&__banana.nova.person.mode?.kind==="train"')
  await h.evaluate(()=>__banana.advance(224-__banana.nova.time%224+161))
  await both(p=>wait(p,'__banana.nova.info?.v?.id===4 && __banana.nova.info.v.open'))
  await both(p=>action(p,'out'))
  await wait(g,'__banana.nova.state.host.mode?.id===4 && __banana.nova.person.mode?.id===4')
  console.log('both riders at Central',await state(g))
  await both(p=>action(p,'out'))
  await wait(g,'!__banana.nova.person.mode')
  await action(h,'auto',3,'hire')
  await wait(g,'__banana.nova.state.host.mode?.kind==="auto"')
  await action(g,'join')
  await wait(h,'__banana.nova.state.guest.mode?.kind==="passenger"')
  await action(h,'out');await wait(g,'!__banana.nova.person.mode')
  console.log('shared car',await state(h))
  const report=await both(p=>p.evaluate(()=>{const {peak,loss,delay,sent,maxSecond,since}=testnet;return {peak,loss,delay,sent,maxSecond,seconds:+((performance.now()-since)/1000).toFixed(2)}}))
  assert.ok(report.every(q=>q.peak>0&&q.peak<=6000))
  await g.goto('about:blank')
  await wait(h,'!__banana.coop.peer')
  await enter()
  await wait(g,'__banana.nova.state.rooms.condo?.items?.length===1')
  console.log('reconnected',await state(g));assert.deepEqual(errors,[])
  const before=await h.evaluate(()=>{if(!__banana.save())throw Error('save failed');return [__banana.ec.state.money,__banana.nova.state.rooms.condo]})
  await g.goto('about:blank');await h.goto('about:blank')
  await h.goto('http://127.0.0.1:42189/?test=1')
  await btn(h,'Играть вдвоём');await btn(h,'Продолжить мир')
  link=await h.getByLabel('Приглашение').inputValue()
  await btn(h,'Вернуться в игру');await enter()
  await wait(g,'__banana.nova.state.rooms.condo?.items?.length===1')
  assert.deepEqual(await h.evaluate(()=>[__banana.ec.state.money,__banana.nova.state.rooms.condo]),before)
  assert.deepEqual(await g.evaluate(()=>__banana.nova.state.rooms.condo),before[1])
  assert.deepEqual(errors,[]);console.log('resumed host and guest from saved campaign')
  const fs=require('node:fs');fs.mkdirSync('qa/nova',{recursive:true})
  fs.writeFileSync('qa/nova/network.json',JSON.stringify({host:report[0],guest:report[1],reconnected:true,resumed:true,errors},null,2))
 }catch(e){console.error('failure',await both(state));throw e}
 finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)})
