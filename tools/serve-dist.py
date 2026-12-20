"""Launch the included static release, without Node or dependency installation."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import argparse,functools,threading,webbrowser
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--open',action='store_true');p.add_argument('--host',default='127.0.0.1');p.add_argument('--port',type=int,default=4173)
a=p.parse_args();d=Path(__file__).resolve().parents[1]/'dist'
if not (d/'index.html').is_file():p.error('dist/index.html is missing. Build with npm run build or extract the complete ZIP.')
s=ThreadingHTTPServer((a.host,a.port),functools.partial(SimpleHTTPRequestHandler,directory=str(d)))
url=f'http://127.0.0.1:{s.server_port}/'
print('Banana Imperium 4.0.0 NOVARIUS',url,flush=True)
if a.open:threading.Thread(target=webbrowser.open,args=(url,),daemon=True).start()
try:s.serve_forever()
except KeyboardInterrupt:pass
finally:s.server_close()
