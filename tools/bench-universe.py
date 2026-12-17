"""Paired WebGL audit for an existing local 2.9.0 release and Banana Universe.

Create two untouched production directories and two VITE_QA=1 builds, e.g.
  npm run build -- --outDir qa/universe-perf/prod
  VITE_QA=1 npm run build -- --outDir qa/universe-perf/play
  python tools/bench-universe.py OLD_PROD NEW_PROD OLD_QA NEW_QA OUT
  # Dedicated timing run (no other browsers running):
  #   --phases startup,frames --trials 3 --frames 20 --tiers low,medium
  # Additional checks: --phases visibility,adaptive,lifecycle,profiles
  # Supply --chromium /path/to/chromium or set BANANA_CHROME as needed.

Fresh browser contexts, ephemeral loopback ports. No network backend or real
player data. Startup is measured on production files with test=1 to prove no
debug surface appears. The QA builds only supply deterministic travel and
access to renderer counters; rendering, input and game updates remain intact.
"""
import argparse
import contextlib
import functools
import hashlib
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import statistics
import threading
import time
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
for key in ('old','new','old_qa','new_qa','out'):
    parser.add_argument(key,type=Path)
parser.add_argument('--trials',type=int,default=3)
parser.add_argument('--frames',type=int,default=12)
parser.add_argument('--phases',default='startup,frames,lifecycle,profiles')
parser.add_argument('--tiers',default='low,medium')
parser.add_argument('--chromium',default=os.getenv('BANANA_CHROME') or None)
args=parser.parse_args()
args.out.mkdir(exist_ok=True,parents=True)
phases=set(args.phases.split(','))
assert phases <= {'startup','frames','lifecycle','profiles','visibility','adaptive'}
assert args.frames>=5 and args.trials>=1
report={'errors':[]}
errors=report['errors']
common_args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader',
             '--enable-unsafe-swiftshader','--enable-precise-memory-info','--disable-dev-shm-usage']

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):
        pass
    def do_GET(self):
        if self.path=='/favicon.ico':
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()

@contextlib.contextmanager
def serve(path):
    assert (path/'index.html').is_file(),path
    http=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(path.resolve())))
    thread=threading.Thread(target=http.serve_forever,daemon=True)
    thread.start()
    try:
        yield 'http://127.0.0.1:'+str(http.server_port)+'/'
    finally:
        http.shutdown()
        http.server_close()
        thread.join()

def manifest(path):
    files=sorted(f for f in path.rglob('*') if f.is_file())
    names={f.relative_to(path).as_posix():f.stat().st_size for f in files}
    digest=hashlib.sha256()
    for f in files:
        digest.update(f.relative_to(path).as_posix().encode()+b'\0')
        digest.update(hashlib.sha256(f.read_bytes()).digest())
    js=b'\n'.join(f.read_bytes() for f in files if f.suffix=='.js')
    return {'files':len(files),'bytes':sum(names.values()),'fingerprint':digest.hexdigest(),
            'byType':{ext:sum(n for f,n in names.items() if f.endswith(ext)) for ext in sorted({p.suffix for p in files})},
            'debugMarkers':[n for n in ('__banana','testSail','VITE_QA') if n.encode() in js]}

def progress():
    (args.out/'metrics.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')

# Observe actual WebGL calls in Chromium rather than trusting pre-reset
# engine counters, which can exclude the shadow pass in Three r180.
WATCH="""
(()=>{
 const metric=window.__audit={calls:0,triangles:0,first:null,click:null};
 window.addEventListener('click',e=>{
  if(e.target.closest?.('.menu button'))metric.click=performance.now();
 },true);
 for(const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
  const proto=WebGL2RenderingContext.prototype, native=proto[key];
  const indexed=key.startsWith('drawElements'),inst=key.endsWith('Instanced');
  proto[key]=function(){
   const value=native.apply(this,arguments);
   if(this.canvas.id!=='viewport')return value;
   metric.calls++;
   if(arguments[0]===this.TRIANGLES)
    metric.triangles+=arguments[indexed?1:2]*(inst?arguments[indexed?4:3]:1)/3;
   if(!metric.started){
    metric.started=true;
    const gl=this;
    queueMicrotask(()=>{
     const pixel=new Uint8Array(4);
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     metric.first=performance.now();
     metric.firstError=gl.getError();
     metric.firstCalls=metric.calls;
     metric.firstTriangles=metric.triangles;
     metric.firstCanvas=[gl.drawingBufferWidth,gl.drawingBufferHeight];
     const ext=gl.getExtension('WEBGL_debug_renderer_info');
     metric.gpu=gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
    });
   }
   return value;
  };
 }
})();
"""


@contextlib.contextmanager
def tab(br,url,tier='low',mode=None,watch='',dimensions=(640,400)):
    context=br.new_context(viewport=dict(zip(('width','height'),dimensions)),device_scale_factor=1)
    options={'quality':tier,'resolution':1,'adaptive':False,'weather':'clear','dayTime':.34}
    context.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify('+json.dumps(options)+'));'+WATCH+watch)
    page=context.new_page()
    page.set_default_timeout(120000)
    def error(e):
        errors.append(str(e))
        print('ERROR',str(e),flush=True)
    page.on('pageerror',error)
    page.on('console',lambda msg:error(msg.text) if msg.type=='error' and 'favicon' not in msg.text else None)
    page.on('response',lambda res:error(str(res.status)+' '+res.url) if res.status>=400 else None)
    try:
        page.goto(url+'?test=1'+('&mode='+mode if mode else ''),wait_until='load')
        if mode:
            page.wait_for_function('Boolean(window.__banana?.stats().frames>1 && __banana.town && __banana.fauna)')
            page.evaluate('__banana.living.state.seed=941')
        yield page
    finally:
        context.close()

def startup(br,url,label):
    with tab(br,url,dimensions=(768,465)) as p:
        button=p.get_by_role('button',name='Новая игра',exact=True)
        button.wait_for()
        p.wait_for_function("performance.getEntriesByName('first-contentful-paint').length>0")
        p.wait_for_load_state('networkidle')
        fetch="""() => {
          const entries=performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource'));
          return {
            requests:entries.length,
            transfer:entries.reduce((n,e)=>n+e.transferSize,0),
            encodedBody:entries.reduce((n,e)=>n+e.encodedBodySize,0),
            files:entries.map(e=>new URL(e.name).pathname),
            fcpMs:performance.getEntriesByName('first-contentful-paint')[0].startTime,
          }
        }"""
        menu=p.evaluate(fetch)
        assert not any(n.endswith('.glb') or '/three-' in n or '/wardrobe-' in n or '/game-' in n for n in menu['files']),menu['files']
        button.click()
        p.wait_for_function("window.__audit.first && document.querySelector('.menu')?.hidden")
        data=p.evaluate("""()=>{const a=__audit;return {
           clickToFrameMs:+(a.first-a.click).toFixed(2),navigationToFrameMs:+a.first.toFixed(2),
           firstCalls:a.firstCalls,firstTriangles:a.firstTriangles,canvas:a.firstCanvas,renderer:a.gpu,
           exposed:'__banana' in window,glError:a.firstError
        }}""")
        assert not data['exposed'] and not data['glError'] and data['firstTriangles']>10000,data
        assert data['canvas']==[768,465],data
        p.wait_for_load_state('networkidle')
        p.wait_for_function("performance.now()-Math.max(...performance.getEntriesByType('resource').map(e=>e.responseEnd))>500")
        total=p.evaluate(fetch)
        assert any(n.endswith('.glb') for n in total['files'])
        assert not any('/rome-' in n or '/roman-interiors-' in n or '/coop-webrtc-' in n for n in total['files'])
        print('startup',label,'menu',menu['fcpMs'],'click → synchronized world',data['clickToFrameMs'],flush=True)
        return {'menu':menu,'world':total,**data}

def heap(cdp):
    cdp.send('HeapProfiler.collectGarbage')
    details=cdp.send('Runtime.getHeapUsage')
    return {k:int(details[k]) for k in ('usedSize','embedderHeapUsedSize','backingStorageSize') if k in details}

def percentile(data,fraction):
    return sorted(data)[math.ceil(len(data)*fraction)-1]

# Real game loop including UI, controls, scene updates and GPU. Warm-up draws
# are excluded; the explicit synchronization adds overhead, so these frame
# intervals are for paired diagnosis only, not a physical frame-rate claim.
MEASURE="""
async ([x,z,yaw,region,n])=>{
 const b=__banana,a=__audit,r=b.renderer,g=r.getContext();
 if(region)await b.world.ensure(region);
 b.warp(x,z);b.controller.snapCamera(yaw,.21,5.3);
 const tick=()=>new Promise(requestAnimationFrame),pixel=new Uint8Array(4);
 const read=()=>{g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);return performance.now()};
 for(let i=0;i<7;i++){await tick();read()}
 const initial=b.stats().frames;
 a.calls=a.triangles=0;
 let prev=performance.now(),rows=[];
 for(let i=0;i<n;i++){
   await tick();
   const t=read();
   rows.push({ms:+(t-prev).toFixed(2),calls:a.calls,triangles:a.triangles,
              threeCalls:r.info.render.calls,threeTriangles:r.info.render.triangles});
   a.calls=a.triangles=0;prev=t;
 }
 return {rows,rendered:b.stats().frames-initial,position:b.controller.position.toArray(),
   eye:b.camera.position.toArray(),quaternion:b.camera.quaternion.toArray(),
   fov:b.camera.fov,canvas:[g.drawingBufferWidth,g.drawingBufferHeight],
   memory:{...r.info.memory,programs:r.info.programs.length},
   culled:b.perf.snapshot().culled,glError:g.getError()};
}
"""
zones=[('jungle',-420,32,1.55,'jungle'),('sea',-25,0,1.55,None),
       ('market',244,-5,1.55,'rome'),('forum',290,7,1.55,'rome'),('ostia',236,111,1.57,'rome')]

def frames(br,url,label,tier):
    results={}
    with tab(br,url,tier,mode='normal') as p:
        cdp=p.context.new_cdp_session(p)
        for name,x,z,yaw,region in zones:
            data=p.evaluate(MEASURE,[x,z,yaw,region,args.frames])
            assert data['canvas']==[640,400] and not data['glError'],data
            assert data['rendered']==args.frames and all(row['calls']>0 and row['triangles']>1000 for row in data['rows']),data
            assert math.hypot(data['position'][0]-x,data['position'][2]-z)<6,data
            data['heap']=heap(cdp)
            rows=data['rows']
            ms=[r['ms'] for r in rows]
            data['median']={field:statistics.median(r[field] for r in rows) for field in rows[0]}
            data.update(p95Ms=percentile(ms,.95),longFrames=sum(t>50 for t in ms),worstMs=max(ms))
            results[name]=data
            print('frames',tier,label,name,data['median'],flush=True)
            p.screenshot(path=str(args.out/(tier+'-'+label+'-'+name+'.png')))
    return results

def compare(old,new):
    delta={}
    for name in old:
        a,b=old[name],new[name]
        gap=math.dist(a['eye'],b['eye'])
        angle=math.dist(a['quaternion'],b['quaternion'])
        delta[name]={'eyeDistance':round(gap,4),'rotationDistance':round(angle,4),'sameFov':a['fov']==b['fov'],
                     'differencePct':{k:round((b['median'][k]/v-1)*100,2) for k,v in a['median'].items() if v}}
    return delta


LIFECYCLE="""
(()=>{
 const intervals=new Set(),start=window.setInterval,end=window.clearInterval;
 const observers=new Set();
 window.setInterval=function(...args){
   const id=start.apply(this,args);intervals.add(id);return id;
 };
 window.clearInterval=function(id){intervals.delete(id);return end.call(this,id)};
 for(const name of ['ResizeObserver','MutationObserver']){
   const base=window[name];
   if(!base)continue;
   window[name]=class extends base{
     observe(...args){const result=super.observe(...args);observers.add(this);return result;}
     disconnect(){observers.delete(this);return super.disconnect();}
   };
 }
 window.__lease=()=>({intervals:intervals.size,observers:observers.size});
})();
"""
def retained(cdp,p):
    # Chromium can retain a detached SVG in its DevTools console, e.g.
    # after reporting a scroll-handler warning. Do not count inspector
    # references as live application roots. Page/console errors above
    # remain in the independent Python report.
    cdp.send('Runtime.discardConsoleEntries')
    gc=heap(cdp)
    listeners={}
    for expr in ('window','document','document.getElementById("viewport")'):
        ref=cdp.send('Runtime.evaluate',{'expression':expr,'objectGroup':'bi-audit'})['result']['objectId']
        items=cdp.send('DOMDebugger.getEventListeners',{'objectId':ref,'depth':0})['listeners']
        listeners[expr]=sorted(o['type'] for o in items)
    styles={}
    for i,name in enumerate(p.evaluate("""Array.from(document.querySelectorAll('link[rel="stylesheet"]'),l=>new URL(l.href).pathname)""")):
        expr=f"""document.querySelectorAll('link[rel="stylesheet"]')[{i}]"""
        ref=cdp.send('Runtime.evaluate',{'expression':expr,'objectGroup':'bi-audit'})['result']['objectId']
        items=cdp.send('DOMDebugger.getEventListeners',{'objectId':ref,'depth':0})['listeners']
        if items:
            styles[name]=sorted(o['type'] for o in items)
    cdp.send('Runtime.releaseObjectGroup',{'objectGroup':'bi-audit'})
    return {'heap':gc,'stylesheetListeners':styles,'counters':cdp.send('Memory.getDOMCounters'),'listeners':listeners,
            **p.evaluate("""()=>({...__lease(),liveGame:!!window.__banana,
                retained:window.__weak?.map(ref=>Boolean(ref.deref()))??[],
                attachedEditor:!!document.querySelector('.cb-stage canvas')})""")}

def lifecycle(br,url):
    with tab(br,url,watch=LIFECYCLE,dimensions=(822,534)) as p:
        cdp=p.context.new_cdp_session(p)
        # Install Playwright's own click/keyboard observers before the
        # baseline. This also verifies settings are usable before WebGL.
        p.get_by_role('button',name='Настройки',exact=True).click()
        p.wait_for_function("Boolean(document.querySelector('.modal:not([hidden])'))")
        p.keyboard.press('Escape')
        p.wait_for_function("!document.querySelector('.modal:not([hidden])')")
        assert p.evaluate('!__audit.started')
        checks=[retained(cdp,p)]
        editors=[]
        for i in range(3):
            p.get_by_role('button',name='Продолжить' if i else 'Новая игра',exact=True).click()
            p.wait_for_function('Boolean(window.__banana?.sweet?.ready && __banana.stats().frames>1 && __banana.town && __banana.fauna)')
            p.evaluate("""()=>{
             window.__weak=[new WeakRef(__banana),new WeakRef(__banana.scene),new WeakRef(__banana.renderer)];
             __banana.warp(-441,42.5);
             if(!__banana.sweet.state.build.owned.jungle){
              __banana.ec.state.money=10000;
              __banana.sweet.run('plotBuy',['jungle']);
             }
             __banana.open('map');
            }""")
            p.wait_for_function("Boolean(document.querySelector('svg.map'))")
            p.keyboard.press('Escape')
            p.wait_for_function("!document.querySelector('.modal:not([hidden])')")
            p.get_by_role('button',name='Строить',exact=True).click()
            p.wait_for_function("Boolean(document.querySelector('.cb-stage canvas'))")
            p.wait_for_timeout(700)
            editors.append(p.evaluate("""()=>{
             const canvas=document.querySelector('.cb-stage canvas'),g=canvas.getContext('webgl2');
             return {width:canvas.width,height:canvas.height,glError:g?.getError(),lost:g?.isContextLost(),...__lease()};
            }"""))
            assert not editors[-1]['lost'] and editors[-1]['glError']==0,editors[-1]
            p.keyboard.press('Escape')
            p.wait_for_function("!document.querySelector('.cb-stage canvas')")
            p.evaluate("__banana.open('pause')")
            p.get_by_role('button',name='Главное меню',exact=True).click()
            p.wait_for_function("!window.__banana && !document.querySelector('.menu').hidden")
            # Atlas timers self-clear in <=900ms. The editor renderer is
            # leased for 450ms so sequential edits do not churn contexts.
            p.wait_for_timeout(1150)
            sample=retained(cdp,p)
            if any(sample['retained']):
                # Allow transient browser focus / audio tasks another turn
                # after the first GC before judging weak reachability.
                p.wait_for_timeout(4000)
                final=retained(cdp,p)
                final['after1150ms']=sample['retained']
                sample=final
            checks.append(sample)
            print('menu after cycle',i+1,checks[-1],flush=True)
        return {'menu':checks,'editors':editors}

def check_lifecycle(result):
    base=result['menu'][0]
    for entry in result['menu'][1:]:
        assert not entry['liveGame'] and not entry['attachedEditor'],entry
        assert entry['intervals']==base['intervals'] and entry['observers']==base['observers'],entry
        assert entry['listeners']==base['listeners'],entry
        assert not entry['stylesheetListeners'],entry
        assert not any(entry['retained']),entry

def profiles(br,url):
    switches=[]
    with tab(br,url,mode='survey') as p:
        for tier in ['medium','high','ultra','cinematic','low']:
            p.evaluate("__banana.open('settings')")
            choice=p.get_by_label('Качество графики',exact=True)
            choice.select_option(tier)
            p.wait_for_function("tier=>__banana.perf.snapshot().quality===tier",arg=tier)
            p.get_by_label('Адаптивное разрешение',exact=True).set_checked(False)
            p.keyboard.press('Escape')
            p.wait_for_function('!__banana.perf.snapshot().adaptive')
            row=p.evaluate("""async ()=>{
             const b=__banana,r=b.renderer,g=r.getContext();
             for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
             const pixel=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
             const water=b.scene.getObjectByName('Mare • shelf and open sea');
             return {quality:b.perf.snapshot().quality,calls:r.info.render.calls,
                     triangles:r.info.render.triangles,shadow:r.shadowMap.enabled,
                     waterVertices:water?.geometry.attributes.position.count,
                     memory:{...r.info.memory},glError:g.getError()};
            }""")
            assert row['quality']==tier and row['calls']>10 and row['triangles']>10000 and not row['glError'],row
            assert row['shadow']==(tier!='low'),row
            switches.append(row)
            p.screenshot(path=str(args.out/('graphics-'+tier+'.png')))
    return switches

# Freeze simulation for three real draws in one JS turn: both unculled
# references must match. This catches clipped geometry, wrong custom
# attributes and stale GPU prefixes that counters alone cannot detect.
VISIBILITY="""
async ([x,z,yaw,region])=>{
 const b=__banana,r=b.renderer,g=r.getContext();
 if(region)await b.world.ensure(region);
 b.warp(x,z);b.controller.snapCamera(yaw,.21,5.3);
 for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
 const w=g.drawingBufferWidth,h=g.drawingBufferHeight;
 const draw=enabled=>{
   b.perf.setCulling(enabled);
   r.render(b.scene,b.camera);
   const pixels=new Uint8Array(w*h*4);
   g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,pixels);
   return {pixels,triangles:r.info.render.triangles,calls:r.info.render.calls};
 };
 const compare=(a,b)=>{
   let pixels=0,worst=0,total=0;
   for(let i=0;i<a.length;i+=4){
     const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
     if(delta)pixels++;
     worst=Math.max(worst,delta);total+=delta;
   }
   return {pixels,worst,total};
 };
 try{
   const a=draw(false),c=draw(true),d=draw(false);
   return {raw:a.triangles,culled:c.triangles,rawCalls:a.calls,culledCalls:c.calls,
     betweenControls:compare(a.pixels,d.pixels),delta:compare(a.pixels,c.pixels),
     pixels:w*h,glError:g.getError()};
 }finally{b.perf.setCulling(true)}
}
"""

def visibility(br,url):
    verification={}
    for tier in args.tiers.split(','):
        with tab(br,url,tier,mode='normal',dimensions=(416,260)) as p:
            rows=verification[tier]={}
            for name,x,z,yaw,region in zones:
                data=rows[name]=p.evaluate(VISIBILITY,[x,z,yaw,region])
                assert not data['glError'],data
                print('visibility',tier,name,data,flush=True)
    return verification

def check_visibility(result):
    for tier in result.values():
        for data in tier.values():
            assert data['betweenControls']['pixels']==0,data
            assert data['delta']['pixels']==0,data
            assert 0<data['culled']<data['raw'],data
def adaptive(br,url):
    # A synthetic clock exercises the actual frame hook without making
    # a test depend on whether this machine happens to be overloaded.
    with tab(br,url,'medium',mode='survey',dimensions=(512,320)) as p:
        def toggle(value):
            p.evaluate("__banana.open('settings')")
            p.get_by_label('Адаптивное разрешение',exact=True).set_checked(value)
            p.wait_for_function('v=>__banana.perf.snapshot().adaptive===v',arg=value)
            p.keyboard.press('Escape')
            p.wait_for_function("!document.querySelector('.modal:not([hidden])')")
        read="""async ()=>{
          for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
          const b=__banana,q=b.perf.snapshot(),sun=b.scene.children.find(c=>c.isDirectionalLight);
          return {pressure:q.pressure,detail:q.detailScale,particles:q.particles,npcs:q.npcDensity,
            far:b.camera.far,shadow:sun.shadow.mapSize.x,glError:b.renderer.getContext().getError(),
            saved:JSON.parse(localStorage.getItem('banana-imperium/settings'))};
        }"""
        before=p.evaluate(read)
        toggle(True)
        p.evaluate("""()=>{
          const perf=__banana.perf,frame=perf.frame;
          perf.frame=(now,paused)=>{
            if(paused)return frame(now,true);
            perf.frame=frame;
            frame(now,true);
            let changed=false;
            for(let i=1;i<=180&&!changed;i++)changed=frame(now+i*50,false);
            return changed;
          };
        }""")
        reduced=p.evaluate(read)
        toggle(False)
        restored=p.evaluate(read)
        assert before['pressure']==0 and reduced['pressure']==1 and restored['pressure']==0,(before,reduced,restored)
        for key in ['detail','particles','npcs','far','shadow']:
            assert restored[key]==before[key]>reduced[key]>0,(key,before,reduced,restored)
        assert all(not x['glError'] for x in (before,reduced,restored))
        for key in ['quality','resolution','detail','particles','npcDensity','drawDistance','shadows']:
            assert before['saved'].get(key)==reduced['saved'].get(key)==restored['saved'].get(key),key
        assert reduced['saved']['adaptive'] and not restored['saved']['adaptive']
        for sample in before,reduced,restored:
            del sample['saved']
        return {'clock':'Synthetic 50 ms performance samples, real settings UI and frame hook. Not a timing test.',
                'before':before,'reduced':reduced,'restored':restored}
def summary():
    totals={}
    if 'startup' in report:
        for label,samples in report['startup'].items():
            totals[label]={
              'menuFcpMs':statistics.median(s['menu']['fcpMs'] for s in samples),
              'clickToFrameMs':statistics.median(s['clickToFrameMs'] for s in samples),
              'menuBodyBytes':statistics.median(s['menu']['encodedBody'] for s in samples),
              'includingWorldBodyBytes':statistics.median(s['world']['encodedBody'] for s in samples)
            }
    for tier,results in report.get('frames',{}).items():
        for label in ('old','new'):
            views=results[label].values()
            rows=[row for v in views for row in v['rows']]
            times=[r['ms'] for r in rows]
            totals.setdefault(label,{})[tier]={
              'frames':len(rows),'medianMs':statistics.median(times),
              'p95Ms':percentile(times,.95),'longFrames':sum(t>50 for t in times),
              'worstMs':max(times),'meanCalls':statistics.mean(r['calls'] for r in rows),
              'meanTriangles':statistics.mean(r['triangles'] for r in rows),
              'peakPostGcHeapBytes':max(v['heap']['usedSize'] for v in views),
              'maxGeometries':max(v['memory']['geometries'] for v in views),
              'maxTextures':max(v['memory']['textures'] for v in views)
            }
    return totals

def main():
    report['startedUTC']=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
    report.update(method={
      'startup':'Real production, fresh contexts, navigation FCP and New Game click through first WebGL frame including a synchronous 1px readback. Local uncompressed loopback server; transferSize includes browser transport accounting. World transfer is after network idle. No physical-device or remote-network inference.',
      'frames':'VITE_QA=1 normal game, full RAF loop and 1px synchronous readback per frame after 7 warmups. Seed 941, viewport 640x400 DPR1, fixed resolution 1, adaptation off. Camera yaw and pose fixed per location. Draw counts include shadow/post passes observed at WebGL2; Three counters supplied separately. No production FPS inference.',
      'heap':'Runtime.getHeapUsage after forced GC. usedSize = JS heap bytes; backingStorageSize includes ArrayBuffers. Not physical VRAM.',
      'lifecycle':'Map and real 3D editor, exit and resume three times. Wait 1.15s after menu (5.15s if needed), collect garbage and test weak reachability of previous QA object, scene, renderer.'
    })
    report['builds']={k:manifest(getattr(args,k)) for k in ['old','new','old_qa','new_qa']}
    for key in ('new','new_qa'):
        assets=getattr(args,key)/'assets'
        for name,ext in [('macaque','glb'),('menu','webp')]:
            assert (assets/(name+'-universe.'+ext)).is_file(),name
            assert not (assets/(name+'.'+ext)).exists(),name
    assert report['builds']['new']['debugMarkers']==[],report['builds']['new']
    assert all('__banana' in report['builds'][k]['debugMarkers'] for k in ['old_qa','new_qa'])
    with contextlib.ExitStack() as stack,sync_playwright() as pw:
        urls={k:stack.enter_context(serve(getattr(args,k))) for k in report['builds']}
        br=pw.chromium.launch(executable_path=args.chromium,headless=True,args=common_args)
        report['browser']=br.version
        if 'startup' in phases:
            report['startup']={'old':[],'new':[]}
            for i in range(args.trials):
                for label in (['new','old'] if i%2 else ['old','new']):
                    report['startup'][label].append(startup(br,urls[label],label))
                    progress()
        if 'frames' in phases:
            report['frames']={}
            for i,tier in enumerate(args.tiers.split(',')):
                data=report['frames'][tier]={}
                for label in (['new','old'] if i%2 else ['old','new']):
                    data[label]=frames(br,urls[label+'_qa'],label,tier)
                    progress()
                data['delta']=compare(data['old'],data['new'])
        if 'visibility' in phases:
            report['visibility']=visibility(br,urls['new_qa'])
            progress()
            check_visibility(report['visibility'])
        if 'adaptive' in phases:
            report['adaptive']=adaptive(br,urls['new_qa'])
            progress()
        if 'profiles' in phases:
            report['profiles']=profiles(br,urls['new_qa'])
            progress()
        if 'lifecycle' in phases:
            report['lifecycle']=lifecycle(br,urls['new_qa'])
            check_lifecycle(report['lifecycle'])
        br.close()
    report['finishedUTC']=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
    report['summary']=summary()
    assert not errors,errors

if __name__=='__main__':
    try:
        main()
        report['passed']=True
    finally:
        progress()

