import {chromium} from 'playwright';
import {appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const role=process.argv[2],room=process.env.ROOM,host=role==='host';
assert(['host','guest'].includes(role)&&/^[a-f0-9]{32}$/.test(room));
const origin='https://makakaplay.github.io/banana-imperium/';
const ip=(await (await fetch('https://api.ipify.org?format=json',{signal:AbortSignal.timeout(14000)})).json()).ip;
assert(/^(\d{1,3}\.){3}\d{1,3}$/.test(ip));
const prefix=createHash('sha256').update(ip.split('.').slice(0,3).join('.')).digest('hex').slice(0,16);
if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'network='+prefix+'\n');
const br=await chromium.launch({args:['--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[];
try {
 const c=await br.newContext({viewport:{width:720,height:520}});
 await c.addInitScript(room=>{
  localStorage.setItem('banana-imperium/settings',JSON.stringify({quality:'low',resolution:.55,adaptive:false}));
  window.__biProbeRoom=room;
  Object.defineProperty(window,'__biQA',{configurable:true,set(v){
   Object.defineProperty(window,'__biQA',{value:v,configurable:true,writable:true});
   const original=v.renderer.render.bind(v.renderer);
   v.renderer.render=(...args)=>{if(window.__qaRender)original(...args)};
   const send=v.coop.session.publish.bind(v.coop.session);
   v.coop.session.publish=value=>send({...value,qaPhase:window.__biPhase??0});
  }});
 },room);
 const p=await c.newPage();
 p.on('pageerror',e=>{errors.push(e.message);console.log('Page error:',e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log('Console error:',m.text());});
 await p.route('**/assets/index-CIGuRAe-.js',async route=>{
  const res=await route.fetch(),body=await res.text();
  assert(body.includes('r=t==="host"?s():o')&&body.includes('q=!0,b.showGame(!0)'));
  // Test-only hooks, injected by Playwright in these two browsers. The real
  // public game, renderer, assets and network modules are otherwise unchanged.
  await route.fulfill({response:res,body:body.replace('r=t==="host"?s():o','r=t==="host"?(window.__biProbeRoom??s()):o').replace('q=!0,b.showGame(!0)','q=!0,window.__biQA=M.tests,b.showGame(!0)')});
 });
 const w=(s,arg=null,ms=33000)=>p.waitForFunction(s.includes('=>')?'('+s+')('+JSON.stringify(arg)+')':s,null,{timeout:ms,polling:50});
 const at=(s,arg)=>p.evaluate('('+s+')('+JSON.stringify(arg??null)+')');
 const barrier=async n=>{await at(n=>{window.__biPhase=n},n);await w('n=>__biQA.coop.peer?.qaPhase>=n',n,55000);};
 const warp=(x,z)=>at(([x,z])=>__biQA.warp(x,z),[x,z]);
 const sleep=ms=>p.waitForTimeout(ms);
 const btn=name=>p.getByRole('button',{name,exact:true});
 const nick=host?'QA Host':'QA Guest',other=host?'QA Guest':'QA Host',color=host?'Синяя':'Розовая';
 await p.goto(origin+'?v=2.2'+(host?'':'&room='+room),{waitUntil:'domcontentloaded'});
 if(host)await btn('Играть вдвоём').click();
 await p.getByLabel('Ник',{exact:true}).fill(nick);
 await p.getByLabel(color,{exact:true}).check();
 await p.getByLabel('Головной убор',{exact:true}).selectOption(host?'captain':'laurel');
 if(host){
  await btn('Создать комнату').click();
  const url=await p.getByLabel('Приглашение').inputValue({timeout:85000});assert.equal(new URL(url).searchParams.get('room'),room);
  await btn('Вернуться в игру').click();
 }else{
  const until=Date.now()+140000;
  do{
   const join=btn('Войти по коду');
   if(await join.isVisible().catch(()=>false)&&await join.isEnabled().catch(()=>false))await join.click();
   if(await w('!!window.__biQA',null,6000).then(()=>true).catch(()=>false))break;
  }while(Date.now()<until);
 }
 await w('!!window.__biQA',null,95000);
 await w('name=>__biQA.partner?.target?.profile?.name===name',other,90000);
 assert.equal(await at('()=>__biQA.partner.target.profile.color'),host?'pink':'blue');
 assert.equal(await at('()=>__biQA.partner.target.profile.hat'),host?'laurel':'captain');
 assert.equal(await at('()=>__biQA.renderer.getContext().isContextLost()'),false);
 console.log('PASS invitation, game launched in 3D, both nicks, colors and hats synced');
 if(host){
  await btn('Карта').click();
  await p.locator('.map-companion-point[visibility="visible"]').waitFor();
  assert.equal(await p.locator('.map-companion-point').textContent(),other);
  await btn('Найти напарника').click();
  await p.keyboard.press('Escape');
 }
 await barrier(10);
 if(host){
  const n=await at('()=>__biQA.world.interactions.find(n=>n.type==="banana"&&n.x< -300)');
  assert(n);await warp(n.x,n.z);
  await at('()=>__biQA.interact()');
  assert(await at('()=>__biQA.ec.count("bag")')>0);
 }else{
  await w('__biQA.coop.peer?.action==="harvest"');
  assert.equal(await at('()=>__biQA.ec.count("bag")'),0);
 }
 await barrier(20);
 console.log('PASS companion map, online banana gathering and individual inventory');
 await warp(host?-424:-423.5,host?33:33.7);
 await w('__biQA.duo.possible("hug")');await barrier(30);
 for(const [i,action,label] of [[0,'hug','Обняться'],[1,'kiss','Поцеловаться']]){
  const initiator=i===0?host:!host;
  if(initiator){await p.keyboard.press('KeyH');await btn(label).click();}
  await w('a=>__biQA.duo.action===a',action,18000);
  await w('!__biQA.duo.busy',null,11000);await barrier(40+i);
 }
 console.log('PASS hugs and kisses appeared remotely, without requester confirmation');
 for(const [i,type,x,z] of [[0,'bike',-418.35,33.52],[1,'moto',-415,29.03],[2,'buggy',-412,34.5]]){
  const driver=i===1?!host:host;
  await warp(driver?x:x-.61,driver?z:z-.45);await barrier(50+i*5);
  if(driver){
   assert.equal(await at('()=>__biQA.ride()'),true);
   await w('__biQA.coop.peer?.seat?.role==="passenger"');
  }else{
   await w('type=>__biQA.partner.target?.ride===type',type);
   assert.equal(await at('()=>__biQA.ride()'),true);
   assert.equal(await at('()=>__biQA.controller.mode'),'passenger');
  }
  await barrier(51+i*5);
  const old=await at('()=>__biQA.controller.position.toArray()');
  if(driver){
   await at('()=>__biQA.controller.press("forward")');await sleep(600);
   await at('()=>__biQA.controller.release("forward")');
  }
  await w('p=>Math.hypot(__biQA.controller.position.x-p[0],__biQA.controller.position.z-p[2])>.25',old);
  await sleep(350);await barrier(52+i*5);
  if(!driver){
   assert.equal(await at('()=>__biQA.ride()'),true);
   await w('__biQA.controller.mode==="foot"');
  }else{
   await w('__biQA.coop.peer?.seat?.role!=="passenger"');
   assert.equal(await at('()=>__biQA.ride()'),true);
  }
  await barrier(53+i*5);
 }
 console.log('PASS all three two-seat vehicles; driver and passenger across Internet');
 const home='jungle-lodge';
 const door=await at('id=>__biQA.world.interactions.find(o=>o.type==="homeDoor"&&o.data.homeId===id)',home);
 await warp(door.x,door.z+.65);await p.keyboard.press('KeyE');
 await w('id=>__biQA.homes.inside(__biQA.controller.position)?.id===id',home);
 const stand=await at('([id,i])=>__biQA.homes.stand(id,i)',[home,host?0:1]);
 await warp(stand.x,stand.z);await w('__biQA.duo.possible("sleep")');await barrier(70);
 const before=await at('()=>__biQA.coop.peer?.clock?.seconds??0');
 if(host){
  await p.keyboard.press('KeyE');await w('__biQA.duo.pending==="sleep"');
  await sleep(900);assert.equal(await at('()=>__biQA.duo.busy'),false);
 }else await w('__biQA.coop.peer?.duo.request?.kind==="sleep"');
 await barrier(71);
 if(!host)await p.keyboard.press('KeyE');
 await w('__biQA.duo.action==="sleep"',null,18000);
 if(host)await w('(__biQA.flags.dayOffset??0)>0');
 else await w('t=>__biQA.coop.peer?.clock?.seconds-t>400',before);
 await barrier(75);
 console.log('PASS enter home, one press insufficient, second press gives shared dawn');
 await warp(-169,0);await barrier(80);
 if(host)await at('()=>__biQA.board()');
 else {await w('__biQA.coop.peer?.aboard');await at('()=>__biQA.board()');}
 await w('__biQA.isAboard()');await barrier(81);
 if(host)await at('()=>__biQA.testSail(10)');
 await w('__biQA.boat.x> -130 && __biQA.isAboard()');await barrier(82);
 assert.equal(await at('()=>localStorage.getItem("banana-imperium/normal")'),null);
 if(host){
  const third=await at(async room=>{
   const {connectCoop}=await import('./assets/coop-net-CMPZaIaZ.js');
   try{const c=await connectCoop({role:'guest',room});c.close();return 'accepted';}catch(e){return e.code;}
  },room);
  assert.equal(third,'full');
 }
 await barrier(90);
 // Give the peer time to see the last barrier frame before closing the session.
 await sleep(800);
 assert.deepEqual(errors,[]);
 console.log('PASS shared sea voyage, third player excluded, solo save untouched, no JS error');
} finally {await br.close();}
