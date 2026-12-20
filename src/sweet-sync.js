// Home edits are rare; the pose transport is a lossy "latest value" mailbox.
// Keep one immutable revision in flight. Coalesce any subsequent edits until
// the guest confirms installation; never use its own save as a source of funds.
import {deflateSync,inflateSync} from 'three/addons/libs/fflate.module.js';
import {validSaveTree,MAX_HOME_BYTES} from './save.js';
export {exportWorldFile,parseWorldFile,importWorldFile} from './save.js';

const MAX_BYTES=MAX_HOME_BYTES, CHARS=644, MAX_PARTS=Math.ceil((MAX_BYTES+1024)*4/3/CHARS);
const encode=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true});
const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{8}$/.test(x);
const newEpoch=()=>crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8,'0');
const keyOf=p=>p.e+'.'+p.r+'.'+p.h;

// A checksum for accidental corruption / mixed fragments, not authentication.
// Room membership remains the responsibility of the existing relay.
function checksum(text){
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 return (h>>>0).toString(16).padStart(8,'0');
}
const integrity=(p,packed)=>checksum([p.v,p.e,p.r,p.b,p.l,p.t,p.n,packed].join(':'));
function b64(bytes){
 let s='';
 for(let i=0;i<bytes.length;i+=4096)s+=String.fromCharCode(...bytes.subarray(i,i+4096));
 return btoa(s);
}
function makeRevision(value,epoch,rev,base){
 const text=JSON.stringify(value);
 if(!text||text.length>MAX_BYTES||!record(value))throw Error('Снимок дома слишком велик.');
 if(base?.text===text)return null;
 const bytes=encode.encode(text);
 if(bytes.length>MAX_BYTES||!validSaveTree(JSON.parse(text)))throw Error('Некорректный снимок дома.');
 // Encode only the changed byte range, reusing repeated records from the
 // previous ACKed revision as the DEFLATE dictionary. No JSON paths are run
 // against live gameplay objects. A joining client always receives a full copy.
 const prev=base?.bytes, min=prev?Math.min(bytes.length,prev.length):0;
 let l=0,t=0;
 while(l<min&&bytes[l]===prev[l])l++;
 while(t<min-l&&bytes[bytes.length-t-1]===prev[prev.length-t-1])t++;
 const packed=b64(deflateSync(bytes.subarray(l,bytes.length-t),{level:3,dictionary:prev}));
 const n=Math.ceil(packed.length/CHARS);
 if(n<1||n>MAX_PARTS)throw Error('Слишком много частей снимка дома.');
 const head={v:1,e:epoch,r:rev,b:base?.r??0,l,t,n};
 head.h=integrity(head,packed);
 const parts=Array.from({length:n},(_,i)=>({sweet:{...head,i,d:packed.slice(i*CHARS,(i+1)*CHARS)}}));
 return {text,bytes,r:rev,e:epoch,key:keyOf(head),parts};
}

function validPart(p){
 return record(p)&&p.v===1&&hex(p.e)&&hex(p.h)&&int(p.r,1,0x7fffffff)&&int(p.b,0,p.r-1)&&
  int(p.l,0,MAX_BYTES)&&int(p.t,0,MAX_BYTES-p.l)&&(p.b!==0||p.l+p.t===0)&&
  int(p.n,1,MAX_PARTS)&&int(p.i,0,p.n-1)&&typeof p.d==='string'&&
  p.d.length<=CHARS&&p.d.length%4===0&&(p.i===p.n-1?/^[A-Za-z0-9+/]+={0,2}$/.test(p.d):
  p.d.length===CHARS&&/^[A-Za-z0-9+/]+$/.test(p.d));
}
// Six ledgers share this scratch space, allocated only on a guest's first
// complete packet. unpack() is synchronous and copies its result to a private
// array before dispatching callbacks. A tiny clock/city edit should not
// allocate a fresh 192 KiB worst-case furniture buffer every time.
let inflateScratch;
function unpack(chunk,base){
 const {head:p,parts}=chunk;
 const packed=parts.join('');
 if(integrity(p,packed)!==p.h)throw Error('Повреждён фрагмент дома.');
 const prev=p.b?base.bytes:undefined;
 if(prev&&prev.length<p.l+p.t)throw Error('Неверная опорная версия.');
 const compressed=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
 const max=MAX_BYTES-p.l-p.t;
 // Fixed output including a sentinel byte: oversized data cannot silently
 // truncate into a valid partial JSON document or allocate unbounded memory.
 inflateScratch??=new Uint8Array(MAX_BYTES+1);
 const change=inflateSync(compressed,{out:inflateScratch.subarray(0,max+1),dictionary:prev});
 if(change.length>max)throw Error('Превышен размер снимка.');
 const bytes=new Uint8Array(p.l+change.length+p.t);
 if(p.l)bytes.set(prev.subarray(0,p.l));
 bytes.set(change,p.l);
 if(p.t)bytes.set(prev.subarray(prev.length-p.t),p.l+change.length);
 const value=JSON.parse(decode.decode(bytes));
 if(!record(value)||!validSaveTree(value))throw Error('Неверные данные дома.');
 return {value,bytes};
}

export function createSweetSync({host,getState,onState=()=>{},validate=()=>true}){
 const epoch=host?newEpoch():null;
 // A reconnect may replace the authority between polls. Only a *complete*,
 // verified full snapshot can replace its dictionary. Ignore delayed parts
 // from retired epochs; an unverified header must never invalidate a ledger.
 const retired=new Set();
 let dirty=true,seq=0,base=null,out=null,stage=null,cursor=0,want=-1,connected=false,error='';
 function reset(){
  base=out=stage=null;dirty=true;cursor=0;want=-1;connected=false;error='';
 }
 function markDirty(){
  if(!host)return;
  dirty=true;
  if(!connected)out=null;
 }
 function publishExtra(){
  if(!host){
   const ack={sweetAck:base?.key??''};
   if(stage)ack.sweetNeed=stage.key+':'+stage.parts.indexOf(null);
   return ack;
  }
  if(!out&&dirty){
   dirty=false;cursor=0;want=-1;
   try{out=makeRevision(getState(),epoch,++seq,base);error='';}
   catch(e){error=e.message;return {};}
  }
  if(!out)return {};
  const index=want>=0?want:cursor++%out.parts.length;
  want=-1;
  return out.parts[index];
 }
 function receive(packet){
  if(!packet){reset();return;}
  connected=true;
  if(host){
   if(out&&packet.sweetAck===out.key){
    const {parts,...confirmed}=out;
    base=confirmed;out=null;cursor=0;want=-1;
   }else if(packet.sweetAck===''&&base){
    // A seat can be replaced between consecutive polls without an observed
    // disconnect. A fresh client has no dictionary, even in the same room.
    reset();connected=true;
   }else if(out&&typeof packet.sweetNeed==='string'&&packet.sweetNeed.startsWith(out.key+':')){
    const next=Number(packet.sweetNeed.slice(out.key.length+1));
    if(int(next,0,out.parts.length-1))want=next;
   }
   return;
  }
  const p=packet.sweet;
  if(!validPart(p)||retired.has(p.e)||base&&p.e===base.e&&p.r<=base.r||
     p.b&&(p.e!==base?.e||p.b!==base?.r))return;
  const key=keyOf(p);
  // A damaged header should not poison the assembly indefinitely. Only
  // displace a newer partial revision after several consistent retries.
  if(stage&&p.e===stage.head.e&&p.r<stage.head.r&&++stage.older<5)return;
  if(!stage||p.r!==stage.head.r||stage.key!==key||
     p.n!==stage.head.n||p.l!==stage.head.l||p.t!==stage.head.t||p.b!==stage.head.b){
   stage={key,head:{...p},parts:new Array(p.n).fill(null),count:0,older:0};
  }
  const head=stage.head;
  stage.older=0;
  if(stage.parts[p.i]!==null)return;
  stage.parts[p.i]=p.d;
  if(++stage.count!==head.n)return;
  const complete=stage;stage=null;
  try{
   const {value,bytes}=unpack(complete,base);
   if(!validate(value)||onState(value)===false)throw Error('Не удалось принять снимок дома.');
   if(base&&base.e!==p.e){
    retired.add(base.e);
    if(retired.size>8)retired.delete(retired.values().next().value);
   }
   base={key,r:p.r,e:p.e,bytes};error='';
  }catch(e){error=e.message;}
 }
 return {publishExtra,markDirty,receive,get ready(){return host||!!base;},get error(){return error;}};
}

// Include the additional separators used by jsonb::text on the public RPC.
const size=value=>{
 const json=JSON.stringify(value);
 return encode.encode(json).length+(json.match(/[,:]/g)?.length??0);
};
const ledgerKeys=['sweet','adv','ty','lv','rm','tf','nv'];
let budgetTurn=0,economyTurn=0;
// Seven independent ledgers may have a part in flight together. Pose, helm,
// command and ACK always win; if a bulky pose leaves room for fewer parts,
// rotate the deferred stream. A missing chunk is retransmitted until ACKed.
function fitParts(trimmed){
 if(size(trimmed)<=5950)return trimmed;
 const parts=ledgerKeys.filter(k=>trimmed[k]);
 if(!parts.length)return trimmed;
 const start=budgetTurn++%parts.length;
 for(let i=0;i<parts.length;i++){
  delete trimmed[parts[(i+start)%parts.length]];
  if(size(trimmed)<=5950)break;
 }
 return trimmed;
}
export function fitSweetPacket(packet){
 if((!packet.sweet&&!packet.adv&&!packet.ty&&!packet.lv&&!packet.rm&&!packet.tf&&!packet.nv&&!packet.sharedEconomy)||size(packet)<=5950)return packet;
 const trimmed={...packet};
 if(trimmed.sharedEconomy){
  // Same optional plant caches dropped by the team's existing packet budget.
  trimmed.sharedEconomy={...trimmed.sharedEconomy,harvests:{},partial:{}};
  if(size(trimmed)<=5950)return trimmed;
  // Large estates can take dozens of frames to join. Reserving every third
  // crowded frame for the live wallet keeps the guest interactive while
  // those snapshots arrive. Keep command/receipt and pose fields on all turns.
  if(++economyTurn%3===0){
   const mirror=fitParts({...trimmed});
   if(size(mirror)<=5950)return mirror;
  }
  delete trimmed.sharedEconomy;
 }
 return fitParts(trimmed);
}
