/** `npm run voices`: which lines still need a recording, and which recordings nobody says any more. */
import { readdirSync, rmSync } from 'node:fs';
import { spoken } from './lines';

const dir = 'public/voice/', lines = spoken(), have = new Set(readdirSync(dir).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4))), want = new Set(lines.map((l) => l.id));
const missing = lines.filter((l) => !have.has(l.id)), old = [...have].filter((id) => !want.has(id));
for (const l of missing) console.log(`${l.id}  ${l.who}: ${l.text}`);
if (process.argv.includes('--clean')) for (const id of old) rmSync(`${dir}${id}.mp3`);
console.log(`${lines.length} lines, ${missing.length} without a recording, ${old.length} recordings without a line${old.length ? ' (--clean removes them)' : ''}`);
