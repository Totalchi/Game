import { bellIn, device, diary, diaryCode, freshLink, mayAsk, newId, readLink, type Link } from '../core/link';
import { h, icon, toast, toggle } from './dom';
import { apple, installed } from './keep';
import { WORKER } from './offline';
import type { App } from './app';

/** The only file of the game that talks to the server. Without a server in the build all of it is off. */
declare const __SERVER__: string;
const HOST = __SERVER__, KEY = 'wardbound.link.v1', EVERY = 10 * 60e3;
let link: Link = freshLink();
try { link = readLink(localStorage.getItem(KEY)); } catch { /* storage blocked: then there is no yes either */ }
const keep = (): boolean => { try { localStorage.setItem(KEY, JSON.stringify(link)); return true; } catch { return false; } };

async function ask(path: string, body: unknown): Promise<Record<string, unknown> | null> {
  if (!HOST) return null;
  try {
    // A plain letter without cookies. `keepalive` lets it leave while the game is being closed.
    const r = await fetch(HOST + path, { method: 'POST', body: JSON.stringify(body), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'content-type': 'text/plain' } });
    return r.ok ? ((await r.json()) as Record<string, unknown>) : null;
  } catch { return null; }
}
export const online = !!HOST;
const screenNow = (): string => device(window.innerWidth, window.innerHeight, matchMedia('(pointer: coarse)').matches, installed());

// ---------------------------------------------------------------- counting
let told = -1e9;
/** The diary of today, if you said yes. At most once in ten minutes, and when you leave. */
export function tellDiary(app: App, leaving = false): void {
  const now = performance.now();
  if (!HOST || link.count !== 'yes' || app.practising || now - told < (leaving ? 60e3 : EVERY)) return;
  told = now;
  void ask('/count', { id: link.id, code: diaryCode(app.s, screenNow()) });
}
export const tellMakers = async (code: string): Promise<boolean> => !!(await ask('/tell', { code }));

function setCount(app: App, yes: boolean): void {
  if (!yes && link.count === 'yes') void ask('/forget', { id: link.id });
  link.count = yes ? 'yes' : 'no';
  link.id = yes ? link.id || newId() : '';
  if (!keep() && yes) { link.count = ''; toast('Your browser does not let us remember that', 'bad'); return; }
  told = -1e9;
  if (yes) tellDiary(app);
}
const paper = (): HTMLElement => h('a', { class: 'link', href: 'privacy.html', target: '_blank', rel: 'noopener' }, 'What happens with it');
export const wantsCount = (app: App): boolean => !!HOST && !app.practising && mayAsk(app.s, link);
/** Asked once, early, at a quiet moment. Both answers are as big as each other, and no is remembered as well. */
export function askCount(app: App): void {
  const done = (yes: boolean): void => { setCount(app, yes); app.snd.tap(); app.closeModal(); if (yes) toast('Thank you. You can change this in Settings'); };
  const what = h('details', {}, h('summary', {}, 'What we would see'), h('p', { class: 'note' }, 'This, and nothing else. No name, no location and nothing you typed.'), h('pre', {}, seen(app)));
  app.openModal(app.sheet('asks', h('div', { class: 'bigcharm' }, icon('footprints')), h('h2', {}, 'May we count your steps?'), h('p', {}, 'Wardbound is made by very few people. It helps to see where players get stuck or stop. Your game stays the same, whatever you choose.'), what,
    h('div', { class: 'two' }, h('button', { class: 'btn ghost', 'data-go': true, onclick: () => done(false) }, 'No'), h('button', { class: 'btn ghost', onclick: () => done(true) }, 'Yes, count me')), paper()));
}
function seen(app: App): string {
  const r = diary(app.s, screenNow()), many = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;
  return [`Best stage: ${r.best}, and how long you had played when you cleared each one`, `Played: ${many(Math.round(r.play / 60), 'minute')} in ${many(r.visits.length, 'visit')}`, 'Each visit: how long after your first start, how many minutes, how far, how many fights lost', `First times: ${many(Object.keys(r.marks).length, 'thing')}, such as your first building, and when`, `Last seen: ${r.place}`, `Kinds of creatures: ${r.kinds}`, `Screen: ${r.screen}`, 'The day on which it arrives'].map((x) => `· ${x}`).join('\n');
}

// ---------------------------------------------------------------- the bell
const nav = navigator as Navigator & { serviceWorker?: ServiceWorkerContainer };
const able = (): boolean => !!HOST && !!nav.serviceWorker && 'PushManager' in window && 'Notification' in window;
const allowed = (): NotificationPermission => ('Notification' in window ? Notification.permission : 'denied');
export const bellOn = (): boolean => able() && link.bell && allowed() === 'granted';
const b64 = (b: ArrayBuffer | null | undefined): string => (b ? btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');
async function sub(make: boolean): Promise<PushSubscription | null> {
  const reg = await nav.serviceWorker!.register(WORKER, { scope: './', updateViaCache: 'none' }), old = await reg.pushManager.getSubscription();
  if (!make) return old;
  const key = String((await ask('/key', {}))?.key ?? '');
  if (old && (!key || b64(old.options.applicationServerKey) === key)) return old;
  if (!key) return null;
  await old?.unsubscribe();
  await nav.serviceWorker!.ready;
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) });
}
/** When it should ring, as the server knows it: a moment, 0 for never, or -1 when it knows nothing yet. */
let set = -1, tried = -1e9;
export async function syncBell(app: App): Promise<void> {
  if (!bellOn() || app.practising) return;
  const left = bellIn(app.s), at = left === null ? 0 : Date.now() + left * 1000;
  if (set === at || (set > 0 && at > 0 && Math.abs(set - at) < 60e3)) return;
  // Without a connection, try again in a minute and not with every save.
  if (set < 0 && performance.now() - tried < 60e3) return;
  const before = set;
  set = at;
  tried = performance.now();
  try {
    const x = await sub(before < 0), j = x?.toJSON();
    if (!j || !(await ask('/bell', { sub: { endpoint: j.endpoint, keys: j.keys }, tz: new Date().getTimezoneOffset(), left }))) set = -1;
  } catch { set = -1; }
}
/** Has to begin with a tap, or the browser does not ask. */
async function startBell(app: App): Promise<boolean> {
  if (!able() || (await Notification.requestPermission()) !== 'granted') return false;
  try {
    if (!(await sub(true))) return false;
    link.bell = true;
    keep();
    set = -1;
    tried = -1e9;
    await syncBell(app);
    return set !== -1;
  } catch { return false; }
}
async function stopBell(): Promise<void> {
  link.bell = false;
  keep();
  set = -1;
  try { const x = await sub(false); if (x) { await ask('/forget', { endpoint: x.endpoint }); await x.unsubscribe(); } } catch { /* nobody was listening */ }
}
/** Under the bowl you have just put out: the one moment at which it is clear what the bell is for. */
export function bellOffer(app: App): HTMLElement | null {
  if (!HOST) return null;
  if (bellOn()) { void syncBell(app); return h('p', { class: 'note' }, 'We ring when the bowl is empty.'); }
  if (!able()) return apple() && !installed() ? h('p', { class: 'note' }, 'From your home screen, the game can tell you when the bowl is empty.') : null;
  if (allowed() === 'denied') return null;
  const b = h('button', { class: 'btn ghost bellbtn' }, icon('bell'), 'Tell me when it is empty');
  b.addEventListener('click', () => {
    b.setAttribute('disabled', '');
    void startBell(app).then((ok) => { b.replaceWith(h('p', { class: 'note' }, ok ? 'We ring when the bowl is empty. Never at night, and at most twice a day.' : 'That did not work. You can try again in Settings.')); if (ok) app.snd.good(); });
  });
  return b;
}

// ---------------------------------------------------------------- in Settings
const flip = (name: string, on: boolean, change: (on: boolean) => Promise<boolean> | boolean): HTMLElement => {
  const b = h('button', { class: `switch ${on ? 'on' : ''}`, role: 'switch', 'aria-checked': String(on), 'aria-label': name }, h('i', {}));
  b.addEventListener('click', () => {
    b.setAttribute('disabled', '');
    void Promise.resolve(change(!b.classList.contains('on'))).then((now) => { toggle(b, 'on', now); b.setAttribute('aria-checked', String(now)); b.removeAttribute('disabled'); });
  });
  return h('div', { class: 'row' }, h('span', {}, name), b);
};
export function linkRows(app: App): (HTMLElement | null)[] {
  if (!HOST) return [];
  const bell = able() && allowed() !== 'denied';
  return [h('h3', {}, 'Between you and the makers'),
    flip('Count how far I get', link.count === 'yes', (on) => { setCount(app, on); app.snd.tap(); return link.count === 'yes'; }),
    bell ? flip('Ring when the bowl is empty', bellOn(), async (on) => { app.snd.tap(); if (!on) { await stopBell(); return false; } const ok = await startBell(app); if (!ok) toast('Your browser did not allow it', 'bad'); return ok; }) : null,
    h('p', { class: 'facts' }, bell ? 'Switch one off and what we kept for it is wiped at once.' : `Switch it off and what we kept is wiped at once.${apple() && !installed() ? ' From your home screen, the game can also ring when the bowl is empty.' : allowed() === 'denied' ? ' Your browser does not allow this game to ring.' : ''}`), paper()];
}
/** Erasing the game erases this too. The letter has to be gone before the page is. */
export async function forgetAll(): Promise<void> {
  if (!HOST) return;
  if (link.count === 'yes') await ask('/forget', { id: link.id });
  if (link.bell && able()) await stopBell();
  link = freshLink();
  try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ }
}
