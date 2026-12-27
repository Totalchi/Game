import { describe, expect, it } from 'vitest';
import { figure, finger, first, learn, letter } from '../src/ui/keyboard';

const key = (code: string, k: string): { code: string; key: string } => ({ code, key: k });

describe('keys on any keyboard', () => {
  it('reads the figures with and without Shift, and leaves the arrows of the pad alone', () => {
    // A Belgian or French keyboard types these signs where the figures are printed.
    expect(['&', 'é', '"', '\'', '('].map((k, i) => figure(key(`Digit${i + 1}`, k)))).toEqual([1, 2, 3, 4, 5]);
    expect(['1', '2', '3'].map((k, i) => figure(key(`Digit${i + 1}`, k)))).toEqual([1, 2, 3]);
    expect(figure(key('Numpad4', '4'))).toBe(4);
    expect(figure(key('Numpad4', 'ArrowLeft'))).toBe(0);
    expect(figure(key('Digit0', '0'))).toBe(0);
    expect(figure(key('KeyE', 'e'))).toBe(0);
  });
  it('finds the four keys under the left hand', () => {
    expect([['KeyA', 'a'], ['KeyS', 's'], ['KeyD', 'd'], ['KeyF', 'F']].map(([c, k]) => finger(key(c, k)))).toEqual([0, 1, 2, 3]);
    // Where A and Q have changed places both of them work.
    expect([finger(key('KeyA', 'q')), finger(key('KeyQ', 'a'))]).toEqual([0, 0]);
    // Without Latin letters the place decides.
    expect([finger(key('KeyA', 'ф')), finger(key('KeyF', 'а')), letter(key('KeyE', 'у'))]).toEqual([0, 3, 'e']);
    for (const [c, k] of [['Space', ' '], ['Enter', 'Enter'], ['KeyE', 'e'], ['KeyB', 'b'], ['KeyH', 'h'], ['ArrowUp', 'ArrowUp'], ['Tab', 'Tab']]) expect(finger(key(c, k)), k).toBe(-1);
  });
  it('writes the letter on the button that is printed on the key', () => {
    learn(key('KeyA', 'a'));
    expect(first()).toBe('A');
    expect(learn(key('KeyA', 'q'))).toBe(true);
    expect(first()).toBe('Q');
    // The next press teaches nothing new, and another key says nothing at all.
    expect(learn(key('KeyQ', 'a'))).toBe(false);
    expect(learn(key('KeyS', 's'))).toBe(false);
    expect(first()).toBe('Q');
    expect(learn(key('KeyQ', 'q'))).toBe(true);
    expect(first()).toBe('A');
  });
});
