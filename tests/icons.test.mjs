import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ICON_NAMES } from '../src/ui/kit/icons';

// Plain JavaScript, because the type check of the game knows nothing of Node.
const code = readdirSync('src', { recursive: true }).map(String).filter((f) => f.endsWith('.ts') && !f.startsWith('owner')).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n');
/** Every name between quotes in the first argument of icon(…), also when there is a choice in it. */
function asked(text) {
  const names = new Set([...text.matchAll(/\bicon: '([a-z0-9-]+)'/g)].map((m) => m[1]));
  for (const m of text.matchAll(/\bicon\(/g)) {
    let depth = 0, i = m.index + m[0].length;
    const from = i;
    for (; i < text.length; i++) { const c = text[i]; if (c === '(') depth++; else if (c === ')') { if (!depth--) break; } else if (c === ',' && !depth) break; }
    // What is compared with is not a name: icon(x === 'team' ? 'swords' : 'moon').
    for (const q of text.slice(from, i).replace(/[=!]== '[^']*'/g, '').matchAll(/'([a-z0-9-]+)'/g)) names.add(q[1]);
  }
  return [...names];
}

describe('icons', () => {
  it('has a drawing for everything the game asks for', () => {
    const names = asked(code);
    expect(names.length).toBeGreaterThan(60);
    expect(names.filter((n) => !ICON_NAMES.includes(n))).toEqual([]);
  });
  it('finds a name that has none', () => {
    expect(asked("icon(ready ? 'swords' : 'nobody-drew-this')").filter((n) => !ICON_NAMES.includes(n))).toEqual(['nobody-drew-this']);
  });
});
