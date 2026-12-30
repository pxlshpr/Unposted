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

/**
 * The profile's grid shows 3 by 4, so a wider picture loses a little left and right: { cut, side } with what is lost on each side (a share), and
 * 'left', 'right' or 'both' when something is cut into there. What runs off the picture's own edge anyway (a ground, a line) is not missed; what
 * stands inside the picture and reaches into the strip (a letter) is.
 */
export function cropped(p) {
  const { w, h, l } = p, ratio = w / h, cut = ratio > 0.76 ? (1 - 0.75 / ratio) / 2 : 0, n = Math.round(cut * w), hit = [0, 0];
  if (n < 1) return { cut: 0, side: '', tall: ratio < 0.74 };
  const stack = new Int32Array(w * h);
  for (const lit of [true, false]) {                                                    // white on dark, then dark on white
    const seen = new Uint8Array(w * h), start = (i) => (lit ? l[i] > 128 : l[i] < 128), on = (i) => !seen[i] && (lit ? l[i] > 48 : l[i] < 208);   // a thin line goes dim in places: it still hangs together
    for (const right of [0, 1])
      for (let y = 0; y < h; y++)
        for (let k = 0; k < n; k++) {
          const s = y * w + (right ? w - 1 - k : k);
          if (seen[s] || !start(s)) continue;
          let top = 0, edge = false, lost = 0, y0 = y, y1 = y;
          const go = (i) => { seen[i] = 1; stack[top++] = i; };
          go(s);
          while (top) {
            const i = stack[--top], x = i % w, r = (i / w) | 0;
            if (x === 0 || r === 0 || x === w - 1 || r === h - 1) edge = true;
            if (x < n || x >= w - n) { lost++; if (r < y0) y0 = r; if (r > y1) y1 = r; }
            if (x > 0 && on(i - 1)) go(i - 1);
            if (x < w - 1 && on(i + 1)) go(i + 1);
            if (r > 0 && on(i - w)) go(i - w);
            if (r < h - 1 && on(i + w)) go(i + w);
          }
          if (!edge && lost >= 6 && y1 - y0 >= 3) hit[right]++;
        }
  }
  return { cut, side: hit[0] && hit[1] ? 'both' : hit[0] ? 'left' : hit[1] ? 'right' : '' };
}

/** The marks over a picture, as markup: `over` from covered(), `p` its light when it is known. In the feed also what the profile's grid will cut off. */
export function marks(over, p, grid = false) {
  const bad = new Set(p ? judge(p, over).map((b) => b.name) : []), cut = grid && p ? cropped(p).cut * 100 : 0;
  return over.map((o) => `<i class="${bad.has(o.name) ? 'bad' : ''}" style="left:${o.x * 100}%;top:${o.y * 100}%;width:${o.w * 100}%;height:${o.h * 100}%"></i>`).join('')
    + (cut ? `<i class="side" style="left:0;top:0;bottom:0;width:${cut}%"></i><i class="side r" style="right:0;top:0;bottom:0;width:${cut}%"></i>` : '');
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
