/* Optional real-input test: install playwright and Chromium, then node tests/engine.browser.cjs.
   Only the isolated test page exposes the controller; no production debug hooks. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const errors=[];
async function run(){
 const {createServer}=await import('vite');
 const vite=await createServer({server:{host:'127.0.0.1',port:0},configFile:false,logLevel:'error',optimizeDeps:{include:['three'],noDiscovery:true}});
 const binary=process.env.CHROMIUM || (fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
 let browser;
 try {
  await vite.listen();
  browser=await chromium.launch({executablePath:binary,headless:true});
  async function launch(touch){
    const p=await browser.newPage({viewport:touch?{width:850,height:420}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
    p.setDefaultTimeout(5000);
    p.on('pageerror',err=>errors.push(String(err)));
    await p.route('**/__engine-test',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="game"></div><script type="module">
    import {createController} from '/src/engine.js';
    import {createLayout} from '/src/layout.js';
    import {PerspectiveCamera} from '/node_modules/three/build/three.module.js';
    window.ui=createLayout(document.getElementById('game'),{open:()=>ctrl.setPaused(true),close:()=>ctrl.setPaused(false),interact:()=>ctrl.press('interact')});
    window.cam=new PerspectiveCamera(55,1.5,.1,300);
    window.ctrl=createController({camera:cam,element:ui.canvas});
    ui.showGame(true);ui.display({count:0,money:0,capacity:30});
    ctrl.bindTouch(ui.touch);ctrl.snapCamera();
    window.step=(n=1)=>{for(let i=0;i<n;++i)ctrl.update(1/60)};
    </script>`}));
    await p.goto(vite.resolvedUrls.local[0]+'__engine-test');await p.waitForFunction(()=>window.step!==undefined,null,{timeout:5000});
    return p;
  }
  const p=await launch(false);
  await p.keyboard.down('w');await p.keyboard.down('Shift');
  assert.ok(await p.evaluate(()=>{step(60);return ctrl.position.x>7&&ctrl.state.sprint}));
  await p.keyboard.press('e');assert.deepEqual(await p.evaluate(()=>[ctrl.consume('interact'),ctrl.consume('interact')]),[true,false]);
  await p.keyboard.press('i');assert.equal(await p.evaluate(()=>ctrl.consume('inventory')),true);
  await p.keyboard.up('Shift');await p.keyboard.up('w');
  await p.mouse.move(540,370);await p.mouse.down();await p.mouse.move(620,380,{steps:5});await p.mouse.up();
  assert.ok(await p.evaluate(()=>ctrl.cameraYaw<Math.PI/2-.15&&!ctrl.locked));
  await p.mouse.wheel(0,-100);await p.waitForFunction(()=>ctrl.distance<5.1);
  await p.mouse.click(620,380);await p.waitForFunction(()=>ctrl.locked,null,{timeout:2500});
  await p.evaluate(()=>ctrl.setPaused(true));await p.waitForFunction(()=>!ctrl.locked,null,{timeout:2500});
  await p.keyboard.down('w');await p.keyboard.press('e');
  assert.ok(await p.evaluate(()=>ctrl.input.forward===0&&!ctrl.consume('interact')&&!ctrl.consume('pause')));
  await p.keyboard.up('w');await p.keyboard.press('Escape');
  assert.ok(await p.evaluate(()=>ctrl.consume('pause')));
  await p.evaluate(()=>ctrl.setPaused(false));
  await p.keyboard.down('w');await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.ok(await p.evaluate(()=>ctrl.input.forward===0&&ctrl.consume('pause')));
  await p.keyboard.up('w');await p.keyboard.press('Tab');
  assert.ok(await p.evaluate(()=>document.activeElement?.tagName==='BUTTON'));
  await p.keyboard.press('Space');assert.ok(await p.evaluate(()=>!ctrl.consume('jump')&&ctrl.paused));
  console.log('Keyboard, interaction edges, drag, wheel, canvas pointer lock/unlock, pause, simulated blur, Tab/Space: PASS');
  await p.close();
  const t=await launch(true);const cdp=await t.context().newCDPSession(t);
  const touch=async (type,...touchPoints)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await t.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  };
  const rect=await t.locator('.stick').boundingBox();
  assert.ok(rect&&rect.width>40);
  const a={x:Math.round(rect.x+rect.width/2),y:Math.round(rect.y+rect.height/2),id:1};
  await touch('touchStart',a);a.y-=30;await touch('touchMove',a);
  assert.ok(await t.evaluate(()=>{step(40);return ctrl.input.forward>.8&&ctrl.position.x>2}));
  const b={x:480,y:220,id:2};
  await touch('touchStart',a,b);b.x+=55;await touch('touchMove',a,b);
  assert.ok(await t.evaluate(()=>ctrl.input.forward>.8&&ctrl.cameraYaw<Math.PI/2-.12));
  await touch('touchEnd');assert.ok(await t.evaluate(()=>ctrl.input.forward===0));
  const l={x:350,y:180,id:3},r={x:520,y:180,id:4};
  await touch('touchStart',l,r);l.x-=60;r.x+=60;await touch('touchMove',l,r);await touch('touchEnd');
  assert.ok(await t.evaluate(()=>ctrl.distance<4));
  await t.locator('.touch-interact').tap();assert.ok(await t.evaluate(()=>ctrl.consume('interact')));
  await t.locator('.touch-jump').tap();assert.ok(await t.evaluate(()=>{step(5);return ctrl.state.airborne}));
  console.log('Mobile joystick, simultaneous camera drag, pinch, interact and jump: PASS');
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await vite.close();}
}
run().catch(e=>{console.error(e,errors);process.exitCode=1;});
