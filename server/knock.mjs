/** Does the server answer the game? `node server/knock.mjs` reads the address from server/address.txt. */
import { readFileSync } from 'node:fs';

const at = (process.argv[2] ?? readFileSync(new URL('./address.txt', import.meta.url), 'utf8')).trim();
const say = (kind, text) => console.log(process.env.GITHUB_ACTIONS ? `::${kind}::${text}` : text);
if (!at) { say('notice', 'There is no address in server/address.txt, so the game is published without a server.'); process.exit(0); }
const ask = async (path, origin) => { const r = await fetch(at + path, { method: 'POST', body: '{}', headers: { origin }, signal: AbortSignal.timeout(10000) }); return { status: r.status, text: (await r.text()).slice(0, 200) }; };
let last = '';
for (let i = 0; i < 6; i++) {
  try {
    const good = await ask('/key', 'https://totalchi.github.io'), bad = await ask('/key', 'https://example.com'), book = await ask('/see', 'https://totalchi.github.io');
    if (good.status === 200 && /"key":"B[\w-]{86}"/.test(good.text) && bad.status === 403) { say('notice', `The server answers, and only the game. The page for the makers ${book.status === 401 ? 'has its password' : `is still locked (${book.status}): set OWNER_KEY`}.`); process.exit(0); }
    last = `the game got ${good.status} ${good.text}, a stranger got ${bad.status}`;
  } catch (e) { last = String(e.cause ?? e); }
  await new Promise((r) => setTimeout(r, 5000));
}
say('warning', `The server at ${at} does not answer as it should, so the game goes without it: ${last}`);
process.exit(1);
