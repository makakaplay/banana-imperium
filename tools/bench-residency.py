"""Measure browser resource counters, monotonic growth and JS heap across travel.
Do not interpret counters/geometry byte estimates as measured video memory."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import argparse,functools,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('dist',type=Path);ap.add_argument('--chromium',default='/tmp/chromium');args=ap.parse_args()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info'])
 pg=br.new_page(viewport={'width':640,'height':400});cdp=pg.context.new_cdp_session(pg);errors=[]
 pg.on('pageerror',lambda e: errors.append(str(e)))
 pg.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and 'favicon' not in msg.text else None)
 pg.add_init_script('localStorage.setItem("banana-imperium/settings",JSON.stringify({quality:"low",resolution:.65,adaptive:false}));')
 pg.goto(f'http://127.0.0.1:{srv.server_port}/?mode=survey&test=1')
 pg.wait_for_function('window.__banana?.stats().frames>1',timeout=90000)
 points=[]
 for cycle in range(3):
  for zone,x,z in [('jungle',-420,32),('sea',-25,0),('rome',245,-6),('far-rome',499,-64)]:
   pg.evaluate('''async ([id,x,z])=>{
    const b=__banana;b.close();if(id==='jungle'||id==='rome')await b.world.ensure(id);
    b.warp(x,z);b.pause(true);
    let y=Math.max(b.world.height(x,z),.4);b.camera.position.set(x-6,y+3.1,z+.8);b.camera.lookAt(x+8,y+1,z);
    for(let i=0;i<2;i++)await new Promise(r=>requestAnimationFrame(r));
   }''',[zone,x,z])
   cdp.send('HeapProfiler.collectGarbage')
   data=pg.evaluate('''()=>{
    const b=__banana,r=b.renderer,g=r.getContext();
    const seen=new Set();let cpuVertexBytes=0,meshes=0,instancedVertexBytes=0,regionNodes=0;
    b.scene.traverse(o=>{
     if(o.isMesh)meshes++;
     if(o.isMesh&&o.parent?.parent===b.scene)regionNodes++;
     const geo=o.geometry;
     if(geo&&!seen.has(geo)){
      seen.add(geo);
      const attrs=[...Object.values(geo.attributes),geo.index];
      const buffers=new Set(attrs.map(a=>a?.array?.buffer??a?.data?.array?.buffer).filter(Boolean));
      cpuVertexBytes+=[...buffers].reduce((n,x)=>n+x.byteLength,0);
     }
     if(o.isInstancedMesh)instancedVertexBytes+=(o.instanceMatrix?.array?.byteLength??0)+(o.instanceColor?.array?.byteLength??0);
    });
    return {sceneGeometry:seen.size,cpuVertexBytes,instancedVertexBytes,jsHeapBytes:performance.memory?.usedJSHeapSize??null,
      meshes,regionNodes,renderer:{...r.info.memory},glError:g.getError(),
      namedRegion:b.scene.children.map(n=>n.name).filter(n=>/рим|тропик/i.test(n)),
      collisionCells:b.world.obstacles.length
    };
   }''')
   points.append({'cycle':cycle+1,'zone':zone,**data})
 print(json.dumps({'browser':br.version,'method':'SwiftShader webgl resource counts; CPU typed buffers; GC before JS heap; not physical VRAM','points':points,'errors':errors},ensure_ascii=False,indent=2))
 br.close()
 if errors or any(v['glError'] for v in points):raise SystemExit(1)
srv.shutdown()
