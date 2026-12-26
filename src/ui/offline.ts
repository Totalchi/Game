import { h, icon, toast } from './dom';
import { apple, hold, installed } from './keep';

/** Playing without a connection. The game itself is kept by tools/offline/worker.js, voices and music only when a player asks for them. */
interface Part { id: string; url: string; size: number; files: [string, number][] }
export type Kind = 'all' | 'music';
const SOUND = 'wardbound-sound', WISH = 'wardbound.kit';
const CAN = import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator && 'caches' in window;
/** One worker per game: it rings the bell as well. In development there is only the bell. */
export const WORKER = import.meta.env.PROD ? './sw.js' : './bell.js';
const mark = (p: Part): string => `packs/${p.id}.done`, mb = (n: number): string => String(Math.max(1, Math.round(n / 1e6)));

const hex = (b: ArrayBuffer): string => [...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
async function parts(kind: Kind): Promise<Part[]> {
  const r = await fetch('./offline.json', { cache: 'no-cache' }), all = ((await r.json()) as { parts: Part[] }).parts;
  return kind === 'music' ? all.filter((p) => p.url.startsWith('music/')) : all;
}
async function missing(list: Part[]): Promise<Part[]> {
  const c = await caches.open(SOUND), have = new Set((await c.keys()).map((q) => q.url.split('/').pop()));
  return list.filter((p) => !have.has(`${p.id}.done`));
}
async function take(p: Part): Promise<void> {
  const r = await fetch(`${p.url}?v=${p.id}`);
  if (!r.ok) throw new Error(String(r.status));
  const all = await r.arrayBuffer(), c = await caches.open(SOUND);
  if (hex(await crypto.subtle.digest('SHA-256', all)) !== p.id) throw new Error('damaged');
  let at = 0;
  const todo = p.files.map(([name, len]): [string, ArrayBuffer] => [name, all.slice(at, (at += len))]);
  while (todo.length) await Promise.all(todo.splice(0, 24).map(([name, b]) => c.put(name, new Response(b, { headers: { 'content-type': 'audio/mpeg', 'content-length': String(b.byteLength) } }))));
  // Only now it counts, so a download that stopped halfway goes on with this part.
  await c.put(mark(p), new Response(JSON.stringify(p.files.map((x) => x[0]))));
}
/** What is going on right now, also while the settings are closed. */
let job: { done: number; all: number } | null = null, show: () => void = () => undefined;
async function fetchAll(kind: Kind): Promise<boolean> {
  if (job) return false;
  job = { done: 0, all: 1 };
  try {
    const list = await parts(kind), todo = await missing(list);
    job = { all: list.reduce((a, p) => a + p.size, 0), done: list.filter((p) => !todo.includes(p)).reduce((a, p) => a + p.size, 0) };
    show();
    for (const p of todo) {
      // A connection may drop for a moment: three tries for every part.
      for (let n = 1; ; n++) { try { await take(p); break; } catch (e) { if (n === 3 || (e instanceof DOMException && e.name === 'QuotaExceededError')) throw e; await new Promise((r) => setTimeout(r, n * 1500)); } }
      job.done += p.size;
      show();
    }
    return true;
  } catch { return false; } finally { job = null; show(); }
}
/** Once per visit: keep the game itself, and whatever is new among the sound that somebody took along. */
export function settle(): void {
  if (!CAN) return;
  const go = (): void => {
    navigator.serviceWorker.register(WORKER, { scope: './', updateViaCache: 'none' }).catch(() => undefined);
    let wish: string | null = null;
    try { wish = localStorage.getItem(WISH); } catch { /* storage blocked */ }
    if ((wish === 'all' || wish === 'music') && navigator.onLine) setTimeout(() => void fetchAll(wish as Kind), 8000);
  };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
}
/** For the settings: whether the game is ready, and a button for the sound. */
export function kitRow(kind: Kind, cls: { button: string; text: string }): HTMLElement | null {
  if (!CAN) return null;
  const what = kind === 'all' ? 'voices and music' : 'music', state = h('p', { class: cls.text }, 'Looking…'), size = h('span', {}, `Take ${what} along`), get = h('button', { class: cls.button }, icon('download'), size), box = h('div', { class: 'kit' }, state, get);
  const say = async (): Promise<void> => {
    if (job) { state.textContent = `${mb(job.done)} of ${mb(job.all)} MB. Keep the game open.`; get.setAttribute('disabled', ''); return; }
    get.removeAttribute('disabled');
    try {
      const ready = !!(await caches.match('./index.html')), list = await parts(kind), todo = await missing(list), left = todo.reduce((a, p) => a + p.size, 0);
      if (job) return void say();
      get.classList.toggle('none', !todo.length);
      size.textContent = `Take ${what} along (${mb(left)} MB)`;
      state.textContent = !ready ? 'Getting ready. This takes a moment, with a connection.' : todo.length ? `The game opens without a connection. For ${what} it still needs one.` : `Everything is on this device, with ${what}. You can go offline.`;
      if (!ready) setTimeout(() => { if (box.isConnected) void say(); }, 1500);
    } catch { state.textContent = 'There is no connection now, so nothing can be fetched.'; }
  };
  show = () => { if (box.isConnected) void say(); };
  get.addEventListener('click', () => {
    hold();
    try { localStorage.setItem(WISH, localStorage.getItem(WISH) === 'all' ? 'all' : kind); } catch { /* then it is only not topped up */ }
    void fetchAll(kind).then((ok) => { toast(ok ? 'Everything is on this device' : 'It stopped. Tap again, and it goes on where it was', ok ? 'gold' : 'bad'); });
    void say();
  });
  void say();
  if (apple() && !installed()) box.append(h('p', { class: cls.text }, 'Do you play from your home screen? Then do this over there. It keeps its own files.'));
  return box;
}
