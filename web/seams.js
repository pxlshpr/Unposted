// Where one picture of a post ends and the next begins: whether something runs over the cut, whether it goes on where it left off, and whether fine
// detail is cut through that may be words. It sees dots and no meaning: what is said here is what is worth a look, not what is wrong.

const list = (all) => (all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : `${all[0]}`);

/** Numbers in words, as short as they can be: 1 to 4, 6 and 8. */
export const counted = (all) => list(all.reduce((rows, n) => { const r = rows.at(-1); if (r && n === r[1] + 1) r[1] = n; else rows.push([n, n]); return rows; }, []).flatMap(([a, b]) => (b - a > 1 ? [`${a} to ${b}`] : a === b ? [a] : [a, b])));
/** What is worth a look at the cuts of a post, in words: [{ says, i }], i being the picture before the cut, from 0. all: what seam() has said of each, or null where there is nothing to say. */
export function remarks(all) {
  const out = [], bare = all.flatMap((s, i) => (s && !s.runs ? [i] : [])), strip = all.filter((s) => s?.runs).length >= Math.max(1, all.length / 2), far = (y) => `${Math.round(y * 100)} % of the way down`;
  for (const [i, s] of all.entries()) {
    if (strip && s?.off) out.push({ i, says: `From ${i + 1} to ${i + 2} something goes on ${Math.abs(s.off.by)} pixels ${s.off.by > 0 ? 'lower' : 'higher'}, ${far(s.off.y)}.` });
    if (s?.words != null) out.push({ i, says: `From ${i + 1} to ${i + 2} the cut goes through something fine, ${far(s.words)}. If those are words, they can’t be read on either.` });
  }
  if (strip && bare.length) out.push({ i: bare[0], says: `Nothing runs across from ${list(bare.map((i) => `${i + 1} to ${i + 2}`))}.` });      // of pictures that have nothing to do with each other nobody expects it
  return out;
}

/** So much is looked at on either side of a cut, in dots of a picture 1080 wide. */
export const SIDE = 160;
const FAR = 40, WAY = 64, TALL = 130;                                                 // from where on two colours are two; how far off something may go on and still be the same thing; taller letters than that are no fine detail

/** A picture's edge as its dots: { w, h, d }. side: 0 the left one, 1 the right one. */
export function edge(img, side) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = iw / 1080, h = Math.round(ih / k), c = Object.assign(document.createElement('canvas'), { width: SIDE, height: h }), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, side ? iw - SIDE * k : 0, 0, SIDE * k, ih, 0, 0, SIDE, h);
  return { w: SIDE, h, d: g.getImageData(0, 0, SIDE, h).data };
}

const at = (p, x, y) => { const i = (y * p.w + x) * 4; return [p.d[i], p.d[i + 1], p.d[i + 2]]; };
const apart = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

/** A column, from top to bottom, as pieces of one colour each: [{ from, to, c }]. What is only a soft edge between two of them is neither. */
function pieces(p, x) {
  const all = [];
  let one = null, off = 0;
  for (let y = 0; y < p.h; y++) {
    const c = at(p, x, y);
    if (one && apart(c, one.c) <= FAR) { one.to = y + 1; one.n++; one.c = one.c.map((v, i) => v + (c[i] - v) / Math.min(one.n, 40)); off = 0; continue; }
    if (one && ++off < 2) continue;                                                     // a single row is no piece
    one = { from: y - (one ? off - 1 : 0), to: y + 1, c, n: 1 };
    off = 0;
    all.push(one);
  }
  return all.filter((s) => s.to - s.from >= 4);
}
/** The colour there is most of. */
function ground(all) {
  let best = { n: 0, c: [0, 0, 0] };
  for (const s of all) { const n = all.reduce((m, t) => m + (apart(s.c, t.c) <= FAR ? t.to - t.from : 0), 0); if (n > best.n) best = { n, c: s.c }; }
  return best.c;
}
/** By how much an end of a piece (from, to) moves from one column to the next, on its way to the cut: read off eight of them. */
function leans(p, x, way, s, end) {
  let y = s[end];
  const inside = end === 'from' ? 0 : -1;
  for (let i = 1; i <= 8; i++) {                                                        // it is followed away from the cut, a column at a time
    const like = (v) => v + inside >= 0 && v + inside < p.h && apart(at(p, x + way * i, v + inside), s.c) <= FAR;
    let n = 0;
    if (like(y)) while (n < 12 && like(y + (end === 'from' ? -1 : 1))) { y += end === 'from' ? -1 : 1; n++; } else while (n < 12 && !like(y)) { y += end === 'from' ? 1 : -1; n++; }
  }
  return (s[end] - y) / 8;
}

/** What runs over a cut and how: a is the right edge of the one picture, b the left edge of the next. → { runs, off: { by, y } or null, words: y or null }, y as a share of the height. */
export function seam(a, b) {
  // twice: right at the cut, and a little in from it. A fold or a shadow may be drawn just there, and what is off is off at both
  const [one, two] = [0, 5].map((n) => over(a, b, n)), off = one.off.filter((o) => two.off.some((t) => Math.abs(o.by - t.by) <= 3 && Math.abs(o.y - t.y) < 0.03)).sort((p, q) => Math.abs(q.by) - Math.abs(p.by))[0] ?? null;
  return { runs: one.runs || two.runs, off, words: words(a, b) };
}

/** The same, n dots away from the cut on either side. */
function over(a, b, n) {
  const h = Math.min(a.h, b.h), xa = a.w - 1 - n, A = pieces(a, xa), B = pieces(b, n), ga = ground(A), gb = ground(B), same = apart(ga, gb) <= FAR, fine = (s) => s.to - s.from < h * 0.97, out = { runs: false, off: [] };
  if (A.length + B.length > 90) return picture(a, b, h);                                 // a photo, or something as rich: there are no pieces to go by
  for (const s of A.filter(fine)) {
    if (same && apart(s.c, ga) <= FAR) continue;                                          // the ground itself
    let best = null;
    for (const t of B) {                                                                // the same thing on the next one: of that colour, and where it was
      if (!fine(t) || apart(s.c, t.c) > FAR) continue;
      const lean = (end) => leans(a, xa, -1, s, end) * (1 + 2 * n), top = t.from - s.from - lean('from'), foot = t.to - s.to - lean('to'), ends = [top, foot].map((d, i) => ({ d, cut: i ? Math.max(s.to, t.to) >= h - 1 : Math.min(s.from, t.from) <= 0 }));
      const fits = ends.filter((e) => !e.cut), near = Math.min(...(fits.length ? fits : [{ d: 0 }]).map((e) => Math.abs(e.d)));
      if (near <= WAY && (!best || near < best.near)) best = { near, top, foot, fits, t };
    }
    if (!best) continue;
    const { near, fits, top, foot, t } = best, lean = Math.max(...['from', 'to'].map((e) => Math.abs(leans(b, n, 1, t, e)))), room = 2.5 + lean * 1.5 + (n && 1);
    if (near <= room) out.runs = true;
    else if (fits.length === 2 && Math.abs(top - foot) <= 3 + near * 0.15 && Math.min(s.to - s.from, t.to - t.from) >= 6 && steady(a, xa, -1, s) && steady(b, n, 1, t)) { out.runs = true; out.off.push({ by: Math.round((top + foot) / 2), y: (s.from + s.to) / 2 / h }); }
    else if (Math.min(s.to, t.to) - Math.max(s.from, t.from) > (Math.max(s.to, t.to) - Math.min(s.from, t.from)) * 0.5) out.runs = true;     // it changes its size just there
  }
  return out;
}
/** Whether a piece comes up to the cut as one that runs over it does: as thick a little further in, and not only a stroke that happens to end there. */
function steady(p, x, way, s) {
  const size = s.to - s.from, in20 = pieces(p, x + way * 20).filter((t) => apart(t.c, s.c) <= FAR && Math.min(t.to, s.to + WAY) - Math.max(t.from, s.from - WAY) > 0);
  return in20.some((t) => Math.abs(t.to - t.from - size) <= 4 + size * 0.2);
}

// A photo over a cut: the last column of the one and the first of the next are as alike as two columns inside of either; or they would be, if one were moved.
function picture(a, b, h) {
  const unlike = (p, x, q, z, by = 0) => { let n = 0, s = 0; for (let y = WAY; y < h - WAY; y += 2) { s += Math.min(80, apart(at(p, x, y), at(q, z, y + by))); n++; } return s / n; };
  const inner = (unlike(a, a.w - 2, a, a.w - 1) + unlike(b, 0, b, 1)) / 2, now = unlike(a, a.w - 1, b, 0);
  if (now <= inner * 1.8 + 3) return { runs: true, off: [] };
  let best = { by: 0, n: now };
  for (let by = -WAY + 4; by <= WAY - 4; by++) { const n = unlike(a, a.w - 1, b, 0, by); if (n < best.n) best = { by, n }; }
  return Math.abs(best.by) > 1 && best.n <= inner * 1.8 + 3 && best.n < now * 0.55 ? { runs: true, off: [{ by: best.by, y: 0.5 }] } : { runs: false, off: [] };
}

/** Where something fine is cut through that may be words: small things of about one size, standing on one line, and the cut goes through one of them or between two that are close. → how far down, as a share, or null. */
function words(a, b) {
  const h = Math.min(a.h, b.h), half = a.w, w = half * 2, ink = inked(a, b, w, h), done = new Uint8Array(w * h), stack = new Int32Array(w * h), all = [];
  for (let i = 0; i < w * h; i++) {
    if (!ink[i] || done[i]) continue;
    let top = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0;
    stack[top++] = i;
    done[i] = 1;
    while (top) {
      const j = stack[--top], x = j % w, y = (j / w) | 0;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, k = Y * w + X;
        if (X >= 0 && X < w && Y >= 0 && Y < h && ink[k] && !done[k]) { done[k] = 1; stack[top++] = k; }
      }
    }
    const W = x1 - x0 + 1, H = y1 - y0 + 1;
    if (H >= 10 && H <= TALL && W >= 2 && W <= H * 2.2 + 4 && n > W * H * 0.12) all.push({ x0, x1: x1 + 1, y0, y1: y1 + 1, h: H, edge: x0 === 0 || x1 === w - 1 });
  }
  let best = null;
  for (const c of all) {
    if (c.x0 >= half || c.h < 10) continue;                                              // from the last one on the left on, or the one that is cut
    const by = c.h * 0.1 + 1, like = (d) => d === c || (d.h > c.h * 0.5 && d.h < c.h * 2 && (Math.abs(d.y1 - c.y1) <= by || Math.abs(d.y0 - c.y0) <= by)), line = all.filter(like).sort((p, q) => p.x0 - q.x0), at = line.indexOf(c), near = (p, q) => q.x0 - p.x1 <= c.h * 1.4;     // a y has its foot below the line, and may be passed over
    const next = line[at + 1], cut = c.x1 > half;
    if (!cut && !(next && next.x0 >= half && next.x0 - c.x1 <= c.h * 0.3)) continue;      // between two words it may well go
    let from = at, to = at;
    while (from > 0 && near(line[from - 1], line[from])) from--;
    while (to < line.length - 1 && near(line[to], line[to + 1])) to++;
    const row = line.slice(from, to + 1), left = row.filter((d) => d.x0 < half).length, right = row.filter((d) => d.x1 > half).length, level = Math.max(...row.map((e) => row.filter((d) => Math.abs(d.y1 - e.y1) <= by).length));
    if (left && right && row.length >= (c.h < 40 ? 5 : 3) && level >= Math.max(3, row.length * 0.6)) best = Math.min(best ?? 1, (c.y0 + c.y1) / 2 / h);
  }
  return best;
}
/** The two sides of a cut as ink and ground: what differs from the colour there is most of round about. */
function inked(a, b, w, h) {
  const S = 40, cw = w / S, ch = Math.ceil(h / S), cells = Array.from({ length: cw * ch }, () => new Map()), ink = new Uint8Array(w * h), dot = (x, y) => (x < a.w ? [a.d, (y * a.w + x) * 4] : [b.d, (y * b.w + x - a.w) * 4]);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const [d, i] = dot(x, y), k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4), m = cells[((y / S) | 0) * cw + ((x / S) | 0)]; m.set(k, (m.get(k) ?? 0) + 1); }
  const base = cells.map((_, i) => {
    const X = i % cw, Y = (i / cw) | 0, sum = new Map();
    for (let y = Math.max(0, Y - 1); y <= Math.min(ch - 1, Y + 1); y++) for (let x = Math.max(0, X - 1); x <= Math.min(cw - 1, X + 1); x++) for (const [k, n] of cells[y * cw + x]) sum.set(k, (sum.get(k) ?? 0) + n);
    let k = 0, n = 0;
    for (const [q, m] of sum) if (m > n) { n = m; k = q; }
    return [((k >> 8) << 4) + 8, (((k >> 4) & 15) << 4) + 8, ((k & 15) << 4) + 8];
  });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [d, i] = dot(x, y), g = base[((y / S) | 0) * cw + ((x / S) | 0)]; ink[y * w + x] = Math.max(Math.abs(d[i] - g[0]), Math.abs(d[i + 1] - g[1]), Math.abs(d[i + 2] - g[2])) > 60 ? 1 : 0; }
  return ink;
}
