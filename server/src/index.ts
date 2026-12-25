import { DurableObject } from 'cloudflare:workers';
import { unpack, type Report } from '../../src/core/journey';
import { DAY, LIMIT, idOf, mayRing, num, quiet, rec, subOf, type Rec, type Sub } from './check';
import { b64, newKeys, ring, type Keys } from './push';

/**
 * The server of Wardbound. It does two things, and only for players who said yes to them:
 * it keeps the diary of a game, so that the makers see where people stop, and it rings a bell when the bowl at the gate is empty.
 * No names, no accounts and no internet addresses are written down. What nobody touched for half a year is thrown away.
 */
interface Env { BOOK: DurableObjectNamespace<Book>; SITE: string; ORIGINS: string; OWNER_KEY?: string; LOCAL?: string }
const KEEP = 180 * DAY, PLAYERS = 20000, BELLS = 20000, WORDS = 5000, SHOW = 1500, BATCH = 4, MIN = 6e4;
const SAY = [
  ['Somebody has been at the bowl', 'It is empty. Come and see how close they came.'],
  ['The gate is still open', 'There are new prints next to the empty bowl.'],
] as const;

type Out = { status: number; body?: unknown };
const ok = (body: unknown = {}): Out => ({ status: 200, body }), no = (status: number): Out => ({ status });
const hash = async (s: string): Promise<string> => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url), origin = req.headers.get('origin') ?? '', local = env.LOCAL === '1';
    const mine = env.ORIGINS.split(' ').includes(origin) || (local && /^http:\/\/localhost:\d+$/.test(origin));
    const reply = (o: Out): Response => new Response(o.body === undefined ? null : JSON.stringify(o.body), {
      status: o.status,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'Origin', ...(mine ? { 'access-control-allow-origin': origin } : {}) },
    });
    if (!mine) return reply(no(403));
    if (req.method !== 'POST') return reply(no(405));
    if (!(Number(req.headers.get('content-length')) <= LIMIT)) return reply(no(413));
    const raw = await req.text();
    if (!raw || raw.length > LIMIT) return reply(no(413));
    let body: Rec;
    try { body = rec(JSON.parse(raw)); } catch { return reply(no(400)); }
    const book = local ? env.BOOK : env.BOOK.jurisdiction('eu');
    try { return reply(await book.get(book.idFromName('book')).handle(url.pathname, body, req.headers.get('cf-connecting-ip') ?? '')); } catch { return reply(no(503)); }
  },
};

type Row = { id: string; sub: string; tz: number; due: number; step: number; fails: number; sent: string };
export class Book extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;
  /** Who asked how much in the last ten minutes. Only ever in memory. */
  private asked = new Map<string, number>();
  private since = 0;
  private keys: Keys | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS player(id TEXT PRIMARY KEY, first INTEGER NOT NULL, seen INTEGER NOT NULL, code TEXT NOT NULL) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS word(n INTEGER PRIMARY KEY, seen INTEGER NOT NULL, code TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS bell(id TEXT PRIMARY KEY, sub TEXT NOT NULL, tz INTEGER NOT NULL, due INTEGER NOT NULL, step INTEGER NOT NULL, fails INTEGER NOT NULL, sent TEXT NOT NULL, seen INTEGER NOT NULL) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS due ON bell(due) WHERE due > 0;`);
  }
  private one(q: string, ...a: (string | number)[]): number { return Number(Object.values(this.sql.exec(q, ...a).one())[0]); }
  private note(k: string): number { const r = [...this.sql.exec('SELECT v FROM meta WHERE k = ?', k)][0]; return r ? Number(r.v) : 0; }
  private write(k: string, v: number): void { this.sql.exec('INSERT INTO meta VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v)); }
  /** Every row that is read counts towards the free plan, so the sizes are kept and not counted again and again. */
  private grew(table: string): void { this.write(table, this.note(table) + 1); }
  private has(table: 'player' | 'bell', id: string): boolean { return this.one(`SELECT EXISTS(SELECT 1 FROM ${table} WHERE id = ?)`, id) > 0; }
  /** A phone company can hide many players behind one address, so this is wide. A machine that keeps knocking still runs into it. */
  private may(who: string, max: number): boolean {
    const now = Date.now();
    if (now - this.since > 10 * MIN || this.asked.size > 5000) { this.asked.clear(); this.since = now; }
    const n = (this.asked.get(who) ?? 0) + 1;
    this.asked.set(who, n);
    return n <= max;
  }

  async handle(path: string, b: Rec, ip: string): Promise<Out> {
    if (!this.may(ip, 400)) return no(429);
    if (path === '/count') return this.count(b, ip);
    if (path === '/tell') return this.tell(b, ip);
    if (path === '/key') return ok({ key: (await this.vapid()).pub });
    if (path === '/bell') return this.bell(b, ip);
    if (path === '/forget') return this.forget(b);
    if (path === '/see') return this.see(b, ip);
    return no(404);
  }
  /** The newest diary of one player takes the place of the one before. */
  private async count(b: Rec, ip: string): Promise<Out> {
    const who = idOf(b.id), r = typeof b.code === 'string' ? unpack(b.code)[0] : undefined;
    if (!who || !r) return no(400);
    const id = await hash(who), day = Math.floor(Date.now() / DAY) * DAY;
    if (!this.has('player', id)) { if (!this.may(`new ${ip}`, 40) || this.note('player') >= PLAYERS) return no(429); this.grew('player'); }
    // The diary counts itself. What somebody wrote or thought comes in through `tell`, when they send it themselves.
    this.sql.exec('INSERT INTO player VALUES(?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET seen = excluded.seen, code = excluded.code', id, day, day, JSON.stringify({ ...r, mood: 0, why: -1, text: '' }));
    await this.arm();
    return ok();
  }
  /** One letter, sent on purpose. It is not tied to a player. */
  private async tell(b: Rec, ip: string): Promise<Out> {
    const r = typeof b.code === 'string' ? unpack(b.code)[0] : undefined;
    if (!r) return no(400);
    if (!this.may(`tell ${ip}`, 10) || this.note('word') >= WORDS) return no(429);
    this.grew('word');
    this.sql.exec('INSERT INTO word(seen, code) VALUES(?, ?)', Math.floor(Date.now() / DAY) * DAY, JSON.stringify(r));
    await this.arm();
    return ok();
  }
  /** `left`: seconds until the bowl is empty, or nothing when there is nothing to wait for. */
  private async bell(b: Rec, ip: string): Promise<Out> {
    const sub = subOf(b.sub, this.env.LOCAL === '1'), tz = num(b.tz, -900, 900);
    if (!sub || tz === null) return no(400);
    const id = await hash(sub.endpoint), now = Date.now(), left = num(b.left, 0, 7 * 86400);
    if (!this.has('bell', id)) { if (!this.may(`new ${ip}`, 40) || this.note('bell') >= BELLS) return no(429); this.grew('bell'); }
    const last = [...this.sql.exec('SELECT step, sent FROM bell WHERE id = ?', id)][0];
    if (last && Number(last.step) > 0 && now - Math.max(0, ...(JSON.parse(String(last.sent)) as number[])) < DAY) this.grew('back');
    // Two minutes later than the game thinks: whoever is still playing takes it back in time.
    const due = left === null ? 0 : quiet(now + left * 1000 + (this.env.LOCAL === '1' ? 0 : 2 * MIN), tz);
    this.sql.exec(`INSERT INTO bell VALUES(?, ?, ?, ?, 0, 0, '[]', ?) ON CONFLICT(id) DO UPDATE SET sub = excluded.sub, tz = excluded.tz, due = excluded.due, step = 0, fails = 0, seen = excluded.seen`, id, JSON.stringify(sub), Math.round(tz), due, now);
    await this.arm();
    return ok();
  }
  private async forget(b: Rec): Promise<Out> {
    const who = idOf(b.id), wipe = (table: 'player' | 'bell', id: string): void => {
      if (!this.has(table, id)) return;
      this.sql.exec(`DELETE FROM ${table} WHERE id = ?`, id);
      this.write(table, Math.max(0, this.note(table) - 1));
    };
    if (who) wipe('player', await hash(who));
    if (typeof b.endpoint === 'string') wipe('bell', await hash(b.endpoint));
    return ok();
  }
  /** For the makers. Without a long password in the settings this door does not exist. */
  private async see(b: Rec, ip: string): Promise<Out> {
    const key = this.env.OWNER_KEY ?? '';
    if (key.length < 12) return no(404);
    if (!this.may(`see ${ip}`, 12)) return no(429);
    if (typeof b.key !== 'string' || (await hash(b.key)) !== (await hash(key))) return no(401);
    const rows = (q: string): unknown[] => [...this.sql.exec(q)].map((r) => ({ first: r.first, seen: r.seen, code: JSON.parse(String(r.code)) as Report }));
    return ok({
      players: rows(`SELECT first, seen, code FROM player ORDER BY seen DESC LIMIT ${SHOW}`), words: rows('SELECT seen AS first, seen, code FROM word ORDER BY n DESC LIMIT 300'),
      total: this.note('player'), bells: this.note('bell'), rung: this.note('rung'), back: this.note('back'),
    });
  }

  private async vapid(): Promise<Keys> {
    if (this.keys) return this.keys;
    const old = [...this.sql.exec("SELECT v FROM meta WHERE k = 'keys'")][0];
    if (old) return (this.keys = JSON.parse(String(old.v)) as Keys);
    const made = await newKeys();
    // Somebody else may have asked at the same moment: the first pair stays.
    this.sql.exec("INSERT INTO meta VALUES('keys', ?) ON CONFLICT(k) DO NOTHING", JSON.stringify(made));
    return (this.keys = JSON.parse(String(this.sql.exec("SELECT v FROM meta WHERE k = 'keys'").one().v)) as Keys);
  }
  /** One alarm clock for everything: the next bell, or else the daily cleaning. */
  private async arm(): Promise<void> {
    const now = Date.now(), next = this.one('SELECT coalesce(min(due), 0) FROM bell WHERE due > 0'), any = this.one('SELECT EXISTS(SELECT 1 FROM player) + EXISTS(SELECT 1 FROM bell) + EXISTS(SELECT 1 FROM word)');
    const at = Math.max(now + 500, Math.min(next || Infinity, now + DAY)), set = await this.ctx.storage.getAlarm();
    if (any && (set === null || at < set)) await this.ctx.storage.setAlarm(at);
  }
  override async alarm(): Promise<void> {
    const now = Date.now();
    if (now - this.note('swept') >= DAY - MIN) {
      for (const t of ['player', 'word', 'bell']) { this.sql.exec(`DELETE FROM ${t} WHERE seen < ?`, now - KEEP); this.write(t, this.one(`SELECT count(*) FROM ${t}`)); }
      this.write('swept', now);
    }
    const rows = [...this.sql.exec('SELECT id, sub, tz, due, step, fails, sent FROM bell WHERE due > 0 AND due <= ? ORDER BY due LIMIT ?', now, BATCH)] as unknown as Row[];
    if (rows.length) { const keys = await this.vapid(); await Promise.all(rows.map((r) => this.toll(r, keys, now))); }
    await this.arm();
  }
  private async toll(r: Row, keys: Keys, now: number): Promise<void> {
    const sent = (JSON.parse(r.sent) as number[]).filter((t) => now - t < DAY), at = quiet(now, r.tz);
    const later = (due: number, step = r.step, fails = r.fails): void => { this.sql.exec('UPDATE bell SET due = ?, step = ?, fails = ?, sent = ? WHERE id = ? AND due = ?', due, step, fails, JSON.stringify(sent), r.id, r.due); };
    if (at > now) return later(at);
    if (!mayRing(sent, now)) return later(quiet(Math.min(...sent) + DAY, r.tz));
    const [title, text] = SAY[r.step] ?? SAY[0], got = await ring(JSON.parse(r.sub) as Sub, keys, this.env.SITE, title, text, now);
    if (got === 404 || got === 410) { this.sql.exec('DELETE FROM bell WHERE id = ?', r.id); this.write('bell', Math.max(0, this.note('bell') - 1)); return; }
    if (got >= 200 && got < 300) { sent.push(now); this.grew('rung'); return later(r.step + 1 < SAY.length ? quiet(now + 2 * DAY, r.tz) : 0, r.step + 1, 0); }
    // The service is busy or away: three more tries, then it was not meant to be.
    later(r.fails < 3 ? now + 10 * MIN * (r.fails + 1) : 0, r.step, r.fails + 1);
  }
}
