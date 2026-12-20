/**
 * Optional LAN relay. Run "node server/coop.mjs --lan" from the release.
 * This serves dist/ only, not project sources, and never requires a cloud key.
 * Rooms are in memory. Join from a second browser on the same trusted network.
 */
import http from 'node:http';
import path from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { readFile, realpath } from 'node:fs/promises';

const file = fileURLToPath(import.meta.url);
const dist = path.resolve(path.dirname(file), '../dist');
const valid = value => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);
const expiry = 45 * 60 * 1000;

export function createRooms(now = Date.now) {
  const rooms = new Map();
  return function exchange(payload) {
    const {room, token, op, state = null} = payload ?? {};
    if (!valid(room) || !valid(token) || !['host','join','sync','leave'].includes(op)
      || (state !== null && (typeof state !== 'object' || Array.isArray(state)
        || Buffer.byteLength(JSON.stringify(state)) > 6000))) return {error:'invalid'};
    const n = now();
    if (op === 'host') {
      for (const [id,r] of rooms) if (r.host.seen < n - expiry) rooms.delete(id);
      if (!rooms.has(room)) {
        if (rooms.size >= 32) return {error:'busy'};
        rooms.set(room, {host:{token,seen:n,state},guest:null});
      }
    }
    const r = rooms.get(room);
    if (!r || r.host.seen < n - expiry) return {error:'missing'};
    const isHost = r.host.token === token;
    if (op === 'host' && !isHost || op === 'join' && isHost) return {error:'forbidden'};
    if (op === 'join' && r.guest?.token !== token) {
      if (r.guest && r.guest.seen >= n - 40000) return {error:'full'};
      r.guest = {token,seen:n,state};
    }
    if (!isHost && r.guest?.token !== token) return {error:'forbidden'};
    if (op === 'leave') {
      if (isHost) rooms.delete(room);
      else r.guest = null;
      return {ok:true};
    }
    const [self, other] = isHost ? [r.host,r.guest] : [r.guest,r.host];
    self.seen = n;
    if (state !== null) self.state = state;
    return {role:isHost?'host':'guest',peer:other && other.seen >= n - 12000 ? other.state : null};
  };
}

const mime = {
  '.txt':'text/plain; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary',
  '.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml',
  '.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff','.wasm':'application/wasm',
  '.mp3':'audio/mpeg','.ogg':'audio/ogg',
};

export function createRelay({root = dist, localRooms = true} = {}) {
  const exchange = createRooms();
  return http.createServer({requestTimeout:12000}, async (req,res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    function reject(status) { res.writeHead(status); res.end(); }
    try {
      const url = new URL(req.url,'http://localhost/');
      if (localRooms && url.pathname === '/api/coop') {
        if (req.method !== 'POST') return reject(405);
        if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return reject(415);
        if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return reject(403);
        if (Number(req.headers['content-length']) > 12288) return reject(413);
        let size = 0;
        const chunks = [];
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 12288) return reject(413);
          chunks.push(chunk);
        }
        let answer;
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          answer = exchange(body?.payload);
        } catch { answer = {error:'invalid'}; }
        res.writeHead(200, {'Content-Type':'application/json; charset=utf-8'});
        res.end(JSON.stringify(answer));
        return;
      }
      if (!['GET','HEAD'].includes(req.method)) return reject(405);
      const project = await realpath(root);
      const name = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
      const target = await realpath(path.resolve(project, '.' + name));
      if (!target.startsWith(project + path.sep)) return reject(403);
      const ext = path.extname(target).toLowerCase();
      if (!mime[ext]) return reject(404);
      let body = await readFile(target);
      if (localRooms && ext === '.html') body = Buffer.from(body.toString('utf8').replace(/<head\b[^>]*>/i,
        '$&<meta name="bi-coop-local" content="/api/coop">'));
      res.writeHead(200, {'Content-Type':mime[ext],'Content-Length':body.length});
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch { if (!res.headersSent) reject(404); else res.end(); }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === file) {
  const lan = process.argv.includes('--lan');
  const flag = process.argv.indexOf('--port');
  const port = Number(flag >= 0 ? process.argv[flag+1] : process.env.PORT ?? 4173);
  try { await realpath(path.join(dist, 'index.html')); }
  catch { throw Error('Нет dist/index.html. Сначала выполни npm run build.'); }
  const localRooms = !process.argv.includes('--static');
  const server = createRelay({localRooms});
  server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
    const address = ip => 'http://' + ip + ':' + server.address().port + '/';
    console.log('Banana Imperium 4.0.0 · NOVARIUS');
    if (!localRooms) {
      const url = address('127.0.0.1');
      console.log(url);
      if (process.platform === 'win32' && process.argv.includes('--open')) {
        import('node:child_process').then(({spawn}) => {
          const browser = spawn('explorer.exe', [url], {windowsHide:true,stdio:'ignore',detached:true});
          browser.on('error', () => console.log('Откройте в браузере', url));
          browser.unref();
        });
      }
      return;
    }
    if (lan) {
      try {
        for (const info of Object.values(networkInterfaces()).flat()) {
          if (info.family === 'IPv4' && !info.internal) console.log('Для двух устройств:', address(info.address));
        }
      } catch {
        console.log('Адрес Wi-Fi определите в настройках сети. Порт:',server.address().port);
      }
      console.log('На этом компьютере:',address('127.0.0.1'));
      console.log('Откройте один адрес Wi-Fi на обоих устройствах. Не закрывайте это окно.');
    } else console.log('Для двух браузеров:', address('127.0.0.1'));
  });
}
