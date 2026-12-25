/**
 * Tries the whole server on this computer: `npm run try`. It starts the worker, plays a player, a browser and a stranger, and opens the messages like a phone would.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 8799, HOST = `http://localhost:${PORT}`, SITE = 'http://localhost:5199', KEY = 'a long password for a test', dir = mkdtempSync(join(tmpdir(), 'ward-'));
let bad = 0;
const is = (name, got, want) => { const fine = JSON.stringify(got) === JSON.stringify(want); if (!fine) bad++; console.log(`${fine ? 'ok  ' : 'BAD '} ${name}${fine ? '' : `: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ask = async (path, body, { origin = SITE, method = 'POST', ip = '10.0.0.1', raw } = {}) => {
  const r = await fetch(HOST + path, { method, headers: { ...(origin ? { origin } : {}), 'content-type': 'text/plain', 'cf-connecting-ip': ip }, body: method === 'POST' ? raw ?? JSON.stringify(body) : undefined });
  const t = await r.text();
  return { status: r.status, body: t ? JSON.parse(t) : null, allow: r.headers.get('access-control-allow-origin') };
};
const b64 = (b) => Buffer.from(b).toString('base64url');
const code = (o) => `WBJ1.${b64(JSON.stringify({ visits: [[0, 600, 4, 1], [1500, 300, 7, 2]], since: 0, at: [60, 130, 220, 400, 500, 620, 800], marks: { win1: 60, win3: 220 }, stuck: 2, place: 'a fight: stage 8', best: 7, play: 900, kinds: 5, screen: 'phone', mood: 0, why: -1, text: '', ...o }))}`;

// A push service and a phone.
const box = []; let answer = 201;
const post = createServer((q, r) => { const parts = []; q.on('data', (c) => parts.push(c)); q.on('end', () => { box.push({ url: q.url, headers: q.headers, body: Buffer.concat(parts) }); r.writeHead(answer).end(); }); });
await new Promise((r) => post.listen(8798, r));
const phone = () => { const e = createECDH('prime256v1'); e.generateKeys(); const auth = randomBytes(16); return { e, auth, keys: { p256dh: b64(e.getPublicKey()), auth: b64(auth) } }; };
const open = (p, body) => {
  const salt = body.subarray(0, 16), size = body.readUInt32BE(16), n = body[20], from = body.subarray(21, 21 + n), data = body.subarray(21 + n);
  const ikm = hkdfSync('sha256', p.e.computeSecret(from), p.auth, Buffer.concat([Buffer.from('WebPush: info\0'), p.e.getPublicKey(), from]), 32);
  const key = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: aes128gcm\0', 16)), nonce = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: nonce\0', 12));
  const d = createDecipheriv('aes-128-gcm', key, nonce); d.setAuthTag(data.subarray(-16));
  const text = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]);
  return { size, last: text.at(-1), message: JSON.parse(text.subarray(0, -1).toString()) };
};

const start = async (persist) => {
  const p = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(PORT), '--persist-to', persist, '--var', 'LOCAL:1', '--var', `OWNER_KEY:${KEY}`], { env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; p.stdout.on('data', (c) => { log += c; }); p.stderr.on('data', (c) => { log += c; });
  for (let i = 0; i < 80; i++) { await wait(250); try { await fetch(HOST, { signal: AbortSignal.timeout(2000) }); return { stop: async () => { process.kill(-p.pid, 'SIGTERM'); await wait(700); }, log: () => log }; } catch { /* not yet */ } }
  throw new Error(`The worker did not start:\n${log}`);
};

let w = await start(dir);
try {
  const id = 'a'.repeat(32), me = { id, code: code({}) };
  is('a stranger site is refused', [(await ask('/count', me, { origin: 'https://evil.example' })).status, (await ask('/count', me, { origin: 'https://evil.example' })).allow], [403, null]);
  is('no origin is refused', (await ask('/count', me, { origin: '' })).status, 403);
  is('only letters, no visits', (await ask('/count', me, { method: 'GET' })).status, 405);
  is('too long', (await ask('/count', { id, code: 'x'.repeat(13000) })).status, 413);
  is('not a letter', (await ask('/count', null, { raw: '{oops' })).status, 400);
  is('a list instead of a letter', (await ask('/count', [1, 2])).status, 400);
  is('no such door', (await ask('/admin', {})).status, 404);
  is('an id that is not one', (await ask('/count', { ...me, id: "a' OR 1=1 --" })).status, 400);
  is('a diary', await ask('/count', me), { status: 200, body: {}, allow: SITE });
  is('the same diary, further on', (await ask('/count', { id, code: code({ best: 9, text: 'my name is Bob', mood: 5 }) })).status, 200);
  is('nonsense in a diary', (await ask('/count', { id: 'b'.repeat(32), code: code({ best: 'x', visits: [[null, 'a']], marks: { evil: 1 }, place: '<img src=x>\u0000' }) })).status, 200);
  is('a letter to the makers', (await ask('/tell', { code: code({ text: 'Too hard at 8', mood: 4, why: 1 }) })).status, 200);
  is('the makers need the password', [(await ask('/see', { key: 'guess' })).status, (await ask('/see', {})).status], [401, 401]);
  const see = (await ask('/see', { key: KEY })).body;
  is('one row for each player', [see.total, see.players.length, see.words.length], [2, 2, 1]);
  const mine = see.players.find((x) => x.code.best === 9);
  is('a diary has no words or marks for fun', [mine.code.text, mine.code.mood], ['', 0]);
  is('no id comes out', JSON.stringify(see).includes(id), false);
  is('nonsense was cleaned', (({ best, visits, marks }) => [best, visits, marks])(see.players.find((x) => x.code.best !== 9).code), [0, [[0, 0, 0, 0]], {}]);
  is('the letter came in', [see.words[0].code.text, see.words[0].code.why], ['Too hard at 8', 1]);
  for (let i = 0; i < 14; i++) await ask('/see', { key: `guess ${i}` }, { ip: '10.0.0.9' });
  is('guessing stops', (await ask('/see', { key: KEY }, { ip: '10.0.0.9' })).status, 429);
  let last = 200; for (let i = 0; i < 45; i++) last = (await ask('/count', { id: i.toString(16).padStart(32, '0'), code: code({}) }, { ip: '10.0.0.8' })).status;
  is('one address cannot fill the book', last, 429);
  is('and others notice nothing', (await ask('/count', me, { ip: '10.0.0.7' })).status, 200);

  const key = (await ask('/key', {})).body.key, p = phone(), endpoint = 'http://localhost:8798/one', sub = { endpoint, keys: p.keys }, tz = (() => { const h = new Date().getUTCHours(); return (h - 12) * 60; })();
  is('a key for the bell', [Buffer.from(key, 'base64url').length, Buffer.from(key, 'base64url')[0]], [65, 4]);
  for (const evil of ['https://evil.example/x', 'https://fcm.googleapis.com.evil.example/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'https://a@fcm.googleapis.com/x', 'https://10.0.0.1/x', 'file:///etc/passwd']) is(`not a push service: ${evil}`, (await ask('/bell', { sub: { ...sub, endpoint: evil }, tz, left: 1 }, { ip: '10.0.0.6' })).status, 400);
  is('a real one is fine', (await ask('/bell', { sub: { ...sub, endpoint: 'https://web.push.apple.com/QAbc' }, tz, left: 86400 }, { ip: '10.0.0.6' })).status, 200);
  is('the bell is set', (await ask('/bell', { sub, tz, left: 1 })).status, 200);
  await wait(2600);
  is('it rang once', box.length, 1);
  if (box[0]) {
    const { headers: h, body } = box[0], m = open(p, body), [, t, k] = /^vapid t=(\S+), k=(\S+)$/.exec(h.authorization) ?? [], [a, c, s] = t.split('.'), claims = JSON.parse(Buffer.from(c, 'base64url'));
    const raw = Buffer.from(k, 'base64url'), pub = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(raw.subarray(1, 33)), y: b64(raw.subarray(33)) } });
    is('signed with the key the browser knows', [k === key, verify('sha256', Buffer.from(`${a}.${c}`), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'))], [true, true]);
    is('meant for this service, for half a day', [claims.aud, claims.sub, claims.exp - Date.now() / 1000 < 86400], ['http://localhost:8798', 'https://totalchi.github.io/Game/', true]);
    is('headers', [h['content-encoding'], h.ttl, h.topic, h.urgency], ['aes128gcm', '43200', 'bowl', 'normal']);
    is('the phone can read it', [m.size, m.last, m.message], [4096, 2, { web_push: 8030, notification: { title: 'Somebody has been at the bowl', body: 'It is empty. Come and see how close they came.', navigate: 'https://totalchi.github.io/Game/', lang: 'en', tag: 'bowl' } }]);
  }
  await ask('/bell', { sub, tz, left: 1 }); await ask('/bell', { sub, tz, left: null });
  await wait(2200);
  is('taken back in time: silence', box.length, 1);
  await ask('/bell', { sub, tz, left: 0 }); await wait(1700);
  is('a second one is fine', box.length, 2);
  await ask('/bell', { sub, tz, left: 0 }); await wait(1700);
  is('a third one in a day is not', box.length, 2);
  const night = phone(); await ask('/bell', { sub: { endpoint: 'http://localhost:8798/night', keys: night.keys }, tz: tz + 12 * 60 > 900 ? tz - 12 * 60 : tz + 12 * 60, left: 0 }); await wait(1700);
  is('nobody is woken up at night', box.filter((x) => x.url === '/night').length, 0);
  answer = 410; const gone = phone(); await ask('/bell', { sub: { endpoint: 'http://localhost:8798/gone', keys: gone.keys }, tz, left: 0 }); await wait(1700);
  const after = (await ask('/see', { key: KEY })).body;
  is('coming back after a bell is counted', [after.rung, after.back], [2, 2]);

  await w.stop(); w = await start(dir);
  is('the book survives a restart, with the same key', [(await ask('/see', { key: KEY })).body.total, (await ask('/key', {})).body.key === key], [after.total, true]);
  await ask('/forget', { id, endpoint });
  const end = (await ask('/see', { key: KEY })).body;
  is('wiped means gone', [end.players.length, end.total, end.bells], [after.players.length - 1, after.total - 1, after.bells - 1]);
} catch (e) { bad++; console.log('BAD ', e); }
const log = w.log(); await w.stop(); post.close(); rmSync(dir, { recursive: true, force: true });
if (/ERROR|Uncaught/.test(log)) { bad++; console.log(log.split('\n').filter((x) => /error/i.test(x)).slice(0, 10).join('\n')); }
console.log(bad ? `${bad} wrong` : 'All good');
process.exit(bad ? 1 : 0);
