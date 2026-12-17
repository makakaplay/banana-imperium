import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRooms, createRelay } from './coop.mjs';
import { connectCoop, newRoomCode } from '../src/coop-net.js';

const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
async function until(fn, timeout = 4000) {
  const end = Date.now() + timeout;
  while (!fn()) {
    if (Date.now() > end) throw new Error('Timed out waiting for expected state');
    await wait(25);
  }
}

async function start(t) {
  const root = await mkdtemp(path.join(tmpdir(),'bi-test-'));
  await writeFile(path.join(root,'index.html'), '<html><head></head><body>Local</body></html>');
  const server = createRelay({root});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async () => {
    server.close();
    server.closeAllConnections();
    await rm(root,{recursive:true,force:true});
  });
  const url = 'http://127.0.0.1:' + server.address().port;
  return {url, endpoint:url+'/api/coop',server};
}

test('Room IDs use independent 128-bit random capabilities', () => {
  const ids = new Set(Array.from({length:64},newRoomCode));
  assert.equal(ids.size,64);
  for (const id of ids) assert.match(id,/^[a-f0-9]{32}$/);
});

test('Peer visibility, idempotent reservations, expiration and invalid input', () => {
  let now = 100000;
  const rpc = createRooms(() => now);
  const room = newRoomCode(), h = newRoomCode(), g = newRoomCode(), third = newRoomCode();
  const doOp = (op,token,state) => rpc({room,op,token,state});
  assert.equal(doOp('join',g).error,'missing');
  assert.equal(doOp('host','not a seat token').error,'invalid');
  assert.equal(doOp('host',h,{x:1}).role,'host');
  assert.equal(doOp('host',h).role,'host');
  assert.equal(doOp('host',g).error,'forbidden');
  assert.equal(doOp('join',h).error,'forbidden');
  assert.equal(doOp('join',g,{x:2}).peer.x,1);
  assert.equal(doOp('join',g).peer.x,1);
  assert.equal(doOp('sync',h).peer.x,2);
  assert.equal(doOp('sync',third).error,'forbidden');
  assert.equal(doOp('leave',third).error,'forbidden');
  assert.equal(doOp('join',third).error,'full');
  assert.equal(doOp('sync',h,[]).error,'invalid');
  assert.equal(doOp('sync',h,{key:'ш'.repeat(3100)}).error,'invalid');
  now += 12100;
  assert.equal(doOp('sync',h).peer,null);
  assert.equal(doOp('join',third).error,'full');
  now += 28100;
  assert.equal(doOp('join',third).role,'guest');
  assert.equal(doOp('sync',h).peer,null,'A replacement must not inherit previous state');
  assert.equal(doOp('sync',g).error,'forbidden');
  now += 45*60*1000 + 1;
  assert.equal(doOp('sync',third).error,'missing');
});

test('Local distribution selects its own origin; CORS and oversized input rejected', async t => {
  const {url,endpoint} = await start(t);
  const res = await fetch(url);
  assert.equal(res.status,200);
  assert.match(await res.text(),/<meta name="bi-coop-local" content="\/api\/coop">/);
  const send = (body,origin=url) => fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',origin},body});
  assert.equal((await send('{}','http://example.invalid')).status,403);
  assert.equal((await send('x'.repeat(13000))).status,413);
  assert.deepEqual(await (await send('not json')).json(),{error:'invalid'});
  assert.equal((await fetch(url+'/src/coop-net.js')).status,404);
});

test('Host and guest share movement, outfit and progress; third is excluded; graceful departure', async t => {
  const {endpoint} = await start(t);
  const room = newRoomCode();
  let hostPeer = null, guestPeer = null;
  const statuses = [];
  const host = await connectCoop({endpoint,room,role:'host',onState:s => hostPeer = s,
    onStatus:status => statuses.push(status)});
  const poseA = {profile:{name:'Макака',hat:'laurel'},x:4,y:3,z:-2,shared:{farm:3}};
  const poseB = {profile:{name:'Луна',wear:'scarf'},x:1,y:0,z:0,mount:'bike'};
  try {
    assert.equal(host.status,'waiting');
    host.publish(poseA);
    const guest = await connectCoop({endpoint,room,role:'guest',onState:s => guestPeer = s});
    try {
      guest.publish(poseB);
      await until(() => hostPeer && guestPeer);
      assert.deepEqual(guestPeer,poseA);
      assert.deepEqual(hostPeer,poseB);
      await assert.rejects(connectCoop({endpoint,room,role:'guest'}),{code:'full'});
      host.publish({...poseA,x:55});
      host.publish({...poseA,x:56,shared:{farm:4}});
      await until(() => guestPeer.x === 56);
      assert.equal(guestPeer.shared.farm,4);
      guest.publish({...poseB,x:18,shared:{large:'n'.repeat(7000)}});
      await until(() => hostPeer?.x === 18);
      assert.equal(hostPeer.shared,undefined);
    } finally { await guest.close(); }
    await until(() => hostPeer === null);
    assert.deepEqual(statuses.slice(0,4),['connecting','waiting','connected','waiting']);
    const guest2 = await connectCoop({endpoint,room,role:'guest'});
    try {
      await host.close();
      await until(() => guest2.status === 'error');
      await assert.rejects(connectCoop({endpoint,room,role:'guest'}),{code:'missing'});
    } finally { await guest2.close(); }
  } finally { await host.close(); }
});
