// The film that explains it. What is seen in it is the tool itself, not a picture of it: its own stage and its own controls, worked by GSAP's clock.
// That clock is turned by hand here, a picture at a time, so that every picture of the film can be asked for by its number (index.jsx asks).

import gsap from 'gsap';
import { crew } from '../web/art.js';
import { bleed } from '../web/bleed.js';
import { judge, light, marks } from '../web/checks.js';
import { device, outside } from '../web/devices.js';
import { SCREENS } from '../web/instagram.js';
import { glide } from '../web/move.js';
import { Stage } from '../web/stage.js';
import { ahead } from '../web/view.js';

export const W = 360, H = 640, FPS = 60, LAST = 36;                                    // in points: three dots to each make 1080 by 1920
const GROUND = { sky: '#38BDF8', gold: '#FBBF24', pink: '#F472B6', purple: '#C084FC', orange: '#FB923C', teal: '#2DD4BF', space: '#1F1235' };
const noise = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, mix = (a, b, p) => a + (b - a) * p, clamp = (x) => Math.min(1, Math.max(0, x));
const el = (cls, html = '', tag = 'div') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

/* ---- A film inside the film: one picture of it at a time, by the same clock. It takes the place of the player that the tool has for it ---- */
let reel = { pics: [], fps: 15, t: 0 };
class Still extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;position:relative;overflow:hidden}.frame,canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}</style><div class="frame"><canvas class="on"></canvas></div>';
    this.c = this.shadowRoot.querySelector('canvas');
    this.turn();
  }
  turn() {
    const p = reel.pics[Math.floor(reel.t * reel.fps) % Math.max(1, reel.pics.length)];
    if (!p) return;
    if (this.c.width !== p.naturalWidth) { this.c.width = p.naturalWidth; this.c.height = p.naturalHeight; }
    this.c.getContext('2d').drawImage(p, 0, 0);
  }
  play() {}
}

/* ---- The ground: a colour comes over the one before in squares that grow, from wherever it begins ---- */
const CELL = 8;
class Ground {
  constructor(canvas, colour) { canvas.width = W * 3; canvas.height = H * 3; this.g = canvas.getContext('2d'); this.g.scale(3, 3); this.on = colour; this.draw(0); }
  wipe(colour, [x, y] = [W / 2, H / 2], last = 0.7) {
    this.g.fillStyle = this.on;
    this.g.fillRect(0, 0, W, H);
    this.to = colour;
    this.far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => Math.hypot(a - x, b - y)));
    this.from = [x, y];
    const o = { p: 0 };
    gsap.to(o, { p: 1, duration: last, ease: 'sine.inOut', onUpdate: () => this.draw(o.p), onComplete: () => { this.on = colour; this.to = null; this.draw(0); } });
  }
  draw(p) {
    const { g } = this;
    g.fillStyle = this.on;
    g.fillRect(0, 0, W, H);
    if (!this.to || !p) return;
    g.fillStyle = this.to;
    for (let j = 0; j < H / CELL; j++)
      for (let i = 0; i < W / CELL; i++) {
        const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, d = (Math.hypot(x - this.from[0], y - this.from[1]) / this.far) * 0.72 + noise(i, j) * 0.08, s = Math.round(CELL * clamp((p - d) / 0.2));
        if (s) g.fillRect(x - s / 2, y - s / 2, s, s);
      }
  }
}

/* ---- The words: every letter grows out of dots, which is what these letters are made of. They keep away from the sides, for as a reel this film
   loses 18 points on either: a phone is narrower than 9:16 ---- */
const X = 34, TOP = 74, SIZE = 56, LINE = 50;
class Words {
  lines = [];
  constructor(root) { this.root = root; }
  /** What stands there already stays, also the beginning of a line; the rest gives way. */
  say(lines, { at = 0, x = X, y = TOP, size = SIZE, plain = false } = {}) {
    for (let i = 0; i < Math.max(lines.length, this.lines.length); i++) {
      const old = this.lines[i], text = lines[i] ?? '';
      if (old?.text === text) continue;
      let same = 0;
      while (old && text && old.text[same] === text[same]) same++;
      for (const l of old?.letters.slice(0, same) ?? []) l.style.visibility = 'hidden';
      if (old) gsap.to(old.letters.slice(same), { '--w': 100, opacity: 0, duration: 0.16, stagger: 0.005, ease: 'power1.in', onComplete: () => old.el.remove() });
      if (!text) { this.lines[i] = undefined; continue; }
      const e = el('f-line'), letters = [...text].map((c) => Object.assign(document.createElement('span'), { textContent: c }));
      e.append(...letters);
      e.style.cssText = `left:${x}px;top:${y + i * LINE * (size / SIZE)}px;font-size:${size}px`;
      this.root.append(e);
      this.lines[i] = { text, el: e, letters };
      if (plain) continue;
      const fresh = letters.slice(same), delay = at + (old ? 0.13 : 0) + i * 0.08;
      gsap.fromTo(fresh, { '--w': 100 }, { '--w': 620, duration: 0.42, delay, stagger: 0.016, ease: 'back.out(1.6)' });
      gsap.fromTo(fresh, { opacity: 0 }, { opacity: 1, duration: 0.05, delay, stagger: 0.016, ease: 'none' });
    }
  }
}

/** Builds it on `root`. o: { list: the bakery, src: (file) => its address, reel: { pics, fps } }. Returns `seek(n)`: from then on it shows its n-th picture. */
export async function film(root, o) {
  window.gsap = gsap;
  gsap.ticker.remove(gsap.updateRoot);                                                 // from here on nothing moves but by our hand
  gsap.globalTimeline.clear();
  if (!customElements.get('flick-video')) customElements.define('flick-video', Still);
  reel = { ...o.reel, t: 0 };
  root.className = 'film';
  root.replaceChildren(el('f-ground', '', 'canvas'), el('f-stage', '<div class="slot"></div><div class="slot" hidden></div>'), el('f-tools'), el('f-words'), el('f-trail', '', 'canvas'), el('f-figure', crew('#FFFFFF')), Object.assign(el('f-ship', '', 'img'), { src: o.src('ship.svg') }));
  const [groundEl, stageEl, tools, wordsEl, trail, figure, shipEl] = root.children, T0 = gsap.globalTimeline.time();

  /* ---- The device, and what is on it ---- */
  const L = o.list, find = (id) => L.designs.find((d) => d.id === id), kindOf = (s) => SCREENS.find((x) => x.id === s).shows, itemOf = (d, k) => d[k] ?? d.story ?? d.post ?? d.reel;
  const faceOf = (d, it, room = 0, one = false) => { const files = (one ? it.files.slice(0, 1) : it.files).map((f) => ({ ...f, src: o.src(f.src) })); return { id: files.map((f) => f.src).join('|'), files, ratio: it.w / it.h, alt: '', bleed: room ? { room, how: 'edge', x: 50, y: 50, to: '' } : null, little: () => null }; };
  const pics = new Map(), load = async (f) => { const i = Object.assign(new Image(), { src: o.src(f) }); await i.decode(); pics.set(f, i); };
  await Promise.all([...new Set(L.designs.flatMap((d) => ['post', 'story'].flatMap((k) => d[k]?.files ?? [])).filter((f) => !f.film).map((f) => f.src))].map(load));
  await Promise.all([document.fonts.load("620 40px Handjet"), document.fonts.load("500 16px 'Space Grotesk'"), shipEl.decode()]);
  for (const d of ['tide', 'seven'].map(find)) for (const k of ['post', 'story']) ahead(faceOf(d, d[k]));
  await new Promise((r) => setTimeout(r, 60));
  const lights = new Map(), lit = (d, room) => { const id = `${d.id}|${Math.round(room)}`; if (!lights.has(id)) { const i = pics.get(d.post.files[0].src); lights.set(id, light(room >= 0.5 ? bleed(i, { room: Math.round(room), how: 'edge', x: 50, y: 50, to: '' }, 540) : i)); } return lights.get(id); };

  const stage = new Stage(...stageEl.children, (view, side, s, how) => {
    const d = find(s[side]), it = itemOf(d, kindOf(s.screen)), alone = s.on === 'alone';
    view.dev = alone ? { id: 'alone', w: 402, h: (402 * it.h) / it.w, top: 0, kind: 'phone', corner: 0, edge: 0 } : device(s.on);
    view.framed = !alone;
    view.show({
      device: view.dev, screen: alone ? 'bare' : s.screen, dark: false, chrome: !alone, item: { w: it.w, h: it.h, files: it.files.map(() => 0) }, account: L.account, caption: d.caption, counts: { ...L.counts, ...d.counts }, ago: L.ago, sticker: d.sticker, time: '9:41',
      face: faceOf(d, it, s.room, s.screen === 'grid'), tiles: s.screen !== 'grid' ? [] : [d, ...L.designs.filter((x) => x !== d && x.post)].map((x) => ({ src: x === d ? '' : o.src(x.post.files[0].src), ours: x === d })),
    }, how);
    const p = s.marks ? lit(d, s.room) : null, sig = `${view.sig}|${s.marks}|${p && Math.round(s.room)}`;
    if (view.marked !== sig) { view.marked = sig; view.marks(s.marks ? marks(view.layer.over, p) : ''); }
  });
  let S = { a: 'tide', b: 'seven', which: 'a', screen: 'home', on: 'alone', marks: false, room: 0 }, R = null;
  const ROOM = { x: 28, y: 236, w: 304, h: 384 };
  /** What the stage is to show, and the room it stands in; a room of { on: device, k, x, y } is the device k times its points large, its middle at x, its top at y. */
  const show = (to = {}, room = R ?? ROOM, how = {}) => {
    S = { ...S, ...to };
    R = room;
    const out = room.k && outside(S.on === 'alone' ? { w: 402, h: 502.5 } : device(S.on), S.on !== 'alone'), r = out ? { x: room.x - (out.w * room.k) / 2, y: room.y, w: out.w * room.k, h: out.h * room.k } : room;
    stage.show(S.which, S, how);
    stage.fit(r, { gap: 14, most: 9, plain: how.plain });
  };

  /** Another ground, from (x, y) outward; and words that can be read on it. */
  const wipe = (name, from) => { ground.wipe(GROUND[name], from); gsap.delayedCall(0.3, () => { wordsEl.style.color = name === 'space' ? '#F3EEFF' : '#1F1235'; }); };
  /** For a close look: the stage is only seen below this height, so that the words keep a ground of their own. */
  const roof = { y: -60 }, close = (y, last = 0) => gsap.to(roof, { y, duration: last, ease: 'sine.inOut' });

  /* ---- Who is in it: the figure that looks on, and the ship that does the work ---- */
  const ground = new Ground(groundEl, GROUND.sky), words = new Words(wordsEl), name = new Words(wordsEl), address = wordsEl.appendChild(el('f-address', 'pxlshpr.app/unposted')), F = 38;
  gsap.set(address, { opacity: 0 });
  const top = (v, share = 0.7) => () => { const a = v().body.at; return [a.x - a.left + (a.w + a.left + a.right) * share, a.y - a.top + 1.5]; }, one = () => stage.one, spot = (x, y) => () => [x, y];
  const fig = { from: top(one), to: top(one), p: 1, up: 0, sx: 1, sy: 1, ex: 0, ey: 0, lid: 1, size: 1 };
  /** It goes somewhere in one jump, or jumps where it stands. */
  const hop = (to = fig.to, up = 26, last = 0.5) => {
    gsap.killTweensOf(fig, 'p,sx,sy');
    fig.from = fig.p >= 1 ? fig.to : ((at) => () => at)(standing());
    fig.to = to;
    fig.up = up;
    fig.p = 0;
    gsap.to(fig, { keyframes: [{ sx: 1.16, sy: 0.8, duration: 0.07 }, { sx: 0.9, sy: 1.12, duration: 0.1 }, { sx: 1, sy: 1, duration: last - 0.17 }, { sx: 1.18, sy: 0.8, duration: 0.06 }, { sx: 1, sy: 1, duration: 0.22, ease: 'back.out(3)' }] });
    gsap.to(fig, { p: 1, duration: last, delay: 0.05, ease: 'none' });
  };
  const standing = () => { const a = fig.from(), b = fig.to(), p = fig.p; return [mix(a[0], b[0], p), mix(a[1], b[1], p) - fig.up * 4 * p * (1 - p)]; };
  const eyes = (x, y, last = 0.16) => gsap.to(fig, { ex: x, ey: y, duration: last, ease: 'power2.out' }), blink = () => gsap.fromTo(fig, { lid: 1 }, { keyframes: [{ lid: 0.1, duration: 0.06 }, { lid: 1, duration: 0.08 }] });

  const ship = { x: -60, y: 500, r: 0, s: 1, path: null, u: 0, hold: null, seen: 0 }, SHIP = [45, 48], been = [];
  const bez = (p, u) => [0, 1].map((k) => (1 - u) ** 3 * p[0][k] + 3 * (1 - u) ** 2 * u * p[1][k] + 3 * (1 - u) * u * u * p[2][k] + u ** 3 * p[3][k]);
  /** It flies along a curve of four points; `land` is how it stands at the end, in degrees. */
  const fly = (path, last, { ease = 'sine.inOut', land = null, done } = {}) => {
    Object.assign(ship, { path, u: 0, hold: null, seen: 1, land });
    gsap.fromTo(ship, { u: 0 }, { u: 1, duration: last, ease, onComplete: () => { ship.path = null; done?.(); } });
  };
  trail.width = W; trail.height = H;
  const tg = trail.getContext('2d'), FIRE = ['#FBBF24', '#FB923C', '#F472B6', '#8B4FD9', '#1F1235'];

  /* ---- The tool's own controls ---- */
  tools.append(el('slide', '<span class="pull"></span><output>0 %</output>'), el('ab', '<button class="on" data-v="a"><i>A</i><span>Low tide</span></button><button data-v="b" data-side="b"><i>B</i><span>7 sharp</span></button><button data-v="both" data-side="both"><span>Both</span></button>'), el('f-tap', '', 'i'));
  const [slide, ab, tap] = tools.children, come = (e, on) => gsap.fromTo(e, { opacity: on ? 0 : 1, y: on ? 10 : 0 }, { opacity: on ? 1 : 0, y: on ? 0 : -6, duration: on ? 0.3 : 0.16, ease: on ? 'back.out(1.7)' : 'power1.in' });
  const pull = (n) => { slide.firstElementChild.style.setProperty('--at', `${n * 10}%`); slide.lastElementChild.textContent = `${Math.round(n)} %`; ship.n = n; };
  const choose = (v) => { for (const b of ab.children) b.classList.toggle('on', b.dataset.v === v); glide(ab, 'at-pill', 'film'); };
  const press = (x, y) => gsap.fromTo(tap, { x: x - 17, y: y - 17, scale: 1.5, opacity: 0 }, { keyframes: [{ scale: 0.86, opacity: 0.92, duration: 0.14 }, { scale: 1, opacity: 0.92, duration: 0.1 }, { scale: 1.6, opacity: 0, duration: 0.2 }] });
  gsap.set([slide, ab, tap], { opacity: 0 });
  pull(0);

  /* ---- The story ---- */
  const POST = 140, AIR = [W / 2, 318], cues = [], at = (t, f) => cues.push([t, f]), mid = () => { const a = stage.one.body.to ?? stage.one.body.at; return [a.x + a.w / 2, a.y + a.h / 2]; };
  words.say(['You made', 'a post.'], { plain: true });
  show({}, { k: 0.72, x: W / 2, y: 236 }, { plain: true });
  eyes(0, 3, 0.001);
  at(0.55, blink);
  at(1.05, () => eyes(0, 0));
  at(1.5, () => eyes(0, 3));

  at(2.0, () => { wipe('gold', [W / 2, 420]); words.say(['How it looks', 'on an iPhone']); show({ on: 'iphone' }, { k: 0.655, x: W / 2, y: 236 }); hop(undefined, 34); });
  at(3.0, () => eyes(-3, 2));
  at(3.9, () => { words.say(['How it looks', 'on an Android']); show({ on: 'android' }, ROOM); hop(); });
  at(4.8, () => { eyes(0, 3); blink(); });
  at(5.5, () => { words.say(['How it looks', 'on a foldable']); show({ on: 'duo' }); hop(); });
  at(6.7, () => { show({ on: 'duo-open' }); hop(undefined, 34); });
  at(7.2, () => eyes(3, 2));
  at(8.0, () => { words.say(['How it looks', 'on a desktop']); show({ on: 'desktop' }); hop(); });
  at(8.8, blink);

  at(9.6, () => { wipe('pink', mid()); words.say(['How it looks', 'opened']); show({ on: 'iphone', screen: 'post' }); hop(undefined, 40); eyes(0, 3); });
  at(11.1, () => { words.say(['How it looks', 'as a story']); show({ screen: 'story' }, undefined, { way: [0, 1] }); });
  at(12.6, () => { words.say(['How it looks', 'in the grid']); show({ screen: 'grid' }, undefined, { way: [0, 1] }); eyes(-3, 3); });
  at(14.1, () => { wipe('space', mid()); words.say(['How it looks', 'as a reel']); show({ a: 'waves', screen: 'reel' }, undefined, { way: [1, 0] }); eyes(0, 3); hop(); });

  at(15.8, () => { wipe('orange', mid()); words.say(['How it looks', 'on a small one']); show({ a: 'tide', on: 'iphone-small', screen: 'post' }, undefined, { way: [1, 0] }); hop(); });
  at(17.3, () => { words.say([]); close(166); show({}, { k: 1.5, x: 291, y: -462 }); hop(spot(312, 174), 30); });
  at(17.9, () => eyes(-3, 3));
  at(18.6, () => words.say(['Wait. Where’s', 'the address?']));
  at(19.3, blink);
  at(19.8, () => { show({ marks: true }); hop(undefined, 22, 0.4); });
  at(21.2, () => { wipe('teal', [60, 200]); words.say(['Give it', 'some room.']); close(220, 0.4); come(slide, true); fly([[-50, 560], [60, 660], [-30, 270], [X + 15, 214]], 0.95, { land: 0, done: () => { ship.hold = 'slide'; } }); eyes(-3, 0); });
  at(22.3, () => { const n = { v: 0 }; gsap.to(n, { v: 6, duration: 1.5, ease: 'power2.inOut', onUpdate: () => { pull(n.v); show({ room: n.v }, undefined, { now: true }); } }); eyes(-1, 2, 1.2); });
  at(24.1, () => { words.say(['There it is.']); hop(undefined, 30); eyes(-3, 3); });
  // nothing is covered any more, so the marks go, and the address is all there is to look at
  at(24.4, () => gsap.to(stageEl.querySelector('.marks'), { opacity: 0, duration: 0.55, ease: 'sine.inOut', onComplete: () => show({ marks: false }, undefined, { now: true }) }));

  at(26.0, () => { come(slide, false); gsap.delayedCall(0.4, () => close(-60)); fly([[ship.x, ship.y], [250, 60], [420, 160], [440, 20]], 0.75, { ease: 'power2.in' }); wipe('purple', mid()); words.say(['This one,', 'or that one?']); show({ which: 'both', on: 'iphone', screen: 'home', marks: false, room: 0 }, { x: 28, y: 282, w: 304, h: 338 }); hop(top(one), 30); eyes(3, 3); gsap.delayedCall(0.3, () => { come(ab, true); choose('both'); }); });
  at(26.9, () => eyes(-1, 3));
  at(27.4, () => press(265, 470));
  at(27.6, () => { choose('b'); show({ which: 'b' }); hop(); eyes(0, 3); });
  at(28.3, () => press(196, 470));
  at(28.5, () => { choose('a'); show({ which: 'a' }, undefined, { way: [-1, 0] }); });
  at(29.2, () => press(196, 470));
  at(29.4, () => { choose('b'); show({ which: 'b' }, undefined, { way: [1, 0] }); });

  at(30.4, () => { come(ab, false); wipe('sky', mid()); words.say(['See it before', 'you post it.']); show({ which: 'a', on: 'alone' }, { k: 0.53, x: POST, y: 272 }, { way: [-1, 0] }); hop(); });
  // it is taken away: posted. The ship comes for it, the figure gets off, and what is left is the name. The very middle stays free for the ship, since
  // a player puts its button there when a film is over
  const tow = { x: 0, on: 0 }, HOOK = [POST + 172, 404];
  at(31.0, () => fly([[-60, 600], [120, 700], [240, 520], HOOK], 0.75, { ease: 'power1.out', land: 90, done: () => { tow.on = 1; } }));
  at(31.9, () => { hop(spot(X + 32, 262), 14, 0.62); gsap.fromTo(tow, { x: 0 }, { x: 440, duration: 0.95, ease: 'power2.in', onUpdate: () => { show({}, { k: 0.53, x: POST + tow.x, y: 272 }, { plain: true }); [ship.x, ship.y] = [HOOK[0] + tow.x, HOOK[1]]; }, onComplete: () => { tow.on = 0; } }); });
  at(32.05, () => gsap.to(fig, { size: 1.68, duration: 0.5, ease: 'power2.out' }));
  at(32.78, () => { eyes(0, 0); name.say(['Unposted'], { y: 199, x: X + 75, size: 67 }); });
  // the ship writes the address as it flies by, and stays
  at(32.95, () => { gsap.set(address, { opacity: 1 }); ship.writes = true; fly([[-40, 389], [60, 389], [200, 389], [300, 389]], 0.62, { ease: 'none', done: () => { ship.writes = false; fly([[300, 389], [366, 389], [336, AIR[1]], AIR], 1.05, { ease: 'power2.out', land: 0, done: () => { ship.hold = 'air'; } }); } }); });
  at(33.05, () => eyes(-3, 4));
  at(33.35, () => eyes(3, 4, 0.4));
  at(34.7, () => { eyes(0, 0); blink(); });

  cues.sort((a, b) => a[0] - b[0]);
  let n = -1, next = 0;
  const step = () => {
    const t = ++n / FPS;
    reel.t = t;
    gsap.updateRoot(T0 + t);
    while (cues[next] && cues[next][0] <= t + 1e-6) cues[next++][1]();
    for (const f of stageEl.querySelectorAll('flick-video')) f.turn();
    been.push([ship.x, ship.y, ship.r]);
    if (ship.path) {
      const p = bez(ship.path, ship.u), q = bez(ship.path, Math.min(1, ship.u + 0.02)), v = [q[0] - p[0], q[1] - p[1]], r = Math.hypot(...v) > 0.01 ? (Math.atan2(v[1], v[0]) * 180) / Math.PI + 90 : ship.r, home = ship.land == null ? 0 : clamp((ship.u - 0.72) / 0.28);
      [ship.x, ship.y] = p;
      ship.r = mix(r > 180 ? r - 360 : r, ship.land ?? 0, home);
    } else if (ship.hold === 'slide') { [ship.x, ship.y] = [X + 15 + 206 * (ship.n / 10), 214]; }
    else if (ship.hold === 'air') { ship.y = AIR[1] + Math.sin((t - 34.63) * 2.6) * 5; }
  };
  const paint = () => {
    const [x, y] = standing();
    figure.style.transform = `translate(${x - F / 2}px,${y - F}px) scale(${fig.sx * fig.size},${fig.sy * fig.size})`;
    figure.querySelector('.eyes').style.transform = `translate(${fig.ex}px,${fig.ey}px) scaleY(${fig.lid})`;
    shipEl.style.opacity = ship.seen;
    shipEl.style.transform = `translate(${ship.x - SHIP[0] / 2}px,${ship.y - SHIP[1] / 2}px) rotate(${ship.r}deg) scale(${ship.s})`;
    address.style.clipPath = ship.writes ? `inset(-9px calc(100% - ${Math.max(0, ship.x - 44)}px) -9px -9px)` : '';
    stageEl.style.setProperty('--roof', `${roof.y}px`);
    stageEl.classList.toggle('close', roof.y > -50);
    tg.clearRect(0, 0, W, H);
    if (!ship.seen) return;
    if (tow.on) { tg.fillStyle = '#1F1235'; const a = stage.one.body.at; for (let x = a.x + a.w + 3; x < ship.x - 26; x += 8) tg.fillRect(Math.round(x), Math.round(ship.y - 2), 5, 4); }
    if (ship.hold) for (let k = 0; k < 5; k++) { const s = 7 - k, m = Math.floor(n / 4) + k * 7; tg.fillStyle = FIRE[Math.min(3, k)]; tg.globalAlpha = noise(m) > 0.35 ? 1 : 0; tg.fillRect(Math.round(ship.x + (noise(m, 3) - 0.5) * 6 - s / 2), Math.round(ship.y + 24 + k * 5), s, s); tg.globalAlpha = 1; }
    for (let k = 26; k > 0; k--) {                                                     // what it leaves behind, only as far as it has flown
      const p = been[been.length - k], q = been[been.length - k - 1];
      if (!p || !q || Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6) continue;
      const a = k / 26, m = been.length - k, r = ((p[2] + 180) * Math.PI) / 180, s = Math.round(mix(9, 2, a)), d = 20 + noise(m) * 6;
      tg.fillStyle = FIRE[Math.min(4, Math.floor(a * 5))];
      tg.fillRect(Math.round(p[0] + Math.sin(r) * d + (noise(m, 1) - 0.5) * 18 * a - s / 2), Math.round(p[1] - Math.cos(r) * d + (noise(m, 2) - 0.5) * 18 * a - s / 2), s, s);
    }
  };
  return { seek(to) { if (to < n) return false; while (n < to) step(); paint(); return true; }, get stage() { return stage; } };
}
