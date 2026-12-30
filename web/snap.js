// A view as a picture: what stands on the stage, the devices with the posts in them, as one PNG. The browser draws it itself: the page goes with its
// styles and its pictures into an SVG, and that onto a canvas. Nothing of it leaves the browser.

import { edgeColour } from './bleed.js';
import { seen } from './pixels.js';

const NS = 'http://www.w3.org/2000/svg', MOST = 16e6;                                  // an iPhone has no canvas with more dots than that
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

// Safari draws soft shadows wrongly inside an SVG, so there are none in it: the body and its shadow are drawn by hand, and Instagram's own few are lines.
const INSTEAD = `.slot > .shade, .slot > .rim, .slot > .hair { display: none !important; }
.slot * { box-shadow: none !important; }
.slot > .press { border: 2px solid #3a3b3f; }
.tabs .glass { border: .6px solid var(--rim); }
.dots.own { display: none !important; }
.short .tabs .glass, .android-ui .tabs .glass { border: 0; border-top: .5px solid var(--line); }
.kinds span.on { background: linear-gradient(var(--ink), var(--ink)) 0 100% / 100% 1.5px no-repeat; }`;
let styles;
const css = () => (styles ??= Promise.all([...document.querySelectorAll('link[rel="stylesheet"]')].map(async (l) => (await fetch(l.href)).text())).then((all) => `${all.join('\n').replace(/@font-face\s*\{[^}]*\}/g, '')}\n${INSTEAD}`));

/** What an element shows, as a picture that can be written into the page itself: no larger than it is seen. */
function still(e, k) {
  const what = seen(e), r = e.getBoundingClientRect();
  if (!what || !r.width) return null;
  const w = what.videoWidth || what.naturalWidth || what.width, h = what.videoHeight || what.naturalHeight || what.height, s = Math.min(1, Math.max((r.width * k) / w, (r.height * k) / h)), c = sheet(w * s, h * s), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(what, 0, 0, c.width, c.height);
  return c.width * c.height < 40000 ? c.toDataURL() : c.toDataURL('image/jpeg', 0.95);
}

/** The same markup, standing by itself: pictures, films and drawings are pictures with their bytes in them, and what was scrolled is where it was. */
function copy(root, k) {
  const c = root.cloneNode(true), from = [root, ...root.querySelectorAll('*')], to = [c, ...c.querySelectorAll('*')];
  from.forEach((e, i) => {
    const n = to[i];
    if (e.scrollTop || e.scrollLeft) for (const x of n.children) x.style.translate = `${-e.scrollLeft}px ${-e.scrollTop}px`;
    if (!['IMG', 'VIDEO', 'CANVAS', 'FLICK-VIDEO'].includes(e.tagName)) return;
    if (e.classList.contains('px')) return n.remove();
    const u = still(e, k), p = document.createElement('img');
    p.className = n.className;
    p.style.cssText = n.style.cssText;
    if (e.tagName === 'FLICK-VIDEO' || e.tagName === 'VIDEO') p.style.objectFit = 'cover';
    if (u) p.src = u;
    n.replaceWith(p);
  });
  return c;
}

/** The body of a device and the shadow under it, as devices.css has them. */
function body(g, a) {
  const X = a.x - a.left, Y = a.y - a.top, W = a.w + a.left + a.right, H = a.h + a.top + a.foot, l = a.k, at = g.getTransform().a, there = Math.min(1, Math.max(0, a.body));
  const round = (by, r, down = 0) => { g.beginPath(); g.roundRect(X - by, Y - by + down, W + by * 2, H + by * 2, Math.max(0, r + by)); };
  for (const [y, blur, by, dark] of [[9, 20, -6, 0.34], [3, 8, 0, 0.12]]) {
    const s = Math.min(W, H) / 200;
    g.save();
    g.shadowColor = `rgba(0,0,0,${dark * (0.35 + 0.65 * there)})`;
    g.shadowBlur = blur * s * at;
    g.shadowOffsetX = 1e5;                                                              // only the shadow: what throws it stands far outside
    g.translate(-1e5 / at, 0);
    round(by * s, a.R, y * s);
    g.fill();
    g.restore();
  }
  if (there > 0.5) for (const [by, colour] of [[2.6, '#2a2b2e'], [1.5, '#77787c'], [0, '#050506']]) { round(by * l, a.R); g.fillStyle = colour; g.fill(); }
  else { g.beginPath(); g.roundRect(a.x - 1, a.y - 1, a.w + 2, a.h + 2, a.r + 1); g.fillStyle = 'rgba(128,130,136,.3)'; g.fill(); }
}

/** Copies of what stands on the stage, drawn W by H large: k dots for each of the stage's points, from x, y of it. under(g): what lies below. → a canvas. */
async function paint(all, { x, y, k, W, H, under }) {
  const hold = document.createElement('div'), style = document.createElement('style'), svg = document.createElementNS(NS, 'svg'), room = document.createElementNS(NS, 'foreignObject');
  all.style.cssText = `position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0;transform:scale(${k}) translate(${-x}px,${-y}px);font:400 15px/20px -apple-system,system-ui,sans-serif;-webkit-font-smoothing:antialiased`;
  style.textContent = await css();
  hold.style.cssText = `position:relative;width:${W}px;height:${H}px;overflow:hidden`;
  hold.append(style, all);
  room.append(hold);
  svg.append(room);
  for (const e of [svg, room]) { e.setAttribute('width', W); e.setAttribute('height', H); }                  // Safari doesn't enlarge what is in a foreignObject along with the drawing: that is done inside
  const i = new Image(), c = sheet(W, H), g = c.getContext('2d'), t = sheet(48, 48), q = t.getContext('2d', { willReadFrequently: true });
  i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  await i.decode().catch(() => { if (!i.naturalWidth) throw new Error('This browser can’t draw it'); });
  // Safari draws the pictures in it only once it has read them, and doesn't say when that is: until two in a row are the same, it is drawn again
  let last = '';
  for (let n = 0; n < 12; n++) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.setTransform(k, 0, 0, k, -x * k, -y * k);
    under(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(i, 0, 0, W, H);
    q.clearRect(0, 0, 48, 48);
    q.drawImage(c, 0, 0, 48, 48);
    const now = q.getImageData(0, 0, 48, 48).data.join();
    if (n && now === last) break;
    last = now;
    await wait(n < 3 ? 60 : 140);
  }
  return c;
}

/** What lies under a piece of glass, out of focus: as few dots as leave nothing sharp, with more colour in them, as the glass has it. */
function haze(c, x, y, w, h) {
  const W = Math.max(2, Math.round(w / 14)), H = Math.max(2, Math.round(h / 14)), t = sheet(W, H), g = t.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, x, y, w, h, 0, 0, W, H);
  const p = g.getImageData(0, 0, W, H), d = p.data;
  for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.213 + d[i + 1] * 0.715 + d[i + 2] * 0.072; for (let j = 0; j < 3; j++) d[i + j] = l + (d[i + j] - l) * 1.6; }
  g.putImageData(p, 0, 0);
  return t.toDataURL();
}

/** What lies behind the devices: a colour, or '' for nothing. `own` is the colour at the edge of the picture that is shown. */
export function behind(views, ground) {
  if (ground !== 'own') return ground === 'clear' ? '' : ground ?? '';
  const p = seen(views[0].m.firstElementChild);
  return p ? `rgb(${edgeColour(p, p.videoWidth || p.naturalWidth || p.width, p.videoHeight || p.naturalHeight || p.height)})` : '';
}

/** views: those on the stage. o: { dots: for each of a device's points, pad: the room around them in points, ground: a colour, or '' for none }. → a canvas, and `at`: what it covers of the page. */
export async function snap(views, { dots = 3, pad = 40, ground = '' } = {}) {
  for (let n = 0; n < 12 && views.some((v) => v.body.going); n++) await wait(60);       // nothing is drawn on its way to somewhere
  const stands = views.map((v) => ({ ...v.body.at }));                                   // as they stand now: everything goes by this, whatever the page does meanwhile
  const at = stands.map((b) => ({ x: b.x - b.left, y: b.y - b.top, r: b.x + b.w + b.right, b: b.y + b.h + b.foot + (b.desk > 0.5 ? 92 * b.k : 0) })), points = stands[0].w / views[0].layer.w, p = pad * points;
  const x = Math.min(...at.map((a) => a.x)) - p, y = Math.min(...at.map((a) => a.y)) - p, w = Math.max(...at.map((a) => a.r)) + p - x, h = Math.max(...at.map((a) => a.b)) + p - y, k = Math.min(dots / points, Math.sqrt(MOST / (w * h)));
  const all = document.createElement('div'), under = (g) => { for (const b of stands) body(g, b); }, o = views[0].root.getBoundingClientRect(), panes = views.flatMap((v) => [...v.root.querySelectorAll('.glass')]);
  // all of each, however closely somebody looks at it
  const boxes = views.reduceRight((go, v) => () => v.whole(go), () => { all.append(...views.map((v) => copy(v.root, k))); return panes.map((e) => e.getBoundingClientRect()); })();
  // The glass: what is under it is drawn first, by itself, and lies in it out of focus
  const glass = [...all.querySelectorAll('.glass')], one = 1 / points, frosted = (e) => !/^(none)?$/.test(getComputedStyle(e).backdropFilter ?? getComputedStyle(e).webkitBackdropFilter ?? '');
  if (panes.some(frosted)) {
    const bare = all.cloneNode(true);
    for (const e of bare.querySelectorAll('.tabs')) e.style.visibility = 'hidden';
    const c = await paint(bare, { x, y, k: one, W: Math.round(w * one), H: Math.round(h * one), under });
    panes.forEach((e, i) => { const r = boxes[i]; if (r.width && frosted(e)) glass[i].style.background = `linear-gradient(var(--glass), var(--glass)), url(${haze(c, (r.left - o.left - x) * one, (r.top - o.top - y) * one, r.width * one, r.height * one)}) 0 0 / 100% 100%`; });
  }
  const c = await paint(all, { x, y, k, W: Math.round(w * k), H: Math.round(h * k), under: (g) => { if (ground) { g.fillStyle = ground; g.fillRect(x, y, w, h); } under(g); } });
  return Object.assign(c, { at: { x: o.left + x, y: o.top + y, w, h } });
}
