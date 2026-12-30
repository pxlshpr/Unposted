// Draws strip.svg, what a website shows of Unposted beside a link to it: five devices with the same post in them, and the ship that goes along under
// them and shoots the next one into each. One file that moves by itself, also as a plain <img>, and stands still for who wants less movement.
//
//   node demo/strip.mjs        (needs cwebp)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'unposted-strip-'));
const W = 440, H = 104, GROUND = 78, BODY = '#1F1235', RIM = '#6B5B95', INK = '#1F1235', LINE = '#DCD7E8', PAGE = '#ffffff';
const picture = (name) => { const f = join(tmp, name); execFileSync('cwebp', ['-quiet', '-q', '84', '-m', '6', '-resize', '150', '0', join(here, `../examples/bakery/${name}.png`), '-o', f]); return `data:image/webp;base64,${readFileSync(f).toString('base64')}`; };
const ship = /<svg[^>]*>([^]*)<\/svg>/.exec(readFileSync(join(here, '../web/ship.svg'), 'utf8'))[1];
const n = (x) => String(Math.round(x * 100) / 100), box = (x, y, w, h, fill, r = 0) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${n(r)}"` : ''} fill="${fill}"/>`;

/* ---- The devices: how wide and high, and what is on their screens around the post, which is `w` wide at x, y ---- */
const head = (x, y) => `<circle cx="${x + 2}" cy="${y + 2}" r="2" fill="#F472B6"/>${box(x + 6, y + 1, 11, 2, INK, 1)}`, under = (x, y, w) => `${[0, 5, 10].map((i) => `<circle cx="${x + 1.5 + i}" cy="${y + 1.5}" r="1.5" fill="${INK}"/>`).join('')}${box(x, y + 5.5, w * 0.8, 1.6, LINE, 0.8)}${box(x, y + 8.6, w * 0.55, 1.6, LINE, 0.8)}`;
const lines = (x, y, w, all) => all.map((k, i) => box(x, y + i * 4.2, w * k, 1.8, LINE, 0.9)).join('');
const DEVICES = [
  { w: 32, h: 70, r: 6, post: { x: 0, y: 13, w: 32 }, page: (p) => `${head(2, 7)}${under(2, p.y + 42.5, 28)}`, over: box(11.5, 2, 9, 2.6, BODY, 1.3) },
  { w: 39, h: 57, r: 4, post: { x: 0, y: 7, w: 39 }, page: () => head(2, 1.6), over: '' },
  { w: 78, h: 55, r: 4, post: { x: 0, y: 7, w: 38.5 }, page: () => `${head(2, 1.6)}${lines(44, 7, 30, [0.9, 0.7, 1, 0.5])}${lines(44, 28, 30, [0.6, 0.9, 0.4])}`, over: `<path d="M39 0V55" stroke="${INK}" stroke-opacity=".28" stroke-width="1"/>` },
  { w: 50, h: 70, r: 3.5, post: { x: 5, y: 11, w: 40 }, page: (p) => `${head(5, 5)}${under(5, p.y + 52, 38)}`, over: '' },
  { w: 100, h: 62, r: 2, post: { x: 32, y: 15, w: 33 }, bar: 6, desk: true, page: () => `${box(0, 0, 100, 6, '#EDE9F5')}${[3, 7, 11].map((x) => `<circle cx="${x}" cy="3" r="1.3" fill="#B9B0CF"/>`).join('')}${head(32, 9.5)}${[11, 18, 25, 32, 39].map((y) => box(6, y, 3, 3, INK, 0.8) + box(12, y + 0.6, 9, 1.8, LINE, 0.9)).join('')}${lines(74, 12, 20, [0.8, 1, 0.6, 0.9])}`, over: '' },
];
const EDGE = 2.4, all = DEVICES.reduce((s, d) => s + d.w + EDGE * 2, 0), gap = (W - all - 8) / (DEVICES.length - 1);

/* ---- The time: there and back again, a stop under each ---- */
const STOP = 0.42, GO = 0.4, REST = 1.7, END = DEVICES.length * (STOP + GO) + REST, T = END * 2, HIT = 0.2, at = (t) => `${n((t / T) * 100)}%`;
let x = 4;
const places = DEVICES.map((d, i) => { const left = x + EDGE, mid = left + d.w / 2; x += d.w + EDGE * 2 + gap; return { left, mid, there: REST / 2 + i * (STOP + GO) + HIT, back: END + REST / 2 + (DEVICES.length - 1 - i) * (STOP + GO) + HIT }; });
const legs = [...places.map((p) => [p.there - HIT, p.mid]), ...[...places].reverse().map((p) => [p.back - HIT, p.mid])];
const flies = legs.map(([t, m]) => `${at(t)},${at(t + STOP)}{transform:translateX(${n(m - 7.5)}px)}`).join('');
const shots = legs.map(([t]) => `${at(t + 0.06)}{opacity:0;transform:none}${at(t + 0.07)}{opacity:1;transform:none}${at(t + HIT)}{opacity:1;transform:translateY(-11px)}${at(t + HIT + 0.01)}{opacity:0;transform:none}`).join('');

/* ---- The next post comes in pixels: 8 by 10 of them, in five handfuls. Each lies a little over the next, or the seams would show ---- */
let seed = 7;
const die = () => (seed = (seed * 16807) % 2147483647) / 2147483647, cells = Array.from({ length: 80 }, (_, i) => [i % 8, Math.floor(i / 8), die()]).sort((a, b) => a[2] - b[2]), HANDS = 5;
const hands = Array.from({ length: HANDS }, (_, h) => cells.filter((_, i) => i % HANDS === h).map(([cx, cy]) => `M${cx * 5} ${cy * 5}h5.4v5.4h-5.4z`).join(''));

const drawn = DEVICES.map((d, i) => {
  const { left } = places[i], y = GROUND - (d.desk ? 7 : 0) - EDGE - d.h, k = d.post.w / 40;
  return `<g transform="translate(${n(left)} ${n(y)})"><g class="hit h${i}">${d.desk ? `${box(d.w / 2 - 7, d.h, 14, 8, RIM)}${box(d.w / 2 - 15, d.h + 7.4, 30, 2, BODY, 1)}` : ''}<rect x="${-EDGE}" y="${-EDGE}" width="${n(d.w + EDGE * 2)}" height="${n(d.h + EDGE * 2)}" rx="${n(d.r + EDGE)}" fill="${BODY}" stroke="${RIM}" stroke-width=".8"/><g clip-path="url(#s${i})">${box(0, 0, d.w, d.h, PAGE)}${d.page(d.post)}<g transform="translate(${n(d.post.x)} ${n(d.post.y)}) scale(${n(k * 100) / 100})"><use href="#A"/>${hands.map((_, h) => `<g class="b b${i}" style="animation-delay:${n(h * 0.045)}s" clip-path="url(#p${h})"><use href="#B"/></g>`).join('')}</g>${d.over}</g></g></g>`;
}).join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><style>
.b,.ship,.shot,.hit{animation:${n(T)}s linear infinite}.b{opacity:0;animation-timing-function:step-end}.ship{animation-name:fly;animation-timing-function:cubic-bezier(.4,0,.2,1);transform:translateX(${n(places[0].mid - 7.5)}px)}.shot{opacity:0;animation-name:shot}
@keyframes fly{0%{transform:translateX(${n(places[0].mid - 7.5)}px)}${flies}to{transform:translateX(${n(places[0].mid - 7.5)}px)}}
@keyframes shot{0%{opacity:0}${shots}to{opacity:0}}
${places.map((p, i) => `.b${i}{animation-name:b${i}}@keyframes b${i}{0%{opacity:0}${at(p.there)}{opacity:1}${at(p.back)},to{opacity:0}}.h${i}{animation-name:h${i}}@keyframes h${i}{${[p.there, p.back].map((t) => `${at(t - 0.01)}{transform:none}${at(t + 0.07)}{transform:translateY(-2.5px)}${at(t + 0.3)}{transform:none}`).join('')}}`).join('\n')}
@media (prefers-reduced-motion:reduce){.b,.ship,.shot,.hit{animation:none}}
</style><defs><image id="A" width="40" height="50" preserveAspectRatio="none" href="${picture('tide-post')}"/><image id="B" width="40" height="50" preserveAspectRatio="none" href="${picture('seven-post')}"/>${hands.map((d, h) => `<clipPath id="p${h}"><path d="${d}"/></clipPath>`).join('')}${DEVICES.map((d, i) => `<clipPath id="s${i}"><rect width="${d.w}" height="${d.h}" rx="${d.r}"/></clipPath>`).join('')}</defs>
${drawn}
<g class="ship"><g class="shot">${box(6, 82, 3, 6, '#F472B6')}</g><g transform="translate(0 86)" shape-rendering="crispEdges">${ship}</g></g></svg>
`;
writeFileSync(join(here, 'strip.svg'), svg);
rmSync(tmp, { recursive: true });
console.log(`strip.svg: ${Math.round(svg.length / 1024)} KB, ${n(T)} seconds and round again`);
