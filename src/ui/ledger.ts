import { NIGHT2, REGIONS } from '../core/data';
import { TASKS, TIER_KEYS, TRACKS, TROPHIES, bountyHave, claimBounty, claimTier, payOf, tierReady, trophyLv, type Bounty } from '../core/book';
import { claimGoal, goalAt } from '../core/goals';
import { fmt } from '../core/num';
import { h, icon, sprite, toast } from './dom';
import { still } from './creatures';
import { modText } from './panels';
import type { App } from './app';

const list = (bits: (string | false | 0 | undefined)[]): string => { const x = bits.filter(Boolean) as string[]; return x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}` : x[0] ?? ''; };
const keys = (n: number): string => `${n} rift key${n > 1 ? 's' : ''}`;
const bar = (v: number): HTMLElement => h('span', { class: 'gbar' }, h('i', { style: `transform:scaleX(${Math.max(0, Math.min(1, v))})` }));
function pay(app: App, b: Bounty): string {
  const p = payOf(app.s, b);
  return list([p.essence && `${fmt(p.essence)} essence`, p.timber && `${fmt(p.timber)} timber and stone`, p.insight && `${p.insight} insight`, p.keys && keys(p.keys)]);
}

/** Every goal side by side: three quick ones, the next step, and the long book. */
export function ledger(app: App): void {
  const s = app.s, q = goalAt(s.goal), have = q.have(s), redo = (): void => { app.refresh(); app.persist(); ledger(app); };
  const jobs = s.bounties.map((b, i) => {
    const n = bountyHave(s, b), done = n >= b.need;
    return h('button', { class: `job ${done ? 'done' : ''}`, onclick: () => {
      const what = pay(app, b);
      if (!claimBounty(s, i)) { app.snd.deny(); toast('Not done yet. There is no hurry.'); return; }
      app.snd.fanfare();
      toast(`Bram gives you ${what}`, 'gold');
      redo();
    } }, h('b', {}, TASKS[b.k].text(b.need)), h('small', {}, pay(app, b)), done ? h('em', {}, 'Claim') : bar(n / b.need), done ? null : h('i', {}, `${n}/${b.need}`));
  });
  const row = (id: string): HTMLElement => {
    const x = TRACKS.find((t) => t.id === id)!, k = s.book[id] ?? 0, n = x.have(s), full = k >= x.tiers.length, ready = tierReady(s, id);
    return h('button', { class: `page ${ready ? 'done' : ''} ${full ? 'full' : ''}`, onclick: () => {
      const got = claimTier(s, id);
      if (!got) { app.snd.deny(); toast(full ? 'This page is full' : `${fmt(n)} of ${fmt(x.tiers[k])} ${x.unit}`); return; }
      app.snd.fanfare(true);
      toast(`${x.name}: ${keys(got)} and ${k + 1} insight`, 'gold');
      redo();
    } }, icon(x.icon), h('div', {}, h('b', {}, x.name), h('small', {}, full ? `${fmt(n)} ${x.unit}` : `${fmt(Math.min(n, x.tiers[k]))} of ${fmt(x.tiers[k])} ${x.unit}`), full ? null : bar(n / x.tiers[k]), h('small', {}, `Each step: ${modText(x.mods)}`)),
      h('div', { class: 'prize' }, h('span', { class: 'pips' }, ...x.tiers.map((_, i) => h('i', { class: i < k ? 'on' : '' }))), ready ? h('em', {}, 'Claim') : h('small', {}, full ? 'Full page' : keys(TIER_KEYS[k]))));
  };
  const near = (id: string): number => { const x = TRACKS.find((t) => t.id === id)!, k = s.book[id] ?? 0; return tierReady(s, id) ? 9 : k >= x.tiers.length ? -1 : x.have(s) / x.tiers[k]; };
  app.openModal(app.sheet('ledger', h('h2', {}, 'Your goals'),
    h('div', { class: 'col' }, h('h3', {}, 'Now'), jobs.length ? h('div', { class: 'jobs' }, ...jobs) : h('p', { class: 'note' }, 'Someone with a list arrives after stage 8.'),
    h('h3', {}, 'Next'), h('button', { class: `job wide ${have >= q.need ? 'done' : ''}`, onclick: () => {
      if (claimGoal(s)) { app.snd.fanfare(); redo(); } else { app.closeModal(); app.go(q.where); }
    } }, h('b', {}, q.text), h('small', {}, list([q.keys && keys(q.keys), q.insight && `${q.insight} insight`, q.timber && `${q.timber} timber`, q.stone && `${q.stone} stone`, 'essence'])), have >= q.need ? h('em', {}, 'Claim') : bar(have / q.need), have >= q.need ? null : h('i', {}, `${fmt(Math.min(have, q.need))}/${fmt(q.need)}`))),
    h('div', { class: 'col' }, h('h3', {}, 'One day: Pim’s book'), h('div', { class: 'pages' }, ...TRACKS.map((x) => x.id).sort((a, b) => near(b) - near(a)).map(row))),
    h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
/** The story behind a trophy in the sanctuary. */
export function trophySheet(app: App, i: number): void {
  const n = trophyLv(app.s, i), x = TROPHIES[i], b = REGIONS[i].boss;
  app.snd.tap();
  if (!n) return toast(`Something of ${b.name.replace(/^The /, 'the ')} could stand here`);
  app.openModal(app.sheet('memory', h('div', { class: 'glow' }, sprite(still(b.species, 2, n > 1 ? 'gild' : 'wild'))), h('h2', {}, x.name), h('p', { class: 'tale' }, x.text), h('p', { class: 'gain' }, modText(Object.fromEntries(Object.entries(x.mods).map(([k, v]) => [k, v * n])))),
    h('small', {}, n > 1 ? `Won from ${b.name.replace(/^The /, 'the ')}, and gilded by ${NIGHT2[i].name.replace(/^The /, 'the ')}.` : 'It gains a golden edge, and doubles, when you win here again in the second night.'), h('button', { class: 'btn', 'data-go': true, onclick: () => app.closeModal() }, 'Close')));
}
