// Bleed: a picture's own edge carried outward, so that what is in it sits further in. The size stays, or becomes the one asked for.

export const HOWS = [
  { id: 'edge', name: 'Edge', says: 'The outermost line goes on outward' },
  { id: 'mirror', name: 'Mirror', says: 'The picture goes on as in a mirror' },
  { id: 'colour', name: 'Colour', says: 'One colour, the middle of the edge' },
  { id: 'blur', name: 'Blur', says: 'The picture itself, large and out of focus' },
];

export const SHAPES = [
  { id: '', name: 'Same' }, { id: '4:5', name: '4:5', w: 1080, h: 1350 }, { id: '3:4', name: '3:4', w: 1080, h: 1440 },
  { id: '1:1', name: '1:1', w: 1080, h: 1080 }, { id: '9:16', name: '9:16', w: 1080, h: 1920 },
];

/** Where the picture lands inside w by h, with `room` percent of the width left free on either side. x and y: 0 to 100, where it leans to. */
export function place(iw, ih, w, h, { room = 0, x = 50, y = 50 } = {}) {
  const k = Math.min(w / iw, h / ih) * (1 - (2 * room) / 100), cw = iw * k, ch = ih * k;
  return { x: ((w - cw) * x) / 100, y: ((h - ch) * y) / 100, w: cw, h: ch };
}

const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** The middle colour of a picture's four edges, as [r, g, b]. */
export function edgeColour(img, iw, ih) {
  const c = sheet(64, 64), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, iw, ih, 0, 0, 64, 64);
  const d = g.getImageData(0, 0, 64, 64).data, all = [[], [], []];
  for (let i = 0; i < 64; i++) for (const at of [i, 63 * 64 + i, i * 64, i * 64 + 63]) for (let k = 0; k < 3; k++) all[k].push(d[at * 4 + k]);
  return all.map((a) => a.sort((p, q) => p - q)[a.length >> 1]);
}

/** Draws `img` with its bleed into w by h of a canvas's context: `room` and where it leans to, and how the edge goes on. */
export function pour(g, img, w, h, { room = 0, how = 'edge', x = 50, y = 50 } = {}) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, p = place(iw, ih, w, h, { room, x, y });
  g.imageSmoothingQuality = 'high';
  const L = p.x, T = p.y, R = p.x + p.w, B = p.y + p.h;
  if (how === 'colour') {
    const c = (img._edge ??= edgeColour(img, iw, ih));
    g.fillStyle = `rgb(${c})`;
    g.fillRect(0, 0, w, h);
  } else if (how === 'mirror') {
    for (let i = -Math.ceil(L / p.w); i * p.w + L < w; i++)
      for (let j = -Math.ceil(T / p.h); j * p.h + T < h; j++) {
        const fx = i & 1, fy = j & 1;
        g.save();
        g.translate(L + (i + (fx ? 1 : 0)) * p.w, T + (j + (fy ? 1 : 0)) * p.h);
        g.scale(fx ? -1 : 1, fy ? -1 : 1);
        g.drawImage(img, -0.5, -0.5, p.w + 1, p.h + 1);                       // half a pixel over, or a line shows where they meet
        g.restore();
      }
  } else if (how === 'blur') {
    // Down to a few pixels and up again: soft in every browser, also where a canvas has no filter.
    const small = sheet(18, Math.max(6, Math.round((18 * h) / w))), s = small.getContext('2d'), k = Math.max(small.width / iw, small.height / ih);
    s.drawImage(img, (small.width - iw * k) / 2, (small.height - ih * k) / 2, iw * k, ih * k);
    const mid = sheet(small.width * 6, small.height * 6), m = mid.getContext('2d');
    m.imageSmoothingQuality = 'high';
    m.drawImage(small, 0, 0, mid.width, mid.height);
    g.drawImage(mid, -w * 0.04, -h * 0.04, w * 1.08, h * 1.08);
    g.fillStyle = 'rgba(0,0,0,.12)';
    g.fillRect(0, 0, w, h);
  } else {
    const one = 1, o = 1;                                                      // the line of pixels one in from the edge: the outermost may be half see-through
    g.drawImage(img, o, o, one, one, 0, 0, L + 1, T + 1);
    g.drawImage(img, iw - o - one, o, one, one, R - 1, 0, w - R + 1, T + 1);
    g.drawImage(img, o, ih - o - one, one, one, 0, B - 1, L + 1, h - B + 1);
    g.drawImage(img, iw - o - one, ih - o - one, one, one, R - 1, B - 1, w - R + 1, h - B + 1);
    g.drawImage(img, 0, o, iw, one, L, 0, p.w, T + 1);
    g.drawImage(img, 0, ih - o - one, iw, one, L, B - 1, p.w, h - B + 1);
    g.drawImage(img, o, 0, one, ih, 0, T, L + 1, p.h);
    g.drawImage(img, iw - o - one, 0, one, ih, R - 1, T, w - R + 1, p.h);
  }
  g.drawImage(img, L, T, p.w, p.h);
}

/** Draws `img` with its bleed on a new canvas, as large as the picture or as the shape that was asked for. `most`: no wider than this. */
export function bleed(img, o = {}, most = Infinity) {
  const shape = SHAPES.find((s) => s.id === o.to && s.w), w = shape ? shape.w : img.naturalWidth || img.width, h = shape ? shape.h : img.naturalHeight || img.height, k = Math.min(1, most / w);
  const c = sheet(Math.round(w * k), Math.round(h * k));
  pour(c.getContext('2d'), img, c.width, c.height, o);
  return c;
}

/** Whether nothing at all comes of drawing it. */
export function empty(p) {
  const g = sheet(8, 8).getContext('2d', { willReadFrequently: true });
  g.drawImage(p, 0, 0, 8, 8);
  return !g.getImageData(0, 0, 8, 8).data.some((n, i) => i % 4 === 3 && n);
}
/** A picture that can be drawn, now. Safari says of one that it is open, and for a moment draws nothing: while it is still unpacking it for another place on the page. */
export async function unpacked(img) {
  await img.decode();
  for (let n = 0; n < 40 && empty(img); n++) await new Promise((r) => setTimeout(r, 25));
  return img;
}
/**
 * A canvas as a file. c may also be what draws it: when the page has only just been opened, or it is short of room, Safari now and then has nothing to show
 * for it, or no file at all, and then it is drawn once more.
 */
export async function blob(c, type = 'image/png', q) {
  for (let n = 1; ; n++) {
    const d = typeof c === 'function' ? c() : c, b = n < 12 && empty(d) ? null : await new Promise((yes) => d.toBlob(yes, type, q));
    if (b) return b;
    if (n > 20) throw new Error('This browser has no room for the picture');
    await new Promise((r) => setTimeout(r, 25 * n));
  }
}
