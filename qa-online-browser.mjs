import {chromium} from 'playwright';
import {appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const role=process.argv[2],room=process.env.ROOM;
if(!['host','guest'].includes(role)||!/^[a-f0-9]{32}$/.test(room))throw new Error('test configuration');
const opposite=role==='host'?'guest':'host';
const ip=(await (await fetch('https://api.ipify.org?format=json',{signal:AbortSignal.timeout(12000)})).json()).ip;
if(!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip))throw new Error('IPv4 unavailable');
const network=createHash('sha256').update(ip.split('.').slice(0,3).join('.')).digest('hex').slice(0,16);
if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'network='+network+'\n');
console.log('Egress IPv4 prefix verified; hash:',network);
const br=await chromium.launch();
try {
 const p=await br.newPage();
 p.on('console',e=>{if(e.text().startsWith('bi-qa'))console.log(e.text());});
 await p.addInitScript(()=>{
  window.biRtc=[];
  window.RTCPeerConnection=class extends window.RTCPeerConnection{constructor(...a){super(...a);window.biRtc.push(this);}};
 });
 await p.goto('https://makakaplay.github.io/banana-imperium/?v=2.2',{waitUntil:'domcontentloaded'});
 const r=await p.evaluate(async ({role,opposite,room})=>{
  const {connectCoop}=await import('./assets/coop-net-CMPZaIaZ.js');
  const logs=[];let peer=null,roomClient=null,error;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const until=Date.now()+150000;
  do{
   try{roomClient=await connectCoop({role,room,onState:v=>{if(v)peer=v;},onStatus:(k)=>{logs.push(k);console.log('bi-qa',role,k);}});break;}
   catch(e){error=e.code??e.message;if(role==='host')break;await wait(3000);}
  }while(Date.now()<until);
  if(!roomClient)return {ok:false,logs,error};
  const started=Date.now();
  const publish=()=>roomClient.publish({x:role==='host'?-420:245,y:4,z:32,yaw:0,speed:2,profile:{name:'QA-'+role,color:role==='host'?'blue':'pink'},duo:{bed:null,request:null,reply:null},qaSeen:peer?.profile?.name??null});
  publish();const poll=setInterval(publish,140);
  try{
   while(Date.now()-started<180000){
    if(peer?.profile?.name==='QA-'+opposite&&peer.qaSeen==='QA-'+role&&peer.x===(role==='host'?245:-420)&&peer.duo?.request===null){
     await wait(2400);let path=[];
     for(const conn of window.biRtc){
      const stat=await conn.getStats();
      for(const row of stat.values())if(row.type==='transport'&&row.selectedCandidatePairId){
       const pair=stat.get(row.selectedCandidatePairId);
       if(pair)path.push((stat.get(pair.localCandidateId)?.candidateType??'?')+'→'+(stat.get(pair.remoteCandidateId)?.candidateType??'?'));
      }
     }
     return {ok:true,logs,path,transport:'production browser data channel'};
    }
    await wait(160);
   }
   return {ok:false,logs,error:'No reciprocal live state and ack'};
  } finally {clearInterval(poll);roomClient.close();}
 },{role,opposite,room});
 console.log(r);
 if(!r.ok)process.exitCode=1;
} finally {await br.close();}
