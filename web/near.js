// Looking closer: the sums. What stands on the stage is seen through a window, as large as it is wanted. How somebody looks at it is { z, x, y }:
// z times as large, its middle x, y away from where it would stand by itself, in the stage's points. Two that are looked at together have a window
// each and one { z, x, y }, so both always show the same spot.
//
// A view comes here as { rest, pane }, both { x, y, w, h } on the stage: where the outside of its device stands by itself, and its window. A strip has more
// to it than that: { more: [before, after] }, so many points of it lie beyond what stands there, to the left and to the right.

const EDGE = 14, RUN = 0.36, BACK = 12;                                                // how much ground is seen beside a device; how long it runs on, in seconds; how fast it comes back
const AXES = [['x', 'w'], ['y', 'h']], clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

/** How close two taps bring it, and how close it gets at all, for a device whose points are k large on the stage: a desktop on a phone needs more than a phone does until its words can be read. */
export const limits = (k) => ({ tap: clamp(0.8 / k, 2.4, 6), most: Math.max(5, 3 / k) });

// One axis of what is seen z times as large. c: the window's middle. mid: where its own middle stands by itself, from there. least, most: how far that can be pushed, back and on.
function axis({ rest, pane, more }, [n, l], z) {
  const room = pane[l], large = rest[l] * z, off = rest[n] + rest[l] / 2 - pane[n] - room / 2, most = Math.max(0, (large - room) / 2 + EDGE * clamp((z - 1) * 4)), [before, after] = (n === 'x' && more) || [0, 0];
  return { room, c: pane[n] + room / 2, mid: off * clamp((room - large) / Math.max(1, room - rest[l])), least: -most - after * z, most: most + before * z };
}

/** What this makes of the stage: a point p of it is seen at x + p * z, y + p * z, and only inside of l, t, r, b (c: how large its corners are). */
export function lens(v, near) {
  const { pane: w } = v, { z } = near, out = { z, x: 0, y: 0, l: w.x, t: w.y, r: w.x + w.w, b: w.y + w.h, c: w.c };
  if (z !== 1) for (const a of AXES) { const [n, l] = a, { c, mid } = axis(v, a, z); out[n] = c + mid + near[n] - (v.rest[n] + v.rest[l] / 2) * z; }
  return out;
}
/** And back: how it is looked at through a lens that is on its way. */
export function read(v, at) {
  const near = { z: at.z };
  for (const a of AXES) { const [n, l] = a, { c, mid } = axis(v, a, at.z); near[n] = at[n] + (v.rest[n] + v.rest[l] / 2) * at.z - c - mid; }
  return near;
}

/** How to look at it so that what is at `at` now, seen as `from` says, is at `to`, z times as large. */
export function spot(v, from, z, at, to = at) {
  const near = { z };
  AXES.forEach((a, i) => { const [n] = a, was = axis(v, a, from.z), is = axis(v, a, z); near[n] = to[i] - is.c - is.mid - ((at[i] - was.c - was.mid - from[n]) / from.z) * z; });
  return near;
}

/** No further than there is something to see. soft: under a finger it gives way over the edge, less and less. */
export function inside(v, near, soft = false) {
  const out = { ...near };
  for (const a of AXES) {
    const [n] = a, { least, most, room } = axis(v, a, near.z), edge = clamp(near[n], least, most), over = Math.abs(near[n] - edge);
    if (over > 0) out[n] = edge + (soft ? Math.sign(near[n] - edge) * room * (1 - 1 / ((over * 0.55) / room + 1)) : 0);
  }
  return out;
}
/** The same for the size. */
export const give = (z, most) => (z < 1 ? 1 - (1 - z) * 0.35 : z > most ? most * (z / most) ** 0.25 : z);

/** Let go while it moves, at so many points a second: { at(t), last }, how it is looked at t seconds later, and when that ends. It runs out by itself, and comes back from over an edge. */
export function coast(v, near, speed) {
  const [x, y] = AXES.map((a, i) => along(near[a[0]], speed[i], axis(v, a, near.z)));
  return { at: (t) => ({ z: near.z, x: x.at(t), y: y.at(t) }), last: Math.max(x.last, y.last) };
}
function along(from, speed, { least, most }) {
  const back = (d, s, t) => (d + (s + BACK * d) * t) * Math.exp(-BACK * t), run = (t) => from + speed * RUN * (1 - Math.exp(-t / RUN)), end = from + speed * RUN;
  if (from > most || from < least) { const edge = clamp(from, least, most); return { at: (t) => edge + back(from - edge, speed, t), last: 0.8 }; }
  if (end <= most && end >= least) return { at: run, last: RUN * Math.log(1 + Math.abs(end - from) * 4) };
  const edge = clamp(end, least, most), meets = -RUN * Math.log(1 - (edge - from) / (end - from)), left = speed * Math.exp(-meets / RUN);
  return { at: (t) => (t < meets ? run(t) : edge + back(0, left, t - meets)), last: meets + 0.8 };
}
