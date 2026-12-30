// Draws the pictures of the page that explains it, into this folder: yours.webp (what stands in the phone where a visitor's own will be) and
// phone.webp (the first view, for before the script is there). `node demo/draw.mjs`. It needs playwright-core with its WebKit, and cwebp.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '../lib/serve.mjs';

const here = fileURLToPath(new URL('.', import.meta.url)), work = mkdtempSync(join(tmpdir(), 'unposted-draw-'));
const { webkit } = process.env.PLAYWRIGHT ? (await import(process.env.PLAYWRIGHT)).default : createRequire(import.meta.url)('playwright-core');
const font = readFileSync(join(here, '../web/fonts/handjet.woff2')).toString('base64'), b = await webkit.launch();
const webp = (name, png, quality) => { const f = join(work, `${name}.png`); writeFileSync(f, png); execFileSync('cwebp', ['-quiet', '-q', String(quality), '-m', '6', '-alpha_q', '100', f, '-o', join(here, `${name}.webp`)]); };

const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
await p.setContent(`<style>@font-face{font-family:H;src:url(data:font/woff2;base64,${font});font-weight:100 900}*{margin:0}body{height:1350px;background:#1F1235;color:#F3EEFF;display:grid;place-content:center;justify-items:center;gap:70px;font:620 250px/1 H;font-variation-settings:'ELSH' 2}i{width:430px;height:430px;background:conic-gradient(from 90deg at 0 0,#38BDF8 0 0);clip-path:polygon(40% 0,60% 0,60% 40%,100% 40%,100% 60%,60% 60%,60% 100%,40% 100%,40% 60%,0 60%,0 40%,40% 40%)}</style><i></i>Yours`);
await p.evaluate(() => document.fonts.ready);
webp('yours', await p.screenshot(), 90);

const s = await serve({ where: [join(here, '../examples/bakery')], host: '127.0.0.1', port: 0 }), t = await b.newPage({ viewport: { width: 1300, height: 1100 } });
await t.goto(`http://127.0.0.1:${s.port}/#a=tide`);
await t.waitForFunction(() => window.unposted?.list?.designs?.length);
await t.waitForTimeout(2500);
webp('phone', Buffer.from(await t.evaluate(async () => {
  const { snap } = await import('./snap.js'), v = unposted.views[0], a = v.body.at, c = await snap([v], { dots: 2, pad: 40, ground: '' });
  const w = a.w + a.left + a.right, h = a.h + a.top + a.foot, k = c.width / c.at.w, o = document.createElement('canvas');         // only the device: what lies around it is shadow
  [o.width, o.height] = [874, 1808];
  o.getContext('2d').drawImage(c, (a.x - a.left - 2.5 * a.k + document.getElementById('stage').getBoundingClientRect().left - c.at.x) * k, (a.y - a.top + document.getElementById('stage').getBoundingClientRect().top - c.at.y) * k, (w + 5 * a.k) * k, h * k, 0, 0, 874, 1808);
  return [...new Uint8Array(await (await new Promise((yes) => o.toBlob(yes))).arrayBuffer())];
})), 88);
await b.close();
s.close?.();
rmSync(work, { recursive: true, force: true });
process.exit(0);
