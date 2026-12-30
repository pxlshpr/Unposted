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

/* ---- Two strips: ten pictures of one post, 1080 by 1440 each, drawn as one that is 10800 wide. Things run over every cut ---- */
const N = 10, W = 1080 * N, H = 1440;
const long = (bg, svg, html) => page(H, bg, `<div style="position:absolute;left:0;top:0;width:${W}px;height:${H}px"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${svg}</svg>${html}</div>`, `body{width:${W}px}h1,p{white-space:nowrap}`);
const says = (i, x, y, size, c, words, tag = 'h1') => `<${tag} style="left:${i * 1080 + x}px;top:${y}px;font-size:${size}px;color:${c}">${words}</${tag}>`;
const at = (x, y, what, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})">${what}</g>`;
const gull = (w, c) => `<path d="M${-w} ${-w * 0.3}Q${-w * 0.45} ${-w * 0.62} 0 0Q${w * 0.45} ${-w * 0.62} ${w} ${-w * 0.3}" fill="none" stroke="${c}" stroke-width="${w * 0.16}" stroke-linecap="round" stroke-linejoin="round"/>`;
const swell = (y, a, l, c, x0) => `<path d="M${x0 - 900} 1500C${x0 - 420} 1480 ${x0 - 330} ${y} ${x0} ${y}${Array.from({ length: Math.ceil((W - x0) / l) + 1 }, (_, i) => `q${l / 2} ${i % 2 ? a : -a} ${l} 0`).join('')}V1500z" fill="${c}"/>`;
// Saturday night to Sunday morning
const night = long(NIGHT, `<rect x="5900" width="4900" height="${H}" fill="${CREAM}"/>
${[[250, 170, 9], [610, 96, 6], [1620, 240, 8], [1930, 560, 10], [2380, 130, 7], [2990, 210, 9], [3390, 190, 7], [3620, 420, 10], [150, 560, 7], [2150, 830, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CREAM}"/>`).join('')}
<circle cx="1080" cy="400" r="292" fill="${CREAM}"/><circle cx="1176" cy="330" r="236" fill="${NIGHT}"/>
<path d="M2090 1500C2110 1010 2560 690 3240 690S4370 1010 4390 1500z" fill="${CREAM}"/>
<circle cx="5960" cy="700" r="2080" fill="${TOMATO}"/><circle cx="5960" cy="700" r="1560" fill="${CRUST}" opacity=".3"/>
<rect x="5880" y="1096" width="2520" height="44" rx="22" fill="${NIGHT}"/><rect x="4830" y="1066" width="1240" height="104" rx="52" fill="${NIGHT}"/>
${at(5400, 1072, loaf(900, CRUST, TOMATO))}${at(6480, 846, loaf(640, NIGHT, TOMATO), -9)}${at(7560, 800, loaf(700, CREAM, TOMATO), 8)}
${at(9720, 1010, loaf(1240, CRUST, CREAM))}${swell(1010, 24, 180, SEA, 8640)}${swell(1130, 26, 216, '#0b3f4b', 8900)}${swell(1270, 28, 270, '#08323c', 9200)}
${at(8640, 520, gull(210, NIGHT), -6)}${at(8960, 400, gull(96, NIGHT), 8)}`,
`${says(0, 66, 800, 172, CREAM, 'Sunday’s<br>bread begins<br>on Saturday.')}${says(1, 74, 800, 172, CREAM, 'Flour.<br>Water.<br>Salt.')}${says(2, 74, 240, 150, CREAM, 'Then nine<br>hours of')}${says(2, 340, 940, 420, NIGHT, 'nothing.')}
${says(4, 74, 90, 172, CREAM, 'At four,<br>the oven.')}${says(5, 74, 90, 172, CREAM, 'Fire.')}${says(6, 74, 90, 172, CREAM, 'Crust.')}${says(7, 74, 90, 172, NIGHT, 'Steam.')}${says(8, 74, 90, 172, NIGHT, 'Low tide.')}${says(9, 74, 90, 172, NIGHT, 'Seven<br>sharp.')}
${says(9, 78, 1250, 56, CREAM, '<b style="font-weight:800">Quay Street</b>, till it’s gone', 'p')}`);
// One loaf, as long as the line on Sunday
const line = ['The line<br>on Sunday', 'starts at<br>the door,', 'goes past<br>the fishmonger,', 'past<br>the chandler,', 'round<br>the corner,', 'up<br>the hill,', 'down<br>the steps,', 'and ends at<br>the water.', 'It moves<br>quickly.', 'Seven<br>sharp.'];
const queue = long(CRUST, `<path d="M420 1290C300 1000 520 760 900 742C2400 660 3100 800 4700 770S8000 690 9700 730C10260 744 10560 960 10440 1290z" fill="${NIGHT}"/><rect y="1230" width="${W}" height="210" fill="${TOMATO}"/>
${Array.from({ length: 22 }, (_, i) => `<path d="M${700 + i * 432} 1040c60-150 150-214 270-232" fill="none" stroke="${CRUST}" stroke-width="42" stroke-linecap="round"/>`).join('')}`,
line.map((l, i) => says(i, 70, 110, i === 2 ? 142 : 160, NIGHT, l)).join('') + says(9, 74, 1296, 56, CREAM, '<b style="font-weight:800">Quay Street</b>, Sundays', 'p'));

const out = join(here, 'bakery'), only = process.argv.slice(2), want = (n) => !only.length || only.some((x) => n.startsWith(x)), b = await webkit.launch();
mkdirSync(out, { recursive: true });
async function shoot(name, html, h, w = 1080) { const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); await p.setContent(html); await p.evaluate(() => document.fonts.ready); for (const [i, path] of [name].flat().entries()) await p.screenshot({ path, clip: { x: i * 1080, y: 0, width: Array.isArray(name) ? 1080 : w, height: h } }); await p.close(); }
await Promise.all([['tide-post', tide(1350, 880), 1350], ['tide-story', tide(1920, 1240), 1920], ['seven-post', seven(1350), 1350], ['seven-story', seven(1920), 1920], ...three.map((s, i) => [`three-loaves-post-${i + 1}`, s, 1350])].filter(([n]) => want(n)).map(([n, html, h]) => shoot(join(out, `${n}.png`), html, h)));
if (want('night')) await shoot(Array.from({ length: N }, (_, i) => join(out, `night-post-${String(i + 1).padStart(2, '0')}.png`)), night, H, W);       // ten files, one for each picture
if (want('queue')) await shoot(join(out, 'queue-post.png'), queue, H, W);                                                                            // one long file, that the tool cuts
if (want('waves')) {
  const tmp = mkdtempSync(join(tmpdir(), 'tide-')), F = 120, p = await (await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 2 / 3 })).newPage();
  for (let i = 0; i < F; i++) { await p.setContent(tide(1920, 1240 - 26 * Math.sin((i / F) * Math.PI * 2), (i / F) * 2, 138)); await p.screenshot({ path: join(tmp, `${String(i).padStart(3, '0')}.png`) }); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', '2', '-framerate', '30', '-i', join(tmp, '%03d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-g', '30', '-movflags', '+faststart', join(out, 'waves-reel.mp4')]);
  rmSync(tmp, { recursive: true });
}
await b.close();
