const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
;(async()=>{
 fs.mkdirSync('qa/nova',{recursive:true})
 const {createRelay}=await import('../server/coop.mjs')
 const server=createRelay({root:path.resolve(process.argv[2]||'qa/check')}).listen(42192,'127.0.0.1')
 const browser=await chromium.launch({executablePath:process.env.BANANA_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info']})
 const errors=[],p=await browser.newPage({viewport:{width:800,height:540}})
 const cdp=await p.context().newCDPSession(p)
 const bc=await browser.newBrowserCDPSession()
 const cpu=async()=>Object.fromEntries((await bc.send('SystemInfo.getProcessInfo')).processInfo.map(x=>[x.id,x.cpuTime]))
 const out={browser:browser.version(),viewport:[800,540],quality:'low',resolution:.65,windows:[],errors}
 const ev=(fn,v)=>p.evaluate(fn,v)
 const screenshot=label=>p.screenshot({path:'qa/nova/'+label+'.png'})
 await cdp.send('Performance.enable')
 p.on('pageerror',e=>{errors.push(e.message);console.error(String(e.stack).slice(0,480))})
 p.on('console',m=>{if(m.type()==='error'&&!m.location().url.includes('favicon'))errors.push(m.text().slice(0,300))})
 p.setDefaultTimeout(75000)
 await p.addInitScript(()=>localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.65,adaptive:false,post:'off',aa:'off',volume:0,dayTime:.45,weather:'clear'})))
 try{
  await p.goto('http://127.0.0.1:42192/?mode=survey&test=1')
  await p.waitForFunction(()=>window.__banana?.nova.ready)
  const {gpu}=await bc.send('SystemInfo.getInfo')
  out.gpu=gpu.auxAttributes?.glRenderer
  out.buffer=await ev(()=>{const t=__banana;t.ec.state.money=28000;return [t.renderer.domElement.width,t.renderer.domElement.height]})
  const frames=n=>ev(async n=>{while(n-->0)await new Promise(r=>requestAnimationFrame(r))},n)
  const warp=async (x,z,dir=Math.PI)=>{
   await ev(([x,z,a])=>{const t=__banana;t.warp(x,z-1110);t.controller.yaw=a;t.controller.snapCamera(a,.15,5.3)},[x,z,dir]);await frames(2)
  }
  async function run(...args){
   const r=await ev(args=>__banana.nova.run(...args),args)
   if(!r.ok)throw Error(JSON.stringify([args,r]))
  }
  async function measure(label){
   await frames(4)
   const start=await cpu()
   const sample=await ev(async label=>{
    const t=__banana
    const a=[],stats=[]
    for(let i=0;i<17;i++){
     await new Promise(r=>requestAnimationFrame(r))
     const info=t.renderer.info
     a.push(performance.now())
     stats.push({triangles:info.render.triangles,calls:info.render.calls,heap:performance.memory?.usedJSHeapSize??0,geometries:info.memory.geometries,textures:info.memory.textures})
    }
    const elapsed=a.at(-1)-a[0],deltas=a.slice(1).map((v,i)=>v-a[i]).sort((a,b)=>a-b)
    const peak=Object.fromEntries(Object.keys(stats[0]).map(k=>[k,Math.max(...stats.map(s=>s[k]))]))
    return {label,frames:deltas.length,elapsedMs:Math.round(elapsed),fps:+(16000/elapsed).toFixed(2),medianMs:Math.round(deltas[7]),worstMs:Math.round(deltas.at(-1)),peak}
   },label)
   const end=await cpu()
   sample.chromeCpuSec=+Object.keys(end).reduce((a,id)=>a+(start[id]===undefined?0:Math.max(0,end[id]-start[id])),0).toFixed(2)
   out.windows.push(sample);console.log(JSON.stringify(sample));await screenshot(label)
   fs.writeFileSync('qa/nova/performance.json',JSON.stringify(out,null,2))
  }
  await warp(240,488);await p.waitForFunction(()=>!!__banana.scene.getObjectByName('NOVARIUS'))
  await measure('harbour')
  await warp(229,425);await run('platform',14,1);await measure('elevated')
  await run('out');await warp(11,2);await run('platform',4,1);await measure('underground')
  await run('out');await warp(40,200,Math.PI);await run('auto',4,'hire')
  await p.keyboard.down('w');await measure('car');await p.keyboard.up('w')
  out.driveMeters=await ev(()=>Math.round(Math.abs(__banana.nova.pose.z+910)*100)/100)
  if(out.driveMeters<1)throw Error('Did not drive with W')
  await run('out')
  await warp(20,-9.6);await run('visit','sky');await run('level')
  await measure('sky');await run('out')
  await ev(()=>{const a=__banana.nova;a.settings.weather='rain';a.settings.dayTime=.93})
  await warp(-20,30,Math.PI);await measure('festival')
  await ev(()=>{const a=__banana.nova;a.settings.weather='clear';a.settings.dayTime=.45})
  await warp(290,280,Math.PI*1.2)
  await ev(()=>{const t=__banana;t.controller.position.y=97;t.controller.mode='passenger';t.controller.snapCamera(3.84,.21,5.3)})
  await frames(3);await screenshot('panorama')
  if(errors.length)throw Error(JSON.stringify(errors))
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)})
