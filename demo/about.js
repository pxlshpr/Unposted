// The page that explains it. One device stands still while cards slide by behind it, and it becomes what each of them is about. It is the tool itself,
// with its own controls; only that here scrolling works them. Where the page is scrolled to is all there is to know: a tap on a control scrolls there.

import { outline } from '../web/art.js';
import { bleed } from '../web/bleed.js';
import { judge, light, marks } from '../web/checks.js';
import { device } from '../web/devices.js';
import { SCREENS } from '../web/instagram.js';
import { glide, moves } from '../web/move.js';
import { Stage } from '../web/stage.js';
import { ahead } from '../web/view.js';

const $ = (id) => document.getElementById(id), root = document.documentElement, clamp = (x) => Math.min(1, Math.max(0, x));
const L = JSON.parse(document.getElementById('list').textContent), src = (f) => `demo/${f.src}`;
L.designs.push({ id: 'yours', name: 'Yours', post: { w: 1080, h: 1350, files: [{ src: 'yours.webp', film: false }] } });
const find = (id) => L.designs.find((d) => d.id === id), itemOf = (d, kind) => d[kind] ?? d.story ?? d.post ?? d.reel;

/* ---- What each card shows. n: how many things there are to see in it, one after the other; each takes `unit` of a screen's height to scroll by, or as
   many times that as `long` says ---- */
const PLACES = SCREENS.filter((s) => s.shows !== 'picture' && !s.many);                             // on Instagram
const FRESH = { a: 'tide', b: '', which: 'a', screen: 'home', on: 'iphone', marks: false, room: 0 };
const ON = ['iphone', 'iphone-small', 'android', 'duo', 'duo-open', 'tablet', 'desktop'], TWO = ['both', 'a', 'b'], TURNS = ['tide', 'seven', 'three'], MOST = 10;
let turn = 0;
const TALE = {
  top: { n: 0, shows: () => ({ a: TURNS[turn] }) },
  devices: { n: ON.length, unit: 0.27, shows: (i) => ({ on: ON[i] }) },
  screens: { n: PLACES.length, unit: 0.3, shows: (i) => ({ screen: PLACES[i].id }) },
  two: { n: 3, unit: 0.36, shows: (i) => ({ b: 'seven', which: TWO[i] }) },
  covered: { n: 2, unit: 0.3, long: [1, 2.2], shows: (i) => ({ screen: 'post', on: 'iphone-small', marks: i > 0 }) },
  room: { n: 1, unit: 0.8, shows: (i, p) => ({ screen: 'post', on: 'iphone-small', marks: true, room: MOST * clamp(p * 1.25) }) },
  films: { n: 1, unit: 0.25, shows: () => ({ a: 'waves', screen: 'reel' }) },
  yours: { n: 0, shows: () => ({ a: 'yours' }) },
};
const cards = [...$('tale').querySelectorAll('.part')].map((el) => { const c = { el, id: el.dataset.is, spot: el.querySelector('.spot'), ...TALE[el.dataset.is] }; c.long ??= Array(c.n).fill(1); c.all = c.long.reduce((a, b) => a + b, 0); return c; });
const before = (c, i) => c.long.slice(0, i).reduce((a, b) => a + b, 0) / (c.all || 1);                          // how far along a card its i-th thing begins, 0 to 1

/* ---- The device ---- */
let dusk = false;
const dark = () => dusk || matchMedia('(prefers-color-scheme: dark)').matches;
const lights = new Map(), pictures = new Map();
const picture = (d) => { const f = itemOf(d, 'post').files[0]; if (!pictures.has(f.src)) { const i = Object.assign(new Image(), { src: src(f) }); pictures.set(f.src, i.decode().then(() => i)); } return pictures.get(f.src); };
/** How bright the picture is where, with so much room at its edge: worked out once for each. */
function lit(d, room) {
  const id = `${d.id}|${Math.round(room)}`;
  if (!lights.has(id)) { lights.set(id, null); picture(d).then((i) => { lights.set(id, light(room >= 0.5 ? bleed(i, { room: Math.round(room), how: 'edge', x: 50, y: 50, to: '' }, 540) : i)); play(true); }); }
  return lights.get(id);
}

const stage = new Stage($('a'), $('b'), (view, side, s, how) => {
  const d = find(s[side]), kind = SCREENS.find((x) => x.id === s.screen).shows, it = itemOf(d, kind), all = it.files.map((f) => ({ ...f, src: src(f) })), files = s.screen === 'grid' ? all.slice(0, 1) : all;
  view.dev = device(s.on);
  view.framed = true;
  view.show({
    device: view.dev, screen: s.screen, dark: dark(), chrome: true, item: { w: it.w, h: it.h, files: files.map(() => 0) }, account: L.account, caption: d.caption || d.name, counts: { ...L.counts, ...d.counts }, ago: L.ago, sticker: d.sticker, time: '9:41',
    face: { id: files.map((f) => f.src).join('|'), files, ratio: it.w / it.h, alt: d.name, bleed: s.room ? { room: s.room, how: 'edge', x: 50, y: 50, to: '' } : null, little: () => null },
    tiles: s.screen !== 'grid' ? [] : [d, ...L.designs.filter((x) => x !== d && x.post && x.id !== 'yours')].map((x) => ({ src: x === d ? '' : src(x.post.files[0]), ours: x === d })),
  }, how);
  const p = s.marks ? lit(d, s.room) : null, sig = `${view.sig}|${s.marks}|${p && Math.round(s.room)}`;
  if (view.marked !== sig) { view.marked = sig; view.marks(s.marks ? marks(view.layer.over, p) : ''); }
});

/* ---- Where the page is scrolled to, and what that shows ---- */
let tops = [], at = { card: cards[0], i: 0, p: 0 }, shown = '';
function measure() {
  for (const c of cards) c.el.style.setProperty('--rest', `${Math.round(c.all * (c.unit ?? 0) * innerHeight)}px`);
  let y = $('tale').getBoundingClientRect().top + scrollY;
  tops = cards.map((c) => { const t = y; c.rest = parseFloat(getComputedStyle(c.el).marginBottom) || 0; y += c.el.offsetHeight + c.rest; return t; });
}
function look() {
  let k = 0;
  cards.forEach((_, j) => { if (j && tops[j] - scrollY < innerHeight * 0.5) k = j; });      // the next one has come half way up: from here on it is about that
  const card = cards[k], p = card.rest ? clamp((scrollY - tops[k]) / card.rest) : 0;
  return { card, p, i: Math.max(0, card.long.findLastIndex((_, i) => before(card, i) <= p + 1e-6)) };
}
function room(card) {
  const c = card.el.getBoundingClientRect(), r = card.spot.getBoundingClientRect();
  return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
}
/** Brings the device, and the control under the words, to what is scrolled to. */
function play(again = false, how = {}) {
  at = look();
  const s = { ...FRESH, ...at.card.shows(at.i, at.p) }, sig = JSON.stringify([at.card.id, s]);
  if (sig === shown && !again) return;
  const was = shown && JSON.parse(shown);
  shown = sig;
  stage.show(s.which, s, { way: was && was[1].a !== s.a ? [1, 0] : [0, 1], now: !!was && was[1].room > 0 && s.room > 0, ...how });
  stage.fit(room(at.card), { gap: innerWidth < 900 ? 12 : 40, most: 1.1, plain: how.plain });
  controls(s);
}

/* ---- The controls ---- */
$('devices').innerHTML = ON.map((id) => `<button data-v="${id}" aria-label="${device(id).name}">${outline(device(id), 0.8)}</button>`).join('');
$('screens').innerHTML = PLACES.map((s) => `<button data-v="${s.id}">${s.name}</button>`).join('');
const ROWS = [['devices', $('devices'), (s) => s.on, 'at-device'], ['screens', $('screens'), (s) => s.screen, 'at-line'], ['two', $('ab'), (s) => s.which, 'at-pill']];
function controls(s) {
  const { card } = at;
  for (const [id, row, of, mark] of ROWS) {
    if (card.id !== id) continue;
    for (const b of row.querySelectorAll('button')) { b.classList.toggle('on', b.dataset.v === of(s)); b.setAttribute('aria-pressed', b.dataset.v === of(s)); }
    glide(row, mark);
  }
  const d = device(s.on);
  if (card.id === 'devices') $('device').innerHTML = `${d.name} <span>${d.w} × ${d.h} points</span>`;
  if (card.id === 'screens') $('screen').textContent = PLACES.find((x) => x.id === s.screen).says;
  if (card.id === 'covered' || card.id === 'room') {
    const p = lit(find(s.a), s.room), bad = p ? judge(p, stage.one.layer.over).find((b) => b.name === 'the name') : null, el = card.id === 'covered' ? $('found') : $('clear');
    if (p) el.textContent = bad ? bad.says : 'Nothing is covered any more.';
    el.classList.toggle('bad', !!bad);
    el.classList.toggle('on', s.marks);
  }
  if (card.id === 'room') {
    const n = s.room / MOST, i = $('room');
    if (document.activeElement !== i || !i.matches(':active')) i.value = s.room;
    i.parentElement.style.cssText = `--at:${n * 100}%;--n:${n}`;
    $('much').textContent = `${Math.round(s.room)} %`;
  }
}
/** Scrolls to the i-th thing of a card. */
const go = (card, i, behavior = moves() ? 'smooth' : 'auto') => scrollTo({ top: tops[cards.indexOf(card)] + (card.rest * (before(card, i) + before(card, i + 1))) / 2, behavior });
for (const [id, row] of ROWS) row.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(cards.find((c) => c.id === id), [...row.querySelectorAll('button')].indexOf(b) === -1 ? 0 : id === 'two' ? TWO.indexOf(b.dataset.v) : [...row.querySelectorAll('button')].indexOf(b)); });
$('room').addEventListener('input', (e) => { const c = cards.find((c) => c.id === 'room'); scrollTo({ top: tops[cards.indexOf(c)] + (c.rest * Number(e.target.value)) / MOST / 1.25, behavior: 'instant' }); });
for (const c of cards) c.spot.addEventListener('click', () => {                          // a tap on the device: the next thing it can show
  if (c.id === 'yours') return choose();
  if (c.id === 'top') return next();
  if (c.n > 1) go(c, (at.i + 1) % c.n);
});

/* ---- At the top it goes through the posts by itself: the ship in the corner shoots the next one into place ---- */
let last = 0;
function next() {
  last = performance.now();
  turn = (turn + 1) % TURNS.length;
  const r = $('ship').getBoundingClientRect(), nose = [r.left + r.width / 2, r.bottom - 4];
  play(false, moves() && r.bottom > 0 ? { ship: { from: nose, to: nose } } : {});
}
setInterval(() => { if (at.card.id === 'top' && moves() && scrollY < 80 && performance.now() - last > 3300) next(); }, 300);

/* ---- Yours: they are put where the tool finds them, and that is where it goes on ---- */
function choose() {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*,video/*', multiple: true });
  i.style.display = 'none';
  document.body.append(i);                                                             // Safari lets go of one that isn't on the page
  i.onchange = async () => {
    const files = [...i.files];
    i.remove();
    if (!files.length) return;
    const { added, bad } = await (await import('../web/own.js')).add(files);
    if (added.length) location.href = './';
    else if (bad.length) { $('sorry').textContent = `${bad[0].name} ${bad[0].why.one}`; $('sorry').classList.add('on'); }
  };
  i.click();
}
$('mine').addEventListener('click', choose);

/* ---- The rest of the page ---- */
// A link to something on this page: it is gone to here, for a host may have written the address with a / more, and then it would be another page
document.addEventListener('click', (e) => {
  const a = e.target.closest('a'), there = a?.pathname === new URL('about', document.baseURI).pathname && $(a.hash.slice(1));
  if (!there || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  if (location.hash !== a.hash) location.hash = a.hash;
  there.scrollIntoView();
  const film = there.querySelector('flick-video');                                       // whoever asks for the film wants to see it run: a browser takes the tap for that as well
  if (film) customElements.get('flick-video') ? film.play() : customElements.whenDefined('flick-video').then(() => film.play());
});
for (const b of document.querySelectorAll('.codebox .copy, blockquote .go')) b.addEventListener('click', async () => {
  const text = b.parentElement.querySelector('code, p').textContent;
  try { await navigator.clipboard.writeText(text); } catch { const r = document.createRange(); r.selectNodeContents(b.parentElement.querySelector('code, p')); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand('copy'); }
  b.textContent = 'Copied';
  setTimeout(() => { b.textContent = 'Copy'; }, 1800);
});

// Some browsers carry an extension that darkens every page: then it goes dark by itself.
function probe() {
  const white = (id) => getComputedStyle($(id)).backgroundColor === 'rgb(255, 255, 255)', is = !(white('probe') && white('probe2'));
  if (is === dusk) return;
  dusk = is;
  root.classList.toggle('dusk', is);
  if (shown) play(true);
}

probe();
root.classList.add('js');
measure();
play(false, { plain: true });
cards[0].spot.firstElementChild.remove();
last = performance.now() - 1700;
let asked = false;
addEventListener('scroll', () => { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; play(); }); } }, { passive: true });
let size = `${innerWidth}x${innerHeight}`;
new ResizeObserver(() => { const s = `${innerWidth}x${innerHeight}`; if (s === size) return; size = s; measure(); play(true, { plain: true }); }).observe(root);
addEventListener('resize', () => { const s = `${innerWidth}x${innerHeight}`; if (s === size) return; size = s; measure(); play(true, { plain: true }); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => play(true));
for (const t of [60, 400, 1500, 4000]) setTimeout(probe, t);
document.fonts?.ready.then(() => { measure(); play(true, { plain: true }); });
import('../web/flick.js').catch(() => {});

// What will be asked for next is fetched while nothing else goes on.
setTimeout(() => {
  for (const [id, kind] of [['seven', 'post'], ['three', 'post'], ['tide', 'story'], ['yours', 'post']]) { const it = itemOf(find(id), kind), files = it.files.map((f) => ({ ...f, src: src(f) })); ahead({ id: files.map((f) => f.src).join('|'), files, ratio: it.w / it.h, alt: find(id).name, bleed: null }); }
  for (let i = 0; i <= MOST; i++) setTimeout(() => lit(find('tide'), i), 200 + i * 120);
}, 900);
Object.assign(window, { about: { stage, look, go, cards, get tops() { return tops; } } });
