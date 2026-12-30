// One long picture is several pictures of a post, side by side. Here each is cut out of it, in the browser and to the dot. From then on it is a picture
// like any other: it is shown, looked through and saved the same way.

import { blob, unpacked } from './bleed.js';

const longs = new Map(), cuts = new Map();                                            // the last long ones, and what has been cut out of any of them

function long(src) {
  if (!longs.has(src)) {
    const i = new Image();
    i.src = src;
    const p = unpacked(i);
    p.catch(() => longs.delete(src));
    longs.set(src, p);
    if (longs.size > 2) longs.delete(longs.keys().next().value);                        // each has ten pictures' worth of dots: two are compared, more needn't be held
  }
  return longs.get(src);
}

/** The part of a long one that is meant ([which, of how many]), as a file: with as many dots as it has in there, and nothing between it and the next. */
function carve(p, [i, n]) {
  const [a, b] = [i, i + 1].map((k) => Math.round((k * p.naturalWidth) / n));
  return blob(() => {
    const c = Object.assign(document.createElement('canvas'), { width: b - a, height: p.naturalHeight });
    c.getContext('2d').drawImage(p, a, 0, c.width, c.height, 0, 0, c.width, c.height);
    return c;
  });
}

/** Where what a file shows is to be had: { src, part }, and without a part that is the file itself. Each is cut once, when somebody asks for it. */
export function slide({ src, part }) {
  if (!part) return Promise.resolve(src);
  const id = `${src}|${part}`;
  if (!cuts.has(id)) {
    const p = long(src).then((i) => carve(i, part)).then((b) => URL.createObjectURL(b));
    p.catch(() => cuts.delete(id));
    cuts.set(id, p);
    if (cuts.size > 160) { const [old, was] = cuts.entries().next().value; cuts.delete(old); was.then((u) => URL.revokeObjectURL(u), () => {}); }       // of a file that is saved again and again
  }
  return cuts.get(id);
}
