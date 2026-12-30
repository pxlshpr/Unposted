// Draws the pictures of the page that explains it, into this folder: yours.webp (what stands in the phone where a visitor's own will be), phone.webp
// (the first view, for before the script is there) and card.jpg (what a chat shows of the address); and docs/look.jpg for the README.
// `node demo/draw.mjs [yours phone card look]`. It needs playwright-core with its WebKit, and cwebp.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pictures } from '../lib/picture.mjs';
import { serve } from '../lib/serve.mjs';
import { crew } from '../web/art.js';

const here = fileURLToPath(new URL('.', import.meta.url)), work = mkdtempSync(join(tmpdir(), 'unposted-draw-'));
const { webkit } = process.env.PLAYWRIGHT ? (await import(process.env.PLAYWRIGHT)).default : createRequire(import.meta.url)('playwright-core');
const font = readFileSync(join(here, '../web/fonts/handjet.woff2')).toString('base64'), b = await webkit.launch();
const webp = (name, png, quality) => { const f = join(work, `${name}.png`); writeFileSync(f, png); execFileSync('cwebp', ['-quiet', '-q', String(quality), '-m', '6', '-alpha_q', '100', f, '-o', join(here, `${name}.webp`)]); };

const only = process.argv.slice(2), wants = (name) => !only.length || only.includes(name), bakery = join(here, '../examples/bakery');

if (wants('yours')) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  await p.setContent(`<style>@font-face{font-family:H;src:url(data:font/woff2;base64,${font});font-weight:100 900}*{margin:0}body{height:1350px;background:#1F1235;color:#F3EEFF;display:grid;place-content:center;justify-items:center;gap:70px;font:620 250px/1 H;font-variation-settings:'ELSH' 2}i{width:430px;height:430px;background:conic-gradient(from 90deg at 0 0,#38BDF8 0 0);clip-path:polygon(40% 0,60% 0,60% 40%,100% 40%,100% 60%,60% 60%,60% 100%,40% 100%,40% 60%,0 60%,0 40%,40% 40%)}</style><i></i>Yours`);
  await p.evaluate(() => document.fonts.ready);
  webp('yours', await p.screenshot(), 90);
}

if (wants('phone')) {
  const s = await serve({ where: [bakery], host: '127.0.0.1', port: 0 }), t = await b.newPage({ viewport: { width: 1300, height: 1100 } });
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
  s.close();
}

/* ---- Devices, standing on a sheet of the site's own colours. all: [view, the middle of it, its top, how much of its size] ---- */
async function sheet(file, w, h, ground, all, more = '') {
  const file64 = (f) => readFileSync(join(here, f)).toString('base64'), shots = await pictures({ where: [bakery], wants: all.map(([view]) => ({ view, at: 3 })) }), q = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await q.setContent(`<style>@font-face{font-family:H;src:url(data:font/woff2;base64,${font});font-weight:100 900}@font-face{font-family:S;src:url(data:font/woff2;base64,${file64('../web/fonts/space-grotesk.woff2')});font-weight:300 700}
*{margin:0;box-sizing:border-box}body{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${ground};color:#1F1235;font:500 24px/1.35 S}img,svg,h1,p,b{position:absolute}h1,b{font:620 100px/.88 H;font-variation-settings:'ELSH' 2;letter-spacing:-.005em}svg{display:block}</style>${more}`);
  await q.evaluate((all) => Promise.all(all.map(async ([src, x, y, k]) => { const i = new Image(); i.src = src; await i.decode(); const w = (i.naturalWidth / 3) * k; i.style.cssText = `width:${w}px;left:${x - w / 2}px;top:${y - 40 * k}px`; document.body.append(i); })), all.map(([, x, y, k], i) => [`data:image/png;base64,${shots[i].toString('base64')}`, x, y, k]));
  await q.evaluate(() => document.fonts.ready);
  await q.waitForTimeout(200);
  await q.screenshot({ path: join(here, file), type: 'jpeg', quality: 90 });
}
if (wants('card')) await sheet('card.jpg', 1200, 630, '#38BDF8', [['a=tide&on=iphone', 905, 46, 0.86]], `<div style="position:absolute;left:64px;top:60px;width:84px;height:84px">${crew('#FFFFFF').replace('<svg', '<svg width="84" height="84"')}</div><b style="left:168px;top:62px;font-size:84px">Unposted</b><h1 style="left:62px;top:236px;font-size:132px">See it before<br>you post it.</h1><p style="left:66px;top:508px;font-size:30px">In Instagram’s screens, on any device.</p>`);
if (wants('look')) await sheet('../docs/look.jpg', 1600, 720, '#38BDF8', [['a=tide&on=iphone', 188, 62, 0.66], ['a=seven&s=story&on=android', 497, 50, 0.66], ['a=tide&s=post&on=iphone-small&marks=1', 803, 72, 0.66], ['a=three&s=grid&on=iphone', 1109, 62, 0.66], ['a=waves&s=reel&on=duo', 1421, 149, 0.6]]);

await b.close();
rmSync(work, { recursive: true, force: true });
process.exit(0);
