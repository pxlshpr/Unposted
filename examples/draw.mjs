// Draws the example posts: a bakery that isn't there. `node examples/draw.mjs` draws all of it, `node examples/draw.mjs waves` what begins like that
// (needs playwright-core with its WebKit, and ffmpeg for the film).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), { webkit } = createRequire(join(process.env.PLAYWRIGHT ?? here, 'x.js'))('playwright-core');
const face = readFileSync(join(here, 'fonts/bricolage.woff2')).toString('base64');
const SEA = '#0c3b46', CRUST = '#f2a93b', CREAM = '#fbf1dc', TOMATO = '#ec4a2c', NIGHT = '#141414';

/** A round loaf seen from the side, `w` wide, its foot at 0,0, with its cuts; `lift` opens them. */
const loaf = (w, fill, cut, lift = 1) => `<g transform="scale(${w / 400})"><path d="M-200 0C-214-96-132-206 0-206S214-96 200 0c-2 14-14 20-30 20h-340c-16 0-28-6-30-20z" fill="${fill}"/>
${[-92, 0, 92].map((x, i) => `<path d="M${x - 34} ${-66 - (i === 1 ? 32 : 0)}c18-38 40-58 66-70" fill="none" stroke="${cut}" stroke-width="${13 * lift}" stroke-linecap="round"/>`).join('')}</g>`;
const wave = (y, a, l, c, shift = 0) => `<path d="M0 ${y}${Array.from({ length: Math.ceil(1200 / l) + 2 }, (_, i) => `Q${(i * l - shift + l / 2).toFixed(1)} ${y + (i % 2 ? a : -a)} ${((i + 1) * l - shift).toFixed(1)} ${y}`).join('')}V2000H0z" fill="${c}"/>`;
const page = (h, bg, body, css = '') => `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:B;font-weight:400 800;src:url(data:font/woff2;base64,${face})}*{margin:0;box-sizing:border-box}body{position:relative;width:1080px;height:${h}px;overflow:hidden;background:${bg};font-family:B;font-weight:600;letter-spacing:-.02em}svg{position:absolute;inset:0}h1{position:absolute;font-weight:800;letter-spacing:-.05em;line-height:.88}p{position:absolute;line-height:1.15}.pill{position:absolute;background:#fff;color:#111;border-radius:60px;font-weight:800;display:grid;place-items:center}${css}</style>${body}`;

// left: where its words begin. In the film further in, for a tall phone cuts the sides of a reel
const tide = (h, hy, t = 0, left = 62) => page(h, SEA, `<svg viewBox="0 0 1080 ${h}">${`<g transform="translate(540 ${hy + 8})">${loaf(860, CRUST, SEA)}</g>`}${wave(hy, 15, 108, '#0f4d5a', (t * 108) % 216)}${wave(hy + 92, 17, 135, '#0b3f4b', 216 - ((t * 135) % 270))}${wave(hy + 200, 19, 180, '#08323c', (t * 180) % 360)}</svg>
<h1 style="left:${left}px;top:${h > 1400 ? 250 : 64}px;font-size:${h > 1400 ? 176 : 158}px;color:${CREAM}">Bread at<br>low tide.</h1><p style="left:${left + 4}px;top:${hy + 290}px;font-size:52px;color:${CREAM}"><b style="font-weight:800">Sundays from 7</b><br>Quay Street, till it’s gone</p>`);
const seven = (h) => page(h, CREAM, `<svg viewBox="0 0 1080 ${h}"><g transform="translate(${h > 1400 ? '760 1330' : '800 1010'}) rotate(-7)">${loaf(520, NIGHT, CREAM)}</g></svg>
<h1 style="left:${h > 1400 ? 20 : 26}px;top:${h > 1400 ? 210 : -20}px;font-size:${h > 1400 ? 1180 : 1060}px;color:${TOMATO}">7</h1><h1 style="left:${h > 1400 ? 612 : 560}px;top:${h > 1400 ? 330 : 96}px;font-size:${h > 1400 ? 112 : 118}px;color:${NIGHT}">sharp.<br>Every<br>Sunday.</h1>
<p style="left:64px;bottom:${h > 1400 ? 400 : 58}px;font-size:48px;color:${NIGHT}">Low Tide Bakery<br>Quay Street</p>${h > 1400 ? '' : `<div class="pill" style="right:44px;bottom:54px;width:420px;height:112px;font-size:46px">Order ahead</div>`}`);
const three = [['Rye.', TOMATO, NIGHT, CREAM], ['Wheat.', CRUST, CREAM, NIGHT], ['Seed.', SEA, CRUST, CREAM]].map(([name, bg, crust, ink], i, all) => page(1350, bg, `<svg viewBox="0 0 1080 1350">
${i ? `<g transform="translate(0 1120)">${loaf(620, all[i - 1][2], all[i - 1][1])}</g>` : ''}<g transform="translate(1080 1120)">${loaf(620, i < 2 ? crust : 'none', i < 2 ? bg : 'none')}</g><g transform="translate(540 760)">${loaf(700, crust, bg)}</g></svg>
<h1 style="left:62px;top:60px;font-size:200px;color:${ink}">${name}</h1><p style="left:66px;bottom:60px;font-size:44px;color:${ink}">${i + 1} of 3</p>`));

const out = join(here, 'bakery'), only = process.argv.slice(2), want = (n) => !only.length || only.some((x) => n.startsWith(x)), b = await webkit.launch();
mkdirSync(out, { recursive: true });
async function shoot(name, html, h, scale = 1) { const p = await (await b.newContext({ viewport: { width: 1080, height: h }, deviceScaleFactor: scale })).newPage(); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: name }); await p.close(); }
await Promise.all([['tide-post', tide(1350, 880), 1350], ['tide-story', tide(1920, 1240), 1920], ['seven-post', seven(1350), 1350], ['seven-story', seven(1920), 1920], ...three.map((s, i) => [`three-loaves-post-${i + 1}`, s, 1350])].filter(([n]) => want(n)).map(([n, html, h]) => shoot(join(out, `${n}.png`), html, h)));
if (want('waves')) {
  const tmp = mkdtempSync(join(tmpdir(), 'tide-')), N = 120, p = await (await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 2 / 3 })).newPage();
  for (let i = 0; i < N; i++) { await p.setContent(tide(1920, 1240 - 26 * Math.sin((i / N) * Math.PI * 2), (i / N) * 2, 138)); await p.screenshot({ path: join(tmp, `${String(i).padStart(3, '0')}.png`) }); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', '2', '-framerate', '30', '-i', join(tmp, '%03d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-g', '30', '-movflags', '+faststart', join(out, 'waves-reel.mp4')]);
  rmSync(tmp, { recursive: true });
}
await b.close();
