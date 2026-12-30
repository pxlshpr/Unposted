// Looks at a picture where Instagram's own buttons and words will stand on it, and at what the grid cuts off.

/** The picture's light, small enough to go through quickly: { w, h, at(x, y) } with x and y as shares. */
export function light(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, w = 360, h = Math.round((360 * ih) / iw);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, l = new Uint8Array(w * h);
  for (let i = 0; i < l.length; i++) l[i] = d[i * 4] * 0.2126 + d[i * 4 + 1] * 0.7152 + d[i * 4 + 2] * 0.0722;
  return { w, h, l };
}

/** Of a part of the picture (shares): how much of it is bright, and how much goes on in it. */
export function part(p, { x, y, w, h }) {
  const x0 = Math.max(0, Math.floor(x * p.w)), x1 = Math.min(p.w, Math.ceil((x + w) * p.w)), y0 = Math.max(0, Math.floor(y * p.h)), y1 = Math.min(p.h, Math.ceil((y + h) * p.h));
  let n = 0, sum = 0, sq = 0, bright = 0, edges = 0;
  for (let j = y0; j < y1; j++)
    for (let i = x0; i < x1; i++) {
      const v = p.l[j * p.w + i];
      n++; sum += v; sq += v * v;
      if (v > 188) bright++;
      if (i + 1 < x1 && Math.abs(v - p.l[j * p.w + i + 1]) > 44) edges++;
      else if (j + 1 < y1 && Math.abs(v - p.l[(j + 1) * p.w + i]) > 44) edges++;
    }
  if (!n) return { bright: 0, busy: 0, spread: 0 };
  const mean = sum / n;
  return { bright: bright / n, busy: edges / n, spread: Math.sqrt(Math.max(0, sq / n - mean * mean)) };
}

/** What to say about a picture under what stands over it. `over`: from covered(). White on something bright can't be seen; words under a button can't be read. */
export function judge(p, over) {
  const out = [];
  for (const o of over) {
    const s = part(p, o);
    if (s.bright > 0.3) out.push({ ...o, why: 'lost', says: `${cap(o.name)} is white and lands on something bright: it can’t be seen there.` });
    else if (s.busy > 0.02) out.push({ ...o, why: 'under', says: `${cap(o.name)} lands on something in the picture.` });
  }
  return out;
}

/** The profile's grid shows 3 by 4: what of a wider picture is cut off left and right, and whether anything is there. */
export function cropped(p) {
  const ratio = p.w / p.h, cut = ratio > 0.76 ? (1 - 0.75 / ratio) / 2 : 0;
  if (cut < 0.004) return ratio < 0.74 ? { cut: 0, tall: true, busy: 0 } : { cut: 0, busy: 0 };
  const l = part(p, { x: 0, y: 0, w: cut, h: 1 }), r = part(p, { x: 1 - cut, y: 0, w: cut, h: 1 });
  return { cut, busy: Math.max(l.busy, r.busy) };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
