// One view: a device, or only its screen, with a post, a story or a reel in Instagram's screens. The page has one or two of these.
//
// Nothing in it is thrown away and drawn again. There is one body, that takes the shape of any device; one picture, that goes from its place on one
// screen to its place on the next; and the screens themselves lie on it as layers, the newest on top. What two layers have in common goes from
// where it is on the one to where it belongs on the other, whatever moment that is, so a change can always be changed again.
//
// Several pictures of one post lie in one element that the browser itself scrolls (slides.js). It stays the same one whether one of them is seen, or all
// of them as a strip or a sheet. And of two posts that are compared the other one lies ready under the one that is seen.

import { draw } from './instagram.js';
import { slide } from './cut.js';
import { outside, shape } from './devices.js';
import { icon } from './icons.js';
import { LAST, later, moves, settle, Spring } from './move.js';
import { lens } from './near.js';
import { patch } from './patch.js';
import { pour } from './bleed.js';
import { Pixels, seen, snapshot, tints } from './pixels.js';
import * as slides from './slides.js';

const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const dpr = () => Math.min(3, devicePixelRatio || 1);

/* ---- The screen: Instagram's, as markup, at the device's own size in points ---- */

/** o: { device, screen, dark, chrome, item, tiles, account, caption, counts, ago, sticker, time, form } → { html, cls, vars } */
export function scene(o) {
  const d = o.device, phone = d.kind === 'phone', small = !!d.short, tall916 = (d.w - (d.wide ? 0 : d.strip || 0)) * (16 / 9);
  const storyTop = !phone || small || d.strip ? 0 : d.top + Math.max(0, Math.min(6, d.h - d.top - tall916 - 96.4));
  const media = o.item ? { ratio: `${o.item.w} / ${o.item.h}`, many: o.item.files.length } : { ratio: '4 / 5', many: 1 };
  return {
    html: draw(o.screen, { kind: d.kind, w: d.w, h: d.h, top: d.top, strip: d.strip, wide: d.wide, android: d.android, media, time: d.ownTop ? '' : o.time ?? '9:41', account: o.account, caption: o.caption, counts: o.counts, ago: o.ago, sticker: o.sticker, parts: o.parts ?? 1, tiles: o.tiles ?? [] }),
    cls: `layer ${o.dark ? 'dark' : 'light'} ${d.cut === 'browser' ? 'browser' : ''} ${d.layout ?? ''} ${small ? 'short' : ''} ${d.android ? 'android-ui' : ''} ${d.air ? 'air' : ''} ${o.chrome ? '' : 'bare'}`,
    vars: `--foot:${small ? 64 : d.android ? 88 : 83}px;--story-top:${storyTop}px;--status-side:${d.w > 380 && phone ? 34 : 14}px;--status-dip:${d.cut === 'island' ? 3 : 0}px;`,
  };
}

/** A screen by itself, with nothing in it and nothing around it: to look at what stands where. Returns its element. */
export function still(into, o) {
  const s = scene(o), e = el('div', s.cls, s.html);
  e.style.cssText = `position:relative;width:${o.device.w}px;height:${o.device.h}px;${s.vars}`;
  into.replaceChildren(e);
  finish(e, o);
  return e;
}

// What only a page that has been laid out can say.
function finish(e, o) {
  const ig = e.firstElementChild, hero = e.querySelector('[data-hero]');
  ig.classList.toggle('dark', !!o.dark);
  if (o.device.kind === 'tablet' && hero && (o.screen === 'post' || o.screen === 'reel')) ig.style.setProperty('--half', `${hero.offsetWidth / 2}px`);   // the buttons stand beside the picture, wherever its edge is
}

/** Puts the feed where the post has just come into view: the first of the top, the stories and the post's own head that leaves all of it to be seen. */
function arrive(e, d) {
  const s = e.querySelector('.home .scroll'), card = e.querySelector('.card.ours');
  if (!s || !card || d.kind === 'desktop') return;
  const y = (n) => { let at = 0; for (; n && n !== s; n = n.offsetParent) at += n.offsetTop; return at; };
  const top = d.strip || d.ownTop ? 0 : d.top, foot = d.strip || d.kind === 'tablet' ? 0 : d.short ? 50 : d.android ? 72 : 84, acts = card.querySelector('.acts'), end = y(acts) + acts.offsetHeight;
  const tray = e.querySelector('.home .tray');
  s.scrollTop = [0, tray ? y(tray) - top : 0, y(card) - top].find((at) => end - at <= d.h - foot) ?? y(card) - top;
}

/** What of Instagram's stands over the picture, read off the page itself: [{ name, x, y, w, h }] in shares of the picture. */
export function covered(e) {
  const pic = e.querySelector('[data-hero]:not(.tile)');
  if (!pic) return [];
  const p = pic.getBoundingClientRect(), found = [];
  for (const o of e.querySelectorAll('[data-over]')) {
    const r = around(o);
    const x0 = Math.max(p.left, r.left), x1 = Math.min(p.right, r.right), y0 = Math.max(p.top, r.top), y1 = Math.min(p.bottom, r.bottom);
    if ((x1 - x0) / p.width < 0.002 || (y1 - y0) / p.height < 0.002) continue;
    found.push({ name: o.dataset.over, x: (x0 - p.left) / p.width, y: (y0 - p.top) / p.height, w: (x1 - x0) / p.width, h: (y1 - y0) / p.height });
  }
  return found;
}

// What is drawn of a button, without the empty room it keeps around itself.
function around(e) {
  const all = [...e.querySelectorAll('svg, em, b, img, i, span')].map((x) => x.getBoundingClientRect()).filter((r) => r.width);
  if (!all.length) return e.getBoundingClientRect();
  return { left: Math.min(...all.map((r) => r.left)), top: Math.min(...all.map((r) => r.top)), right: Math.max(...all.map((r) => r.right)), bottom: Math.max(...all.map((r) => r.bottom)) };
}

/* ---- The parts of a layer that move by themselves: the smallest things that have a name (data-k), and whatever holds none ---- */
const TEXT = new Set(['name', 'cap']), STRETCH = new Set(['glass']);
const FROST = 'backdropFilter' in document.documentElement.style ? 'backdropFilter' : 'webkitBackdropFilter';                  // Safari before 18 has it under a name of its own
const glassOf = (e) => { const c = getComputedStyle(e), f = c[FROST]; return { backgroundColor: c.backgroundColor, [FROST]: !f || f === 'none' ? 'blur(0px) saturate(1)' : f }; };

function parts(ig, hero) {
  const all = [], into = (e) => {
    for (const c of e.children) {
      if (c.classList.contains('ground') || c.classList.contains('flight') || c.classList.contains('marks')) continue;
      if (c === hero || c.contains(hero) || (!c.dataset.k && c.querySelector('[data-k]'))) into(c);
      else all.push({ el: c, k: c.dataset.k ?? '', html: c.outerHTML, by: (c.dataset.k?.startsWith('tab-') && c.querySelector('svg')) || c });
    }
  };
  into(ig);
  return all.filter((p) => getComputedStyle(p.el).visibility !== 'hidden');
}

/* ---- The picture that is shown: one, several to swipe through, or a film. Each is made once and kept for a while ---- */
const KEEP = 14, kept = new Map(), eyes = new WeakMap();
/** When a picture can be seen without a moment's wait. It is asked once. */
function sees(i) {
  if (!eyes.has(i)) eyes.set(i, (i.cuts ? slide(i.cuts).then((u) => { i.src = u; return i.decode(); }) : i.decode()).catch(() => {}).then(() => { i.there = true; }));
  return eyes.get(i);
}

/**
 * f: { id, files: [{ src, film }], at, alt, bleed }, by: the view it is for. → { el, now, ready }: the element, whether it can be seen, and when. Of several that
 * is said of the one numbered `at`. A picture with a bleed is drawn, so that it can change under a thumb.
 */
function media(f, by) {
  const id = f.bleed ? `${f.id}|bleed` : f.id, at = Math.min(f.at ?? 0, f.files.length - 1);
  let m = kept.get(id);
  if (by && m?.by && m.by !== by && m.by.flight.contains(m.el)) {                      // from where nobody sees it it can be taken; two that show the same have one each
    if (m.by.n.contains(m.el)) m.by.beneath(null); else if (m.by.root.hidden) m.by.face = null; else m = null;
  }
  if (m) kept.delete(id);
  else {
    const one = (x, i) => {
      const e = Object.assign(new Image(), { className: 'media', alt: f.alt ?? '', draggable: false, decoding: 'sync', fetchPriority: i === at ? 'high' : 'auto', ...(x.part ? { cuts: x } : { src: x.src }) });       // a part of a long one is cut out of it when it is wanted
      return f.bleed ? Object.assign(document.createElement('canvas'), { className: 'media', of: e }) : e;
    };
    const e = !f.files.length ? el('span', 'media none', 'No picture for this one') : f.files.length > 1 ? Object.assign(el('div', 'swipe'), { many: f.files.length }) : f.files[0].film ? document.createElement('flick-video') : one(f.files[0], 0);
    if (f.files.length > 1) e.append(...f.files.map(one));
    if (f.files[0]?.film) { for (const a of ['fill', 'loop', 'autoplay', ...(aloud ? [] : ['muted'])]) e.setAttribute(a, ''); e.setAttribute('src', f.files[0].src); e.classList.add('media'); }
    m = { el: e };
  }
  if (by) m.by = by;
  kept.set(id, m);                                                                    // the last used comes last
  for (const [id, x] of kept) if (kept.size > KEEP && !x.el.isConnected) kept.delete(id);
  const s = slides.several(m.el), e = s ? s.children[at] : m.el, i = e.of ?? (e.tagName === 'IMG' ? e : null);
  return Object.assign(m, { now: !i || !!i.there, ready: i ? sees(i) : Promise.resolve() });
}
/** Films with their sound, or without, which is how they begin: a browser lets none be heard before a tap. It holds for the next one too. */
let aloud = false;
export function hear(on) { aloud = on; for (const { el } of kept.values()) if (el.localName === 'flick-video') el.muted = !on; }
// One that begins by itself begins silently, whatever it was told: it is told again as it sets off.
document.addEventListener('play', ({ target: f }) => { if (aloud && f.localName === 'flick-video' && f.muted) f.muted = false; }, true);
/** Fetches a picture before it is needed. all: of a post of several every one, the nearest to the one that is seen first, so that none is blank when a thumb gets there. A film fetches itself when it is seen. */
export async function ahead(f, all = false) {
  if (!f?.files.length || f.files[0].film) return;
  const s = slides.several(media(f).el), at = f.at ?? 0;
  if (s && all) for (const e of [...s.children].slice(0, s.many).map((e, i) => [e, Math.abs(i - at - 0.1)]).sort((a, b) => a[1] - b[1])) await sees(e[0].of ?? e[0]);
}

/**
 * Stands one view in the middle of a room on the stage ({ x, y, w, h }), or two beside each other or one over the other, whichever leaves them
 * larger. How large each is follows from its `dev` and `framed`; `most` is the largest a point may get. Returns how large that is.
 */
export function stand(views, room, { gap = 0, most = 9, plain = false } = {}) {
  const out = views.map((v) => outside(v.dev, v.framed)), all = (n) => out.reduce((s, o) => s + o[n], 0), one = (n) => Math.max(...out.map((o) => o[n])), gaps = gap * (views.length - 1);
  const beside = Math.min((room.w - gaps) / all('w'), room.h / one('h')), over = Math.min(room.w / one('w'), (room.h - gaps) / all('h')), k = Math.min(Math.max(beside, over), most), row = beside >= over;
  let at = row ? (room.w - all('w') * k - gaps) / 2 : (room.h - all('h') * k - gaps) / 2;
  views.forEach((v, i) => {
    const w = out[i].w * k, h = out[i].h * k, [x, y] = row ? [at, (room.h - h) / 2] : [(room.w - w) / 2, at];
    v.rest = { x: Math.round(room.x + x), y: Math.round(room.y + y), w, h };
    v.place(v.dev, v.framed, k, v.rest.x, v.rest.y, plain);
    at += (row ? w : h) + gap;
  });
  return k;
}

const SHARES = new Set(['body', 'hair', 'air', 'desk', 'press', 'foldv', 'foldh', 'k0', 'k1', 'k2', 'k3', 'k4']);      // what of a body isn't a length
/** A body as it is seen through a lens (near.js). */
function through({ z, x, y }, a) {
  if (z === 1 && !x && !y) return a;
  const out = { ...a };
  for (const n in a) if (!SHARES.has(n)) out[n] = a[n] * z;
  out.x += x;
  out.y += y;
  return out;
}
/** A window's outline, its corners in steps, as the page's pictures have them. */
function stepped(l, t, r, b, c) {
  const s = c / 3, up = [[0, 3], [1, 3], [1, 1], [3, 1], [3, 0]], all = [...up.map(([x, y]) => [l + x * s, t + y * s]), ...up.toReversed().map(([x, y]) => [r - x * s, t + y * s]), ...up.map(([x, y]) => [r - x * s, b - y * s]), ...up.toReversed().map(([x, y]) => [l + x * s, b - y * s])];
  return `polygon(${all.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
}

export class View {
  layers = []; face = null; below = null; form = null; count = { on: 1 }; win = { x: 0, y: 0, w: 0, h: 0, r: 0 };

  constructor(root) {
    const key = (i) => el('i', `key ${i < 2 ? 'r' : 'l'}`), P = (this.p = {
      ground: el('i', 'beside'), shade: el('i', 'shade'), desk: el('span', 'desk', '<i></i><b></b>'), keys: [0, 1, 2, 3, 4].map(key), screen: el('div', 'screen'), leaf: el('i', 'leaf'), foldv: el('i', 'fold v'), foldh: el('i', 'fold h'),
      hair: el('i', 'hair'), bar: el('div', 'win', `<i></i><i></i><i></i><span>${icon('back', 13)}</span>`), rim: el('i', 'rim'), press: el('i', 'press'), cut: el('i', 'cut', '<b>instagram.com</b>'),
    });
    this.root = root;
    root.replaceChildren(P.ground, P.shade, P.desk, ...P.keys, P.rim, P.screen, P.leaf, P.foldv, P.foldh, P.hair, P.bar, P.press, P.cut);
    this.flight = el('div', 'flight', '<div class="m"></div><div class="m under"></div><canvas class="px" style="display:none"></canvas>');
    this.flight.dataset.keep = 1;
    [this.m, this.n] = this.flight.children;                                            // what is seen, and under it the other one of two, ready to be
    this.pixels = new Pixels(this.flight.lastElementChild);
    this.body = new Spring((a) => this.#shape(a));
    this.lens = new Spring(() => { if ('x' in this.body.at) this.#shape(this.body.at); });          // what it is seen through (near.js): all of it, until somebody looks closer
    this.lens.set({ z: 1, x: 0, y: 0 });
    this.flight.addEventListener('scroll', (e) => this.#scrolled(e.target), { passive: true, capture: true });
  }

  /** What several pictures lie in, while there are several. */
  get swipe() { return slides.several(this.m.firstElementChild); }

  /* ---- The body ---- */

  /** Puts the device k times its points large, with its outside's top left at x, y of the stage. */
  place(d, framed, k, x, y, plain = false) {
    const { long, on } = shape(d, framed), out = outside(d, framed), to = { x: x + out.x * k, y: y + out.y * k, k, ...on };
    for (const n in long) to[n] = long[n] * k;
    if (d.id === 'own') to.hair = 0;
    if (plain || !moves() || !('x' in this.body.at)) return this.body.set(to);
    if (Object.keys(to).some((n) => Math.abs(to[n] - this.body.to[n]) > 0.01)) this.body.go(to);
  }

  /** Begins as the other one is: it comes out of it. */
  out(of) { this.lens.set({ ...of.lens.at }); this.body.set({ ...of.body.at }); this.dark = of.dark; }

  /** The stage's own corner has moved, by x, y: what stands on it hasn't. */
  shift({ x, y }) { const { z } = this.lens.at; this.body.shift({ x, y }); this.lens.shift({ x: x * (1 - z), y: y * (1 - z), l: x, r: x, t: y, b: y }); }

  /** Looked at like this (near.js). A strip is longer than its window: it is pushed along by its own scrolling, as far as that goes, and only then by the lens. */
  see(near) {
    const s = this.form?.kind === 'strip' ? this.swipe : null;
    if (!s || (near.z === 1 && !near.x)) { this.from = s?.scrollLeft; return this.lens.set(lens(this, near)); }
    const x = Math.min(slides.far(s), Math.max(0, Math.round(this.from - near.x / near.z)));
    s.scrollLeft = x;
    this.lens.set(lens(this, { ...near, x: near.x + (x - this.from) * near.z }));
  }
  /** How much more of it there is than its window shows, to either side: what near.js lets it be pushed by. */
  get more() { const s = this.form?.kind === 'strip' ? this.swipe : null; return s ? [this.from ?? 0, slides.far(s) - (this.from ?? 0)] : null; }

  /** From where it is seen by itself, for as long as `go` takes: for a picture of it. None of that gets onto the screen. */
  whole(go) {
    const at = this.lens.at;
    this.lens.at = { z: 1, x: 0, y: 0 };
    this.#shape(this.body.at);
    try { return go(); } finally { this.lens.at = at; this.#shape(this.body.at); }
  }

  #shape(body) {
    const { lens: { at: glass }, p } = this, a = through(glass, body), near = Math.min(1, Math.max(0, (glass.z - 1) * 5)), px = (n) => `${Math.max(0, n).toFixed(2)}px`, at = (e, x, y, w, h) => { const s = e.style; s.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`; if (w != null) s.width = px(w); if (h != null) s.height = px(h); return s; };
    const X = a.x - a.left, Y = a.y - a.top, W = a.w + a.left + a.right, H = a.h + a.top + a.foot, k = a.k, there = (n) => String(Math.min(1, Math.max(0, n)).toFixed(3));
    const { l, t, r, b, c } = glass, wide = (1 - near) * 80;                             // looked at closely it is seen through a window, which closes around it as it comes nearer
    this.root.style.clipPath = near ? stepped(l - wide, t - wide, r + wide, b + wide, c) : '';
    p.ground.style.opacity = there((glass.z - 1) * 1.6);
    if (near) at(p.ground, l, t, r - l, b - t);
    at(p.screen, a.x, a.y, a.w, a.h).borderRadius = px(a.r);
    for (const l of this.layers) l.el.style.transform = `scale(${a.w / l.w})`;
    const rim = at(p.rim, X, Y, W, H);                                                  // the body lies under the screen, so nothing shines through at its corners
    rim.borderRadius = px(a.R);
    rim.opacity = there(a.body * 4);
    rim.setProperty('--k', k.toFixed(4));
    at(p.hair, a.x, a.y, a.w, a.h).borderRadius = px(a.r);
    p.hair.style.opacity = there(a.hair);
    p.shade.style.transform = `translate3d(${X}px,${Y}px,0) scale(${W / 200},${H / 200})`;
    p.shade.style.opacity = there((0.35 + 0.65 * a.body) * (1 - a.air));
    for (let i = 0; i < 5; i++) {
      const e = p.keys[i], on = a[`k${i}`], h = a[`k${i}h`];
      if (on < 0.02) { e.style.opacity = '0'; continue; }
      at(e, i < 2 ? a.x + a.w + a.right + (6.4 * on - 5) * k : a.x - a.left + (2 - 6.4 * on) * k, a.y + a[`k${i}y`] - h / 2, 3 * k, h).opacity = '1';
    }
    at(p.cut, a.x + a.cx - a.cw / 2, a.y + a.cy - a.ch / 2, a.cw, a.ch).borderRadius = px(a.cr);
    const pill = this.dark ? [26, 27, 29] : [255, 255, 255], ear = Math.min(1, Math.max(0, a.press)) * 35, desk = Math.min(1, Math.max(0, a.desk));
    p.cut.style.backgroundColor = `rgb(${pill.map((c) => Math.round(ear + (c - ear) * desk))})`;
    p.cut.firstElementChild.style.cssText = `opacity:${there(desk * 4 - 3)};font-size:${(13 * k).toFixed(2)}px`;
    p.bar.style.transform = `translate3d(${a.x}px,${a.y - (52 * a.w) / 1440}px,0) scale(${a.w / 1440})`;
    p.bar.style.opacity = there(a.desk * 2 - 0.8);
    const s = p.desk.style;
    s.opacity = a.desk > 0.03 ? '1' : '0';
    s.transform = `translate3d(${a.x + a.w / 2}px,${a.y + a.h + a.foot - (1 - Math.min(1.1, a.desk)) * 92 * k}px,0) scale(${k})`;
    p.press.style.transform = `translate3d(${a.x + a.w / 2}px,${a.y + a.h + 52 * k}px,0) scale(${Math.max(0, a.press) * k})`;
    p.press.style.opacity = there(a.press * 2 - 1);
    at(p.foldv, a.x + a.w / 2 - 20 * k, a.y, 40 * k, a.h).opacity = there(a.foldv);
    at(p.foldh, a.x, a.y + a.h / 2 - 20 * k, a.w, 40 * k).opacity = there(a.foldh);
    // While it unfolds the light goes over it, as over the pages of a book.
    const v = Math.min(1, Math.max(0, a.foldv)), h = Math.min(1, Math.max(0, a.foldh)), turn = Math.sin(Math.PI * Math.max(v, h)), leaf = at(p.leaf, a.x, a.y, a.w, a.h);
    leaf.borderRadius = px(a.r);
    leaf.opacity = there(turn * 0.8);
    p.leaf.classList.toggle('h', h > v);
  }

  /* ---- What is on it ---- */

  /**
   * o: what scene() takes, and `face`, the picture. how: { way } or { ship }, where the next picture's pixels come from; { plain }, all at once; { flip }, to the
   * other one of two: the screen stays the very same one, and only what differs is another.
   */
  show(o, how = {}) {
    const { face, ...rest } = o, sig = JSON.stringify(rest), plain = how.plain || !moves() || !this.layers.length, was = this.o;
    this.dark = !!o.dark;
    this.root.classList.toggle('night', this.dark);
    this.root.classList.toggle('air', !!o.device.air);
    if (sig !== this.sig) {
      Object.assign(this, { sig, o: rest });
      if (how.flip && was && ['screen', 'device', 'dark', 'chrome', 'form'].every((k) => JSON.stringify(was[k]) === JSON.stringify(rest[k]))) this.#words(rest); else this.#layer(rest, plain, (face.id === this.face?.id ? face : this.face)?.at ?? 0);      // where it was going, if it is still on its way
    }
    this.#look(face, plain ? { ...how, plain } : how);
  }

  /** The same screen around another post: its words, its numbers, how many dots. */
  #words(o) {
    const { layer: l } = this, flies = this.flight.classList.contains('flies');
    patch(l.el, scene(o).html);
    finish(l.el, o);
    l.hero?.classList.toggle('flies', flies);
    for (const b of l.el.querySelectorAll('.badge')) b.on = '';
    Object.assign(l, { item: o.item, parts: null, over: covered(l.el) });
    if (l.hero && (l.hero.clientWidth !== this.home.w || l.hero.clientHeight !== this.home.h)) this.#rest();
    this.#dots(true);
  }

  get layer() { return this.layers.at(-1); }
  get scale() { return ((this.body.at.w ?? this.layer.w) * this.lens.at.z) / this.layer.w; }

  // at: which of several is meant from here on.
  #layer(o, plain, at) {
    const d = o.device, s = scene(o), e = el('div', s.cls, s.html), ig = e.firstElementChild, old = this.layer, place = `${o.screen}|${d.id}|${d.w}x${d.h}`;
    const ground = el('i', 'ground'), hero = e.querySelector('[data-hero]'), y = old?.place === place ? old.el.querySelector('.scroll')?.scrollTop : null, many = this.swipe, form = o.form ?? null;
    ground.dataset.keep = 1;
    // where everything is at this moment, also in the middle of a movement
    const all = many && old && !plain && (form || this.form) ? { form: this.zoom?.form ?? this.form, boxes: [...many.children].slice(0, many.many).map(box) } : null;      // several that were or will be seen all at once
    const was = old && !plain ? { scale: this.scale, parts: (old.parts ??= parts(old.ig, old.hero)).map((p) => ({ ...p, at: box(p.by), on: Number(p.el.style.opacity || 1), size: (gsap.getProperty(p.el, 'scaleY') || 1), look: p.k === 'glass' ? glassOf(p.el) : null })), hero: old.hero && { ...box(this.flight), r: this.win.r * this.scale }, tone: old.tone } : null;
    ig.prepend(ground);
    e.style.cssText = `width:${d.w}px;height:${d.h}px;${s.vars}`;
    if ('w' in this.body.at) e.style.transform = `scale(${(this.body.at.w * this.lens.at.z) / d.w})`;
    this.p.screen.append(e);
    if (hero) hero.prepend(this.flight); else this.flight.remove();
    finish(e, o);
    const layer = { el: e, ig, hero, w: d.w, h: d.h, place, screen: o.screen, tone: getComputedStyle(ig).color, item: o.item };
    this.layers.push(layer);
    if (y != null && e.querySelector('.scroll')) e.querySelector('.scroll').scrollTop = y; else arrive(e, d);
    this.#rest(form);
    this.#to(at);                                                                       // a picture that is moved in the page forgets how far it was swiped
    this.#dots(true);
    this.#tell();
    layer.over = covered(e);
    if (plain) return this.#clear(layer);
    layer.parts = parts(ig, hero);
    e.classList.add('on-its-way');
    gsap.delayedCall(LAST + 0.02, () => e.classList.remove('on-its-way'));

    /* from there to here */
    const k = this.scale, now = layer.parts.map((p) => [box(p.el), p.by === p.el ? null : box(p.by)]), home = hero && box(this.flight), mid = home ? [home.x + home.w / 2, home.y + home.h / 2] : null;
    const named = new Map(was.parts.filter((p) => p.k).map((p) => [p.k, p])), alike = new Map(), same = was.tone === layer.tone;
    for (const p of was.parts) if (!p.k) alike.set(p.html, [...(alike.get(p.html) ?? []), p]);
    for (const p of was.parts) gsap.killTweensOf(p.el);
    const reach = Math.hypot(d.w, d.h) * k * 0.6, lids = [was.parts, layer.parts].map((l, i) => { const at = l.findIndex((p) => p.el.matches('.status:not(.over)')); return at < 0 ? null : i ? now[at][0] : l[at].at; }), under = (r, lid) => !!lid && r.y + r.h * 0.5 < lid.y + lid.h, [lid] = lids;
    layer.parts.forEach((p, i) => {
      const [n, svg] = now[i], from = named.get(p.k) ?? alike.get(p.html)?.shift(), m = svg ?? n;
      if (p.k !== 'status' && under(n, lids[1])) return void gsap.fromTo(p.el, { opacity: 0 }, { opacity: 0, duration: LAST, clearProps: 'opacity' });   // scrolled up under the clock: not to be seen on the way either
      if (from && from.at.w && (p.k === 'status' || !under(from.at, lid))) {
        const size = TEXT.has(p.k) ? (was.scale * from.size) / k : from.at.h / m.h, sx = STRETCH.has(p.k) ? from.at.w / m.w : size, stays = same && (from.html === p.html || (p.k === 'status' && !!lid) || p.k === 'glass' || p.k.startsWith('tab-'));
        const x = (from.at.x - n.x - sx * (m.x - n.x)) / k, y = (from.at.y - n.y - size * (m.y - n.y)) / k;
        if (stays && from.look) gsap.fromTo(p.el, from.look, { ...glassOf(p.el), duration: 0.3, ease: 'none', clearProps: `backgroundColor,${FROST}` });
        if (stays) { from.el.style.visibility = 'hidden'; if (from.on > 0.99 && Math.hypot(x, y) * k < 0.7 && Math.abs(size - 1) < 0.01) return; } else if (!(p.k === 'status' && lid)) gsap.to(from.el, { opacity: 0, duration: 0.12, ease: 'none' });
        gsap.fromTo(p.el, { x, y, scaleX: sx, scaleY: size, transformOrigin: '0 0' }, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: LAST, ease: settle, clearProps: 'transform,transformOrigin' });
        if (!stays || from.on < 0.99) gsap.fromTo(p.el, { opacity: stays ? from.on : 0 }, { opacity: 1, duration: 0.18, ease: 'none', clearProps: 'opacity' });
      } else {
        const c = [n.x + n.w / 2, n.y + n.h / 2], far = mid ? Math.min(1, Math.hypot(c[0] - mid[0], c[1] - mid[1]) / reach) : 0.3, dy = mid ? Math.sign(mid[1] - c[1]) * 14 : 10;
        gsap.fromTo(p.el, { y: dy }, { y: 0, duration: LAST, delay: far * 0.14, ease: settle, clearProps: 'transform' });
        gsap.fromTo(p.el, { opacity: 0 }, { opacity: 1, duration: 0.26, delay: 0.05 + far * 0.16, ease: 'none', clearProps: 'opacity' });
      }
    });
    // the ground comes up under it, and what was there goes under that
    gsap.fromTo(ground, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: 'none', clearProps: 'opacity', onComplete: () => this.#clear(layer) });
    while (this.layers.length > 3) this.layers.shift().el.remove();
    if (all && was.hero?.w && home) this.#zoom(all, was.hero, at);
    if (home && was.hero?.w) this.#fly({ x: (was.hero.x - home.x) / k, y: (was.hero.y - home.y) / k, w: was.hero.w / k, h: was.hero.h / k, r: was.hero.r / k });
    else if (home) gsap.fromTo(this.flight, { opacity: 0 }, { opacity: 1, duration: 0.24, clearProps: 'opacity' });
  }

  // Everything under this one is gone. It may be gone itself, when others came quickly after it.
  #clear(layer) {
    if (!this.layers.includes(layer)) return;
    while (this.layers.length && this.layers[0] !== layer) this.layers.shift().el.remove();
  }

  /* ---- The picture: a window with something in it that always fills it ---- */

  /** Where it is at rest: all of its place. form: how several of them lie there (slides.js), or null when one is seen at a time. */
  #rest(form = this.form) {
    const h = this.layer.hero, f = this.flight, z = this.zoom, laid = form !== this.form || z?.back;
    gsapless(this.win);
    this.zoom = null;
    this.form = form;
    f.style.cssText = '';
    f.classList.remove('flies');
    this.layer.hero?.classList.remove('flies');
    if (laid) for (const m of [this.m, this.n]) this.#lay(m.firstElementChild);
    if (z) this.swipe?.classList.remove('open');
    if (!h) return;
    this.win = { x: 0, y: 0, w: f.offsetWidth, h: f.offsetHeight, r: parseFloat(getComputedStyle(h).borderTopLeftRadius) || 0, p: 1 };
    this.home = { ...this.win };
    this.#fill();
    if (z) this.#to(this.face.at);
    this.#level();
  }
  #lay(e, form = this.form) { if (slides.several(e)) { gsapless([...e.children]); slides.lay(e, form); } }

  #fly(from) {
    const to = this.home;
    if (!this.zoom && Math.abs(from.x) + Math.abs(from.y) + Math.abs(from.w - to.w) + Math.abs(from.h - to.h) < 1) return;
    this.win = { ...from, p: 0 };
    this.flight.classList.add('flies');
    this.layer.hero.classList.add('flies');
    this.#window();
    gsap.to(this.win, { ...to, duration: LAST, ease: settle, onUpdate: () => this.#window(), onComplete: () => this.#rest() });
  }

  /**
   * From one of several to all of them, or back: it is all of them that are seen on the way, through a window that goes along, and nothing is scrolled then. was:
   * { form, boxes }, how they lay and where each of them was; R: where the window was; at: the one that is meant, which stays under the eye.
   */
  #zoom(was, R, at) {
    const s = this.swipe, back = !this.form, f = this.form ?? was.form, S = was.boxes[at];
    if (!s || !S?.w) return;
    if (back) this.#lay(s, f);
    s.classList.add('open');
    const lies = (i) => slides.box(f, i), mine = lies(at), k = mine.w / S.w, from = { x: mine.x - (S.x - R.x) * k, y: mine.y - (S.y - R.y) * k, w: R.w * k, h: R.h * k };
    this.zoom = { form: f, back, from, to: back ? mine : { x: f.kind === 'strip' ? at * f.wide : 0, y: 0, w: f.w, h: f.h } };
    if (back) return;
    for (let i = 0; i < s.many; i++) {                                                  // the others come from where they were
      const b = lies(i), o = was.boxes[i], x = from.x + (o.x - R.x) * k - b.x, y = from.y + (o.y - R.y) * k - b.y;
      if (Math.abs(x) + Math.abs(y) > 1) gsap.fromTo(s.children[i], { x, y }, { x: 0, y: 0, duration: LAST, ease: settle, clearProps: 'transform' });
    }
    if (!was.form) gsap.fromTo([...s.children].slice(s.many), { opacity: 0 }, { opacity: 1, duration: 0.24, delay: 0.26, ease: 'none', clearProps: 'opacity' });
  }

  #window() {
    const w = this.win, s = this.flight.style;
    s.transform = `translate3d(${w.x}px,${w.y}px,0)`;
    s.width = `${Math.max(0, w.w)}px`;
    s.height = `${Math.max(0, w.h)}px`;
    s.borderRadius = `${Math.max(0, w.r)}px`;
    this.#fill();
    if (this.pixels.on && !gsap.isTweening(this.pixels)) this.pixels.draw(this.pixels.p, w.w, w.h);
  }

  // The picture is laid out once, for its place, and only pulled larger or smaller on the way there. One with a bleed is drawn each time.
  #fill() {
    const { w, h, p } = this.win, H = this.home, b = this.bled, f = this.form, z = this.zoom, own = (ratio) => {
      const r = ratio || H.w / H.h, fw = b ? Math.max(w, h * r) : Math.max(H.w, H.h * r), fh = fw / r, k = b ? 1 : Math.max(w / fw, h / fh);
      return [fw, fh, `width:${fw}px;height:${fh}px;transform:translate3d(${(w - fw * k) / 2}px,${(h - fh * k) / 2}px,0) scale(${k})`];
    };
    if (z) {
      const n = (k) => z.from[k] + (z.to[k] - z.from[k]) * p, zw = n('w'), zh = n('h'), k = Math.max(w / zw, h / zh);
      this.m.style.cssText = `width:${z.form.w}px;height:${z.form.h}px;transform:translate3d(${w / 2 - (n('x') + zw / 2) * k}px,${h / 2 - (n('y') + zh / 2) * k}px,0) scale(${k})`;
      if (b) this.#draw(z.form.wide, z.form.tall);
      return;
    }
    const [fw, fh, css] = own(f ? 0 : b?.ratio || this.face?.ratio);
    this.m.style.cssText = css;
    if (b) this.#draw(f?.wide ?? fw, f?.tall ?? fh);
    if (this.below && !this.flight.classList.contains('flies')) this.n.style.cssText = own(f ? 0 : this.below.ratio)[2];
  }

  #draw(w, h) {
    const e = this.m.firstElementChild, b = this.bled, k = this.dots, f = this.zoom?.form ?? this.form;
    for (const c of e?.classList.contains('swipe') ? e.children : [e]) {
      if (!c?.of?.naturalWidth) continue;
      const W = Math.round(Math.min(1600, (f ? f.wide : Math.max(this.home.w, this.home.h * b.ratio)) * k)), Hh = Math.round(W / (this.face.ratio || b.ratio)), g = c.getContext('2d');
      if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; }
      g.setTransform(W / w, 0, 0, Hh / h, 0, 0);
      if (b.mix < 1) { pour(g, c.of, w, h, { ...b, how: b.was }); g.globalAlpha = b.mix; }
      pour(g, c.of, w, h, b);
      g.globalAlpha = 1;
    }
  }

  // The screen's own dots in one of its points, once it stands still. Looked at closely there are more of them, but none that a picture hasn't got.
  get dots() { const n = ((this.body.to?.w ?? this.layer.w) / this.layer.w) * dpr(), { z } = this.lens.to; return z > 1 ? Math.max(n, Math.min(n * z, 1080 / this.home.w)) : n; }
  /** It is as large as it will be: what is drawn dot by dot is drawn for that. */
  sharp() { if (this.bled && this.layer?.hero) this.#fill(); }

  /** face: { id, files, at, ratio, alt, bleed: { room, how, x, y } or null }. at: which one of several. */
  #look(face, how) {
    const was = this.face;
    face.at ??= 0;
    if (was?.id === face.id) return was.bleed || face.bleed ? this.#pour(face, how) : this.#turn(face, how);
    if (how.flip && this.below?.id === face.id && !was.bleed && this.layer.hero) return this.#flip(face);
    const m = media(face, this), old = this.m.firstElementChild, turn = (this.turn = (this.turn ?? 0) + 1);
    if (!m.now && !how.waited && was) return void m.ready.then(() => { if (turn === this.turn) this.#look(face, { ...how, waited: true }); });   // the one before stays until this one can be seen
    if (!m.now && face.bleed) m.ready.then(() => { if (turn === this.turn && this.layer.hero) this.#fill(); });      // one with a bleed is drawn: from something that is there
    const alike = !!was && !was.bleed && !face.bleed && !this.form && was.files[this.#at()]?.src === face.files[face.at]?.src;
    const change = !how.plain && moves() && !alike && this.layer.hero && old ? this.#before(how) : null, last = how.last ?? (how.ship ? 0.72 : 0.56);
    this.#put(face, m.el);
    if (!how.flip) this.#tell();
    gsapless(this.pixels);
    if (!change) return this.pixels.stop();
    this.pixels.start({ ...change, last, tint: this.#tint(face, m.el, change.old) });
    this.pixels.draw(0, this.win.w, this.win.h);
    this.#run(1, last, () => this.pixels.stop(), how.ship ? 'none' : 'sine.out');
  }

  /** The very first picture: shot into its place, once it can be seen. how: { ship }. */
  enter(how) {
    const face = this.face, m = media(face, this), turn = this.turn;
    this.flight.style.visibility = 'hidden';
    const go = () => {
      this.flight.style.visibility = '';
      if (turn !== this.turn || !moves() || !this.layer.hero || !how.ship) return;
      const k = this.dots, w = this.home.w * k, h = this.home.h * k, old = document.createElement('canvas'), g = old.getContext('2d');
      [old.width, old.height] = [Math.round(w), Math.round(h)];
      g.fillStyle = this.dark ? '#25292e' : '#eff1f3';                                  // what Instagram itself shows where a picture is still to come
      g.fillRect(0, 0, w, h);
      this.pixels.start({ old, ship: how.ship, within: this.sight, last: 1.05, w, h, tint: this.#tint(face, m.el, old) });
      this.pixels.draw(0, this.win.w, this.win.h);
      this.#run(1, 1.05, () => this.pixels.stop(), 'none');
    };
    if (m.now) go(); else m.ready.then(go);
  }

  // What is there now, kept, to be taken away by pixels.
  #before(how) {
    const k = this.dots;
    return { old: this.#shot(this.win.w * k, this.win.h * k), w: this.home.w * k, h: this.home.h * k, way: how.way, ship: how.ship, within: this.sight };
  }
  #shot(w, h) {
    if (!this.form || !this.swipe) return snapshot(this.m.firstElementChild, this.pixels, w, h);
    const c = slides.drawn(this.swipe, w, h);
    if (this.pixels.on) c.getContext('2d').drawImage(this.pixels.canvas, 0, 0, c.width, c.height);
    return c;
  }
  // The next one's colours: from itself, from a little one of it (a film takes a moment to show anything), or else what was there falls into its own.
  #tint(face, e, old) { const r = this.home.w / this.home.h, all = this.form && slides.several(e); return tints(all ? slides.drawn(all, this.home.w, this.home.h) : seen(e), r) ?? tints(seen(face.little?.()), r) ?? tints(old, r); }
  #put(face, e) {
    this.face = face;
    this.m.replaceChildren(e);
    if (this.below?.id === face.id) this.below = null;                                  // it was the one underneath
    this.bled = face.bleed ? { ...face.bleed, ratio: face.ratio, mix: 1 } : null;
    this.#lay(e);
    if (this.layer.hero) this.#fill();
    this.#to(face.at);
    this.#dots(true);
  }
  /** One that still comes by pixels is there at once: a hand has begun to swipe it, or pulls it with a mouse. */
  there() { if (this.pixels.on && !this.back && this.comes) { gsapless(this.pixels); this.pixels.stop(); } }
  #run(p, last, done, ease = 'sine.out') {
    this.comes = p === 1;
    gsap.to(this.pixels, { p, duration: last, ease, overwrite: true, onUpdate: () => this.pixels.draw(this.pixels.p, this.win.w, this.win.h), onComplete: done });
  }

  /** The same picture with another bleed: from the one it has to that one, or there at once while a thumb says how much. */
  #pour(face, how) {
    const was = this.face, none = { room: 0, how: 'edge', x: 50, y: 50 }, from = this.bled ?? { ...(was.bleed ?? none), ratio: was.ratio, mix: 1 }, to = { ...(face.bleed ?? none), ratio: face.ratio };
    if (this.bled && ['room', 'x', 'y', 'how', 'ratio'].every((k) => (this.aim ?? from)[k] === to[k])) return void (this.face = face);
    const e = media({ ...face, bleed: to }, this).el, at = face.at, end = () => { this.aim = null; if (!this.face.bleed && this.bled) { this.bled = null; this.#swap(media(this.face, this).el); } };
    gsapless(from);
    if (from.how !== to.how && from.room + to.room > 0) { from.was = from.how; from.mix = 0; }
    from.how = to.how;
    this.bled = from;
    this.aim = to;
    this.#swap(e, at, face);
    if (how.plain || how.now || !moves()) { Object.assign(from, to, { mix: 1 }); this.#fill(); return end(); }
    gsap.to(from, { room: to.room, x: to.x, y: to.y, ratio: to.ratio, mix: 1, duration: 0.42, ease: 'power3.out', onUpdate: () => this.#fill(), onComplete: end });
  }
  #swap(e, at = this.#at(), face = this.face) {
    const same = this.m.firstElementChild === e;
    this.face = face;
    if (!same) { this.m.replaceChildren(e); this.#lay(e); }
    if (this.layer.hero) this.#fill();
    if (same) return this.#turn(face, {});
    this.#to(at);
    this.#dots(true);
  }

  /* ---- Under a thumb: the next picture comes as far as it is pulled ---- */

  /** Gets the next one ready to be pulled in. False when it can't be seen yet. */
  peek(face, way) {
    const m = media(face, this);
    if (!moves() || !m.now || !this.layer.hero || this.face.id === face.id) return false;
    this.back = { face: this.face, el: this.m.firstElementChild, bled: this.bled, at: this.#at() };
    gsapless(this.pixels);
    const change = this.#before({ way });
    this.#put(face, m.el);
    this.pixels.start({ ...change, tint: this.#tint(face, m.el, change.old) });
    this.pull(0);
    return true;
  }
  pull(p) { if (this.back) this.pixels.draw(Math.min(0.97, Math.max(0, p)), this.win.w, this.win.h); }
  /** It is let go: on to the next one, or back to the one before. */
  let(go, last = 0.16 + 0.34 * (1 - this.pixels.p)) {
    const b = this.back;
    if (!b) return;
    this.back = null;
    if (go) return this.#run(1, last, () => this.pixels.stop());
    this.face = b.face;                                                                 // from here on it is that one again, whatever comes next
    this.#run(0, 0.12 + 0.3 * this.pixels.p, () => { this.bled = b.bled; this.#swap(b.el, b.at); this.pixels.stop(); });
  }

  /* ---- Several to swipe through (slides.js), and the other one of two underneath ---- */

  // Which of them is seen; and there at once.
  #at() { return !this.swipe ? 0 : this.zoom ? this.face.at : slides.index(this.swipe); }
  #to(at = 0) {
    const s = this.swipe;
    if (!s) return;
    slides.free(s);
    s.follows = false;
    if (s.meant != null) s.meant = at; else if (Math.abs(s.scrollLeft - at * slides.step(s)) > 0.6) s.scrollLeft = at * slides.step(s);
  }

  /** Another one of the same is asked for: it goes there by itself, unless a thumb has just brought it there. */
  #turn(face, how) {
    const s = this.swipe;
    this.face = face;
    if (!s || s.follows || this.zoom || (s.goes ?? slides.index(s)) === face.at) return;
    slides.turn(s, face.at, { plain: how.plain });
    if (s.meant != null) this.#dots();
  }
  /** Thrown by a mouse, at so many points a second: to the one numbered i, or of a strip x points along. */
  throw(x, speed) {
    const s = this.swipe;
    slides.send(s, x, { speed });
    this.#turned(s.goes);
  }

  /** It is being moved: by a thumb, or by us. turned(view, i) is called as soon as another one is seen, and moved(view, rests) whenever it goes on, and once when it rests. */
  #scrolled(s) {
    if (s !== this.swipe || s.meant != null || this.zoom) return;
    if (Math.abs(slides.along(s) - this.face.at) > 0.02) this.there();
    this.#dots();
    if (s.follows) return void (this.face.at = slides.index(s));
    if (s.goes == null) this.#turned(slides.index(s));
    this.#tell();
    this.moved?.(this);
    this.waits?.();
    this.waits = later(0.14, () => this.#rests(s));
  }
  #turned(i) { if (i !== this.face.at) { this.face.at = i; this.turned?.(this, i); } }
  #rests(s) {
    if (s !== this.swipe) return;
    if (!s.form && s.goes == null && Math.abs(slides.along(s) - slides.index(s)) > 0.02) this.waits = later(0.2, () => this.#rests(s)); else { slides.rein(s, false); this.moved?.(this, true); }     // a finger may still hold it half way
  }

  /** What the screen says of it: Instagram's dots, and its count on the picture; and for a mouse the arrows, as far as there is somewhere to go. */
  #dots(plain = false) {
    const s = this.swipe, h = this.layer?.hero, row = (h?.closest('.card') ?? h?.parentElement)?.querySelector('.dots > span'), n = s?.many ?? 1, i = this.#at();
    this.#count();
    if (this.form && s) for (const [k, b] of [...s.querySelectorAll('.nth')].entries()) b.classList.toggle('now', k === i);
    for (const a of h?.querySelectorAll('.arrow') ?? []) a.hidden = a.dataset.way === '1' ? i >= n - 1 : i <= 0;
    if (!row || (row.at === i && !plain)) return;
    const all = [...row.children], d = row.parentElement.classList.contains('all') ? { from: 0, sizes: all.map(() => 1), mid: (n - 1) / 2 } : slides.dots(all.length, i, this.first ?? 0), still = plain || row.at == null || !moves(), go = (e, to) => { if (!still) return gsap.to(e, { ...to, duration: 0.24, ease: 'power2.out', overwrite: true }); gsapless(e); e.style.transform = to.x == null ? `scale(${to.scale})` : `translateX(${to.x}px)`; };
    this.first = d.from;
    row.at = i;
    all.forEach((e, k) => { e.classList.toggle('on', k === i); go(e, { scale: d.sizes[k] }); });
    go(row, { x: ((all.length - 1) / 2 - d.mid) * 10 });
  }
  #count() {
    const b = this.layer?.hero?.querySelector('.badge'), words = `${this.#at() + 1}/${this.swipe?.many ?? 1}`;
    if (!b) return;
    if (b.textContent !== words) b.textContent = words;
    const on = this.count.on === 1 ? '' : `${this.count.on}`;
    if ((b.on ?? '') !== on) b.style.opacity = b.on = on;                                 // left alone as long as it is simply there: it may be on its way in
  }
  /** The count is there when a post comes, and while it is swiped; a moment later it goes. */
  #tell() {
    if (!this.swipe) return;
    const t = performance.now(), c = this.count;
    if (c.on === 1 && t - (c.t ?? 0) < 150) return;
    c.t = t;
    gsapless(c);
    c.on = 1;
    this.#count();
    if (moves()) gsap.to(c, { on: 0, delay: 2.2, duration: 0.3, ease: 'none', onUpdate: () => this.#count() });
  }

  /** The other one of two lies ready under this one, at the same place: the moment it is wanted ({ flip }) it is there. null: none does. */
  beneath(face) {
    const wants = (this.wants = face && !face.bleed && !this.bled && this.layer?.hero && !face.files[0]?.film && face.id !== this.face?.id ? face : null);
    if (!wants) { if (this.below) { this.below = null; this.n.replaceChildren(); } return; }
    const m = media(face, this);
    if (!m.now) return void m.ready.then(() => { if (this.wants === wants) this.beneath(face); });
    if (this.below?.id !== face.id) this.n.replaceChildren(m.el);
    this.below = face;
    if (JSON.stringify(m.el.form ?? null) !== JSON.stringify(this.form)) this.#lay(m.el);
    this.#fill();
    this.#level();
  }
  #level() { if (this.below) this.#same(this.swipe, slides.several(this.n.firstElementChild), this.below.at); }
  // o at the same place as s, to the point; or at its own, when the two have been let go of each other.
  #same(s, o, at = 0) {
    if (!o) return;
    slides.free(o);
    if (o.meant != null) { o.meant = at; return; }
    const x = (s && s.form && slides.index(s) === at ? slides.along(s) : at) * slides.step(o);
    if (Math.abs(o.scrollLeft - x) > 0.6) o.scrollLeft = x;
  }
  #flip(face) {
    const s = this.swipe;
    this.turn = (this.turn ?? 0) + 1;
    gsapless(this.pixels);
    this.pixels.stop();
    [this.m, this.n, this.face, this.below] = [this.n, this.m, face, this.face];
    this.m.classList.remove('under');
    this.n.classList.add('under');
    this.#fill();
    this.#same(s, this.swipe, face.at);
    this.#dots(true);
  }

  /** The film in it goes on. One that has only just been put there reads what it is given a moment later. */
  play() { const f = this.m.querySelector('flick-video'); if (f) queueMicrotask(() => { if (f.isConnected) f.play?.()?.catch?.(() => {}); }); }

  // What can be seen of the screen: all of it, or as much as is in its window.
  sight = { getBoundingClientRect: () => {
    const s = this.p.screen.getBoundingClientRect(), g = this.lens.at.z > 1 ? this.p.ground.getBoundingClientRect() : s;
    return { left: Math.max(s.left, g.left), top: Math.max(s.top, g.top), right: Math.min(s.right, g.right), bottom: Math.min(s.bottom, g.bottom) };
  } };

  /* ---- The marks: what stands on the picture ---- */
  marks(html) {
    this.layer.hero?.querySelector('.marks')?.remove();
    if (!html || !this.layer.hero) return;
    const m = el('div', 'marks', html);
    m.dataset.keep = 1;
    this.layer.hero.append(m);
    if (moves()) gsap.fromTo(m.children, { opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1, duration: 0.3, delay: this.body.going || this.pixels.on ? 0.3 : 0, stagger: 0.03, ease: 'power2.out', clearProps: 'opacity,transform' });
  }
}

const gsapless = (o) => window.gsap?.killTweensOf(o);
