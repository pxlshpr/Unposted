import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { parseArgs } from 'node:util';
import { serve } from './serve.mjs';

const HELP = `unposted: see a post before it is posted

  unposted [folder | files…]      opens a page with your posts in Instagram's own screens

  --port 8540      the port (another one when it is taken)
  --share          also for your phone and others on the same network
  --host ADDRESS   listen on this address only
  --base /path     under this path, behind a server of your own
  --picks FILE     keep what is picked on the page in this file, in the folder (picks.json)
  --no-open        don't open the browser

A folder is read by the shape of what is in it: 4:5, 3:4 or square is a post, 9:16 a story, a film a reel. One folder per
design, or names that say it: loop-post.png, loop-story.png, bib-post.png. unposted.json adds names, notes and your account.`;

export async function main(args) {
  const { values: v, positionals: where } = parseArgs({ args, allowPositionals: true, options: { port: { type: 'string' }, host: { type: 'string' }, base: { type: 'string' }, picks: { type: 'string' }, share: { type: 'boolean' }, 'no-open': { type: 'boolean' }, open: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
  if (v.help) return console.log(HELP);
  if (v.picks && /[\\/]|^\./.test(v.picks)) throw new Error('--picks takes a file name in the folder, like picks.json');
  const host = v.host ?? (v.share ? '0.0.0.0' : '127.0.0.1'), o = { where: where.length ? where : ['.'], host, base: v.base, picks: v.picks };
  let s;
  for (let port = Number(v.port ?? 8540), n = 0; !s; port++, n++)
    try { s = await serve({ ...o, port }); } catch (e) { if (e.code !== 'EADDRINUSE' || v.port || n > 20) throw e; }
  const l = s.list(), n = l.designs.length, at = (h) => `http://${h}:${s.port}${s.base}/`;
  console.log(`${n} ${n === 1 ? 'design' : 'designs'} in ${l.root}`);
  for (const d of l.designs) console.log(`  ${d.name}: ${['post', 'story', 'reel'].filter((k) => d[k] && !(k === 'story' && d.story === d.reel)).map((k) => (d[k].files.length > 1 ? `${k} of ${d[k].files.length}` : k)).join(', ')}`);
  const home = at(host === '0.0.0.0' ? 'localhost' : host);
  console.log(`\n${home}`);
  if (host === '0.0.0.0') for (const i of Object.values(networkInterfaces()).flat()) if (i.family === 'IPv4' && !i.internal) console.log(`${at(i.address)}   on your phone`);
  if (!v['no-open'] && process.stdout.isTTY) spawn(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [home], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}
