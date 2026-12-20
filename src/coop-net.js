import { COOP_ENDPOINT, COOP_KEY } from './coop-endpoint.js';

// Rooms are capabilities: only the invitation contains the room ID. Each browser
// additionally keeps an independent, ephemeral proof of its seat, never shared
// with the other player. No account, identity, save file or email is transmitted.
export function newRoomCode() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

const messages = {
  invalid: 'Неверный код комнаты или данные игрока.',
  forbidden: 'Место в комнате больше недоступно. Попроси новое приглашение.',
  missing: 'Ведущий недоступен или комната закрыта. Попроси новое приглашение.',
  changed: 'Ведущий открыл другой мир. Попроси новое приглашение.',
  full: 'В комнате уже два игрока.',
  busy: 'Сервер занят. Попробуй создать комнату чуть позже.',
  offline: 'Не удалось связаться с сервером игры. Проверь подключение.',
  config: 'Сервер игры сейчас недоступен. Попробуй локальную комнату.',
  p2p: 'Браузерам не удалось установить связь. Проверьте сеть или попробуйте игру по Wi-Fi.',
  unsupported: 'Браузер не поддерживает игру через интернет. Попробуй Chrome, Edge или Firefox.',
};
const fail = code => Object.assign(new Error(messages[code] || messages.offline), {code});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const utf8 = new TextEncoder();
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const forbiddenKeys = new Set(['__proto__', 'prototype', 'constructor']);

// Reject malformed input before applying a remote pose. More specific game
// values such as inventory and appearance IDs are validated by their consumers.
function validTree(value, depth = 0) {
  if (depth > 12) return false;
  if (value === null || typeof value !== 'object')
    return typeof value !== 'number' || Number.isFinite(value);
  return Object.keys(value).every(key => !forbiddenKeys.has(key) && validTree(value[key], depth + 1));
}
function safePeer(peer) {
  if (!record(peer) || !Object.keys(peer).length || !validTree(peer)) return null;
  try { if (utf8.encode(JSON.stringify(peer)).length > 6000) return null; } catch { return null; }
  for (const key of ['x','y','z','yaw','speed'])
    if (key in peer && (!Number.isFinite(peer[key]) || Math.abs(peer[key]) > 1e5)) return null;
  return peer;
}

// Public builds use the configured RPC. Only the local Node server inserts this
// exact meta tag; an invitation/query string cannot redirect player data.
function localRelay() {
  return globalThis.document?.querySelector('meta[name="bi-coop-local"]')?.content === '/api/coop'
    ? new URL('/api/coop', globalThis.location.origin).href : '';
}

/**
 * publish() is cheap enough for the frame loop: only the latest object is sent.
 * Tokens stay in memory and requests never overlap. Statuses: connecting,
 * waiting, connected, reconnecting, error, closed. Null means the peer left.
 */
export async function connectCoop({
  room = newRoomCode(), role = 'host', onState = () => {}, onStatus = () => {},
  endpoint = localRelay() || COOP_ENDPOINT, peerOptions,
} = {}) {
  room = String(room).trim().toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(room) || !['host','guest'].includes(role)) throw fail('invalid');
  // A fresh invitation may point to a different world. While resuming an
  // existing seat, never bind an old wallet/position to another campaign.
  let authority;
  function sameWorld(p) {
    if (role !== 'guest' || !p) return true;
    if (p.campaign===undefined) return !authority;
    if (typeof p.campaign!=='string'||!/^[a-f0-9]{32}$/.test(p.campaign)) return false;
    authority??=p.campaign;
    return authority===p.campaign;
  }
  if (!endpoint) {
    const {connectPeerCoop} = await import('./coop-webrtc.js');
    return connectPeerCoop({room,role,onState,onStatus,fail,newRoomCode,safePeer,sameWorld,peerOptions});
  }

  const token = newRoomCode();
  const headers = { 'Content-Type':'application/json' };
  if (endpoint === COOP_ENDPOINT && COOP_KEY) headers.apikey = COOP_KEY;
  let timer, pending, lastStatus, latest = null, lastValid = null;
  let gone = false, hasPeer = false, failures = 0;
  let lostAt = 0;

  function status(name, detail) {
    if (lastStatus === name) return;
    lastStatus = name;
    onStatus(name, detail);
  }
  function forgetPeer() {
    if (hasPeer) {
      hasPeer=false;
      latest=lastValid=null;
      onState(null);
    }
  }
  function receive(data) {
    const peer = safePeer(data.peer);
    if (!sameWorld(peer)) { stop(false); status('error',messages.changed); return; }
    if (peer) {
      hasPeer = true;
      lostAt = 0;
      status('connected', 'Вы в игре вдвоём');
      onState(peer);
    } else {
      forgetPeer();
      lostAt ||= Date.now();
      if (role==='guest' && Date.now()-lostAt>18000)
        status('reconnecting','Ведущий недоступен. Ждём его возвращения или новое приглашение.');
      else status('waiting', role === 'host' ? 'Ждём второго игрока…' : 'Ждём ведущего…');
    }
  }

  // jsonb::text on PostgreSQL has an extra space after commas and colons;
  // allow for this when enforcing its 6000-byte payload ceiling.
  function snapshot() {
    if (latest !== null) {
      try {
        const json = JSON.stringify(latest);
        if (json && json.length <= 6000 && utf8.encode(json).length + (json.match(/[,:]/g)?.length || 0) <= 6000) {
          const obj = JSON.parse(json);
          if (record(obj) && validTree(obj)) { lastValid = obj; return obj; }
        }
      } catch { /* A transient unserialisable frame cannot break the room. */ }
      // Never ship a whole save by mistake. Preserve basic motion even if an
      // optional shared-state expansion exceeds the configured server budget.
      const pose = {};
      for (const k of ['x','y','z','yaw','speed','airborne','swimming','diving','aboard','mount','ride','seat','profile','duo','clock','campaign','teamVersion','homeVersion','teamWire','tyTurn','teamCommand','teamReply','helmInput','comfortFocus','comfortLock','tfV','tfSession','tfAck','tfNeed','nvV','nvAck','nvNeed','nvWalk'])
        if (k in latest) pose[k] = latest[k];
      try {
        const json = JSON.stringify(pose);
        if (utf8.encode(json).length < 2800 && validTree(pose)) lastValid = JSON.parse(json);
      } catch { /* retain the preceding validated state */ }
    }
    return lastValid;
  }

  async function exchange(op) {
    const leaving = op === 'leave';
    const ctrl = new AbortController();
    if (!leaving) pending = ctrl;
    const timeout = setTimeout(() => ctrl.abort(), leaving ? 2500 : 5500);
    try {
      const res = await fetch(endpoint, {
        method:'POST', headers, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
        redirect:'error', keepalive:leaving, signal:ctrl.signal,
        body:JSON.stringify({payload:{op,room,token,state:leaving ? null : snapshot()}}),
      });
      if (!res.ok) throw fail(res.status === 429 || res.status >= 500 ? 'offline' : 'config');
      const data = await res.json();
      if (typeof data?.error === 'string') throw fail(data.error);
      if (!leaving && data?.role !== role) throw fail('config');
      return data;
    } catch (e) {
      throw typeof e?.code === 'string' && Object.hasOwn(messages, e.code) ? e : fail('offline');
    } finally {
      clearTimeout(timeout);
      if (pending === ctrl) pending = undefined;
    }
  }

  function schedule(ms) {
    clearTimeout(timer);
    if (!gone) timer = setTimeout(poll, ms);
  }
  async function poll() {
    if (gone || pending) return;
    if (globalThis.navigator?.onLine===false) { suspend();return; }
    const started = Date.now();
    let data;
    try {
      data = await exchange('sync');
    } catch (e) {
      if (gone) return;
      if (e.code !== 'offline' && e.code !== 'busy') {
        stop(false);
        status('error', e.message);
        return;
      }
      // A cached pose is not authority for a new purchase, vote or paired
      // action. Suspend immediately and let each ledger re-ACK a fresh base.
      forgetPeer();
      status('reconnecting', 'Связь прервалась. Восстанавливаем…');
      schedule(Math.min(5000, 420 * 2 ** Math.min(failures++, 4)));
      return;
    }
    if (gone) return;
    failures = 0;
    receive(data);
    const interval = globalThis.document?.hidden ? 1600 : hasPeer ? 280 : 700;
    schedule(Math.max(30, interval - (Date.now() - started)));
  }
  function suspend() {
    if (gone) return;
    pending?.abort();
    forgetPeer();
    status('reconnecting','Нет сети. Восстановим связь автоматически.');
    schedule(5000);
  }
  function resume() {
    if (!gone && !pending) { failures=0; schedule(0); }
  }
  function stop(sendLeave) {
    if (gone) return;
    gone = true;
    clearTimeout(timer);
    pending?.abort();
    globalThis.removeEventListener?.('pagehide', pageHide);
    globalThis.removeEventListener?.('pageshow', resume);
    globalThis.removeEventListener?.('offline', suspend);
    globalThis.removeEventListener?.('online', resume);
    forgetPeer();
    if (sendLeave) {
      status('closed','Связь завершена');
      return exchange('leave').catch(() => {});
    }
  }
  function pageHide(e) { if (!e.persisted) stop(true); }

  status('connecting','Подключаемся…');
  const op = role === 'host' ? 'host' : 'join';
  for (let attempt = 0; ; attempt++) {
    try {
      const data = await exchange(op);
      receive(data);
      if(gone)throw fail('changed');
      break;
    } catch (e) {
      if (e.code !== 'offline' || attempt >= 1) {
        status('error', e.message);
        if (e.code === 'offline') exchange('leave').catch(() => {});
        throw e;
      }
      await sleep(350); // Same seat token on retry, even if the response was lost.
    }
  }
  globalThis.addEventListener?.('pagehide', pageHide);
  globalThis.addEventListener?.('pageshow', resume);
  globalThis.addEventListener?.('offline', suspend);
  globalThis.addEventListener?.('online', resume);
  schedule(75);
  return {
    room, role,
    get status(){ return lastStatus; },
    publish(value){ if (!gone && record(value)) latest = value; },
    close(){ return stop(true); },
  };
}
