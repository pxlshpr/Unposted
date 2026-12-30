// Pictures from the command line. The page itself makes them: it is opened out of sight in a browser that is there already, shows one view after the
// other, and hands each over to the little server that it came from. Nothing has to be installed for it.

import { spawn } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ours, serve } from './serve.mjs';
import { signed } from './size.mjs';

const WIDTH = 1400, HEIGHT = 1000;
const runs = (f) => { try { accessSync(f, constants.X_OK); return f; } catch { return null; } };
const onPath = (name) => (process.env.PATH ?? '').split(delimiter).map((d) => runs(join(d, name))).find(Boolean);

/** The browsers that are here, the likeliest first: [what it is called, what to run, what to tell it]. `dir` is an empty folder for what it wants to remember. */
function browsers(url, dir) {
  const said = process.env.UNPOSTED_BROWSER, all = [], add = (f) => { if (f && !all.some((b) => b[1] === f)) all.push(/firefox/i.test(f) ? fox(f) : chrome(f)); };
  const chrome = (f) => ['Chrome', f, ['--headless=new', `--user-data-dir=${dir}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--force-device-scale-factor=2', `--window-size=${WIDTH},${HEIGHT}`, ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), url]];
  const fox = (f) => ['Firefox', f, ['--headless', '--no-remote', '--profile', dir, '--width', String(WIDTH), '--height', String(HEIGHT), url]];
  if (said) { add(said); return all; }
  if (process.platform === 'darwin') {
    all.push(['WebKit', '/usr/bin/osascript', ['-l', 'JavaScript', fileURLToPath(new URL('./webkit.js', import.meta.url)), url, String(WIDTH), String(HEIGHT), '600']]);
    for (const [app, name = app] of [['Google Chrome'], ['Chromium'], ['Microsoft Edge'], ['Brave Browser'], ['Firefox', 'firefox']]) add(runs(`/Applications/${app}.app/Contents/MacOS/${name}`));
  } else if (process.platform === 'win32') {
    for (const top of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean)) for (const f of ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe', 'Mozilla Firefox\\firefox.exe']) add(runs(join(top, f)));
  } else for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser', 'chrome', 'firefox']) add(onPath(name));
  return all;
}

/**
 * wants: [{ view: as in the page's address, ground, at: a film's second, type }], or { card: [views], ground, type } → the pictures, as Buffers, in
 * the same order. { check: true } among them → what gets covered: { design: [{ at, screen, on: where that is, why: 'lost' (white on something bright) or 'under' (it lies on something), name: of what covers it, says: all of it in words }] }.
 */
export async function pictures({ where, wants }) {
  const made = [];
  let here = false, last = Date.now(), end;
  const all = new Promise((yes, no) => { end = { yes, no }; });
  all.catch(() => {});
  const s = await serve({
    where, still: true,
    also: async (q, r, p) => {
      if (p === '/wants') { here = true; last = Date.now(); r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(wants)); return true; }
      if (p !== '/made' || q.method !== 'POST') return false;
      if (!ours(q)) { r.writeHead(403).end(); return true; }
      const got = [], { searchParams: said } = new URL(q.url, 'http://x');
      for await (const c of q) got.push(c);
      r.writeHead(204).end();
      last = Date.now();
      if (said.get('trouble')) end.no(new Error(`The picture of ${wants[said.get('n')]?.view || 'the first post'} can't be made: ${said.get('trouble')}`));
      else made[said.get('n')] = wants[said.get('n')].check ? JSON.parse(Buffer.concat(got)) : signed(Buffer.concat(got));
      if (Object.keys(made).length === wants.length) end.yes(made);                      // they come one after the other, so the last one is the end
      return true;
    },
  });
  const dir = await mkdtemp(join(tmpdir(), 'unposted-')), found = browsers(`http://127.0.0.1:${s.port}/?picture`, dir), tried = [];
  try {
    for (const [name, run, args] of found) {
      last = Date.now();
      const b = spawn(run, args, { stdio: 'ignore' });
      let gone = false, look;
      const over = new Promise((yes) => { for (const e of ['error', 'exit']) b.on(e, () => { gone = true; yes(); }); });
      // One that doesn't so much as open the page is given up, and the next one is tried
      const stuck = new Promise((yes) => { look = setInterval(() => { if (gone && here && made.length < wants.length) end.no(new Error(`${name} went away before it was done`)); if (!here && (gone || Date.now() - last > 45000)) yes(null); else if (here && Date.now() - last > 60000) end.no(new Error(`${name} doesn't get on with it`)); }, 200); });
      try { const done = await Promise.race([all, stuck]); if (done) return done; } finally { clearInterval(look); b.kill(); await Promise.race([over, new Promise((yes) => setTimeout(yes, 3000))]); }                         // some write a last thing into their folder as they go
      tried.push(name);
    }
    throw new Error(`${tried.length ? `${tried.join(' and ')} ${tried.length > 1 ? 'don’t' : 'doesn’t'} open the page here` : 'There is no browser here to make a picture with'}. Chrome, Edge or Firefox will do; UNPOSTED_BROWSER=/path/to/it says where one is.`);
  } finally {
    s.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
  }
}
