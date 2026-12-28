import { readFileSync, readdirSync } from 'node:fs';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

/** Every style sheet of both games. */
const sheets = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? sheets(`${dir}/${f.name}`) : f.name.endsWith('.css') ? [`${dir}/${f.name}`] : []));
/** The last part of a selector: the thing it is about, without its states. */
const about = (q) => q.trim().split(/[\s>+~]+/).pop().replace(/:(?!is|where).*$/, '');

describe('what scrolls listens to a finger', () => {
  const rolls = new Map(), deaf = new Map();
  for (const file of sheets('src')) postcss.parse(readFileSync(file, 'utf8')).walkDecls(/^(overflow(-y)?|pointer-events)$/, (d) => {
    const into = d.prop === 'pointer-events' ? (/none/.test(d.value) ? deaf : null) : /auto|scroll/.test(d.value) ? rolls : null;
    if (into) for (const q of d.parent.selectors) if (!/::/.test(q)) into.set(about(q), `${file}:${d.source.start.line}`);
  });

  it('finds the places that scroll', () => {
    for (const q of ['.shaft', '.roost', '.homely', '.hall', '.yardbox', '.card']) expect([...rolls.keys()], q).toContain(q);
  });
  // Safari on a phone does not move a scroller that lets taps through (pointer-events: none), not even when you swipe over something in it that does take them.
  // Every other browser does, so nobody notices until it is played on a real one.
  it('and none of them lets taps through', () => {
    expect([...rolls].filter(([q]) => deaf.has(q)).map(([q, at]) => `${q} scrolls in ${at} and is deaf in ${deaf.get(q)}`)).toEqual([]);
  });
});

describe('a height is measured by what you can see', () => {
  // On an iPhone vh also counts what lies behind the bars of Safari, so whatever is measured with it comes out too high there, and only there.
  it('with dvh or --vh, and with vh only for a browser that knows neither', () => {
    const wrong = [];
    for (const file of sheets('src')) postcss.parse(readFileSync(file, 'utf8')).walkDecls((d) => {
      if (!/[\d.]vh/.test(d.value) || d.prop === '--vh') return;
      const next = d.next(), again = next?.prop === d.prop && /[\d.]dvh/.test(next.value);
      // A window on a pc has no bars that come and go.
      const pc = d.parent.selector === 'html' && /min-width: 960px/.test(d.parent.parent.params ?? '');
      if (!again && !pc) wrong.push(`${file}:${d.source.start.line} ${d.prop}: ${d.value}`);
    });
    expect(wrong).toEqual([]);
  });
});
