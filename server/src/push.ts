import type { Sub } from './check';

/** Web Push without a library: the message is locked for one browser (RFC 8291) and signed by us (RFC 8292). */
type Bytes = Uint8Array<ArrayBuffer>;
const text = (s: string): Bytes => new TextEncoder().encode(s) as Bytes;
export const b64 = (b: ArrayBuffer | Uint8Array): string => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (s: string): Bytes => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) as Bytes;
const join = (...p: Uint8Array[]): Bytes => { const out = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of p) { out.set(x, i); i += x.length; } return out as Bytes; };
const EC = { name: 'ECDH', namedCurve: 'P-256' } as const, DSA = { name: 'ECDSA', namedCurve: 'P-256' } as const;

export interface Keys { pub: string; jwk: JsonWebKey }
export async function newKeys(): Promise<Keys> {
  const k = (await crypto.subtle.generateKey(DSA, true, ['sign', 'verify'])) as CryptoKeyPair;
  return { pub: b64((await crypto.subtle.exportKey('raw', k.publicKey)) as ArrayBuffer), jwk: (await crypto.subtle.exportKey('jwk', k.privateKey)) as JsonWebKey };
}
async function derive(secret: Bytes, salt: Bytes, info: Bytes, bytes: number): Promise<Bytes> {
  const k = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bytes * 8)) as Bytes;
}
export async function lock(sub: Sub, message: string): Promise<Bytes> {
  const theirs = unb64(sub.p256dh), auth = unb64(sub.auth), pair = (await crypto.subtle.generateKey(EC, true, ['deriveBits'])) as CryptoKeyPair;
  const ours = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer) as Bytes;
  const peer = await crypto.subtle.importKey('raw', theirs, EC, false, []);
  // The types of Cloudflare call the field `$public`, the runtime and the standard `public`.
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: peer } as never, pair.privateKey, 256)) as Bytes;
  const ikm = await derive(shared, auth, join(text('WebPush: info\0'), theirs, ours), 32), salt = crypto.getRandomValues(new Uint8Array(16)) as Bytes;
  const key = await derive(ikm, salt, text('Content-Encoding: aes128gcm\0'), 16), nonce = await derive(ikm, salt, text('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, join(text(message), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, body);
}
export async function sign(keys: Keys, endpoint: string, site: string, now: number): Promise<string> {
  const part = (o: unknown): string => b64(text(JSON.stringify(o)));
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: site })}`;
  const k = await crypto.subtle.importKey('jwk', keys.jwk, DSA, false, ['sign']);
  return `vapid t=${head}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, text(head)))}, k=${keys.pub}`;
}
/** The status of the service: 2xx went out, 404 and 410 mean that this browser no longer listens. */
export async function ring(sub: Sub, keys: Keys, site: string, title: string, body: string, now: number): Promise<number> {
  // Safari shows this form by itself (WebKit's Declarative Web Push), other browsers hand it to public/bell.js.
  const message = JSON.stringify({ web_push: 8030, notification: { title, body, navigate: site, lang: 'en', tag: 'bowl' } });
  try {
    const r = await fetch(sub.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { authorization: await sign(keys, sub.endpoint, site, now), 'content-encoding': 'aes128gcm', 'content-type': new URL(sub.endpoint).hostname.endsWith('.apple.com') ? 'application/notification+json' : 'application/octet-stream', ttl: '43200', urgency: 'normal', topic: 'bowl' }, body: await lock(sub, message) });
    await r.body?.cancel();
    return r.status;
  } catch { return 0; }
}
