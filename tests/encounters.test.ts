import { describe, expect, it } from 'vitest';
import { SPECIES } from '../src/core/data';
import { decode, encode, fresh } from '../src/core/state';
import { endTalk, talkOf } from '../src/core/tale';
import { ENCOUNTERS, nextTalk } from '../src/core/encounters';
import { greeting, MORNINGS, rememberMorning } from '../src/core/morning';
import { STORY, reply } from '../src/core/saga';
import { callOf, echoOf, layers } from '../src/core/ticks';

describe('the village remembers', () => {
  it('only builds a bakery after the promise and keeps the site', () => {
    const s = fresh(0);
    s.best = 12;
    const promise = talkOf(s, 'wren')!;
    expect(promise.id).toBe('camp.bread');
    s.best = 31;
    s.seen.push('b2');
    expect(nextTalk(s, 'rook', ENCOUNTERS)).toBeNull();
    expect(endTalk(s, promise)).toBe(true);
    expect(endTalk(s, promise)).toBe(false);
    const oven = talkOf(s, 'rook')!;
    expect(oven.id).toBe('camp.oven');
    reply(s, oven.lines[2].ask!, 'ovenGate');
    endTalk(s, oven);
    expect(talkOf(s, 'rook')?.id).not.toBe('cr1');
    expect(greeting(decode(encode(s), 0)!, 'bram')).toContain('loaf');
    expect(greeting(s, 'rook')).toBeUndefined();
    s.best = 38;
    expect(talkOf(s, 'pim')?.id).toBe('camp.loaf');
  });
  it('separates the confession from the answer about saving Mourne', () => {
    const s = fresh(0);
    s.best = 66;
    const questions = STORY.s61.flatMap(l => l.ask ? [l.ask] : []);
    expect(questions).toHaveLength(2);
    reply(s, questions[0], 'q6b');
    for (const [i, id] of ['q17a','q17b','q17c'].entries()) {
      reply(s, questions[1], id);
      expect(s.seen).toContain('q6b');
      expect(ENCOUNTERS.filter(x => x.when(s) && x.id.startsWith('camp.cost')).map(x => x.id)).toEqual([['camp.cost','camp.costB','camp.costC'][i]]);
    }
  });
  it('retires old leads and never assumes that an unanswered question was a lie', () => {
    const s = fresh(0);
    s.best = 106;
    s.seen.push('s84','s97');
    expect(talkOf(s, 'tam')?.id).toBe('ct3');
    expect(talkOf(s, 'quill')?.id).not.toBe('cq8');
    for (let x = talkOf(s, 'pim'); x; x = talkOf(s, 'pim')) {
      expect(['cp1','cp7']).not.toContain(x.id);
      endTalk(s, x);
    }
  });
  it('keeps eight possible mornings separate through save and replay', () => {
    const s = fresh(0);
    s.best = 120; s.ending = 1; s.stars = Array(120).fill(7);
    expect(MORNINGS).toHaveLength(4);
    MORNINGS.forEach((m, i) => {
      s.last = i + 1;
      expect(greeting(s, m.who)).toBeUndefined();
      m.actions.forEach((a, j) => {
        rememberMorning(s, j);
        expect(greeting(decode(encode(s), 0)!, m.who)).toBe(a.later);
      });
    });
    expect(s.seen.filter(x => x.startsWith('morning.'))).toHaveLength(4);
  });
  it('gives every creature a different call and accepts a delayed start', () => {
    const calls = SPECIES.map(x => callOf(x.id));
    expect(new Set(calls.map(x => x.join())).size).toBe(calls.length);
    for (const call of calls) {
      expect(echoOf(call.map(t => t + 750), call)).toBe(true);
      expect(echoOf([0,5,10,15], call)).toBe(false);
    }
    expect(['2','3','5','7'].map(i => layers('s36', i).length)).toEqual([2,3,4,0]);
  });
});
