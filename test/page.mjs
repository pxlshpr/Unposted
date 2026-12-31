// The page itself, in the engines of Safari, Chrome and Firefox, on a phone and on a computer: every kind of address, everything that can be
// touched, many things at once, and what a visitor puts in on a website.
//
//   node test/page.mjs                  all of it, about a minute an engine
//   node test/page.mjs webkit cold a_visitor   one engine, and only the checks whose names begin like this
//   node test/page.mjs firefox 2/3             the second third of them: so several can run side by side
//   SLOW=6 node test/page.mjs chromium         as on a computer six times as slow (Chrome only)
//
// It needs playwright-core and its browsers (npx playwright-core install webkit chromium firefox). PLAYWRIGHT says where it is when it isn't here.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, createReadStream, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '../lib/serve.mjs';
import { write } from '../lib/write.mjs';

const pw = await import(process.env.PLAYWRIGHT ?? 'playwright-core').then((m) => m.default ?? m), here = fileURLToPath(new URL('..', import.meta.url)), BAKERY = join(here, 'examples/bakery');
const words = process.argv.slice(2), ENGINES = ['webkit', 'chromium', 'firefox'], engines = ENGINES.filter((e) => !ENGINES.some((x) => words.includes(x)) || words.includes(e)), [part, parts] = (words.find((w) => /^\d+\/\d+$/.test(w)) ?? '1/1').split('/').map(Number), only = words.filter((w) => !ENGINES.includes(w) && !/^\d+\/\d+$/.test(w)).map((w) => w.replaceAll('_', ' '));
const PHONE = { viewport: { width: 402, height: 760 }, deviceScaleFactor: 2, hasTouch: true }, WIDE = { viewport: { width: 1300, height: 800 } }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SLOW = Number(process.env.SLOW) || 1, LIMIT = 8000 * Math.max(SLOW, process.env.CI ? 4 : 1);           // how long anything may take: GitHub's computers are slow ones

/* ---- What it is tried on: the tool with the bakery, and the same put into a website ---- */
const tool = await serve({ where: [BAKERY] }), TOOL = `http://127.0.0.1:${tool.port}/`;
const site = mkdtempSync(join(tmpdir(), 'unposted-site-')), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const web = createServer((q, r) => {
  let f = join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  try { if (statSync(f).isDirectory()) f = join(f, 'index.html'); } catch { return r.writeHead(404).end(); }
  const n = statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range ?? ''), a = m ? +m[1] : 0, b = m?.[2] ? Math.min(+m[2], n - 1) : n - 1;
  r.writeHead(m ? 206 : 200, { 'content-type': TYPE[extname(f)] ?? 'application/octet-stream', 'content-length': b - a + 1, 'accept-ranges': 'bytes', ...(m ? { 'content-range': `bytes ${a}-${b}/${n}` } : {}) });
  createReadStream(f, { start: a, end: b }).pipe(r);
});
await new Promise((ok) => web.listen(0, '127.0.0.1', ok));
const SITE = `http://127.0.0.1:${web.address().port}/unposted/`, ABOUT = `${SITE}about`;
execFileSync(process.execPath, [join(here, 'demo/publish.mjs'), site, 'https://example.com/unposted'], { stdio: ['ignore', 'ignore', 'inherit'] });
execFileSync('cp', [join(here, 'node_modules/gsap/dist/gsap.min.js'), join(site, 'unposted/gsap.js')]);

const posts = join(site, 'mine');
cpSync(BAKERY, posts, { recursive: true });
writeFileSync(join(posts, 'unposted.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(BAKERY, 'unposted.json'))), hello: 'Tap these to see each one.', checks: false }));
await write({ where: [posts], out: join(site, 'posts'), address: 'https://example.com/posts' });

// posts, and what isn't for Instagram beside them: one that has both, one that is only a post, one that is only a poster, of two pictures
const shop = mkdtempSync(join(tmpdir(), 'unposted-shop-'));
for (const f of ['tide-post.png', 'tide-story.png', 'seven-post.png', 'three-loaves-post-1.png']) cpSync(join(BAKERY, f), join(shop, f));
writeFileSync(join(shop, 'unposted.json'), JSON.stringify({ title: 'Shop', pictures: 'Posters', designs: [{ id: 'tide', name: 'Low tide', note: 'The sun', picture: { files: 'tide-story.png', note: 'For the door' } }, { id: 'seven', name: 'Seven' }, { id: 'sign', name: 'The sign', picture: ['seven-post.png', 'three-loaves-post-1.png'] }], pairs: [{ a: 'tide', b: 'seven', why: 'Which?' }] }));
const things = await serve({ where: [shop] }), SHOP = `http://127.0.0.1:${things.port}/`;

/* ---- Helpers that run in the page ---- */
const IN = (slow) => {
  window.__bad = [];
  addEventListener('error', (e) => __bad.push(`${e.message} ${e.filename}:${e.lineno}`));
  addEventListener('unhandledrejection', (e) => __bad.push(String(e.reason?.stack ?? e.reason)));
  window.views = () => window.unposted?.views ?? window.about?.stage.views;
  // until nothing moves: four times in a row, with a picture drawn in between, for a slow computer may need longer for one than that takes
  window.rest = async (ms = 900) => { for (let end = performance.now() + ms * 4 * slow, still = 0, was = ''; performance.now() < end && still < 4; ) { await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => requestAnimationFrame(r)); still = views() && !views().some((v) => v.body.going || v.lens.going || v.pixels.on || v.layers.length > 1 || v.swipe?.goes != null || v.swipe?.follows) && was === (was = JSON.stringify(window.unposted?.pair.near.at ?? '')) ? still + 1 : 0; } };
  window.lies = () => views().filter((v) => !v.root.hidden).map((v) => { const a = v.body.at, s = document.getElementById('stage').getBoundingClientRect(); return { x: a.x - a.left, y: a.y - a.top, r: a.x + a.w + a.right, b: a.y + a.h + a.foot, W: s.width, H: s.height, layers: v.layers.length, dev: v.dev.id, k: a.w / v.layer.w }; });
};
const there = (p) => p.waitForFunction(() => (window.about || window.unposted?.list?.designs?.length) && document.querySelector('.slot .media, .slot .swipe'), null, { timeout: LIMIT * 2 }), ready = (p) => there(p).then(() => p.evaluate(() => rest()));
// fingers on the stage: finger('pointerdown', x, y, which), and one that goes from there to there in so many milliseconds
const FINGERS = () => {
  const on = {}, stage = document.getElementById('stage');
  window.finger = (type, x, y, n = 1, t) => {
    if (type === 'pointerdown') on[n] = document.elementFromPoint(x, y);
    const e = new PointerEvent(type, { pointerId: n, isPrimary: n === 1, bubbles: true, cancelable: true, clientX: x, clientY: y, button: type === 'pointermove' ? -1 : 0, pointerType: 'touch' });
    if (t) Object.defineProperty(e, 'timeStamp', { value: t });
    (on[n]?.isConnected ? on[n] : stage).dispatchEvent(e);
  };
  // two taps or more, so many milliseconds from one to the next, whatever else the computer has to do
  window.taps = (x, y, ...gaps) => { let t = performance.now(); for (const gap of [0, ...(gaps.length ? gaps : [110])]) { t += gap; finger('pointerdown', x, y, 1, t); finger('pointerup', x, y, 1, (t += 60)); } };
  window.pull = async ([x, y], [a, b], ms = 160) => { finger('pointerdown', x, y); for (let i = 1; i <= 8; i++) { await new Promise((r) => setTimeout(r, ms / 8)); finger('pointermove', x + ((a - x) * i) / 8, y + ((b - y) * i) / 8); } finger('pointerup', a, b); };
  window.near = () => { const { z, x, y } = unposted.pair.near.at; return { z, x, y, close: unposted.pair.close }; };
  // where on the page a spot of a view's screen is seen, in shares of the screen
  window.spotAt = (i, x, y) => { const r = unposted.views[i].p.screen.getBoundingClientRect(); return [r.left + r.width * x, r.top + r.height * y]; };
  window.shareAt = (i, x, y) => { const r = unposted.views[i].p.screen.getBoundingClientRect(); return [(x - r.left) / r.width, (y - r.top) / r.height]; };
};
const state = (p) => p.evaluate(() => structuredClone(unposted.state));
const png = (f) => { const b = readFileSync(f); assert.equal(b.toString('latin1', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20), b.length]; };

const CHECKS = {
  async 'cold, every address at every width'({ open }) {
    const sizes = [[360, 700], [402, 760], [466, 560], [669, 830], [899, 800], [900, 560], [951, 560], [990, 700], [1080, 760], [1081, 760], [1300, 800], [1728, 1050]];
    const kinds = ['', '#a=tide', '#a=tide&b=seven', '#a=tide&b=seven&v=b', '#a=tide&b=seven&v=both&on=duo-open', '#a=three&s=post&on=tablet', '#a=waves&s=story&on=desktop', '#a=seven&s=grid&t=dark&frame=0', '#a=tide&s=story&marks=1&insta=0', '#a=tide&bleed=tide/post:12:mirror', '#a=nothing&b=nowhere&s=what&on=ever'];
    const jobs = sizes.flatMap(([width, height], i) => kinds.filter((_, j) => i % 3 === j % 3 || j < 5).map((k) => ({ width, height, k })));
    await Promise.all([1, 2, 3].map(async () => {
      const p = await open(TOOL, { viewport: { width: 500, height: 700 } });
      for (let j; (j = jobs.shift()); ) {
        await p.setViewportSize(j);
        await p.goto('about:blank');
        await p.goto(TOOL + j.k);
        await there(p);
        await p.waitForFunction(() => [unposted.state.a, unposted.state.b].every((id) => !id || unposted.finds.has(id)));                 // the line that says what gets covered has come, and the stage has its size
        await p.waitForFunction(() => (window.__still = unposted.views.some((v) => v.body.going) ? 0 : (window.__still ?? 0) + 1) > 3);
        const got = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth, inner: innerWidth, bad: __bad, on: lies(), empty: unposted.views.filter((v) => !v.root.hidden).some((v) => { const c = v.m.querySelector('canvas'); return c && !c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3]; }) }));
        assert.ok(!got.empty, `${JSON.stringify(j)}: nothing in the picture's place`);
        assert.deepEqual(got.bad, [], JSON.stringify(j));
        assert.ok(got.wide <= got.inner, `${JSON.stringify(j)}: ${got.wide} in a window of ${got.inner}`);
        for (const v of got.on) assert.ok(v.x >= -1 && v.y >= -1 && v.r <= v.W + 1 && v.b <= v.H + 1 && v.k > 0.1, `${JSON.stringify(j)}: off the stage ${JSON.stringify(v)}`);
        if (got.on.length > 1) { const [a, b] = got.on; assert.ok(a.r <= b.x + 1 || b.r <= a.x + 1 || a.b <= b.y + 1 || b.b <= a.y + 1, `${JSON.stringify(j)}: one over the other`); }
      }
    }));
  },

  async 'every device and every screen, touched one after the other'({ open }) {
    const go = async (s) => {
      const p = await open(TOOL, WIDE);
      await p.click(`#screens [data-s="${s}"]`);
      for (const on of await p.$$eval('.devices [data-v]', (all) => all.map((b) => b.dataset.v))) {
        await p.evaluate((v) => document.querySelector(`.devices [data-v="${v}"]`).click(), on);
        await p.evaluate(() => rest());
        const [v] = await p.evaluate(() => lies()), st = await state(p), hero = await p.evaluate(() => { const r = document.querySelector('#a .flight')?.getBoundingClientRect(), m = document.querySelector('#a .media')?.getBoundingClientRect(); return r && [r.width, r.height, m.width, m.height]; });
        assert.deepEqual([v.dev, st.screen, st.on, v.layers], [on, s, on, 1]);
        assert.ok(hero && hero[0] > 20 && hero[1] > 20 && hero[2] >= hero[0] - 1 && hero[3] >= hero[1] - 1, `${s} on ${on}: the picture doesn't fill its place, ${hero}`);
      }
    };
    await Promise.all([['post', 'story'], ['grid', 'reel'], ['home']].map(async (l) => { for (const s of l) await go(s); }));
  },

  async 'the whole of a phone’s own screen: no clock of ours on it, and the way back at a touch'({ open }) {
    const p = await open(`${TOOL}#a=tide&b=seven`, PHONE), ours = () => p.evaluate(() => [...document.querySelectorAll('#back, #fav, #ab')].map((e) => Math.round(getComputedStyle(e).opacity * 100)));
    await p.tap('#full');
    await p.waitForFunction(() => document.body.classList.contains('full') && [...document.querySelectorAll('#back, #fav, #ab')].every((e) => getComputedStyle(e).opacity === '1'));      // for as long as that lasts
    await p.evaluate(() => rest());
    assert.deepEqual(await p.evaluate(() => { const v = views()[0], { x, y, w, h } = v.body.at; return [[x, y, w, h].map(Math.round), !!v.layer.el.querySelector('.status'), Math.round(v.layer.el.querySelector('.card.ours').getBoundingClientRect().top)]; }), [[0, 0, 402, 760], false, 0]);
    await p.waitForFunction(() => getComputedStyle(document.getElementById('back')).opacity === '0');
    assert.deepEqual(await ours(), [0, 0, 0]);
    await p.touchscreen.tap(200, 300);                                                   // the picture: the other one of the two, and what is ours is there again
    await p.waitForFunction(() => getComputedStyle(document.getElementById('back')).opacity === '1' && unposted.state.side === 'b');
    await p.tap('#back');
    await p.evaluate(() => rest());
    assert.deepEqual(await p.evaluate(() => [views()[0].dev.id, document.body.className.includes('full'), document.querySelector('#screens').getClientRects().length]), ['iphone', false, 1]);
  },

  async 'an address that names a design that isn’t there says so'({ open }) {
    const p = await open(`${TOOL}#a=three-loaves&s=story`, PHONE), said = () => p.evaluate(() => [document.getElementById('toast').textContent, unposted.state.a, unposted.state.b]);
    assert.deepEqual(await said(), ['There is no design “three-loaves” here. This is “Low tide”', 'tide', '']);
    await p.evaluate(() => { location.hash = '#a=seven&b=eight&v=both'; });
    await p.waitForFunction(() => document.getElementById('toast').textContent.includes('eight'));
    assert.deepEqual(await said(), ['There is no design “eight” here to compare with', 'seven', '']);
    const q = await open(`${TOOL}#a=seven&b=tide`, PHONE);
    assert.deepEqual(await q.evaluate(() => document.getElementById('toast').textContent), '');
  },

  async 'a folder with nothing in it yet, and then the first post'({ open }) {
    const dir = mkdtempSync(join(tmpdir(), 'unposted-empty-')), none = await serve({ where: [dir] });
    try {
      const p = await open(`http://127.0.0.1:${none.port}/`, { ...WIDE, vacant: true }), seen = () => p.evaluate(() => [...document.querySelectorAll('#empty, .slot, .knob, #inside')].filter((e) => e.getClientRects().length).map((e) => e.id));
      await p.waitForSelector('#empty b');
      assert.deepEqual(await seen(), ['empty']);
      cpSync(join(BAKERY, 'tide-post.png'), join(dir, 'tide.png'));
      await ready(p);
      assert.deepEqual(await seen(), ['full', 'a', 'inside']);
      const { a, screen } = await state(p);
      assert.deepEqual([a, screen], ['tide', 'home']);
    } finally { none.close(); rmSync(dir, { recursive: true, force: true }); }
  },

  async 'many things at once end where they should'({ open }) {
    const p = await open(TOOL, WIDE);
    const end = await p.evaluate(async () => {
      let seed = 7;
      const any = (l) => l[(seed = (seed * 16807) % 2147483647) % l.length], press = (key) => dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })), all = [];
      for (let i = 0; i < 90; i++) {
        const k = any(['ArrowRight', 'ArrowLeft', 'c', 'b', ' ', 'f', 'i', 'd', 'm', '1', '2', '3', '4', '5', 'device']);
        all.push(k);
        if (k === 'device') any([...document.querySelectorAll('.devices button')]).click(); else document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
        await new Promise((r) => setTimeout(r, any([0, 15, 40, 90, 200])));
      }
      await rest(1400);
      const st = unposted.state, on = lies(), a = unposted.views.find((v) => !v.root.hidden && v.side === (st.side === 'both' ? 'a' : st.side));
      return { all, bad: __bad, st: structuredClone(st), on, face: a.face.id, layers: document.querySelectorAll('.layer').length, look: getComputedStyle(a.flight).transform, seen: getComputedStyle(a.layer.el).opacity, title: document.getElementById('name').textContent, name: unposted.list.designs.find((d) => d.id === st[st.side === 'both' ? 'a' : st.side]).name };
    });
    assert.deepEqual(end.bad, []);
    assert.equal(end.on.length, end.st.side === 'both' ? 2 : 1, end.all.join(' '));
    assert.equal(end.layers, end.on.length + (end.st.side === 'both' ? 0 : 0) + (await p.evaluate(() => unposted.views.filter((v) => v.root.hidden).reduce((n, v) => n + v.layers.length, 0))));
    assert.equal(end.title, end.name);
    for (const v of end.on) assert.ok(v.r <= v.W + 1 && v.b <= v.H + 1 && v.x >= -1 && v.y >= -1, JSON.stringify(v));
    // the same address opened cold is the same page
    const q = await open((await p.evaluate(() => location.href)), WIDE);
    const same = (o) => JSON.stringify(o.map((v) => [v.dev, Math.round(v.x), Math.round(v.y), Math.round(v.r), Math.round(v.b)]));
    assert.equal(same(await q.evaluate(() => lies())), same(end.on));
  },

  async 'two against each other, by touch on a phone'({ open }) {
    const p = await open(TOOL, PHONE);
    await p.click('#compare');
    assert.deepEqual([(await state(p)).b, (await state(p)).side], ['seven', 'a']);
    await p.evaluate(() => rest());
    await p.tap('#stage', { position: { x: 200, y: 200 } });
    await p.waitForFunction(() => unposted.state.side === 'b');
    await p.tap('#ab [data-side="both"]');
    await p.evaluate(() => rest());
    assert.equal((await p.evaluate(() => lies())).length, 2);
    await p.tap('#compare');
    await p.waitForFunction(() => !unposted.state.b);
    await p.evaluate(() => rest(1400));
    assert.equal((await p.evaluate(() => lies())).length, 1);
  },

  async 'the keys do what the reference says'({ open }) {
    const p = await open(TOOL, WIDE), after = async (...keys) => { for (const k of keys) await p.keyboard.press(k); return state(p); }, is = async (keys, want) => { const s = await after(...keys); assert.deepEqual(Object.fromEntries(Object.keys(want).map((k) => [k, s[k]])), want, keys.join(' ')); };
    await is(['ArrowRight'], { a: 'seven' });
    await is(['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'], { a: 'three', i: 2 });    // a post of three: through its pictures, and no further
    await is(['ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp'], { a: 'tide', i: 2 });
    await is(['ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowUp'], { a: 'tide', i: 0 });
    await is(['c'], { a: 'tide', b: 'seven', side: 'both' });
    await is(['Space'], { side: 'a' });
    await is(['Space'], { side: 'b' });
    await is(['b'], { side: 'both' });
    await is(['c'], { b: '' });
    for (const [k, screen] of [['2', 'post'], ['3', 'story'], ['4', 'grid'], ['5', 'reel'], ['1', 'home']]) await is([k], { screen });
    await is(['f', 'i', 'd', 'm', 's'], { frame: false, chrome: false, dark: true, marks: true, picks: ['tide'] });
    await is(['f', 'i', 'd', 'm', 's'], { frame: true, chrome: true, dark: false, marks: false, picks: [] });
    // from button to button with the keys, Space is for the button that has been reached
    await after('c');
    const side = (await state(p)).side;
    for (let i = 0; i < 12 && (await p.evaluate(() => document.activeElement.id)) !== 'star'; i++) await p.keyboard.press('Tab');
    if ((await p.evaluate(() => document.activeElement.id)) !== 'star') await p.focus('#star');       // Safari leaves buttons out unless it is told not to
    await is(['Space'], { side, picks: ['tide'] });
    // closer, and back; and from the whole screen one step at a time
    const close = async (k) => { await p.keyboard.press(k); return p.evaluate(() => [unposted.pair.close, document.body.classList.contains('full')]); };
    await p.evaluate(() => { document.activeElement.blur(); unposted.whole(true); return rest(); });
    assert.deepEqual([await close('z'), await close('Escape'), await close('Escape'), await close('z'), await close('z')], [[true, true], [false, true], [false, false], [true, false], [false, false]]);
  },

  async 'pushed aside, the next one comes; pushed a little, it stays'({ open }) {
    const p = await open(TOOL, PHONE), push = (by, ms = 200) => p.evaluate(async ([by, ms]) => {
      const at = (type, x) => (type === 'pointerdown' ? document.elementFromPoint(200, 300) : document.getElementById('stage')).dispatchEvent(new PointerEvent(type, { pointerId: 5, isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: 300, button: type === 'pointermove' ? -1 : 0, pointerType: 'touch' }));
      at('pointerdown', 200);
      for (let i = 1; i <= 10; i++) { at('pointermove', 200 + (by * i) / 10); await new Promise((r) => setTimeout(r, ms / 10)); }
      await new Promise((r) => setTimeout(r, 90));
      at('pointermove', 200 + by);
      at('pointerup', 200 + by);
      await rest(1200);
    }, [by, ms]);
    await push(-190);
    assert.equal((await state(p)).a, 'seven');
    await push(-50, 400);
    assert.equal((await state(p)).a, 'seven');
    await push(190);
    assert.equal((await state(p)).a, 'tide');
    assert.equal(await p.evaluate(() => unposted.views[0].face.id.includes('tide-post')), true);
  },

  async 'closer with one finger: two taps, a pull, two taps with the finger left there; and back'({ open }) {
    const p = await open(`${TOOL}#a=tide`, PHONE), near = () => p.evaluate(() => near()), stands = () => p.evaluate(() => { const r = unposted.views[0].p.screen.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }), twice = (x, y) => p.evaluate(([x, y]) => taps(x, y), [x, y]);
    await p.evaluate(FINGERS);
    const was = await stands(), [x, y] = [220, 300], share = await p.evaluate(([x, y]) => shareAt(0, x, y), [x, y]);
    await twice(x, y);
    await p.evaluate(() => rest());
    const n = await near(), now = await p.evaluate(([x, y]) => shareAt(0, x, y), [x, y]);
    assert.ok(n.close && n.z === 2.4, JSON.stringify(n));
    assert.ok(Math.abs(now[0] - share[0]) < 0.01 && Math.abs(now[1] - share[1]) < 0.01, `what was touched is still there: ${share} and ${now}`);
    assert.equal(await p.evaluate(() => document.getElementById('far').getClientRects().length), 1);
    // pulled about: as far as the finger goes, no further than the device, and no next design comes
    await p.evaluate(() => pull([200, 300], [160, 250]));
    const m = await near();
    assert.ok(m.x < n.x - 30 && m.y < n.y - 40 && m.z === n.z, JSON.stringify([n, m]));
    for (const [from, to] of [[[60, 200], [390, 480]], [[380, 480], [20, 180]]]) {
      await p.evaluate(async ([a, b]) => { for (let i = 0; i < 5; i++) await pull(a, b, 80); await rest(1600); }, [from, to]);
      const [l, t, w, h] = await stands(), s = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
      assert.ok(l < s[0] + 60 && t < s[1] + 60 && l + w > s[2] - 60 && t + h > s[3] - 60, `it fills its window: ${[l, t, w, h]} in ${s}`);
    }
    assert.equal((await state(p)).a, 'tide');
    // another design at the same spot; another screen whole
    const spot = await near();
    await p.tap('#strip [data-id="seven"]');
    await p.evaluate(() => rest());
    assert.deepEqual([(await state(p)).a, await near()], ['seven', spot]);
    await p.tap('#far');
    await p.evaluate(() => rest());
    assert.deepEqual([(await near()).close, await stands()], [false, was]);
    // any size: the finger stays after the second tap, and goes up, then down again
    await p.evaluate(async () => { finger('pointerdown', 200, 300); finger('pointerup', 200, 300); await pull([200, 300], [200, 180], 240); });
    const up = await near();
    assert.ok(up.close && up.z > 1.7 && up.z < 3.2, JSON.stringify(up));
    await p.evaluate(async () => { await new Promise((r) => setTimeout(r, 400)); finger('pointerdown', 200, 300); finger('pointerup', 200, 300); await pull([200, 300], [200, 470], 240); await rest(); });
    assert.deepEqual([(await near()).close, await stands()], [false, was]);
    await twice(x, y);
    await p.evaluate(() => rest());
    await p.tap('#screens [data-s="story"]');
    await p.evaluate(() => rest());
    assert.deepEqual([(await near()).close, await p.evaluate(() => document.getElementById('far').hidden)], [false, true]);
    await twice(x, y);
    await p.evaluate(() => rest());
    await twice(x, y);
    await p.evaluate(() => rest());
    assert.equal((await near()).close, false);
    // and while it still runs on after a push: the first tap stops it, and counts
    await twice(x, y);
    await p.evaluate(() => rest());
    await p.evaluate(() => pull([260, 380], [160, 280], 90));
    await twice(x, y);
    await p.evaluate(() => rest());
    assert.deepEqual([(await near()).close, (await state(p)).a], [false, 'seven']);
  },

  async 'two of them closer together, and by a tap from one to the other at the same spot'({ open }) {
    const p = await open(`${TOOL}#a=tide&b=seven&v=both&s=reel&on=desktop`, PHONE), at = () => p.evaluate(() => unposted.views.map((v) => { const r = v.p.screen.getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(), { x, y, w, h } = v.pane; return [(s.left + x + w / 2 - r.left) / r.width, (s.top + y + h / 2 - r.top) / r.height, r.width / v.layer.w]; }));
    await p.evaluate(FINGERS);
    await p.waitForFunction(() => /Double-tap/.test(document.getElementById('toast').textContent) || !matchMedia('(pointer: coarse)').matches || unposted.pair.k > 0.5, null, { timeout: 2500 }).catch(() => {});
    const [x, y] = await p.evaluate(() => spotAt(1, 0.4, 0.45));                       // the second of them
    await p.evaluate(([x, y]) => taps(x, y), [x, y]);
    await p.evaluate(() => rest());
    let [a, b] = await at();
    assert.ok(a[2] > 0.6 && a[2] === b[2] && Math.abs(a[0] - b[0]) < 0.002 && Math.abs(a[1] - b[1]) < 0.002, `both of them, the same spot: ${a} and ${b}`);
    // two fingers: closer, and with them to the side
    await p.evaluate(async ([x, y]) => { finger('pointerdown', x - 40, y, 1); finger('pointerdown', x + 40, y, 2); for (let i = 1; i <= 8; i++) { finger('pointermove', x - 40 - i * 4, y, 1); finger('pointermove', x + 40 + i * 4, y, 2); await new Promise((r) => setTimeout(r, 16)); } finger('pointerup', x - 72, y, 1); finger('pointerup', x + 72, y, 2); await rest(); }, [x, y]);
    const [c, d] = await at();
    assert.ok(c[2] > a[2] * 1.5 && Math.abs(c[0] - d[0]) < 0.002 && Math.abs(c[1] - d[1]) < 0.002, `${c} and ${d}`);
    // one of them by itself, and with a tap the other
    await p.tap('#ab [data-side="a"]');
    await p.evaluate(() => rest(1400));
    const one = await p.evaluate(() => near());
    assert.ok(one.close, 'it stays as close');
    await p.touchscreen.tap(200, 300);
    await p.waitForFunction(() => unposted.state.side === 'b');
    await p.evaluate(() => rest());
    assert.deepEqual(await p.evaluate(() => near()), one);
    await wait(500);
    await p.evaluate(() => taps(200, 300));                                               // two taps: closer or back, and it stays the one that was looked at
    await p.evaluate(() => rest());
    assert.deepEqual([(await p.evaluate(() => near())).close, (await state(p)).side, await p.evaluate(() => unposted.views[0].face.id.includes('seven'))], [false, 'b', true]);
  },

  // The other checks make their fingers up, and a browser does nothing of its own about those. Chrome can be given real ones.
  async 'closer with real fingers: the browser’s own scrolling and zooming leave it to us, and a feed still scrolls'({ open, engine }) {
    const p = await open(`${TOOL}#a=tide`, PHONE), [x, y] = [200, 320], now = async () => { await p.evaluate(() => rest()); return p.evaluate(() => ({ ...near(), page: visualViewport.scale, feed: document.querySelector('#a .scroll').scrollTop, a: unposted.state.a })); };
    await p.evaluate(FINGERS);
    for (const id of ['tide', 'three']) {
      await p.evaluate((a) => { unposted.set({ a }); return rest(); }, id);
      const loose = await p.evaluate(() => [...document.querySelectorAll('#a .slot *')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflow) && !/^pan-[xy]( pan-[xy])?$/.test(getComputedStyle(e).touchAction)).map((e) => `${e.className}: ${getComputedStyle(e).touchAction}`));
      assert.deepEqual(loose, [], 'whatever scrolls here says what a finger may do on it');
    }
    if (engine !== 'chromium') return;
    await p.evaluate(() => { unposted.set({ a: 'tide' }); return rest(); });
    const chrome = await p.context().newCDPSession(p), does = (what, more) => chrome.send(`Input.synthesize${what}Gesture`, { x, y, gestureSourceType: 'touch', ...more }).then(now);
    // a finger given to it makes Chrome scroll on a Mac, and on Linux not even a plain page: then there is nothing to be seen here
    const plain = await open('data:text/html,<body style="height:4000px">', { ...PHONE, vacant: true }), up = { x, y, yDistance: -120, speed: 900, preventFling: true, gestureSourceType: 'touch' };
    await plain.context().newCDPSession(plain).then((c) => c.send('Input.synthesizeScrollGesture', up));
    await wait(400);
    const scrolls = (await plain.evaluate(() => scrollY)) > 60, was = await now(), fed = scrolls ? await does('Scroll', up) : was;
    if (scrolls) assert.ok(fed.feed > was.feed + 60 && !fed.close, `the feed scrolls: ${was.feed} and ${fed.feed}`);
    const two = await does('Tap', { tapCount: 2, duration: 40 }), to = await does('Scroll', { xDistance: 50, yDistance: 60, speed: 900, preventFling: true });
    assert.deepEqual([two.z, two.page, to.z, to.page, to.feed], [2.4, 1, 2.4, 1, fed.feed]);
    assert.ok(to.x > two.x + 25 && to.y > two.y + 35, `it goes with the finger: ${JSON.stringify([two, to])}`);
    const back = await does('Tap', { tapCount: 2, duration: 40 }), wide = await does('Pinch', { scaleFactor: 2, relativeSpeed: 800 }), shut = await does('Pinch', { scaleFactor: 0.3, relativeSpeed: 800 });
    assert.deepEqual([back.close, wide.close, shut.close, back.page, wide.page, shut.page], [false, true, false, 1, 1, 1]);
    assert.equal((await does('Scroll', { xDistance: -170, speed: 900, preventFling: true })).a, 'seven', 'pushed aside, the next one');
    return scrolls ? '' : 'this Chrome scrolls nothing by itself';
  },

  // A phone's browser makes its page as wide as what is in it, seen or not; then what is fixed to the screen's edge would stand beyond it.
  async 'closer, and the page stays as large as the phone'({ open, engine }) {
    if (engine !== 'chromium') return;
    const m = await open(`${TOOL}#a=tide`, { viewport: { width: 402, height: 700 }, hasTouch: true, isMobile: true });
    await m.evaluate(FINGERS);
    for (const how of [{}, { b: 'seven', side: 'both' }, { on: 'desktop' }, { on: 'duo-open' }]) {
      await m.evaluate(async (how) => { unposted.set(how); await rest(); }, how);
      await m.evaluate(() => taps(201, 300));
      await m.evaluate(() => rest());
      assert.deepEqual(await m.evaluate(() => [unposted.pair.close, innerWidth, innerHeight, document.documentElement.scrollWidth, document.documentElement.scrollHeight]), [true, 402, 700, 402, 700], JSON.stringify(how));
      await m.tap('#far');
      await m.evaluate(() => rest());
    }
  },

  async 'closer is told about once, after the first change, and never again to who has found out'({ open }) {
    const p = await open(`${TOOL}#a=tide`, PHONE), up = () => p.evaluate(() => { const t = document.getElementById('toast'); return t.classList.contains('up') ? t.textContent : ''; });
    if (!(await p.evaluate(() => matchMedia('(pointer: coarse)').matches))) return;        // no finger here
    await p.tap('#strip [data-id="seven"]');
    await p.waitForFunction(() => /^Double-tap/.test(document.querySelector('#toast.up')?.textContent));
    await p.evaluate(FINGERS);
    await p.evaluate(() => taps(200, 300));
    await p.evaluate(() => rest());
    assert.equal(await up(), '', 'it goes as soon as it is done');
    await p.reload();
    await ready(p);
    await p.tap('#strip [data-id="tide"]');
    await p.waitForTimeout(1800);
    assert.equal(await up(), '');
  },

  async 'what isn’t for Instagram stands by itself, on a tab of its own'({ open }) {
    const p = await open(`${SHOP}#a=tide&s=picture`, PHONE), at = () => p.evaluate(() => { const v = unposted.views[0], s = unposted.state; return { a: s.a, s: s.screen, picks: s.picks.join(), framed: v.framed, tab: document.querySelector('#screens .on').textContent, row: [...document.querySelectorAll('#strip .thumb')].map((t) => t.dataset.id).join(), note: document.getElementById('note').textContent, star: document.getElementById('star').getAttribute('aria-pressed'), said: document.querySelector('#toast.up')?.textContent ?? '' }; });
    const go = async (what) => { await p.tap(what); await p.evaluate(() => rest()); return at(); };
    assert.deepEqual(await at(), { a: 'tide', s: 'picture', picks: '', framed: false, tab: 'Posters', row: 'tide,sign', note: 'For the door', star: 'false', said: '' });
    let a = await go('#star');
    assert.deepEqual([a.picks, a.star, a.said], ['tide/picture', 'true', 'Picked: Low tide (Posters)']);
    a = await go('#screens [data-s="home"]');
    assert.deepEqual([a.a, a.framed, a.row, a.star], ['tide', true, 'tide,seven', 'false'], 'its post in the feed, which wasn’t picked');
    a = await go('#strip [data-id="seven"]');
    a = await go('#screens [data-s="picture"]');
    assert.deepEqual([a.a, a.s, a.framed], ['tide', 'picture', false], 'the seven has none: then it is the first that has');
    // the settings say nothing of a device, and the questions about posts aren't asked here
    await p.tap('#open');
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#inside > section')].map((s) => s.dataset.is)), ['snap', 'picks', 'foot']);
    assert.match(await p.textContent('#inside [data-is="picks"]'), /Low tide \(Posters\)/);
    await p.tap('#shut');
    // several pictures of one thing, and its dots
    a = await go('#strip [data-id="sign"]');
    assert.equal(a.note, '1 of 2 · Picture, 1080 × 1350');
    const dots = () => p.evaluate(() => [...document.querySelectorAll('.slot:not([hidden]) .dots.own i')].map((i) => i.className).join('|'));
    assert.equal(await dots(), 'on|');
    await p.evaluate(async () => { const s = document.querySelector('.slot:not([hidden]) .swipe'); s.scrollLeft = s.clientWidth; await new Promise((r) => setTimeout(r, 300)); });
    assert.equal(await dots(), '|on');
    // two of them beside each other, and one that is gone when the feed has nothing of it
    await go('#compare');
    a = await go('#ab [data-side="both"]');
    assert.deepEqual(await p.evaluate(() => unposted.views.map((v) => [v.root.hidden, v.framed])), [[false, false], [false, false]]);
    a = await go('#screens [data-s="story"]');
    assert.deepEqual([a.a, a.framed, await p.evaluate(() => unposted.state.b)], ['tide', true, '']);
    // an address without a screen opens it where there is something of it
    for (const [hash, is] of [['#a=sign', ['sign', 'picture']], ['#a=seven&s=picture', ['seven', 'home']]]) {
      await p.goto('about:blank');
      await p.goto(`${SHOP}${hash}`);
      await ready(p);
      a = await at();
      assert.deepEqual([a.a, a.s, a.said], [...is, ''], hash);
      assert.equal(a.picks, 'tide/picture', 'what was picked is kept');
    }
    // six names beside each other on a small phone
    await p.setViewportSize({ width: 360, height: 640 });
    assert.ok(await p.evaluate(() => { const s = document.getElementById('screens'); return s.children.length === 7 && s.scrollWidth <= s.clientWidth && [...s.querySelectorAll('button')].every((b) => b.offsetHeight < 50 && b.scrollWidth <= b.clientWidth); }), 'they stand in one line');
    const q = await open(TOOL, PHONE);
    assert.ok(!(await q.evaluate(() => document.querySelector('#screens [data-s="picture"]'))), 'without any there is no tab for them');
  },

  async 'closer with a trackpad, a key, without movement, and in a picture that is saved it is whole'({ open }) {
    const p = await open(`${TOOL}#a=tide`, { ...WIDE, acceptDownloads: true }), size = async () => { const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => document.querySelector('[data-act="snap"]').click())]); await p.waitForFunction(() => !document.querySelector('[aria-busy]')); return png(await d.path()).slice(0, 2); };
    await p.evaluate(FINGERS);
    const whole = await size();
    await p.evaluate(async () => { const [x, y] = spotAt(0, 0.5, 0.4); for (let i = 0; i < 12; i++) document.elementFromPoint(x, y).dispatchEvent(new WheelEvent('wheel', { deltaY: -8, ctrlKey: true, clientX: x, clientY: y, bubbles: true, cancelable: true })); await rest(); });
    const n = await p.evaluate(() => near());
    assert.ok(n.close && n.z > 2.5 && n.z < 4, JSON.stringify(n));
    assert.deepEqual(await size(), whole);
    assert.deepEqual(await p.evaluate(() => near()), n, 'and still as close as before');
    await p.evaluate(async () => { const [x, y] = spotAt(0, 0.5, 0.4), e = document.elementFromPoint(x, y); e.dispatchEvent(new WheelEvent('wheel', { deltaX: 40, deltaY: 30, clientX: x, clientY: y, bubbles: true, cancelable: true })); await rest(); });
    const m = await p.evaluate(() => near());
    assert.ok(Math.abs(m.x - n.x + 40) < 1 && Math.abs(m.y - n.y + 30) < 1, JSON.stringify([n, m]));
    await p.keyboard.press('Escape');
    await p.evaluate(() => rest());
    assert.equal((await p.evaluate(() => near())).close, false);
    for (const how of [{ gone: true }, { reducedMotion: 'reduce' }]) {
      const q = await open(`${TOOL}#a=tide&b=seven`, { ...PHONE, ...how });
      await q.evaluate(FINGERS);
      await q.evaluate(() => taps(200, 300));
      assert.deepEqual([await q.evaluate(() => near().z), (await state(q)).side], [2.4, 'a']);
      await q.evaluate(() => pull([200, 300], [150, 260]));
      assert.ok((await q.evaluate(() => near())).x < 1);
      await q.touchscreen.tap(200, 300);
      await q.waitForFunction(() => unposted.state.side === 'b');
      await q.tap('#far');
      assert.deepEqual(await q.evaluate(() => near()), { z: 1, x: 0, y: 0, close: false });
    }
  },

  async 'the settings on a phone leave the device in sight, and go when pushed down'({ open }) {
    const p = await open(TOOL, PHONE);
    await p.tap('#open');
    await wait(600);
    const [d, top] = await p.evaluate(() => [lies()[0], document.getElementById('panel').getBoundingClientRect().top - document.getElementById('stage').getBoundingClientRect().top]);
    assert.ok(d.b <= top + 30 && d.b - d.y > 150, `${JSON.stringify(d)} with the sheet at ${top}`);
    await p.tap('.devices [data-v="tablet"]');
    await p.evaluate(() => rest());
    assert.equal((await p.evaluate(() => lies()))[0].dev, 'tablet');
    await p.evaluate(async () => { const e = document.getElementById('grip'), r = e.getBoundingClientRect(), at = (t, y) => e.dispatchEvent(new PointerEvent(t, { pointerId: 1, isPrimary: true, bubbles: true, clientX: 100, clientY: y })); e.setPointerCapture = () => {}; at('pointerdown', r.top + 10); for (let i = 1; i < 9; i++) { at('pointermove', r.top + 10 + i * 20); await new Promise((f) => setTimeout(f, 16)); } at('pointerup', r.top + 170); });
    await wait(500);
    assert.equal(await p.evaluate(() => document.getElementById('panel').classList.contains('up')), false);
  },

  async 'a middling window folds its settings away'({ open }) {
    const p = await open(`${TOOL}#a=tide&on=duo-open`, { viewport: { width: 951, height: 560 } }), wide = (await p.evaluate(() => lies()))[0];
    assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('panel')).visibility), 'hidden');
    await p.click('#open');
    await wait(700);
    await p.evaluate(() => rest());
    const less = (await p.evaluate(() => lies()))[0], marks = await p.evaluate(() => ['.at-line', '#screens .on'].map((q) => Math.round(document.querySelector(q).getBoundingClientRect().left)));
    assert.ok(less.r - less.x < wide.r - wide.x - 60, 'it makes room');
    assert.equal(marks[0], marks[1], 'the line stands under the screen that is shown');
    await p.click('#shut');
    await wait(700);
    await p.evaluate(() => rest());
    assert.ok(Math.abs((await p.evaluate(() => lies()))[0].r - wide.r) < 2);
  },

  async 'a bleed under the slider, in the address, and saved as a file'({ open }) {
    const p = await open(TOOL, { ...WIDE, acceptDownloads: true });
    await p.evaluate(() => { const i = document.querySelector('[data-act="room"]'); i.value = 12; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.evaluate(() => { document.querySelector('[data-act="how"][data-v="mirror"]').click(); });
    await p.evaluate(() => rest());
    await p.waitForFunction(() => /bleed=tide\/post:12:mirror/.test(location.hash));         // what comes quickly is written once, a moment later
    assert.equal(await p.evaluate(() => document.querySelector('#a .flight .media').tagName), 'CANVAS');
    const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => document.querySelector('[data-act="save"]').click())]);
    assert.equal(d.suggestedFilename(), 'tide-post-bleed12.png');
    assert.deepEqual(png(await d.path()).slice(0, 2), [1080, 1350]);
  },

  async 'a view saved as a picture has everything in it'({ open }) {
    const p = await open(`${TOOL}#a=tide&s=home`, { ...WIDE, acceptDownloads: true }), button = () => p.evaluate(() => { const b = document.querySelector('[data-act="snap"]'); return [b.textContent, b.getAttribute('aria-busy')]; });
    const shoot = async () => {
      const [d, during] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => { const b = document.querySelector('[data-act="snap"]'); b.click(); return [b.textContent, b.getAttribute('aria-busy')]; })]);
      assert.deepEqual(during, ['Making the picture…', 'true'], 'the button says that it is at work');
      await p.waitForFunction(() => !document.querySelector('[aria-busy]'));
      assert.deepEqual(await button(), ['Save this view', null]);
      return d;
    };
    const d = await shoot(), [w, h] = png(await d.path());
    assert.equal(d.suggestedFilename(), 'tide-home-iphone.png');
    assert.ok(w > 1300 && h > 2700, `${w} × ${h}`);
    // what is in it, against what is on the page: the loaf's orange in the middle of the post, the page's white, the black body, and nothing in the corner
    const of = await p.evaluate(async (b64) => {
      const i = new Image();
      i.src = `data:image/png;base64,${b64}`;
      await i.decode();
      const c = document.createElement('canvas'), g = c.getContext('2d'), v = unposted.views[0], a = v.body.at, hero = v.flight.getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(), k = i.width / (a.w + a.left + a.right + 80 * (a.w / v.layer.w)), pad = 40 * (a.w / v.layer.w);
      [c.width, c.height] = [i.width, i.height];
      g.drawImage(i, 0, 0);
      const at = (x, y) => [...g.getImageData(Math.round((x - a.x + a.left + pad) * k), Math.round((y - a.y + a.top + pad) * k), 1, 1).data];
      return { corner: at(a.x - a.left - pad + 1, a.y - a.top - pad + 1), loaf: at(hero.left - s.left + hero.width * 0.5, hero.top - s.top + hero.height * 0.55), body: at(a.x - a.left / 2, a.y + a.h / 2), page: at(a.x + a.w * 0.5, hero.top - s.top - 6 * (a.w / v.layer.w)) };
    }, readFileSync(await d.path()).toString('base64'));
    assert.equal(of.corner[3], 0, 'clear around it');
    assert.ok(of.loaf[0] > 200 && of.loaf[1] > 120 && of.loaf[2] < 120, `the picture: ${of.loaf}`);
    assert.ok(of.body[0] < 40 && of.body[3] === 255, `the body: ${of.body}`);
    assert.ok(of.page[0] > 240 && of.page[2] > 240, `Instagram’s own ground: ${of.page}`);
    await p.evaluate(() => { document.querySelector('[data-act="ground"][data-v="black"]').click(); unposted.set({ b: 'seven', side: 'both', on: 'tablet' }); });
    await p.evaluate(() => rest());
    assert.equal((await shoot()).suggestedFilename(), 'tide-seven-home-tablet.png');
  },

  async 'what gets covered is found, and shown where it is'({ open }) {
    const p = await open(TOOL, PHONE);
    await p.waitForFunction(() => !document.getElementById('chip').hidden, null, { timeout: LIMIT });
    const n = await p.evaluate(() => unposted.finds.get('tide').length);
    assert.ok(n >= 1);
    await p.tap('#open');
    await wait(500);
    await p.evaluate(() => { document.querySelector('[data-act="find"]').click(); });
    await p.evaluate(() => rest());
    assert.equal((await state(p)).marks, true);
    assert.ok(await p.evaluate(() => document.querySelectorAll('#a .marks .bad').length > 0));
  },

  async 'the row keeps its little pictures until the next ones are made, on a slow line too'({ open }) {
    const p = await open(TOOL, { ...PHONE, slow: /-story\.png/ }), row = () => p.evaluate(() => [...document.querySelectorAll('#strip .shot img')].map((i) => i.getAttribute('src')));
    await p.waitForFunction(() => [...document.querySelectorAll('#strip .shot img')].every((i) => i.getAttribute('src')));
    const were = await row();
    assert.equal(were.length, 5);
    assert.equal(await p.evaluate(async () => { unposted.set({ screen: 'story' }); let none = 0; for (const t = performance.now(); performance.now() - t < 500; await new Promise((r) => requestAnimationFrame(r))) none += [...document.querySelectorAll('#strip .shot img')].filter((i) => !i.getAttribute('src')).length; return none; }), 0);
    await p.waitForFunction((a) => [...document.querySelectorAll('#strip .shot img')].slice(0, 2).every((i, n) => i.getAttribute('src') && i.getAttribute('src') !== a[n]), were);
  },

  async 'one to swipe through keeps its place'({ open, engine }) {
    const p = await open(`${TOOL}#a=three`, PHONE);
    await p.evaluate(async () => { const s = document.querySelector('#a .swipe'); s.style.scrollBehavior = 'auto'; s.scrollLeft = s.clientWidth; s.dispatchEvent(new Event('scroll')); await rest(); });
    const on = () => p.evaluate(() => { const s = document.querySelector('#a .swipe'); return [Math.round(s.scrollLeft / s.clientWidth), s.children.length]; });
    assert.deepEqual(await on(), [1, 3]);
    await p.evaluate(() => { unposted.set({ on: 'android' }); return rest(); });
    assert.deepEqual(await on(), [1, 3], engine);
  },

  async 'a post of several: one at a time, in the address, and kept through every change'({ open, engine }) {
    const p = await open(`${TOOL}#a=night&i=4`, PHONE), now = () => p.evaluate(async () => { await rest(); const v = views()[0], s = v.swipe, h = v.layer.hero; return { i: unposted.state.i, at: s && Math.round((s.scrollLeft / s.clientWidth) * 100) / 100, count: h.querySelector('.badge')?.textContent, on: [...v.layer.el.querySelectorAll('.card.ours .dots i')].findIndex((e) => e.classList.contains('on')), a: unposted.state.a }; });
    const is = async (i, more = {}) => { const n = await now(); assert.deepEqual({ i: n.i, at: n.at, count: n.count, ...Object.fromEntries(Object.keys(more).map((k) => [k, n[k]])) }, { i, at: i, count: `${i + 1}/10`, ...more }); };
    await is(3, { on: 3, a: 'night' });
    assert.match(await p.evaluate(() => document.getElementById('note').textContent), /^4 of 10 · /);
    // it is the browser that swipes: one at a time, and nothing of ours is in its way
    assert.deepEqual(await p.evaluate(() => { const s = views()[0].swipe, c = getComputedStyle(s); return [c.scrollSnapType, getComputedStyle(s.firstElementChild).scrollSnapStop, c.overflowX, s.style.cssText]; }), ['x mandatory', 'always', 'auto', '']);
    await p.waitForFunction(() => [...views()[0].swipe.children].every((i) => i.there));          // every one of them, before a thumb gets there
    await p.evaluate(() => { const s = views()[0].swipe; s.scrollLeft = s.clientWidth * 4; });
    await p.waitForFunction(() => unposted.state.i === 4 && location.hash === '#a=night&i=5');
    for (const what of [{ on: 'android' }, { dark: true }, { screen: 'post' }, { on: 'iphone', screen: 'home' }, { frame: false }, { chrome: false }, { frame: true, chrome: true }]) { await p.evaluate((w) => unposted.set(w), what); if (what.chrome === false) assert.deepEqual(await now().then((n) => [n.i, n.at]), [4, 4]); else await is(4, { a: 'night' }); }
    for (const what of [{ screen: 'grid' }, { screen: 'story' }, { a: 'seven', screen: 'home' }]) { await p.evaluate((w) => unposted.set(w), what); await p.evaluate(() => rest()); }
    await p.evaluate(() => unposted.set({ a: 'three' }));
    assert.deepEqual(await now().then((n) => [n.i, n.at, n.count]), [4, 2, '3/3'], 'the last one, of a post with fewer');
    await p.evaluate(() => unposted.set({ a: 'night' }));
    await is(4, { on: 4 });
    // Instagram's dots: three large ones, smaller to the ends, and never more than seven
    const large = () => p.evaluate(async () => { await rest(); await new Promise((r) => setTimeout(r, 300)); return [...views()[0].layer.el.querySelectorAll('.card.ours .dots i')].map((e) => Math.round(new DOMMatrix(getComputedStyle(e).transform).a * 100)); });
    assert.deepEqual(await large(), [33, 66, 100, 100, 100, 66, 33, 0, 0, 0]);
    await p.evaluate(() => unposted.set({ i: 0 }));
    assert.deepEqual(await large(), [100, 100, 100, 66, 33, 0, 0, 0, 0, 0]);
    // the count goes after a moment, and is there again as soon as it is swiped
    await p.waitForFunction(() => getComputedStyle(views()[0].layer.hero.querySelector('.badge')).opacity === '0');
    await p.evaluate(() => { const s = views()[0].swipe; s.scrollLeft = s.clientWidth; });
    await p.waitForFunction(() => { const b = views()[0].layer.hero.querySelector('.badge'); return getComputedStyle(b).opacity === '1' && b.textContent === '2/10'; });
    if (engine !== 'chromium') return;
    const chrome = await p.context().newCDPSession(p), fling = (xDistance, speed) => chrome.send('Input.synthesizeScrollGesture', { x: 200, y: 300, xDistance, speed, gestureSourceType: 'touch', preventFling: false });
    await p.evaluate(() => { unposted.set({ i: 3 }); return rest(); });
    await fling(-260, 6000);
    await wait(900);
    if ((await now()).i === 3) return 'this Chrome scrolls nothing by itself';
    await is(4);
    await fling(120, 2400);
    await wait(900);
    await is(3);
  },

  async 'with a mouse: the arrows on the picture, a pull, and the ends give way'({ open }) {
    const p = await open(`${TOOL}#a=night`, WIDE), at = () => p.evaluate(async () => { await rest(); await new Promise((r) => setTimeout(r, 60)); const v = views()[0], s = v.swipe; return [unposted.state.i, Math.round((s.scrollLeft / s.clientWidth) * 100) / 100, s.style.translate, s.classList.contains('led')]; }), drag = async (dx, steps = 8, slow = 12) => { const b = await p.evaluate(() => { const r = views()[0].flight.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.move(...b); await p.mouse.down(); for (let i = 1; i <= steps; i++) { await p.mouse.move(b[0] + (dx * i) / steps, b[1]); await wait(slow); } const mid = await p.evaluate(() => { const s = views()[0].swipe; return [s.scrollLeft, parseFloat(s.style.translate) || 0]; }); await p.mouse.up(); return mid; };
    const [far] = await drag(-220);
    assert.ok(far > 200, `it goes along with the mouse: ${far}`);
    assert.deepEqual(await at(), [1, 1, '', false]);
    await drag(-14, 4, 60);
    assert.deepEqual(await at(), [1, 1, '', false], 'pulled a little, it stays');
    await drag(220);
    await at();
    const [, over] = await drag(120, 6, 20);
    assert.ok(over > 10 && over < 120, `beyond the first it gives way: ${over}`);
    assert.deepEqual(await at(), [0, 0, '', false]);
    const seen = async () => { await p.mouse.move(700 + Math.random() * 9, 400); return p.evaluate(() => [...views()[0].layer.hero.querySelectorAll('.arrow')].map((a) => !a.hidden && getComputedStyle(a).visibility === 'visible')); };
    assert.deepEqual(await seen(), [false, true], 'over the picture there are arrows, as far as there is somewhere to go');
    await p.click('#a .pic .arrow.r');
    await p.click('#a .pic .arrow.r');
    assert.deepEqual(await at(), [2, 2, '', false]);
    assert.deepEqual(await seen(), [true, true]);
    await p.evaluate(() => { unposted.set({ on: 'desktop' }); return rest(); });
    assert.deepEqual(await p.evaluate(() => { const h = views()[0].layer.hero; return [!!h.querySelector('.badge'), h.querySelectorAll('.dots i').length]; }), [false, 10], 'on a computer Instagram has dots on the picture, and no count');
    // one that still comes by pixels can be pulled, and is there at once
    await p.evaluate(() => { unposted.set({ on: 'iphone', i: 0 }); return rest(); });
    await p.evaluate(() => { gsap.globalTimeline.timeScale(0.02); unposted.set({ a: 'queue' }); });
    await p.waitForFunction(() => views()[0].pixels.on && views()[0].face.id.includes('queue'));
    const [gone] = await drag(-220);
    assert.deepEqual([gone > 200, await p.evaluate(() => { gsap.globalTimeline.timeScale(1); return views()[0].pixels.on; })], [true, false], `${gone}`);
    assert.deepEqual(await at(), [1, 1, '', false]);
  },

  async 'from one of two to the other: at once, the same picture, and nothing moves'({ open }) {
    const p = await open(`${TOOL}#a=night&b=three&i=2`, PHONE), look = () => p.evaluate(() => { const v = views()[0], s = v.swipe; return { side: unposted.state.side, many: s.many, at: Math.round(s.scrollLeft / s.clientWidth), pixels: v.pixels.on, layers: v.layers.length, words: v.layer.el.querySelector('.cap').textContent.includes('begins on Saturday'), name: document.getElementById('name').textContent, moves: gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive() && !('on' in (t.targets()[0] ?? {}))).length }; });
    await p.waitForFunction(() => views()[0].below);
    await p.evaluate(() => { const v = views()[0]; v.layer.el.kept = true; v.layer.el.querySelector('.scroll').scrollTop = 40; });
    await p.touchscreen.tap(200, 320);
    assert.deepEqual(await look(), { side: 'b', many: 3, at: 1, pixels: false, layers: 1, words: false, name: 'Three loaves', moves: 0 });
    assert.deepEqual(await p.evaluate(() => { const v = views()[0]; return [v.layer.el.kept, v.layer.el.querySelector('.scroll').scrollTop]; }), [true, 40], 'the very same screen, where it was');
    await wait(330);
    await p.touchscreen.tap(200, 320);
    assert.deepEqual(await look(), { side: 'a', many: 10, at: 1, pixels: false, layers: 1, words: true, name: 'Saturday night', moves: 0 });
    // the thumb stays where it is: the same button goes back and forth, as often and as fast as one likes
    const b = await p.evaluate(() => { const r = document.querySelector('#ab [data-side="b"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    for (let i = 0; i < 121; i++) await p.evaluate(([x, y]) => document.elementFromPoint(x, y).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, pointerId: 1, clientX: x, clientY: y, button: 0 })), b);
    assert.equal((await look()).side, 'b');
    await p.waitForFunction(() => location.hash === '#a=night&b=three&v=b&i=2');
    // swiped there, and the other one is at the same picture
    await p.evaluate(() => { const s = views()[0].swipe; s.scrollLeft = s.clientWidth * 2; });
    await p.waitForFunction(() => unposted.state.i === 2);
    await p.evaluate(() => unposted.flip());
    assert.deepEqual(await look().then((l) => [l.side, l.at]), ['a', 2]);
    // two quick taps bring it closer, and it is still the one it was
    await p.evaluate(() => rest());
    await p.evaluate(FINGERS);
    await wait(500);
    await p.evaluate(() => { taps(200, 320); return rest(); });
    assert.deepEqual(await p.evaluate(() => [unposted.state.side, unposted.pair.close]), ['a', true]);
    // but whoever goes back and forth goes on with it, however quickly
    await p.evaluate(async () => { unposted.pair.far(); await rest(); await new Promise((r) => setTimeout(r, 500)); taps(200, 320, 250, 60, 60, 60, 60, 60, 60, 60, 60); await rest(); });
    assert.deepEqual(await p.evaluate(() => [unposted.state.side, unposted.pair.close]), ['a', false], 'ten taps, ten times the other one');
  },

  async 'both together: swiped as one, let go of each other, and joined again'({ open }) {
    const p = await open(`${TOOL}#a=night&b=three&v=both&i=2`, WIDE), at = () => p.evaluate(async () => { await rest(); await new Promise((r) => setTimeout(r, 260)); return [...views().sort((a, b) => a.side.localeCompare(b.side)).map((v) => Math.round((v.swipe.scrollLeft / v.swipe.clientWidth) * 100) / 100), unposted.state.i, unposted.state.j]; });
    const swipe = (side, to) => p.evaluate(([side, to]) => { const v = views().find((v) => v.side === side), s = v.swipe; unposted.pair.leads(v); s.scrollLeft = s.clientWidth * to; }, [side, to]);
    assert.deepEqual(await at(), [1, 1, 1, null]);
    await swipe('a', 2);
    assert.deepEqual(await at(), [2, 2, 2, null]);
    await swipe('b', 0);
    assert.deepEqual(await at(), [0, 0, 0, null], 'whichever has the finger on it leads');
    // half way the other one is half way too
    assert.deepEqual(await p.evaluate(async () => { const [a, b] = views(); unposted.pair.leads(a); a.swipe.classList.add('led'); a.swipe.scrollLeft = a.swipe.clientWidth * 0.5; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const x = [a, b].map((v) => Math.round((v.swipe.scrollLeft / v.swipe.clientWidth) * 10) / 10); a.swipe.classList.remove('led'); a.swipe.scrollLeft = 0; return x; }), [0.5, 0.5]);
    await p.waitForFunction(() => unposted.state.i === 0);
    assert.deepEqual(await at(), [0, 0, 0, null]);
    await p.keyboard.press('ArrowRight');
    assert.deepEqual(await at(), [1, 1, 1, null]);
    await p.click('#joined');
    await swipe('b', 2);
    assert.deepEqual(await at(), [1, 2, 1, 2]);
    await p.waitForFunction(() => location.hash === '#a=night&b=three&v=both&i=2,3');
    await swipe('a', 6);
    assert.deepEqual(await at(), [6, 2, 6, 2]);
    await p.evaluate(() => unposted.flip());                                             // from both of them this is A by itself
    await p.evaluate(() => { unposted.set({ side: 'b' }); return rest(); });
    assert.deepEqual(await p.evaluate(() => { const s = views()[0].swipe; return [s.many, Math.round(s.scrollLeft / s.clientWidth)]; }), [3, 2], 'each keeps its own');
    await p.click('#joined');
    assert.deepEqual(await p.evaluate(() => [unposted.state.i, unposted.state.j, unposted.state.side]), [2, null, 'b'], 'and joined, both are where the one is that is seen');
  },

  async 'one long picture is cut where the next one begins, and is a post like any other'({ open }) {
    const p = await open(`${TOOL}#a=queue&i=4`, PHONE);
    await p.waitForFunction(() => { const s = views()[0].swipe; return s?.children.length === 10 && [...s.children].every((i) => i.there && i.naturalWidth === 1080 && i.naturalHeight === 1440); });
    // to the dot: what is seen of the fourth is what the long one has there, from its first column to its last
    assert.deepEqual(await p.evaluate(async () => {
      const long = new Image(), f = unposted.list.designs.find((d) => d.id === 'queue').post.files[3], dots = (i, x) => { const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1440 }), g = c.getContext('2d'); g.drawImage(i, -x, 0); return g.getImageData(0, 0, 1080, 1440).data; };
      long.src = f.src.startsWith('blob:') || f.src.includes('/') ? f.src : `files/${f.src}`;
      await long.decode();
      const a = dots(long, 3240), b = dots(views()[0].swipe.children[3], 0);
      let off = 0;
      for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1) off++;
      return [long.naturalWidth, off, f.part.join()];
    }), [10800, 0, '3,10']);
    // on the strip nothing lies between them, and in somebody else's grid it has its little picture
    await p.evaluate(() => { unposted.set({ screen: 'strip' }); return rest(); });
    assert.deepEqual(await p.evaluate(() => [views()[0].swipe.children.length >= 10, unposted.state.i]), [true, 3]);
    await p.evaluate(() => { unposted.set({ a: 'tide', screen: 'grid' }); return rest(); });
    await p.waitForFunction(() => [...document.querySelectorAll('#a .tile img')].every((i) => i.naturalWidth > 100));
  },

  async 'every picture of a post is looked through, and the cuts between them; what was found is a tap away'({ open }) {
    const p = await open(`${TOOL}#a=night&s=post`, PHONE);
    await p.waitForFunction(() => unposted.finds.has('night'), null, { timeout: LIMIT * 4 });
    const all = await p.evaluate(() => unposted.finds.get('night').map(({ why, name, screen, i, pics, says, at }) => ({ why, name, screen, i, pics, says, at }))), some = all.find((f) => f.name && f.pics.length > 1 && f.pics.length < 10);
    assert.deepEqual(all.filter((f) => f.at === 'The cuts').map((f) => [f.screen, f.i, f.says]), [['strip', 3, 'Nothing runs across from 4 to 5.']]);
    assert.ok(some && some.i === some.pics[0] - 1, JSON.stringify(all));
    await p.waitForFunction(() => unposted.list.designs.every((d) => unposted.finds.has(d.id)), null, { timeout: LIMIT * 8 });
    assert.deepEqual(await p.evaluate(() => [unposted.finds.get('three').some((f) => f.at === 'The cuts'), unposted.finds.get('tide').every((f) => !f.pics)]), [false, true], 'three pictures with everything lined up, and one that is alone');
    await p.evaluate(() => { unposted.set({ a: 'night', b: '' }); return rest(); });
    // the marks are those of the picture that is seen
    const bad = async (i) => p.evaluate(async (i) => { unposted.set({ screen: 'post', marks: true, i }); await rest(); return document.querySelectorAll('#a .marks .bad').length; }, i), many = [];
    for (let i = 0; i < 10; i++) many.push(await bad(i));
    assert.ok(new Set(many).size > 1, `${many}`);
    await p.evaluate(() => { const s = views()[0].swipe; s.scrollLeft = s.clientWidth * 3; });
    await p.waitForFunction((n) => unposted.state.i === 3 && document.querySelectorAll('#a .marks .bad').length === n, many[3]);
    // the one about the cuts opens the strip there, with its cuts drawn
    await p.tap('#open');
    await p.evaluate(() => rest());
    await p.evaluate(() => [...document.querySelectorAll('[data-act="find"]')].at(-1).click());
    await p.evaluate(() => rest());
    assert.deepEqual(await p.evaluate(() => [unposted.state.screen, unposted.state.i, unposted.state.marks, unposted.views[0].root.classList.contains('cuts')]), ['strip', 3, true, true]);
    // on a website, of posts that are only an example: those that are looked at, and no others are fetched for it
    const q = await open(`${SITE}#a=tide`, PHONE), done = () => q.evaluate(() => [...unposted.finds.keys()].sort().join());
    await q.waitForFunction(() => unposted.finds.has('tide'), null, { timeout: LIMIT * 4 });
    await wait(400);
    assert.equal(await done(), 'tide');
    await q.evaluate(() => unposted.set({ a: 'three' }));
    await q.waitForFunction(() => unposted.finds.has('three'), null, { timeout: LIMIT * 4 });
    assert.equal(await done(), 'three,tide');
  },

  async 'a post goes to the phone in one go: its files as they are, in their order, straight from a tap'({ open }) {
    const p = await open(`${TOOL}#a=night&s=strip`, PHONE), label = () => p.evaluate(() => document.querySelector('#off .go')?.textContent ?? ''), said = () => p.evaluate(() => { const t = document.getElementById('toast'); return t.classList.contains('up') ? t.textContent : ''; });
    if (!(await p.evaluate(() => matchMedia('(pointer: coarse)').matches))) return 'no finger here';
    // a stand-in for the phone's own sheet, which no test can press
    await p.evaluate(() => {
      window.shared = [];
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: (o) => o.files.length > 0 });
      Object.defineProperty(navigator, 'share', { configurable: true, value: ({ files }) => { shared.push(files); return window.answer?.() ?? Promise.resolve(); } });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.copied = t; } } });
      const get = window.fetch;
      window.fetch = async (...a) => { if (/night-post-07/.test(a[0])) await new Promise((r) => { window.seventh = r; }); return get(...a); };
      unposted.set({ screen: 'sheet' });
    });
    await p.waitForFunction(() => document.querySelector('#off .go').textContent === '9 of 10');
    await p.tap('#off .go');
    assert.equal(await p.evaluate(() => { seventh(); return shared.length; }), 0, 'not before all of them are there');
    await p.waitForFunction(() => document.querySelector('#off .go').textContent === 'Save all 10');
    await p.tap('#off .go');
    const got = await p.evaluate(async () => Promise.all(shared[0].map(async (f) => [f.name, f.type, f.lastModified - shared[0][0].lastModified, [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map((n) => n.toString(16).padStart(2, '0')).join('')])));
    assert.deepEqual(got, Array.from({ length: 10 }, (_, i) => { const n = String(i + 1).padStart(2, '0'); return [`night-${n}.png`, 'image/png', i * 1000, createHash('sha256').update(readFileSync(join(BAKERY, `night-post-${n}.png`))).digest('hex')]; }));
    // somebody who thinks better of it hears nothing; a phone that says no is said so
    await p.waitForFunction(() => !document.getElementById('toast').classList.contains('up'));
    await p.evaluate(() => { window.answer = () => Promise.reject(new DOMException('', 'AbortError')); });
    await p.tap('#off .go');
    await wait(200);
    assert.deepEqual([await said(), await p.evaluate(() => shared.length)], ['', 2]);
    await p.evaluate(() => { window.answer = () => Promise.reject(new DOMException('', 'NotAllowedError')); });
    await p.tap('#off .go');
    await p.waitForFunction(() => /Tap once more/.test(document.getElementById('toast').textContent));
    await p.tap('#off .second');
    await p.waitForFunction(() => document.getElementById('toast').textContent === 'The caption is copied');
    assert.ok(await p.evaluate(() => copied && copied === unposted.list.designs.find((d) => d.id === 'night').caption));
    // a file that can't be fetched: it says so, and tries again with the next tap
    await p.evaluate(() => { const get = window.fetch; let once = true; window.fetch = (...a) => (once && /three-loaves-post-2/.test(a[0]) ? ((once = false), Promise.resolve(new Response('', { status: 404 }))) : get(...a)); window.answer = null; unposted.set({ a: 'three' }); });
    await p.waitForFunction(() => document.querySelector('#off .go').textContent === 'Save all 3');
    await p.tap('#off .go');
    await p.waitForFunction(() => /^Picture 2 can’t be fetched\. Tap once more$/.test(document.getElementById('toast').textContent));
    await p.waitForFunction(() => document.querySelector('#off .go').textContent === 'Save all 3' && !document.querySelector('#off .go').ariaBusy);
    await p.tap('#off .go');
    await p.waitForFunction(() => shared.at(-1).map((f) => f.name).join() === 'three-01.png,three-02.png,three-03.png');
    // one that is cut from a long picture, and a film; not while two are looked at, and not where a phone wouldn't let it
    await p.evaluate(() => { window.answer = null; unposted.set({ a: 'queue' }); });
    await p.waitForFunction(() => document.querySelector('#off .go').textContent === 'Save all 10');
    await p.tap('#off .go');
    assert.deepEqual(await p.evaluate(() => shared.at(-1).map((f) => f.name).filter((_, i) => i % 9 === 0)), ['queue-01.png', 'queue-10.png']);
    await p.evaluate(() => { unposted.set({ a: 'waves', screen: 'reel' }); document.getElementById('open').click(); });
    await p.waitForFunction(() => document.querySelector('#inside [data-act="off"]')?.textContent === 'Save the film');
    await p.evaluate(() => document.querySelector('#inside [data-act="off"]').click());
    assert.deepEqual(await p.evaluate(() => shared.at(-1).map((f) => [f.name, f.type, f.size > 1e5])), [['waves-reel.mp4', 'video/mp4', true]]);
    await p.evaluate(() => { document.getElementById('shut').click(); unposted.set({ a: 'night', b: 'queue', side: 'both', screen: 'sheet' }); });
    assert.equal(await p.evaluate(() => document.getElementById('off').hidden), true);
    await p.evaluate(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }); Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false }); unposted.set({ b: '', side: 'a' }); });
    assert.deepEqual(await p.evaluate(() => [document.querySelector('#off p').textContent, [...document.querySelectorAll('#off button')].map((b) => b.textContent)]), ['To save all 10 at once, a phone wants an address that begins with https.', ['Copy caption']]);
    assert.equal(await label(), 'Copy caption');
  },

  async 'and on a computer into the downloads'({ open }) {
    const p = await open(`${TOOL}#a=three&s=sheet`, WIDE), got = [];
    p.on('download', (d) => got.push(d.suggestedFilename()));
    assert.equal(await p.evaluate(() => document.querySelector('#inside [data-act="off"]').textContent), 'Save all 3');
    await p.click('#inside [data-act="off"]');
    await p.waitForFunction(() => document.getElementById('toast').textContent === '3 files are in your downloads');
    for (let i = 0; i < 40 && got.length < 3; i++) await wait(50);
    assert.deepEqual(got, ['three-01.png', 'three-02.png', 'three-03.png']);
  },

  async 'a strip and a sheet: all of them at once, and from there to any one'({ open }) {
    const p = await open(`${TOOL}#a=night&i=4&s=strip`, PHONE), tabs = () => p.evaluate(() => [...document.querySelectorAll('#screens button')].map((b) => b.textContent).join()), tap = async (sel) => { const b = await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); await p.touchscreen.tap(...b); await wait(420); await p.evaluate(() => rest()); };
    assert.equal(await tabs(), 'Feed,Opened,Story,Grid,Reel,Strip,Sheet');
    const lies = () => p.evaluate(() => { const v = views()[0], s = v.swipe, r = s.getBoundingClientRect(), all = [...s.children].slice(0, 10).map((e) => e.getBoundingClientRect()); return { wide: [Math.round(r.left), Math.round(r.right)], gaps: all.slice(1).map((b, i) => Math.round((b.left - all[i].right) * 100) / 100), mid: Math.round(all[unposted.state.i].left + all[unposted.state.i].width / 2), many: all.filter((b) => b.left < innerWidth && b.right > 0).length, whole: all.map((b) => b.width / b.height).every((x) => Math.abs(x - 0.75) < 0.01) }; });
    assert.deepEqual(await lies(), { wide: [0, 402], gaps: Array(9).fill(0), mid: 201, many: 3, whole: true }, 'from edge to edge, nothing between two of them, the fourth in the middle');
    await p.evaluate(() => { const v = views()[0].swipe; v.scrollLeft = 1400; });
    await p.waitForFunction(() => unposted.state.i === 6 && location.hash === '#a=night&s=strip&i=7');
    assert.equal(await p.evaluate(() => views()[0].swipe.scrollLeft), 1400, 'it stays where it is left');
    // closer: a finger pushes it along, further than its window is
    await p.evaluate(FINGERS);
    await p.evaluate(async () => { unposted.set({ i: 3 }); await rest(); unposted.pair.look({ z: 2, x: 0, y: 0 }, { plain: true }); });
    const x = await p.evaluate(async () => { const s = views()[0].swipe, was = s.scrollLeft; for (let i = 0; i < 4; i++) { await pull([350, 300], [50, 300], 90); await rest(); } return [was, s.scrollLeft, unposted.pair.close]; });
    assert.ok(x[1] > x[0] + 500 && x[2], `pushed along: ${x}`);
    await p.evaluate(async () => { unposted.pair.far(); await rest(); });
    assert.ok(Math.abs((await p.evaluate(() => views()[0].swipe.scrollLeft)) - x[1]) < 2, 'and seen whole again it is where it was pushed to');
    // a tap opens that one in the feed, also one at the edge
    await p.evaluate(() => { unposted.set({ i: 3 }); return rest(); });
    const right = await p.evaluate(() => { const r = views()[0].swipe.children[4].getBoundingClientRect(); return [r.left + 30, r.top + 80]; });
    await p.touchscreen.tap(...right);
    await wait(420);
    assert.deepEqual(await p.evaluate(async () => { await rest(); const s = views()[0].swipe; return [unposted.state.screen, unposted.state.i, Math.round(s.scrollLeft / s.clientWidth), s.className, s.children[0].style.cssText]; }), ['home', 4, 4, 'swipe', '']);
    // a sheet: all ten on one page, with a star for each
    await p.keyboard.press('7');
    await p.evaluate(() => rest());
    assert.deepEqual(await p.evaluate(() => { const s = document.getElementById('stage').getBoundingClientRect(), all = [...views()[0].swipe.children].slice(0, 20).map((e) => e.getBoundingClientRect()); return [all.length, all.every((b) => b.left >= s.left && b.right <= s.right + 0.5 && b.top >= s.top && b.bottom <= s.bottom + 0.5 && b.width > 40), views()[0].swipe.querySelector('.now').textContent]; }), [20, true, '5']);
    await tap('#a .nth[data-nth="3"]');
    await tap('#a .nth[data-nth="8"]');
    assert.deepEqual(await p.evaluate(() => [unposted.state.picks, document.querySelectorAll('#a .nth.on').length, document.getElementById('toast').textContent, unposted.state.screen]), [['night/3', 'night/8'], 2, 'Picked: Saturday night (slide 8)', 'sheet']);
    await tap('#a .swipe > :nth-child(9)');
    assert.deepEqual(await p.evaluate(() => [unposted.state.screen, unposted.state.i]), ['home', 8]);
    // the star over the post is for all of it, and a moment later may be for this one alone
    await tap('#star');
    assert.deepEqual(await p.evaluate(() => [unposted.state.picks.at(-1), document.querySelector('#toast button').textContent]), ['night', 'Only slide 9']);
    await tap('#toast button');
    assert.deepEqual((await state(p)).picks, ['night/3', 'night/8', 'night/9']);
    // two strips, one above the other, moved as one; and what has only one picture has no strip
    await p.evaluate(() => { unposted.set({ screen: 'strip', b: 'three', side: 'both', i: 1, marks: true }); return rest(); });
    const [a, b] = await p.evaluate(() => views().map((v) => { const r = v.swipe.getBoundingClientRect(); return [r.left, r.width, r.top, r.bottom]; }));
    assert.ok(a[0] === 0 && a[1] === 402 && b[0] === 0 && b[2] > a[3], JSON.stringify([a, b]));
    assert.ok(await p.evaluate(() => getComputedStyle(document.querySelector('#a .seam')).display === 'block'), 'the cuts are marked');
    await p.evaluate(async () => { const [v, w] = views(); unposted.pair.leads(v); v.swipe.scrollLeft = v.form.wide * 1.5; await new Promise((r) => setTimeout(r, 300)); window.__two = [v, w].map((v) => v.swipe.scrollLeft / v.form.wide); });
    const two = await p.evaluate(() => __two);
    assert.ok(Math.abs(two[0] - two[1]) < 0.02 && two[0] > 1.4, `as far along as each other: ${two}`);
    await p.evaluate(() => { unposted.set({ a: 'tide', b: '', side: 'a', screen: 'home' }); return rest(); });
    await p.evaluate(() => { unposted.set({ screen: 'strip' }); return rest(); });
    assert.equal((await state(p)).a, 'three', 'the first that has several');
  },

  async 'without GSAP, and for who wants less movement, every change is a plain one'({ open }) {
    for (const how of [{ gone: true }, { reducedMotion: 'reduce' }]) {
      const p = await open(TOOL, { ...WIDE, ...how });
      for (const js of ["unposted.set({ screen: 'story' })", "unposted.set({ on: 'duo-open' })", "unposted.set({ b: 'seven', side: 'both' })", "unposted.set({ dark: true })", "unposted.set({ b: '', side: 'a', a: 'three', screen: 'home' })"]) {
        await p.evaluate(js);
        const [v] = await p.evaluate(() => lies());
        assert.ok(v.layers === 1 && v.r <= v.W + 1 && v.b <= v.H + 1, `${js}: ${JSON.stringify(v)}`);
        assert.equal(await p.evaluate(() => unposted.views.some((v) => v.body.going || v.pixels.on)), false);
      }
      assert.equal((await p.evaluate(() => lies())).length, 1);
    }
  },

  async 'a film plays, and goes on through a change of device'({ open, plays }) {
    if (!plays) return 'this one has no H.264';
    const p = await open(`${TOOL}#a=waves&s=reel`, PHONE), at = () => p.evaluate(() => { const v = document.querySelector('#a flick-video').shadowRoot.querySelector('video'); return [v.currentTime, v.paused, (window.__v ??= v) === v]; });
    await p.waitForFunction(() => document.querySelector('#a flick-video')?.shadowRoot?.querySelector('video')?.currentTime > 0.2, null, { timeout: 12000 });
    const [a] = await at();
    await p.evaluate(() => { unposted.set({ on: 'android' }); });
    await wait(700);
    const [b, paused, same] = await at();
    assert.ok(same && !paused && b !== a, `${a} → ${b}, ${paused ? 'paused' : 'going'}, ${same ? 'the same' : 'another one'}`);
  },

  async 'the sound of a film: a tap turns it on, it holds for the next one, and a silent film has no button'({ open, plays }) {
    if (!plays) return 'this one has no H.264';
    const dir = mkdtempSync(join(tmpdir(), 'unposted-hum-')), hum = join(here, 'test/hum-reel.mp4');
    for (const [from, to] of [[hum, 'hum-reel.mp4'], [hum, 'tone-reel.mp4'], [join(BAKERY, 'waves-reel.mp4'), 'waves-reel.mp4'], [join(BAKERY, 'tide-post.png'), 'tide-post.png']]) cpSync(from, join(dir, to));
    const mine = await serve({ where: [dir] });
    try {
      const p = await open(`http://127.0.0.1:${mine.port}/#a=hum&s=reel`, PHONE), LIMITED = { timeout: LIMIT };
      const stands = (id, muted, there) => p.waitForFunction(([id, muted, there]) => {
        const f = [...document.querySelectorAll('#a flick-video')].find((f) => !f.closest('.under')), v = f?.shadowRoot.querySelector('video');
        return unposted.state.a === id && v && !v.paused && v.currentTime > 0.2 && v.muted === muted && document.getElementById('ear').hidden === !there && (!there || document.getElementById('ear').ariaPressed === `${!muted}`);
      }, [id, muted, there], LIMITED);
      await stands('hum', true, true);
      await p.tap('#ear');
      await stands('hum', false, true);
      await p.evaluate(() => unposted.set({ a: 'tone' }));
      await stands('tone', false, true);
      await p.evaluate(() => unposted.set({ a: 'waves' }));
      await stands('waves', false, false);
      await p.evaluate(() => unposted.set({ a: 'tide', screen: 'home' }));
      await p.waitForFunction(() => document.getElementById('ear').hidden, null, LIMITED);
      await p.evaluate(() => unposted.set({ a: 'hum', screen: 'reel', full: true }));
      await stands('hum', false, true);
      await p.tap('#ear');
      await stands('hum', true, true);
      await p.keyboard.press('v');
      await stands('hum', false, true);
    } finally { mine.close(); rmSync(dir, { recursive: true, force: true }); }
  },

  async 'a visitor’s own pictures: in, named, kept, one to swipe, out again; and nothing is sent'({ open }) {
    const p = await open(SITE, { ...PHONE, acceptDownloads: true }), asked = [], said = () => p.evaluate(() => unposted.list.designs.map((d) => [d.name, ...['post', 'story', 'reel'].filter((k) => d[k]).map((k) => `${k} ${d[k].files.length}`)]));
    assert.deepEqual(await p.evaluate(() => [unposted.list.demo, document.title]), [true, 'Unposted: see it before you post it']);
    const files = ['tide-post.png', 'seven-post.png', 'tide-story.png'].map((f, i) => ({ name: ['menu-post.png', 'IMG_2041.PNG', 'menu-story.png'][i], mimeType: 'image/png', buffer: readFileSync(join(BAKERY, f)) }));
    p.on('request', (q) => { if (!/^(blob|data):|\/icon\.svg$/.test(q.url())) asked.push(`${q.method()} ${q.url()}`); });
    const [choose] = await Promise.all([p.waitForEvent('filechooser'), p.tap('.thumb.mine')]);
    await p.evaluate(() => { const of = HTMLImageElement.prototype, quick = of.decode; of.decode = async function () { await new Promise((r) => { setTimeout(r, 700); }); return quick.call(this); }; window.__quick = () => { of.decode = quick; }; });
    await choose.setFiles([...files, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') }]);
    await p.waitForFunction(() => /^Taking them in: 2 of 4$/.test(document.getElementById('toast').textContent) && document.getElementById('toast').classList.contains('up'));
    await p.evaluate(() => __quick());
    await p.waitForFunction(() => unposted.list.yours && /notes\.txt/.test(document.getElementById('toast').textContent), null, { timeout: LIMIT });
    await p.evaluate(() => rest());
    assert.deepEqual(await said(), [['Menu', 'post 1', 'story 1'], ['Picture 2', 'post 1']]);
    await p.tap('#open');
    await wait(500);
    await p.fill('[data-said="name"]', 'The new menu');
    await p.fill('[data-said="caption"]', 'From Friday.');
    await p.fill('[data-said="account"]', 'my.cafe');
    assert.match(await p.textContent('#a .layer'), /my\.cafe[\s\S]*From Friday\./);
    await wait(300);
    assert.deepEqual(asked, [], 'nothing was asked for or sent while they went in');
    await p.reload();
    await ready(p);
    assert.deepEqual((await said()).map(([n]) => n), ['The new menu', 'Picture 2']);
    assert.match(await p.textContent('#a .layer'), /my\.cafe[\s\S]*From Friday\./);
    await p.evaluate(() => document.querySelector('[data-act="swipe"]').click());
    await p.waitForFunction(() => unposted.list.designs.some((d) => d.post?.files.length === 2));
    await p.evaluate(() => document.querySelector('[data-act="swipe"]').click());
    await p.waitForFunction(() => unposted.list.designs.every((d) => (d.post?.files.length ?? 0) < 2));
    await p.evaluate(() => document.querySelector('[data-act="remove"]').click());
    await p.waitForFunction(() => unposted.list.designs.length === 1);
    await p.evaluate(() => document.querySelector('[data-act="clear"]').click());
    await p.waitForFunction(() => unposted.list.demo);
    await p.evaluate(() => rest());
    assert.deepEqual((await state(p)).a, 'tide');
    assert.ok(asked.every((x) => x.startsWith(`GET ${SITE}`)), `only the page's own files: ${asked}`);
    const wall = () => new Promise((r) => { document.addEventListener('securitypolicyviolation', (e) => r(e.effectiveDirective)); fetch('https://example.com/asked').catch(() => {}); setTimeout(() => r('it went'), 4000); });
    assert.equal(await p.evaluate(wall), 'connect-src', 'and the browser itself lets nothing be sent');
  },

  async 'a visitor’s own film: it plays, is kept, and plays again'({ open, plays }) {
    const p = await open(SITE, PHONE), runs = () => p.waitForFunction(() => { const v = document.querySelector('#a video') ?? document.querySelector('#a flick-video')?.shadowRoot?.querySelector('video'); return v?.currentTime > 0.3 && v.currentSrc.startsWith('blob:'); });
    const [choose] = await Promise.all([p.waitForEvent('filechooser'), p.tap('.thumb.mine')]);
    await choose.setFiles({ name: 'waves.mp4', mimeType: 'video/mp4', buffer: readFileSync(join(BAKERY, 'waves-reel.mp4')) });
    if (!plays) return p.waitForFunction(() => /waves\.mp4 is of a kind this browser can’t play/.test(document.getElementById('toast').textContent)).then(() => 'said that it can’t');
    await p.waitForFunction(() => unposted.list.yours);
    assert.deepEqual(await p.evaluate(() => [unposted.list.designs.map((d) => d.name), unposted.state.screen]), [['Waves'], 'reel']);
    await runs();
    await p.reload();
    await ready(p);
    await runs();
  },

  async 'the page as plain files: first words that go at a touch, no warnings, the same views, also without the \/ behind its folder'({ open }) {
    const p = await open(`${SITE}../posts`, PHONE), asked = [];
    p.on('request', (q) => asked.push(q.url()));
    assert.match(await p.evaluate(() => document.baseURI), /\/posts\/page-[0-9a-f]{8}\/$/);
    await p.waitForFunction(() => !document.getElementById('says').hidden, null, { timeout: LIMIT });
    assert.equal(await p.textContent('#says'), 'Tap these to see each one.');
    await p.tap('.thumb[data-id="seven"]');
    await p.evaluate(() => rest());
    assert.equal(await p.evaluate(() => document.getElementById('says').hidden), true);
    assert.equal((await state(p)).a, 'seven');
    await p.tap('#screens [data-s="story"]');
    await p.evaluate(() => rest());
    await p.tap('#open');
    await wait(400);
    assert.deepEqual(await p.evaluate(() => [!!document.querySelector('[data-act="marks"]'), document.getElementById('chip').hidden, unposted.finds.size]), [false, true, 0]);
    assert.match(await p.evaluate(() => location.href), /\/posts#a=seven&s=story$/);
    assert.ok(asked.every((u) => /^(blob|data):/.test(u) || u.includes('/posts/page-')), asked.join());
    await p.reload();
    await ready(p);
    assert.deepEqual([(await state(p)).a, (await state(p)).screen], ['seven', 'story']);
  },

  /* ---- The page that explains it ---- */
  async 'the page about it, every step at every width: the device is in sight, and never over the words'({ open }) {
    const sizes = [[320, 568], [375, 600], [402, 720], [466, 560], [669, 830], [844, 390], [951, 560], [1300, 800], [1728, 1050]];
    await Promise.all([1, 2, 3].map(async () => {
      for (let j; (j = sizes.shift()); ) {
        const [width, height] = j, p = await open(ABOUT, { viewport: { width, height }, reducedMotion: 'reduce' });
        assert.equal(await p.evaluate(() => [...document.querySelectorAll('#screens button')].map((b) => b.dataset.v).join()), 'home,post,story,grid,reel', 'the places on Instagram, and nothing else');
        for (const [id, i] of await p.evaluate(() => about.cards.flatMap((c) => Array.from({ length: Math.max(1, c.n) }, (_, i) => [c.id, i])))) {
          const got = await p.evaluate(async ([id, i]) => {
            const c = about.cards.find((c) => c.id === id);
            about.go(c, i, 'instant');
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            await rest();
            const w = c.el.querySelector('.words').getBoundingClientRect(), at = about.look();
            return { at: [at.card.id, at.i], on: lies(), w: { x: w.left, y: w.top, r: Math.max(...[...c.el.querySelectorAll('.words *')].map((e) => e.getBoundingClientRect().right)), b: w.bottom }, wide: document.documentElement.scrollWidth, bad: __bad };
          }, [id, i]), where = `${id} ${i} at ${width} × ${height}: ${JSON.stringify(got)}`;
          assert.deepEqual(got.at, [id, i], where);
          assert.deepEqual(got.bad, [], where);
          assert.ok(got.wide <= width && got.w.r <= width + 1, `wider than the window, ${where}`);
          assert.ok(got.w.y >= 0 && got.w.b <= height, `words out of sight, ${where}`);
          assert.equal(got.on.length, id === 'two' && i === 0 ? 2 : 1, where);
          for (const v of got.on) {
            assert.ok(v.x >= -1 && v.y >= -1 && v.r <= width + 1 && (id === 'top' ? v.y < height - 60 : v.b <= height + 1) && v.r - v.x > 90, `the device isn't in sight, ${where}`);
            assert.ok(v.b <= got.w.y + 1 || v.x >= got.w.x + 1 && v.x >= got.w.r - 1 || v.y >= got.w.b - 1, `over the words, ${where}`);
          }
        }
      }
    }));
  },

  async 'the page about it is worked by hand as well as by scrolling'({ open, plays }) {
    const p = await open(ABOUT, PHONE), at = () => p.evaluate(async () => { for (let y = -1, n = 0; n < 5; await new Promise((r) => setTimeout(r, 60))) { n = scrollY === y ? n + 1 : 0; y = scrollY; } await rest(); const l = about.look(); return [l.card.id, l.i, lies().map((v) => v.dev).join()]; });
    const to = (id, i = 0) => p.evaluate(([id, i]) => about.go(about.cards.find((c) => c.id === id), i, 'instant'), [id, i]).then(at);
    assert.deepEqual(await to('devices'), ['devices', 0, 'iphone']);
    await p.tap('#devices [data-v="desktop"]');
    assert.deepEqual(await at(), ['devices', 6, 'desktop']);
    assert.equal(await p.textContent('#device'), 'Desktop 1440 × 900 points');
    await p.touchscreen.tap(200, 200);                                                    // on the device itself: the next one, and after the last the first
    assert.deepEqual(await at(), ['devices', 0, 'iphone']);
    await to('screens');
    await p.tap('#screens [data-v="grid"]');
    assert.deepEqual((await at()).slice(0, 2), ['screens', 3]);
    await to('two', 1);
    await p.tap('#ab [data-v="both"]');
    assert.deepEqual(await at(), ['two', 0, 'iphone,iphone']);
    await p.tap('#ab [data-v="b"]');
    assert.deepEqual(await at(), ['two', 2, 'iphone']);
    await to('covered', 1);
    assert.match(await p.textContent('#found'), /name/);
    assert.ok(await p.evaluate(() => document.querySelectorAll('#stage .marks .bad').length));
    await to('room');
    await p.evaluate(() => { const i = document.getElementById('room'); i.value = 8; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await at();
    assert.match(await p.textContent('#much'), /^[78] %$/);
    assert.equal(await p.textContent('#clear'), 'Nothing is covered any more.');
    // what leads to something further down on the page does, once and again, and so does a link from elsewhere: to the film, or where there is none to the next part
    const link = '.top a[href*="#"]', hash = await p.evaluate((l) => document.querySelector(l).hash, link), top = (q) => q.evaluate(async (id) => { await new Promise((r) => setTimeout(r, 400)); return [location.pathname, location.hash, Math.round(document.querySelector(id).getBoundingClientRect().top)]; }, hash);
    for (let i = 0; i < 2; i++) {
      await to('top');
      await p.tap(link);
      assert.deepEqual(await top(p), ['/unposted/about', hash, 0]);
    }
    assert.deepEqual(await top(await open(`${ABOUT}/${hash}`, PHONE)), ['/unposted/about/', hash, 0]);
    // and the film runs for whoever asked for it, also when its player isn't there yet
    if (hash === '#film' && plays) for (const slow of [null, /\/flick-[0-9a-f]+\.js$/]) {
      const q = await open(ABOUT, { ...PHONE, ...(slow ? { slow } : {}) });
      await q.tap(link);
      await q.waitForFunction(() => document.querySelector('#film flick-video').currentTime > 0.4);
    }
  },

  async 'the page about it without movement, without GSAP, and without any script at all'({ open, bare }) {
    for (const how of [{ gone: true }, { reducedMotion: 'reduce' }]) {
      const p = await open(ABOUT, { ...PHONE, ...how });
      for (const [id, i] of [['devices', 4], ['screens', 3], ['two', 0], ['films', 0], ['yours', 0]]) {
        const got = await p.evaluate(async ([id, i]) => { about.go(about.cards.find((c) => c.id === id), i, 'instant'); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); return [views().some((v) => v.body.going || v.pixels.on || v.layers.length > 1), lies().length]; }, [id, i]);
        assert.deepEqual(got, [false, id === 'two' ? 2 : 1], `${id} ${i}, ${JSON.stringify(how)}`);
      }
    }
    // the picture that stands in for the device until the script is there is where the device then stands
    for (const size of [PHONE, WIDE, { viewport: { width: 669, height: 830 } }]) {
      const q = await bare(ABOUT, size), still = await q.evaluate(() => { const i = document.querySelector('.top .spot img'), r = i.getBoundingClientRect(), k = Math.min(r.width / i.naturalWidth, r.height / i.naturalHeight); return [r.left + (r.width - i.naturalWidth * k) / 2, r.top + (r.height - i.naturalHeight * k) / 2, i.naturalWidth * k].map(Math.round); });
      const [v] = await (await open(ABOUT, { ...size, reducedMotion: 'reduce' })).evaluate(() => lies());
      for (const [a, b, off] of [[still[0] + still[2] / 2, (v.x + v.r) / 2, 1.5], [still[1], v.y, 1.5], [still[2], v.r - v.x, 8]]) assert.ok(Math.abs(a - b) <= off, `the still at ${still}, the device at ${[v.x, v.y, v.r - v.x].map(Math.round)}, in ${JSON.stringify(size.viewport)}`);
      const seen = await q.evaluate(() => [[...document.querySelectorAll('h1, h2, h3')].every((h) => h.getBoundingClientRect().height > 20), document.documentElement.scrollWidth <= innerWidth, getComputedStyle(document.querySelector('.control')).display]);
      assert.deepEqual(seen, [true, true, 'none']);
    }
  },

  async 'what is chosen on the page about it is there in the tool'({ open }) {
    const p = await open(ABOUT, PHONE);
    await p.evaluate(() => { about.go(about.cards.find((c) => c.id === 'yours'), 0, 'instant'); return rest(); });
    const [no] = await Promise.all([p.waitForEvent('filechooser'), p.tap('#mine')]);
    await no.setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') });
    await p.waitForFunction(() => document.getElementById('sorry').textContent.includes('notes.txt'));
    const [yes] = await Promise.all([p.waitForEvent('filechooser'), p.tap('#mine')]);
    await yes.setFiles({ name: 'menu-post.png', mimeType: 'image/png', buffer: readFileSync(join(BAKERY, 'tide-post.png')) });
    await p.waitForURL(SITE);
    await p.waitForFunction(() => window.unposted?.list?.yours);
    assert.deepEqual(await p.evaluate(() => unposted.list.designs.map((d) => d.name)), ['Menu']);
    await p.tap('#brand');                                                               // and the tool's mark leads back to the page
    await p.waitForURL(ABOUT);
  },
};

/* ---- Run ---- */
let wrong = 0;
await Promise.all(engines.map(async (engine) => {
  const b = engine === 'chromium' ? await pw.chromium.launch({ channel: 'chrome' }).catch(() => pw.chromium.launch()) : await pw[engine].launch();
  const some = await b.newPage(), plays = await some.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"') !== '');        // not every one of them has H.264
  await some.close();
  const jobs = Object.entries(CHECKS).filter(([n]) => !only.length || only.some((w) => n.startsWith(w))).filter((_, i) => i % parts === part - 1);
  await Promise.all([1, 2, 3].map(async () => {
    for (let j; (j = jobs.shift()); ) {
      const [name, fn] = j, all = [], bad = [], t = performance.now();
      const open = async (url, { gone, slow, vacant, ...o } = {}) => {
        const c = await b.newContext(engine === 'firefox' ? { ...o, isMobile: undefined } : o), p = await c.newPage();
        all.push(c);
        p.setDefaultTimeout(LIMIT);
        if (SLOW > 1 && engine === 'chromium') await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: SLOW });
        if (gone) await p.route('**/gsap.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
        if (slow) await p.route(slow, async (r) => { await wait(1300); await r.continue().catch(() => {}); });
        p.on('pageerror', (e) => bad.push(String(e)));
        p.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon')) bad.push(`${r.status()} ${r.url()}`); });       // not every engine says so by itself
        p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/preload|Range|favicon|autoplay|willReadFrequently|NetworkError when attempting|example\.com\/asked|scroll-linked positioning effect/i.test(m.text())) bad.push(m.text()); });
        await p.addInitScript(IN, LIMIT / 8000);
        await p.goto(url);
        if (!vacant) await ready(p);
        return p;
      };
      const bare = async (url, o = {}) => { const c = await b.newContext({ ...o, javaScriptEnabled: false, ...(engine === 'firefox' ? { isMobile: undefined } : {}) }), p = await c.newPage(); all.push(c); await p.goto(url, { waitUntil: 'load' }); return p; };
      try {
        const note = await fn({ open, bare, engine, plays });
        assert.deepEqual(bad, []);
        console.log(`ok    ${engine}: ${name}${note ? ` (${note})` : ''}, ${((performance.now() - t) / 1000).toFixed(1)} s`);
      } catch (e) { wrong++; console.log(`WRONG ${engine}: ${name}\n      ${String(e.message ?? e).split('\n').slice(0, 14).join('\n      ')}${bad.length ? `\n      ${bad.join('\n      ')}` : ''}`); }
      for (const c of all) await c.close().catch(() => {});
    }
  }));
  await b.close();
}));
tool.close();
things.close();
web.close();
web.closeAllConnections?.();
for (const dir of [site, shop]) rmSync(dir, { recursive: true, force: true });
console.log(wrong ? `${wrong} wrong` : 'All of it is right');
process.exit(wrong ? 1 : 0);
