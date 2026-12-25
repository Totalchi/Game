/**
 * Puts the server online, from the workflow. Without the secrets it does nothing, and the game is published without a server.
 * It hands the address to the build only after the server has really answered.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const say = (kind, text) => console.log(process.env.GITHUB_ACTIONS ? `::${kind}::${text}` : `${kind}: ${text}`);
const token = process.env.CLOUDFLARE_API_TOKEN?.trim(), account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim(), owner = process.env.OWNER_KEY?.trim();
if (!token) { say('notice', 'No CLOUDFLARE_API_TOKEN, so there is no server. The game works without it. See server/README.md.'); process.exit(0); }
if (!owner || owner.length < 12) say('warning', 'OWNER_KEY is missing or shorter than 12 characters, so the page for the makers stays locked.');

const dir = mkdtempSync(join(tmpdir(), 'ward-')), out = join(dir, 'out.ndjson'), file = join(dir, 'secrets.json');
const wrong = (text) => { say('error', text); process.exitCode = 1; };
async function online() {
  const env = { ...process.env, CLOUDFLARE_API_TOKEN: token, WRANGLER_OUTPUT_FILE_PATH: out, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', CI: '1' };
  delete env.OWNER_KEY; delete env.CLOUDFLARE_ACCOUNT_ID;
  if (account) env.CLOUDFLARE_ACCOUNT_ID = account;
  writeFileSync(file, JSON.stringify({ OWNER_KEY: owner ?? '' }), { mode: 0o600 });
  const run = spawnSync('npx', ['wrangler', 'deploy', '--secrets-file', file], { env, stdio: 'inherit', timeout: 5 * 60e3 });
  if (run.status !== 0) { return wrong('Cloudflare did not take the server. The lines above say why. Most often: the token has no right to edit Workers, or the account has no workers.dev name yet. See server/README.md.'); }
  const lines = existsSync(out) ? readFileSync(out, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x)) : [];
  const url = lines.filter((x) => x.type === 'deploy').flatMap((x) => x.targets ?? []).map((x) => /^(?:https:\/\/)?([a-z0-9-]+\.[a-z0-9-]+\.workers\.dev)\/?$/.exec(String(x))?.[1]).find(Boolean);
  if (!url) { return wrong('The server is online, but it did not say at which address.'); }
  // A new address needs a moment before the whole world knows it.
  const site = JSON.parse(readFileSync(new URL('./wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '')).vars.ORIGINS.split(' ')[0];
  let good = false;
  for (let i = 0; i < (Number(process.env.TRIES) || 18) && !good; i++) {
    try { const r = await fetch(`https://${url}/key`, { method: 'POST', body: '{}', headers: { origin: site }, signal: AbortSignal.timeout(8000) }); good = r.ok && typeof (await r.json()).key === 'string'; } catch { /* not yet */ }
    if (!good) await new Promise((r) => setTimeout(r, 5000));
  }
  if (!good) { return wrong(`The server does not answer at https://${url} yet. Run this workflow again in a few minutes.`); }
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `url=https://${url}\n`);
  say('notice', `The server is online at https://${url}`);
}
// The password never stays behind on the machine, also not when something goes wrong.
try { await online(); } finally { rmSync(dir, { recursive: true, force: true }); }
