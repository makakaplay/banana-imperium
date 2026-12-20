/** Production check. No test hooks or test build. Optionally point at an extracted release. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
;(async()=>{
 const root=path.resolve(process.argv[2]||'.')
 const {createRelay}=await import(pathToFileURL(path.join(root,'server/coop.mjs')))
 const server=createRelay({localRooms:false}).listen(42194,'127.0.0.1')
 const browser=await chromium.launch({executablePath:process.env.BANANA_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
 try{
  const page=await browser.newPage({viewport:{width:1176,height:728},locale:'ru-RU'})
  page.setDefaultTimeout(75000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))errors.push(r.status()+' '+r.url())})
  const slot='banana-imperium/normal'
  const old=fs.existsSync('qa/base-world.json')?fs.readFileSync('qa/base-world.json','utf8'):null
  await page.addInitScript(({slot,old})=>{
   localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.7,miniMap:true,volume:0}))
   if(old&&!localStorage.getItem(slot))localStorage.setItem(slot,old)
  },{slot,old})
  const url='http://127.0.0.1:42194/'
  await page.goto(url)
  await page.getByRole('button',{name:old?'Продолжить':'Новая игра',exact:true}).waitFor()
  assert.match(await page.title(),/4\.0\.0/)
  assert.equal(await page.locator('meta[name=bi-coop-local]').count(),0)
  fs.mkdirSync('qa/nova',{recursive:true})
  await page.waitForTimeout(600)
  await page.screenshot({path:'qa/nova/menu.png'})
  if(old)await page.getByRole('button',{name:'Продолжить',exact:true}).click()
  else await page.goto(url+'?mode=normal')
  await page.locator('.universe-mini').waitFor()
  assert.equal(await page.evaluate(()=>typeof window.__banana),'undefined')
  await page.keyboard.press('n');await page.locator('.nv-grid').waitFor()
  await page.locator('.nv-tabs').getByRole('button',{name:'Метро',exact:true}).click()
  await page.locator('svg[aria-label="Линии Рубин и Лазурь"]').waitFor()
  await page.keyboard.press('Escape')
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  const s=await page.evaluate(slot=>({prior:localStorage.getItem(slot+'/pre-novarius'),next:localStorage.getItem(slot)}),slot)
  if(old)assert.equal(s.prior,old)
  assert.ok(JSON.parse(s.next).data.nova.v===1)
  await page.goto(url)
  await page.getByRole('button',{name:'Сохранённые миры',exact:true}).click()
  if(old)await page.getByText('До NOVARIUS',{exact:false}).first().waitFor({state:'attached'})
  console.log('production menu, continue, NovaLink, map and save OK',old?.length,errors)
  assert.deepEqual(errors,[])
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)})
