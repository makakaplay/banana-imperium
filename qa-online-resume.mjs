import {chromium} from 'playwright';
import {appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const host=process.argv[2]==='host',first=process.env.ROOM;
assert(/^[a-f0-9]{32}$/.test(first));
const second=createHash('sha256').update('resume:'+first).digest('hex').slice(0,32);
const origin='https://makakaplay.github.io/banana-imperium/';
const ip=(await (await fetch('https://api.ipify.org?format=json',{signal:AbortSignal.timeout(14000)})).json()).ip;
assert(/^(\d{1,3}\.){3}\d{1,3}$/.test(ip));
const prefix=createHash('sha256').update(ip.split('.').slice(0,3).join('.')).digest('hex').slice(0,16);
if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'network='+prefix+'\n');
const br=await chromium.launch({args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
try {
 const c=await br.newContext({viewport:{width:720,height:520}});
 await c.addInitScript(rooms=>{
  localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.55,adaptive:false}));
  window.__testRooms=rooms;
  Object.defineProperty(window,'__biQA',{configurable:true,set(v){
   Object.defineProperty(window,'__biQA',{value:v,configurable:true,writable:true});
   const send=v.coop.session.publish.bind(v.coop.session);v.coop.session.publish=value=>send({...value,qaPhase:window.__biPhase??0});
   v.renderer.render=()=>{};
  }});
 },[first,second]);
 const p=await c.newPage(),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
 await p.route('**/assets/index-DUoYCnC-.js',async route=>{
  const res=await route.fetch(),body=await res.text();
  assert(body.includes('u=s?o():t')&&body.includes('N=!0,w.showGame(!0)'));
  await route.fulfill({response:res,body:body.replace('u=s?o():t','u=s?window.__testRooms[location.search.includes("resume=1")?1:0]:t').replace('N=!0,w.showGame(!0)','N=!0,window.__biQA=b.tests,w.showGame(!0)')});
 });
 const w=(s,arg=null,ms=25000)=>p.waitForFunction(s.includes('=>')?'('+s+')('+JSON.stringify(arg)+')':s,null,{timeout:ms,polling:50});
 const at=(s,arg)=>p.evaluate('('+s+')('+JSON.stringify(arg??null)+')');
 const barrier=async n=>{await at(n=>{window.__biPhase=n},n);await w('n=>__biQA.coop.peer?.qaPhase>=n',n,55000);};
 const btn=name=>p.getByRole('button',{name,exact:true});
 async function enter(resume){
  const room=resume?second:first;
  await p.goto(origin+'?v=2.3&resume='+(resume?1:0)+(host?'':'&room='+room),{waitUntil:'domcontentloaded'});
  assert(await p.locator('script[src*="index-DUoYCnC-"]').count());
  if(host)await btn('Играть вдвоём').click();
  if(!resume)await p.getByLabel('Ник',{exact:true}).fill(host?'QA Host':'QA Guest');
  if(host){
   await btn(resume?'Продолжить мир':'Создать комнату').click();
   const invite=await p.getByLabel('Приглашение').inputValue({timeout:65000});
   assert.equal(new URL(invite).searchParams.get('room'),room);
   await btn('Вернуться в игру').click();
  }else{
   const until=Date.now()+140000;
   do{
    const join=btn('Войти по коду');
    if(await join.isVisible().catch(()=>false)&&await join.isEnabled().catch(()=>false))await join.click();
    if(await w('!!window.__biQA',null,6000).then(()=>true).catch(()=>false))break;
   }while(Date.now()<until);
  }
  await w('!!window.__biQA',null,65000);
  await w('name=>__biQA.partner?.target?.profile?.name===name',host?'QA Guest':'QA Host',90000);
 }
 await enter(false);
 const campaign=await at('()=>__biQA.coop.campaign');
 assert(/^[a-f0-9]{32}$/.test(campaign)&&campaign!==first);
 await at(host=>{
  const {ec,warp,boat,flags}=__biQA;
  ec.state.money=1000;
  if(host){
   if(!ec.buy('land').ok||!ec.plant().ok)throw Error('farm');
   flags.dayOffset=780;boat.x=-137;warp(-169,0);
  }else warp(245,-6);
  ec.harvest({id:'save-qa',grade:'ordinary',amount:host?12:7,regrow:80});
 },host);
 await btn('Меню').click();await btn(host?'Сохранить мир':'Сохранить мой прогресс').click();
 await p.getByText(host?'Мир на двоих сохранён.':'Твой прогресс в этом мире сохранён.',{exact:true}).waitFor();
 await btn('Продолжить').click();
 await barrier(10);
 await at(v=>{__biQA.ec.state.money=v},host?654:123);
 await enter(true); // Real page navigation, old connection closes, and wallet is saved on pagehide.
 assert.equal(await at('()=>__biQA.coop.campaign'),campaign);
 assert.equal(await at('()=>__biQA.ec.state.money'),host?654:123);
 assert.equal(await at('()=>__biQA.ec.count("bag")'),host?12:7);
 if(host){
  assert.equal(await at('()=>__biQA.ec.state.farm.level'),1);
  assert(await at('()=>__biQA.ec.state.farm.planted>0'));
  assert.equal(await at('()=>__biQA.flags.dayOffset'),780);
 } else assert(Math.abs(await at('()=>__biQA.controller.position.x')-245)<2);
 await barrier(20);await p.waitForTimeout(900);
 assert.equal(await at('()=>localStorage.getItem("banana-imperium/normal")'),null);
 assert.deepEqual(errors,[]);
 console.log('PASS production: old room left; new invitation opened the same saved world on two separate Internet connections. Wallet, bag, player and host farm restored.');
} finally {await br.close();}
