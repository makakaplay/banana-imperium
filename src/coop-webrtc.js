import {Peer} from 'peerjs';

const PROTOCOL = 'banana-imperium-coop-1';
const FRAME_MS = 100;
const LOST_MS = 18000;
const JOIN_MS = 12500;

// A public PeerServer introduces two browsers. Game traffic is an encrypted
// WebRTC data channel (direct, or through the ICE TURN fallback), not stored
// on that service. The unlisted random invitation is the guest capability.
export function connectPeerCoop({room,role,onState,onStatus,fail,newRoomCode,safePeer,sameWorld=()=>true,peerOptions}) {
  const hostId = 'bi-coop-v1-' + room;
  const guestId = 'bi-guest-v1-' + newRoomCode();
  let peer, self, seat, reconnectTimer, dialTimer, tick, settleTimer, stage, attempt = 0;
  let gone = false, initial = true, seenPeer = false, lastSeen = 0, lastSent = 0;
  let latest = null;
  let onlineLink = false, disconnectedAt=0;
  const links = new Map();
  let resolveInitial, rejectInitial;
  const initialLink = new Promise((resolve,reject) => {resolveInitial=resolve;rejectInitial=reject;});

  function status(s,text) { if (stage !== s) {stage=s;onStatus(s,text);} }
  function forgetPeer() { if (seenPeer) {seenPeer=false;latest=null;onState(null);} }
  function ready() {
    if (!initial) return;
    initial = false;
    clearTimeout(settleTimer);
    resolveInitial(self);
  }
  function terminate(error, activeClose = false) {
    if (gone) return;
    gone = true;
    clearTimeout(dialTimer); clearTimeout(reconnectTimer); clearTimeout(settleTimer); clearInterval(tick);
    globalThis.removeEventListener?.('pagehide', pageHide);
    globalThis.removeEventListener?.('online', resume);
    globalThis.removeEventListener?.('pageshow', resume);
    globalThis.removeEventListener?.('offline', suspend);
    if (activeClose && seat?.open) send(seat,{t:'bye'});
    const hadOpenChannel = activeClose && seat?.open;
    for (const timeout of links.values()) clearTimeout(timeout);
    links.clear();
    seat = null;
    forgetPeer();
    if (hadOpenChannel) setTimeout(() => peer?.destroy(), 130);
    else peer?.destroy();
    if (error) {
      status('error',error.message);
      if (initial) rejectInitial(error);
    } else {
      status('closed','Связь завершена');
      if (initial) rejectInitial(fail('offline'));
    }
    initial = false;
  }
  function pageHide(e) { if (!e.persisted) terminate(null,true); }

  function send(link, packet) {
    if (!link?.open || link.dataChannel?.bufferedAmount > 8192) return false;
    try {
      // Only accept strings on the wire, so binary decoders never process
      // unknown input. The browser native RTC channel handles framing.
      link.send(JSON.stringify(packet));
      return true;
    } catch { return false; }
  }
  function sendState() {
    if (!seat || !onlineLink) return;
    const valid = safePeer(latest);
    const pose = {};
    if (!valid && latest) {
      for (const k of ['x','y','z','yaw','speed','airborne','swimming','diving','aboard','mount','ride','seat','profile','duo','clock','campaign','teamVersion','homeVersion','teamWire','tyTurn','teamCommand','teamReply','helmInput','comfortFocus','comfortLock','tfV','tfSession','tfAck','tfNeed'])
        if (k in latest) pose[k] = latest[k];
    }
    send(seat, {t:'state',s:valid || safePeer(pose)});
    lastSent = Date.now();
  }
  function handlePacket(link, raw) {
    if (gone || typeof raw !== 'string' || raw.length > 6080) return;
    let data;
    try { data = JSON.parse(raw); } catch { return; }
    if (link !== seat || !data || typeof data !== 'object') return;
    if (data.t === 'full' && role === 'guest' && !onlineLink) {
      if (initial) terminate(fail('full'));
      else dropLink(link); // clear the rejected seat before redialling
      return;
    }
    if (data.t === 'ok' && role === 'guest' && !onlineLink) {
      clearTimeout(links.get(link));
      onlineLink = true; lastSeen = Date.now(); attempt=0; disconnectedAt=0;
      status('connected','Вы в игре вдвоём');
      ready();
      sendState();
      return;
    }
    if (!onlineLink) return;
    if (data.t === 'bye') {
      if (role === 'guest') terminate(fail('missing'));
      else dropLink(link);
    } else if (data.t === 'state') {
      const p = safePeer(data.s);
      if (!sameWorld(p)) {terminate(fail('changed'));return;}
      if (p) {lastSeen=Date.now();seenPeer=true;onState(p);}
      else if (data.s===null&&!seenPeer) lastSeen=Date.now();
    }
  }
  function dropLink(link) {
    if (!links.has(link)) return;
    clearTimeout(links.get(link));
    links.delete(link);
    if (seat === link) {
      seat = null; onlineLink = false;
      forgetPeer();
      if (!gone) {
        if (role === 'host') {
          if (peer?.disconnected || globalThis.navigator?.onLine===false)
            status('reconnecting','Связь прервалась. Восстанавливаем…');
          else status('waiting','Ждём второго игрока…');
        }
        else if (initial) terminate(fail('p2p'));
        else scheduleDial();
      }
    }
    try {link.close();} catch {}
  }
  function setup(link, incoming) {
    const timeout = setTimeout(() => dropLink(link),JOIN_MS);
    links.set(link,timeout);
    if (!incoming) seat=link;
    link.on('open',() => {
      if (gone || !links.has(link)) {link.close();return;}
      if (!incoming) return; // A guest waits for the host's seat decision.
      clearTimeout(timeout);
      if (seat?.open && Date.now()-lastSeen < LOST_MS) {
        send(link,{t:'full'});
        links.set(link,setTimeout(() => dropLink(link),300));
        return;
      }
      if (seat) dropLink(seat);
      seat=link; onlineLink=true; lastSeen=Date.now();
      send(link,{t:'ok'});
      status('connected','Вы в игре вдвоём');
      sendState();
    });
    link.on('data',data => handlePacket(link,data));
    link.on('error',() => dropLink(link));
    link.on('close',() => dropLink(link));
  }
  function dial() {
    clearTimeout(dialTimer);
    dialTimer = null;
    if (gone || seat || globalThis.navigator?.onLine===false) return;
    if (!peer?.open) {recoverSignaling();return;}
    let link;
    try{link=peer.connect(hostId,{serialization:'raw',reliable:true,label:PROTOCOL,metadata:{v:1}});}
    catch{if(initial)terminate(fail('p2p'));else scheduleDial();return;}
    if (!link) { if (initial) terminate(fail('p2p')); else scheduleDial();return; }
    setup(link,false);
  }
  function scheduleDial() {
    if (gone || dialTimer) return;
    status('reconnecting','Связь прервалась. Восстанавливаем…');
    if (globalThis.navigator?.onLine===false) return;
    disconnectedAt ||= Date.now();
    // The host can still be waiting for its old channel's 18-second expiry.
    // Retry past that point, but do not spin forever on a closed invitation.
    if (Date.now()-disconnectedAt>36000 || attempt>=11) {terminate(fail('missing'));return;}
    dialTimer=setTimeout(dial,Math.min(4200,400*2**attempt++));
  }
  function suspend() {
    if (gone) return;
    clearTimeout(dialTimer);dialTimer=null;
    if (seat) dropLink(seat);
    disconnectedAt=0;attempt=0;
    if(!gone)status('reconnecting','Нет сети. Восстановим связь автоматически.');
  }
  function resume() {
    if(gone||globalThis.navigator?.onLine===false)return;
    if(peer?.disconnected)recoverSignaling();
    else if(!seat&&peer?.open){
      if(role==='guest')dial();
      else status('waiting','Ждём второго игрока…');
    }else if(onlineLink)sendState();
  }
  function recoverSignaling() {
    if (gone || !peer?.disconnected || peer.destroyed || reconnectTimer || globalThis.navigator?.onLine===false) return;
    if (!onlineLink) status('reconnecting','Подключаемся к сигнальному серверу…');
    reconnectTimer=setTimeout(()=>{
      reconnectTimer=null;
      if (!gone && peer.disconnected && !peer.destroyed) {
        try {peer.reconnect();} catch {if (!initial) recoverSignaling();}
      }
    },1200);
  }

  self = {
    room,role,
    get status(){ return stage; },
    publish(value){if (!gone && value && typeof value === 'object' && !Array.isArray(value)) latest = value;},
    close(){terminate(null,true);},
  };
  if (!globalThis.RTCPeerConnection) {
    const error=fail('unsupported');
    status('error',error.message);
    rejectInitial(error);
    return initialLink;
  }
  status('connecting','Подключаемся…');
  try {
    peer = new Peer(role === 'host' ? hostId : guestId,{referrerPolicy:'no-referrer',...peerOptions});
  } catch {
    terminate(fail('p2p'));
    return initialLink;
  }
  peer.on('open',()=>{
    if (gone) return;
    if (role === 'host') {
      if (!onlineLink) status('waiting','Ждём второго игрока…');
      ready();
    } else if (!seat) dial();
  });
  peer.on('connection',link=>{
    if (gone || role !== 'host' || link.label !== PROTOCOL || link.metadata?.v !== 1 || links.size > 5) {link.close();return;}
    setup(link,true);
  });
  peer.on('error',e=>{
    if (gone) return;
    if (e.type === 'peer-unavailable' && role === 'guest') {
      if (initial) terminate(fail('missing'));
      else if (seat && !onlineLink) dropLink(seat);
      else scheduleDial();
    } else if (e.type === 'unavailable-id') terminate(fail('busy'));
    else if (e.type === 'browser-incompatible') terminate(fail('unsupported'));
    else if (!peer.destroyed && !initial && (e.type === 'network' || e.type === 'disconnected' || e.type === 'socket-error')) recoverSignaling();
    else if (initial || peer.destroyed) terminate(fail('offline'));
  });
  peer.on('disconnected',recoverSignaling);
  peer.on('close',()=>{ if (!gone) terminate(fail('offline')); });
  settleTimer=setTimeout(()=>{if (initial) terminate(fail(peer.open?'p2p':'offline'));},JOIN_MS+2300);
  tick=setInterval(()=>{
    if (gone || !onlineLink) return;
    const now=Date.now();
    if (now-lastSeen > LOST_MS) {dropLink(seat);return;}
    if (now-lastSent >= (globalThis.document?.hidden ? 3000 : FRAME_MS-10)) sendState();
  },FRAME_MS);
  globalThis.addEventListener?.('pagehide',pageHide);
  globalThis.addEventListener?.('online',resume);
  globalThis.addEventListener?.('pageshow',resume);
  globalThis.addEventListener?.('offline',suspend);
  return initialLink;
}
