// Looking closer: the sums. What is touched stays under the finger, two always show the same spot, and nobody gets lost beside the device.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coast, give, inside, lens, limits, read, spot } from '../web/near.js';

const WHOLE = { z: 1, x: 0, y: 0 }, near = (a, b, by = 1e-6) => a.every((n, i) => Math.abs(n - b[i]) < by);
// two desktops over one another on a phone, and two phones beside each other in a wide window
const A = { rest: { x: 91, y: 8, w: 200, h: 147 }, pane: { x: 8, y: 4, w: 366, h: 157, c: 12 } }, B = { rest: { x: 91, y: 167, w: 200, h: 147 }, pane: { x: 8, y: 169, w: 366, h: 157, c: 12 } };
const C = { rest: { x: 200, y: 20, w: 150, h: 310 }, pane: { x: 8, y: 4, w: 390, h: 340, c: 12 } }, D = { rest: { x: 406, y: 20, w: 150, h: 310 }, pane: { x: 406, y: 4, w: 390, h: 340, c: 12 } };
const seen = (v, n, [x, y]) => { const l = lens(v, n); return [l.x + x * l.z, l.y + y * l.z]; }, middle = ({ x, y, w, h }) => [x + w / 2, y + h / 2];

test('all of it is what stands there by itself, and it gets closer without a jump', () => {
  for (const v of [A, B, C, D]) {
    const { z, x, y, l, t, r, b, c } = lens(v, WHOLE), p = v.pane;
    assert.deepEqual([z, x, y, l, t, r, b, c], [1, 0, 0, p.x, p.y, p.x + p.w, p.y + p.h, 12]);
    const { x: a, y: d } = lens(v, { z: 1.0001, x: 0, y: 0 });
    assert.ok(Math.hypot(a, d) < 0.2, `${a}, ${d}`);
  }
});

test('what is touched stays under the finger, or goes where the finger goes', () => {
  for (const v of [A, B, C, D]) for (const at of [middle(v.rest), [v.rest.x + 20, v.rest.y + 30]]) for (const z of [1.4, 2.4, 9]) {
    const n = spot(v, WHOLE, z, at);
    assert.ok(near(seen(v, n, at), at), `${at} at ${z}`);
    const to = [at[0] - 12, at[1] + 9], m = spot(v, n, z * 1.5, at, to);
    assert.ok(near(seen(v, m, at), to), 'and on from there');
  }
});

test('two show the same spot: as far from the middle of the one window as of the other', () => {
  for (const [v, u] of [[A, B], [C, D]]) for (const z of [2.7, 6]) {
    const at = [v.rest.x + 40, v.rest.y + 50], n = inside(v, spot(v, WHOLE, z, at)), there = [u.rest.x + 40, u.rest.y + 50], [p, q] = [seen(v, n, at), seen(u, n, there)], [c, d] = [middle(v.pane), middle(u.pane)];
    assert.ok(near([p[0] - c[0], p[1] - c[1]], [q[0] - d[0], q[1] - d[1]]), `${p} and ${q}`);
  }
});

test('no further than there is something to see, and under a finger it gives way', () => {
  for (const v of [A, C]) for (const z of [1.5, 3, 8]) for (const [x, y] of [[9e3, 9e3], [-9e3, 200], [0, -9e3]]) {
    const n = inside(v, { z, x, y }), { rest: r, pane: p } = v, [l, t] = seen(v, n, [r.x, r.y]), [e, b] = seen(v, n, [r.x + r.w, r.y + r.h]);
    for (const [from, to, a, room] of [[l, e, p.x, p.w], [t, b, p.y, p.h]]) {
      if (to - from + 28 <= room) assert.ok(from >= a - 1e-6 && to <= a + room + 1e-6, 'smaller than its window: all of it');
      else assert.ok(from <= a + 14.001 && to >= a + room - 14.001, `never more than a little of the ground: ${from}–${to} in ${a}–${a + room}`);
    }
    const s = inside(v, { z, x, y }, true);
    assert.ok(Math.abs(s.x) >= Math.abs(n.x) && Math.abs(s.x) < Math.abs(n.x) + p.w && Math.abs(s.y) < Math.abs(n.y) + p.h);
  }
  assert.deepEqual([give(1, 5), give(3, 5), give(5, 5)], [1, 3, 5]);
  assert.ok(give(0.2, 5) > 0.6 && give(0.2, 5) < 1 && give(20, 5) > 5 && give(20, 5) < 8);
});

test('a lens on its way can be read back', () => {
  for (const v of [A, C, D]) for (const n of [{ z: 1.3, x: 4, y: -7 }, { z: 5, x: 120, y: -60 }]) { const m = read(v, lens(v, n)); assert.ok(near([m.z, m.x, m.y], [n.z, n.x, n.y])); }
});

test('let go it runs on, and comes back from over an edge', () => {
  const n = { z: 6, x: 0, y: 0 }, slow = coast(A, n, [300, -80]), fast = coast(A, n, [6000, 0]), over = coast(A, { z: 6, x: 700, y: 0 }, [0, 0]), edge = inside(A, { z: 6, x: 9e3, y: 0 }).x;
  assert.deepEqual(slow.at(0), n);
  assert.ok(near([slow.at(0.01).x / 0.01], [300], 6), 'as fast as the finger was');
  assert.ok(near([slow.at(slow.last).x, slow.at(slow.last).y], [300 * 0.36, -80 * 0.36], 0.6));
  assert.ok(Math.max(...Array.from({ length: 60 }, (_, i) => fast.at((i / 59) * fast.last).x)) > edge && near([fast.at(fast.last).x], [edge], 0.5));
  assert.ok(near([over.at(0).x, over.at(over.last).x], [700, edge], 0.5));
});

test('a desktop on a phone comes closer than a phone does', () => {
  assert.deepEqual([limits(0.6).tap, limits(1).tap, limits(0.05).tap], [2.4, 2.4, 6]);
  assert.ok(limits(0.135).tap > 5 && limits(0.135).most > 20 && limits(1).most === 5);
});
