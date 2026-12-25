/**
 * Where do people stop? Reads the codes that testers sent (`WBJ1.…`, pasted together in a text file in any way) and prints one overview.
 * `npx vite-node tools/journey.ts codes.txt`
 */
import { readFileSync } from 'node:fs';
import { unpack } from '../src/core/journey';
import { overview } from './overview';

const file = process.argv.find((x, i) => i > 1 && /\.txt$/.test(x));
if (file) console.log(overview(unpack(readFileSync(file, 'utf8'))));
