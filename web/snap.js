// A view as a picture: what stands on the stage, the devices with the posts in them, as one PNG. The browser draws it itself: the page goes with its
// styles and its pictures into an SVG, and that onto a canvas. Nothing of it leaves the browser.

import { edgeColour, empty, unpacked } from './bleed.js';
import { seen } from './pixels.js';
import { box, UNDER } from './slides.js';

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

/** What an element shows, as a picture that can be written into the page itself: no larger than it is seen. `lost` gets those that nothing came of. */
function still(e, k, lost) {
  const what = seen(e), r = e.getBoundingClientRect();
  if (!what || !r.width) return null;
  const w = what.videoWidth || what.naturalWidth || what.width, h = what.videoHeight || what.naturalHeight || what.height, s = Math.min(1, Math.max((r.width * k) / w, (r.height * k) / h)), c = sheet(w * s, h * s), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(what, 0, 0, c.width, c.height);
  if (empty(c)) lost.push(e);
  return c.width * c.height < 40000 || clear(c) ? c.toDataURL() : c.toDataURL('image/jpeg', 0.95);
}
/** Whether something of it is see-through: a JPEG would have that black. */
const clear = (c) => { const g = sheet(8, 8).getContext('2d'); g.drawImage(c, 0, 0, 8, 8); return g.getImageData(0, 0, 8, 8).data.some((n, i) => i % 4 === 3 && n < 250); };
/** Every picture in them can be drawn. */
const ready = (views) => Promise.race([wait(5000), Promise.all(views.flatMap((v) => [...v.root.querySelectorAll('img')]).filter((i) => i.src && !i.closest('.under') && !aside(i, i.closest('.swipe'))).map((i) => unpacked(i).catch(() => {})))]);

/** Whether it is one of several, and not the one that is seen: it takes its place, and nothing more. */
function aside(e, among) {
  if (!among) return false;
  const r = e.getBoundingClientRect(), b = among.getBoundingClientRect();
  return r.right < b.left + 1 || r.left > b.right - 1;
}
/** The same markup, standing by itself: pictures, films and drawings are pictures with their bytes in them, and what was scrolled is where it was. */
function copy(root, k, lost) {
  const c = root.cloneNode(true), from = [root, ...root.querySelectorAll('*')], to = [c, ...c.querySelectorAll('*')];
  from.forEach((e, i) => {
    const n = to[i];
    if (e.scrollTop || e.scrollLeft) for (const x of n.children) x.style.translate = `${-e.scrollLeft}px ${-e.scrollTop}px`;
    if (e.classList.contains('under')) return n.remove();                               // the other one of two, that only lies ready
    if (e.classList.contains('badge')) n.style.opacity = '';                             // as it is when somebody has just swiped
    if (!['IMG', 'VIDEO', 'CANVAS', 'FLICK-VIDEO'].includes(e.tagName)) return;
    if (e.classList.contains('px')) return n.remove();
    const u = aside(e, e.closest('.swipe')) ? '' : still(e, k, lost), p = document.createElement('img');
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
async function paint(all, { x, y, k, W, H, under, there = () => true }) {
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
  // Safari draws the pictures in it only once it has read them, and doesn't say when that is: until two in a row are the same, and the posts are in it, it is drawn again
  let last = '';
  for (let n = 0; n < 30; n++) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.setTransform(k, 0, 0, k, -x * k, -y * k);
    under(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(i, 0, 0, W, H);
    q.clearRect(0, 0, 48, 48);
    q.drawImage(c, 0, 0, 48, 48);
    const now = q.getImageData(0, 0, 48, 48).data.join();
    if (n && now === last && (n > 28 || there(c))) break;
    last = now;
    await wait(n < 3 ? 60 : 140);
  }
  return c;
}

/** What colour a part of a picture has, taken together. */
function tone(p, x, y, w, h) { const g = sheet(4, 4).getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(p, x, y, w, h, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data; return [0, 1, 2].map((i) => { let s = 0; for (let j = i; j < 64; j += 4) s += d[j]; return s / 16; }); }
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

/**
 * All pictures of a post, or of two: they stand in no device and on no screen, so they are drawn by hand; and of a strip it is all of it, from the first to
 * the last. marks: with a line for every cut.
 */
function laid(views, { dots, pad, ground, marks }) {
  const all = views.map(({ form: f, swipe: s, root }) => ({ f, s, root, w: f.kind === 'strip' ? s.many * f.wide : f.w, at: (i) => ({ ...box(f, i), ...(f.kind === 'strip' ? { x: i * f.wide } : {}) }) })), beside = views[1] && views[0].form.kind === 'sheet' && Math.abs(views[0].rest.y - views[1].rest.y) < 2, gap = 28;
  const w = (beside ? all.reduce((s, a) => s + a.w, gap) : Math.max(...all.map((a) => a.w))) + pad * 2, h = (beside ? Math.max(...all.map((a) => a.f.h)) : all.reduce((s, a) => s + a.f.h, gap * (all.length - 1))) + pad * 2, k = Math.min(dots, 4800 / w, Math.sqrt(MOST / (w * h))), c = sheet(w * k, h * k), g = c.getContext('2d');
  const [r, G, b] = ground ? [...light(ground)] : [255, 255, 255], words = !ground ? '#8a8d93' : r * 0.3 + G * 0.6 + b * 0.1 > 128 ? '#55585e' : '#c9ccd2';
  if (ground) { g.fillStyle = ground; g.fillRect(0, 0, c.width, c.height); }
  g.imageSmoothingQuality = 'high';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let X = pad, Y = pad;
  for (const a of all) {
    const px = (n) => Math.round(n * k), spots = Array.from({ length: a.s.many }, (_, i) => a.at(i));
    for (const [i, p] of spots.entries()) {                                              // to the dot: or there would be a line between two that isn't in them
      const x = px(X + p.x), y = px(Y + p.y), e = a.s.children[i];
      if (e.tagName === 'CANVAS' ? e.width > 1 : e.naturalWidth) g.drawImage(e, x, y, px(X + p.x + p.w) - x, px(Y + p.y + p.h) - y);
      g.fillStyle = words;
      g.font = `620 ${20 * k}px Handjet, sans-serif`;
      g.fillText(i + 1, x + (p.w * k) / 2, y + (p.h + UNDER / 2) * k);
    }
    if (marks && a.f.kind === 'strip') for (const p of spots.slice(1)) for (let y = 0; y < p.h; y += 12) { g.fillStyle = '#fff'; g.fillRect(px(X + p.x) - k, px(Y + y), 2 * k, 6 * k); g.fillStyle = '#1F1235'; g.fillRect(px(X + p.x) - k, px(Y + y + 6), 2 * k, 6 * k); }
    if (beside) X += a.w + gap; else Y += a.f.h + gap;
  }
  const at = views[0].root.getBoundingClientRect(), { x, y, w: W, h: H } = views[0].rest;
  return Object.assign(c, { at: { x: at.left + x, y: at.top + y, w: W, h: H } });
}
/** A colour's three numbers. */
function light(colour) { const g = sheet(1, 1).getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, 1, 1); return g.getImageData(0, 0, 1, 1).data; }

/** views: those on the stage. o: { dots: for each of a device's points, pad: the room around them in points, ground: a colour, or '' for none }. → a canvas, and `at`: what it covers of the page. */
export async function snap(views, { dots = 3, pad = 40, ground = '' } = {}) {
  for (let n = 0; n < 12 && views.some((v) => v.body.going); n++) await wait(60);       // nothing is drawn on its way to somewhere
  await ready(views);
  if (views[0].form) return laid(views, { dots, pad, ground, marks: views[0].root.classList.contains('cuts') });
  const stands = views.map((v) => ({ ...v.body.at }));                                   // as they stand now: everything goes by this, whatever the page does meanwhile
  const at = stands.map((b) => ({ x: b.x - b.left, y: b.y - b.top, r: b.x + b.w + b.right, b: b.y + b.h + b.foot + (b.desk > 0.5 ? 92 * b.k : 0) })), points = stands[0].w / views[0].layer.w, p = pad * points;
  const x = Math.min(...at.map((a) => a.x)) - p, y = Math.min(...at.map((a) => a.y)) - p, w = Math.max(...at.map((a) => a.r)) + p - x, h = Math.max(...at.map((a) => a.b)) + p - y, k = Math.min(dots / points, Math.sqrt(MOST / (w * h)));
  const seem = views.map((v) => { const p = seen(v.m.firstElementChild), r = v.flight.getBoundingClientRect(), n = p && [p.videoWidth || p.naturalWidth || p.width, p.videoHeight || p.naturalHeight || p.height]; return n?.[0] && r.width ? { r, of: tone(p, 0, 0, ...n) } : null; }).filter(Boolean);
  const all = document.createElement('div'), under = (g) => { for (const b of stands) body(g, b); }, o = views[0].root.getBoundingClientRect(), panes = views.flatMap((v) => [...v.root.querySelectorAll('.glass')]);
  // all of each, however closely somebody looks at it
  let boxes;
  for (let n = 0, lost = [1]; lost.length && n < 8; n++) {                              // and once more, if a picture on it came to nothing
    if (n) await wait(60);
    lost = [];
    boxes = views.reduceRight((go, v) => () => v.whole(go), () => { all.replaceChildren(...views.map((v) => copy(v.root, k, lost))); return panes.map((e) => e.getBoundingClientRect()); })();
  }
  // The glass: what is under it is drawn first, by itself, and lies in it out of focus
  const glass = [...all.querySelectorAll('.glass')], one = 1 / points, frosted = (e) => !/^(none)?$/.test(getComputedStyle(e).backdropFilter ?? getComputedStyle(e).webkitBackdropFilter ?? '');
  if (panes.some(frosted)) {
    const bare = all.cloneNode(true);
    for (const e of bare.querySelectorAll('.tabs')) e.style.visibility = 'hidden';
    const c = await paint(bare, { x, y, k: one, W: Math.round(w * one), H: Math.round(h * one), under });
    panes.forEach((e, i) => { const r = boxes[i]; if (r.width && frosted(e)) glass[i].style.background = `linear-gradient(var(--glass), var(--glass)), url(${haze(c, (r.left - o.left - x) * one, (r.top - o.top - y) * one, r.width * one, r.height * one)}) 0 0 / 100% 100%`; });
  }
  const there = (c) => seem.every(({ r, of }) => tone(c, (r.left - o.left - x) * k, (r.top - o.top - y) * k, r.width * k, r.height * k).every((n, i) => Math.abs(n - of[i]) < 70));
  const c = await paint(all, { x, y, k, W: Math.round(w * k), H: Math.round(h * k), there: views.some((v) => v.lens.at.z !== 1) ? undefined : there, under: (g) => { if (ground) { g.fillStyle = ground; g.fillRect(x, y, w, h); } under(g); } });
  return Object.assign(c, { at: { x: o.left + x, y: o.top + y, w, h } });
}
