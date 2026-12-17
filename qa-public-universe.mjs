import { chromium } from 'playwright';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
const role=process.env.ROLE, room=process.env.ROOM;
assert(/^[a-f0-9]{32}$/.test(room)&&['host','guest'].includes(role));
const packed=(await build({entryPoints:['src/coop-net.js'],bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const server=createServer((req,res)=>{
 if(req.url==='/net.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(packed);}
 else {res.writeHead(200,{'content-type':'text/html'});res.end('<script type="module">import * as net from "/net.js"; window.net=net;</script>');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const br=await chromium.launch();
try {
 const p=await br.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('websocket',ws=>console.log('public signaling:',new URL(ws.url()).hostname));
 await p.addInitScript(()=>{window.links=[];const PC=window.RTCPeerConnection;window.RTCPeerConnection=class extends PC{constructor(...a){super(...a);window.links.push(this);}};});
 await p.goto('http://127.0.0.1:'+server.address().port);
 await p.waitForFunction(()=>window.net);
 const result=await p.evaluate(async ({room,role})=>{
  const own=role==='host'?21:37, other=role==='host'?37:21, until=Date.now()+140000;
  window.log=[];window.errors=[];
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  let wire;
  while(Date.now()<until&&!wire){
   try{wire=await window.net.connectCoop({room,role,onState:p=>{window.remote=p;},onStatus:(s)=>window.log.push(s)});}
   catch(e){window.errors.push(e.code);}
   if(!wire)await pause(1800);
  }
  if(!wire)return {failure:'room initialization',states:window.log,errors:window.errors};
  const state={x:own,y:2,z:5,campaign:'4'.repeat(32)};
  const pulse=setInterval(()=>wire.publish(state),100);
  try{
   while(Date.now()<until&&window.remote?.x!==other)await pause(200);
   if(window.remote?.x!==other)return {failure:'no data',states:window.log,errors:window.errors};
   const p=links.find(c=>c.connectionState==='connected');
   const m=await p.getStats();
   const t=[...m.values()].find(x=>x.type==='transport');
   const pair=m.get(t?.selectedCandidatePairId);
   await pause(5000);
   return {role,exchanged:true,local:m.get(pair?.localCandidateId)?.candidateType,remote:m.get(pair?.remoteCandidateId)?.candidateType,
     bytesSent:pair?.bytesSent,bytesReceived:pair?.bytesReceived};
  }finally{clearInterval(pulse);wire.close();}
 },{room,role});
 console.log(JSON.stringify(result));
 assert.equal(result.exchanged,true);assert(result.bytesSent>0&&result.bytesReceived>0);assert.deepEqual(errors,[]);
}finally{await br.close();server.close();}
