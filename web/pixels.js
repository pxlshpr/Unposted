// From one picture to the next, by pixels. The next one is there already, under a canvas with the one before on it. Square by square that gives
// way: a pixel flies in, grows over its square, falls into four in the next picture's own colours, and is gone, and what is left is the picture
// itself. So it doesn't matter what the next one is (a picture, a film that plays), and it can stop anywhere, turn back, or follow a thumb.
// The pixels come from the side, under a thumb or between two that are compared; or the ship shoots them, from where it stands on the page.

import { LAST, settle } from './move.js';

const ACROSS = 11, SPREAD = 0.5, SCATTER = 0.17;                                      // squares in a row; when they come, in shares of the whole
const BRAND = ['#1F1235', '#8B4FD9', '#F472B6', '#FB923C', '#FBBF24', '#F3EFFC'];      // what the ship shoots, dark to light
const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

/** Draws `img` so that it fills w by h, cut where it is too long. */
export function cover(g, img, w, h) {
  const iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height;
  if (!iw || !ih) return false;
  const k = Math.max(w / iw, h / ih);
  g.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
  return true;
}

/** What can be drawn of an element that shows a picture: itself, the one that is swiped to, or what a film shows at the moment. */
export function seen(el) {
  if (!el) return null;
  if (el.tagName === 'IMG') return el.complete && el.naturalWidth ? el : null;
  if (el.tagName === 'CANVAS') return el.width > 1 ? el : null;
  if (el.tagName === 'VIDEO') return el.videoWidth && el.readyState >= 2 ? el : null;
  if (el.classList.contains('swipe')) return seen(el.children[Math.round(el.scrollLeft / (el.clientWidth || 1))]);
  const r = el.shadowRoot, v = r?.querySelector('video'), c = r?.querySelector('.frame > canvas.on');
  if (v?.videoWidth && v.readyState >= 2) return v;
  return c?.width > 1 ? c : seen(r?.querySelector('.frame > img'));
}

/** The colours of a picture in the squares it will come in, two for each across and down, and for each square the brand's colour that is as light. */
export function tints(img, ratio) {
  const w = ACROSS * 2, h = Math.max(2, Math.round(w / ratio / 2) * 2), c = sheet(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  try {
    const mid = sheet(w * 6, h * 6), m = mid.getContext('2d');                          // in two steps: a browser that goes there in one picks out single dots
    m.imageSmoothingQuality = 'high';
    if (!img || !cover(m, img, mid.width, mid.height)) return null;
    g.drawImage(mid, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, of = (i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], light = ([r, g, b]) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    return { w, h, at: Array.from({ length: w * h }, (_, i) => `rgb(${of(i)})`), brand: Array.from({ length: w * h }, (_, i) => BRAND[Math.min(5, Math.max(0, Math.floor((light(of(i)) - 0.1) * 6.4)))]) };
  } catch { return null; }                                                             // a picture from elsewhere may be shown, but not read
}

export class Pixels {
  p = 1;
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); }

  get on() { return !!this.old; }

  /**
   * old: a canvas with what was there. tint: the next picture's colours, or null. way: [x, y], the side the pixels come from (1, 0 is the right). w, h: the
   * canvas, in the screen's own dots. ship: { from, to }, where it stands on the page now and in a moment: then they come from there, and only as far as `within`.
   */
  start({ old, tint, way = [1, 0], ship = null, within = null, last = 0.56, w, h }) {
    Object.assign(this, { old, tint, way, ship, within, last, p: 0 });
    if (this.canvas.width !== Math.round(w) || this.canvas.height !== Math.round(h)) { this.canvas.width = Math.round(w); this.canvas.height = Math.round(h); }
    this.canvas.style.display = 'block';
    this.sky?.remove();
    if (ship) {                                                                         // a sheet over the whole page, no finer than it needs to be for squares
      this.sky = Object.assign(sheet(innerWidth, innerHeight), { className: 'sky' });
      document.body.append(this.sky);
    }
  }

  stop() {
    this.old = this.tint = this.ship = null;
    this.p = 1;
    this.canvas.style.display = 'none';
    this.sky?.remove();
    this.sky = null;
  }

  /** At p, 0 to 1, in a window of w by h points: the canvas is as large as that, whatever its own dots are. */
  draw(p, w, h) {
    this.p = p;
    if (!this.old || !(w > 0 && h > 0)) return;
    const { g, ship, tint: t } = this, W = this.canvas.width, H = this.canvas.height, side = w / ACROSS, rows = Math.max(1, Math.ceil(h / side - 0.02)), ch = (side * H) / h, cw = W / ACROSS, [wx, wy] = this.way;
    const spread = ship ? 0.4 : SPREAD, scatter = ship ? 0.16 : SCATTER, life = 1 - spread - scatter, FLY = ship ? 0.5 : 0.62, POP = ship ? 0.66 : FLY, sky = this.sky?.getContext('2d');
    sky?.clearRect(0, 0, this.sky.width, this.sky.height);
    g.setTransform(W / w, 0, 0, H / h, 0, 0);
    g.clearRect(0, 0, w, h);
    cover(g, this.old, w, h);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (p <= 0) return;
    const X = (i) => Math.round(i * cw), Y = (j) => Math.min(H, Math.round(j * ch)), fly = [], here = ship && this.canvas.getBoundingClientRect(), edge = ship && this.within?.getBoundingClientRect();
    const place = ship && [(ship.to[0] - here.left) / here.width, (ship.to[1] - here.top) / here.height], far = ship && Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => Math.hypot(x - place[0], y - place[1]))), near = ship && Math.hypot(Math.max(0, -place[0], place[0] - 1), Math.max(0, -place[1], place[1] - 1));
    const at = (i, j, a, b) => Math.min(t.h - 1, Math.floor(((j + 0.25 + b / 2) / (h / side)) * t.h)) * t.w + i * 2 + a, colour = (i, j, a = 0, b = 0) => (t ? t.at[at(i, j, a, b)] : '#888'), brand = (i, j) => (t ? t.brand[at(i, j, 0, 0)] : BRAND[1 + Math.floor(noise(j, i) * 4)]);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < ACROSS; i++) {
        const x = (i + 0.5) / ACROSS, y = ((j + 0.5) * side) / h, n = noise(i, j), u = ship ? (Math.hypot(x - place[0], y - place[1]) - near) / (far - near) : wx > 0 ? 1 - x : wx < 0 ? x : wy > 0 ? 1 - y : y;
        const leaves = Math.min(1, Math.max(0, u)) * spread + n * scatter - 0.02, q = (p - leaves) / life;
        if (q <= 0) continue;
        if (q >= 1) g.clearRect(X(i), Y(j), X(i + 1) - X(i), Y(j + 1) - Y(j));
        else if (q > POP) {                                                             // there, and sharper: four of them
          const x0 = X(i), y0 = Y(j), xm = Math.round((x0 + X(i + 1)) / 2), ym = Math.round((y0 + Y(j + 1)) / 2);
          for (const [a, b, l, o, r, u2] of [[0, 0, x0, y0, xm, ym], [1, 0, xm, y0, X(i + 1), ym], [0, 1, x0, ym, xm, Y(j + 1)], [1, 1, xm, ym, X(i + 1), Y(j + 1)]]) {
            if (q > 0.82 && noise(i * 2 + a, j * 2 + b) < (q - 0.82) / 0.18) { g.clearRect(l, o, r - l, u2 - o); continue; }
            g.fillStyle = colour(i, j, a, b);
            g.fillRect(l, o, r - l, u2 - o);
          }
        } else fly.push([i, j, q / FLY, n, leaves]);
      }
    for (const [i, j, q, n, leaves] of fly) {                                           // on their way: over everything else
      if (ship && q < 1) {
        const tx = here.left + ((i + 0.5) / ACROSS) * here.width, ty = here.top + (((j + 0.5) * side) / h) * here.height, c = (side / w) * here.width;
        if (edge && (tx < edge.left - c || tx > edge.right + c || ty < edge.top - c || ty > edge.bottom + c)) continue;    // a part of the picture that is out of sight
        const s = settle(Math.min(1, (Math.max(0, leaves) * this.last) / LAST)), fx = ship.from[0] + (ship.to[0] - ship.from[0]) * s, fy = ship.from[1] + (ship.to[1] - ship.from[1]) * s, e = q * (1.7 - 0.7 * q), z = Math.round(5 + (c * 0.86 - 5) * e * e);
        sky.fillStyle = brand(i, j);
        sky.fillRect(Math.round(fx + (tx - fx) * e - z / 2), Math.round(fy + (ty - fy) * e - z / 2), z, z);
        continue;
      }
      const e = ship ? 1 : 1 - (1 - q) ** 3, z = ship ? 1 + 0.34 * Math.sin(Math.PI * Math.min(1, (q - 1) / (POP / FLY - 1))) : 0.34 + 0.66 * Math.min(1, e * 1.06) + 0.16 * Math.sin(Math.PI * q) * q, away = (1 - e) * (1.6 + n * 1.8);
      const mx = (i + 0.5 + wx * away + (n - 0.5) * (1 - e) * (wy ? 1.4 : 0.5)) * cw, my = (j + 0.5 + wy * away + (n - 0.5) * (1 - e) * (wx ? 1.4 : 0.5)) * ch;
      g.fillStyle = ship ? brand(i, j) : colour(i, j, n > 0.5 ? 1 : 0, n > 0.3 && n < 0.8 ? 1 : 0);
      g.fillRect(Math.round(mx - (z * cw) / 2), Math.round(my - (z * ch) / 2), Math.round(z * cw), Math.round(z * ch));
    }
  }
}

/** What an element shows now, with the pixels that lie on it, w by h dots large: where the next change begins. */
export function snapshot(el, pixels, w, h) {
  const c = sheet(w, h), g = c.getContext('2d'), s = seen(el);
  g.imageSmoothingQuality = 'high';
  if (s) try { cover(g, s, c.width, c.height); } catch { /* nothing of it yet */ }
  if (pixels?.on) g.drawImage(pixels.canvas, 0, 0, c.width, c.height);
  return c;
}
