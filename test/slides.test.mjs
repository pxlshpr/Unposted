// The sums behind a post of several pictures: which dots are large, how all of them lie on a strip and a sheet, and what an address says of them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coast, inside } from '../web/near.js';
import { format, parse } from '../web/state.js';

globalThis.matchMedia ??= () => ({ matches: false });                                  // it asks whether things may move, which only a browser can say
const { box, dots, sheet, strip, UNDER } = await import('../web/slides.js');

test('the dots: up to five are alike, of more three are large and it goes along', () => {
  assert.deepEqual(dots(5, 3).sizes, [1, 1, 1, 1, 1]);
  assert.deepEqual(dots(10, 0).sizes, [1, 1, 1, 0.66, 0.33, 0, 0, 0, 0, 0]);
  let from = 0;
  const seen = [];
  for (const i of [0, 1, 2, 3, 4, 3, 2, 1]) { const d = dots(10, i, from); from = d.from; assert.equal(d.sizes[i], 1, 'the one that is seen is a large one'); assert.ok(d.sizes.filter(Boolean).length <= 7); seen.push(from); }
  assert.deepEqual(seen, [0, 0, 0, 1, 2, 2, 2, 1], 'the row only moves when the seen one would leave the large ones');
  assert.deepEqual([dots(20, 19).from, dots(20, 19).sizes.slice(-6)], [17, [0, 0.33, 0.66, 1, 1, 1]]);
});

test('a strip and a sheet are as large as their room, and no larger', () => {
  for (const room of [{ w: 402, h: 560 }, { w: 1400, h: 800 }, { w: 320, h: 300 }, { w: 402, h: 270 }]) for (const ratio of [0.75, 0.8, 1, 1.91]) {
    const s = strip(room, ratio);
    assert.ok(s.h <= room.h + 1 && Number.isInteger(s.wide) && s.w === room.w && s.wide * 1.7 <= room.w, JSON.stringify([room, ratio, s]));
    assert.equal(box(s, 3).x - box(s, 2).x, s.wide, 'nothing lies between two of them');
    assert.equal(box(s, 0).x + s.wide / 2, room.w / 2, 'the first one begins in the middle');
    for (const n of [2, 3, 7, 10, 20]) {
      const f = sheet(n, room, ratio), last = box(f, n - 1);
      if (f.wide > 20) assert.ok(f.w <= room.w && f.h <= room.h + 1, JSON.stringify([room, ratio, n, f]));
      assert.ok(last.x + last.w <= f.w && last.y + last.h + UNDER <= f.h + 1);
    }
  }
});

test('the address of one of several, and of two that were let go of each other', () => {
  for (const s of ['#a=night&i=4', '#a=night&b=three&v=both&i=4,2', '#a=night&b=three&v=b&s=strip&i=4', '#a=night&full=1']) assert.equal(format(parse(s)), s);
  assert.deepEqual([parse('#a=night&i=4').i, parse('#a=night&i=4').j], [3, null]);
  assert.deepEqual([parse('#a=night&b=three&i=4,1').i, parse('#a=night&b=three&i=4,1').j], [3, 0]);
  assert.equal(parse('#a=night&i=4,6').j, null, 'one by itself has nobody to be let go of');
  for (const s of ['i=0', 'i=-3', 'i=x', 'i=', 'i=1e9']) assert.ok(Number.isInteger(parse(`#a=night&${s}`).i) && parse(`#a=night&${s}`).i >= 0, s);
  assert.equal(format(parse('#a=night&i=1')), '#a=night');
});

test('looked at closely, a strip can be pushed as far as there is more of it', () => {
  const v = { rest: { x: 0, y: 100, w: 402, h: 300 }, pane: { x: 0, y: 0, w: 402, h: 600 } }, long = { ...v, more: [500, 1700] };
  assert.ok(inside(v, { z: 2, x: -5000, y: 0 }).x > -300);
  assert.equal(Math.round(inside(long, { z: 2, x: -5000, y: 0 }).x), Math.round(inside(v, { z: 2, x: -5000, y: 0 }).x - 3400));
  assert.equal(Math.round(inside(long, { z: 2, x: 5000, y: 0 }).x), Math.round(inside(v, { z: 2, x: 5000, y: 0 }).x + 1000));
  const run = coast(long, { z: 2, x: 0, y: 0 }, [-3000, 0]);
  assert.ok(run.at(run.last).x < -900, 'thrown it runs on, past its window');
});
