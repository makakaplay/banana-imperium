"""Small browser storage fixture: no main game, server or relay dependencies."""
import functools,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path(__file__).resolve().parents[1]/'src')))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME'),args=['--no-sandbox'])
  page=br.new_page();page.goto(f'http://127.0.0.1:{server.server_port}/')
  result=page.evaluate("""async()=>{
   const {createLocalAlbum,ALBUM_LIMIT}=await import('/together-album.js');
   const old='banana-imperium/photos-v1';
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   ctx.fillStyle='orange';ctx.fillRect(0,0,100,100);
   const img=canvas.toDataURL('image/jpeg');
   const jpeg=await new Promise(r=>canvas.toBlob(r,'image/jpeg'));
   const raw=JSON.stringify([{at:130,image:img},{at:-1,image:'data:text/html;base64,abc='}]);
   localStorage.setItem(old,raw);
   const album=createLocalAlbum({storage:localStorage});
   const [item]=await album.list();
   if(!item||item.at!==130||(await album.read(item.id)).type!=='image/jpeg')throw Error('migration');
   if(localStorage.getItem(old)!==raw)throw Error('lost original');
   await album.remove(item.id);
   const reopened=createLocalAlbum({storage:localStorage});
   if((await reopened.list()).length!==0)throw Error('legacy duplication');
   const world=createLocalAlbum({worldId:'campaign:guest'});
   const outcomes=await Promise.allSettled(Array.from({length:ALBUM_LIMIT+1},()=>world.write(jpeg,{caption:'Test',place:'https://example.test/secret?invite=abc'})));
   const rows=await world.list();
   if(rows.length!==ALBUM_LIMIT||outcomes.filter(x=>x.status==='rejected').length!==1)throw Error('limit');
   if(rows[0].place!=='Открытый мир')throw Error('URL exposure');
   if((await album.list()).length!==0)throw Error('world leakage');
   for(const action of ['read','update','remove']){
    try{await album[action](rows[0].id,{caption:'NO'});}catch{continue;}
    throw Error('cross-scope '+action);
   }
   await world.remove(rows[0].id);await world.write(jpeg);
   if((await world.list()).length!==ALBUM_LIMIT)throw Error('free slot');
   return 'PASS: migration, original backup, no resurrection, world isolation, quota race, deletion + reuse';
  }""")
  print(result);br.close()
finally:server.shutdown();server.server_close()
