"""Real PeerJS WebRTC smoke. No online PeerServer, STUN/TURN or user room.
Requires Python Playwright, websockets.sync and the project's installed esbuild.
Only ephemeral loopback sockets, a test-only signaling switch, and isolated
Chromium contexts are used; gameplay payloads cross native RTCDataChannels.
"""
import json, os, subprocess, threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright
from websockets.sync.server import serve
from websockets.exceptions import ConnectionClosed

root=Path(__file__).resolve().parents[1]
registry={}
counts={}
lock=threading.Lock()
def signal(ws):
 peer=parse_qs(urlsplit(ws.request.path).query)['id'][0]
 with lock:
  if peer in registry:ws.send('{"type":"ID-TAKEN"}');return
  registry[peer]=ws
 try:
  ws.send('{"type":"OPEN"}')
  for raw in ws:
   packet=json.loads(raw)
   counts[packet.get('type')]=counts.get(packet.get('type'),0)+1
   if packet.get('type') not in ('OFFER','ANSWER','CANDIDATE'):continue
   with lock:target=registry.get(packet.get('dst'))
   if target is None:
    if packet['type']=='OFFER':ws.send(json.dumps({'type':'EXPIRE','src':packet['dst']}))
    continue
   target.send(json.dumps({**packet,'src':peer}))
 except ConnectionClosed:pass
 finally:
  with lock:
   if registry.get(peer) is ws:del registry[peer]

with TemporaryDirectory(prefix='banana-rtc-') as tmp:
 home=Path(tmp)
 subprocess.run([str(root/'node_modules/.bin/esbuild'),'src/coop-net.js','--bundle','--format=esm','--platform=browser','--outfile='+str(home/'net.js')],cwd=root,check=True)
 (home/'index.html').write_text('<!doctype html><meta charset="utf-8"><script type="module">import * as net from "./net.js"; window.net=net;</script>')
 class Site(SimpleHTTPRequestHandler):
  def __init__(self,*args,**kwargs):super().__init__(*args,directory=tmp,**kwargs)
  def log_message(self,*args):pass
 site=ThreadingHTTPServer(('127.0.0.1',0),Site)
 origin='http://127.0.0.1:'+str(site.server_port)
 signal_server=serve(signal,'127.0.0.1',0,origins=[origin])
 port=signal_server.socket.getsockname()[1]
 for server in (site,signal_server):threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   br=pw.chromium.launch(executable_path=os.getenv('BANANA_CHROME',str(root.parent/'banana-browser-runtime/chromium')),headless=True,
    args=['--no-sandbox','--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream',
     '--disable-features=WebRtcHideLocalIpsWithMdns','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
   # Isolated CI has only loopback and no mDNS. Adjacent test contexts can
   # gather host candidates with synthetic device permission. This harness
   # never requests a stream; no real media device or public service is used.
   pages=[br.new_context(permissions=['microphone']).new_page() for i in range(3)]
   errors=[]
   for p in pages:
    p.set_default_timeout(22000);p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script("""window.links=[];window.historyRTC=[];const PC=window.RTCPeerConnection;
     window.RTCPeerConnection=class extends PC{constructor(...a){super(...a);window.links.push(this);
      this.addEventListener("iceconnectionstatechange",()=>historyRTC.push(this.iceConnectionState));
      this.addEventListener("icecandidate",ev=>historyRTC.push(ev.candidate?.type||"end"));
      this.addEventListener("datachannel",ev=>historyRTC.push("channel"));}};""")
    p.goto(origin);p.wait_for_function('!!window.net')
   a,b,c=pages
   code=a.evaluate('window.net.newRoomCode()')
   def attach(p,role):
    return p.evaluate("""async ([room,role,port])=>{
      window.stages=[];window.peer=null;
      try{
       window.wire=await window.net.connectCoop({room,role,endpoint:'',
        peerOptions:{host:'127.0.0.1',secure:false,port,path:'/',config:{iceServers:[]}},
        onState:p=>{window.peer=p},onStatus:(s,t)=>{window.stages.push(s);window.detail=t}});
       return wire.role;
      }catch(e){return e.code;}
    }""",[code,role,port])
   def move(p,x):
    p.evaluate("""x=>{window.pose={x,y:2,z:5};
     if(window.wire.role==='host')window.pose.campaign='4'.repeat(32);
     window.wire.publish(window.pose);
     if(!window.timer)window.timer=setInterval(()=>window.wire.publish(window.pose),75);
    }""",x)
   assert attach(a,'host')=='host'
   move(a,1)
   hired=attach(b,'guest')
   if hired!='guest':print('DIAG',hired,counts,errors,[p.evaluate('[window.stages,window.historyRTC]') for p in (a,b)],flush=True)
   assert hired=='guest'
   move(b,2)
   a.wait_for_function('window.peer?.x===2')
   b.wait_for_function('window.peer?.x===1')
   assert attach(c,'guest')=='full'
   assert a.evaluate("links.some(pc=>pc.connectionState==='connected')")
   print('PASS native WebRTC: 2 active seats; third client refused',flush=True)
   b.evaluate("links.forEach(pc=>pc.close())")
   b.wait_for_function("stages.includes('reconnecting') && wire.status==='connected'")
   move(b,3);a.wait_for_function('window.peer?.x===3')
   assert b.evaluate("links.length>=2")
   print('PASS native channel closed; guest automatically redialed, a new DataChannel carries current position',flush=True)
   b.context.set_offline(True)
   b.wait_for_function("wire.status==='reconnecting' && !window.peer")
   b.context.set_offline(False)
   b.wait_for_function("wire.status==='connected' && window.peer?.x===1")
   move(a,4);b.wait_for_function('window.peer?.x===4')
   print('PASS offline / online event; same invitation and world resumed',flush=True)
   a.evaluate('wire.close()')
   b.wait_for_function("wire.status==='error' && !window.peer && detail.includes('новое приглашение')")
   assert not errors,errors
   print(json.dumps({'chromium':br.version,'signaling':'loopback','mode':'native WebRTC, no STUN/TURN','guest_stages':b.evaluate('stages'),'rtc_instances':b.evaluate('links.length'),'page_errors':errors}),flush=True)
   br.close()
 finally:
  signal_server.shutdown();site.shutdown();site.server_close()
