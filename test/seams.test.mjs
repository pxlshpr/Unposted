// What is said of the cuts between the pictures of a post. The pictures are made up here, dot by dot, with what is wrong with them known.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { counted, remarks, seam } from '../web/seams.js';

const W = 160, H = 1440, DARK = [27, 27, 31], PAPER = [255, 244, 226], RED = [232, 72, 44], BLUE = [30, 90, 200];
/** The two sides of a cut: at(x, y) is a colour, x from -160 to 159. lower: how many dots further down the right one lies. */
function cut(at, lower = 0) {
  const side = (from, by) => { const d = new Uint8ClampedArray(W * H * 4).fill(255); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const c = at(x + from, y - by); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } return { w: W, h: H, d }; };
  return seam(side(-W, 0), side(0, lower));
}
/** Letters of a made-up alphabet, all on one line at y, `tall` high: stems with a bow or a bar, as a small text has them. */
const line = (y, tall, from = -400, ink = DARK) => (x, row) => {
  const pitch = Math.round(tall * 0.8), n = Math.floor((x - from) / pitch), u = (x - from) - n * pitch, v = row - y, thick = Math.max(2, Math.round(tall / 7)), wide = Math.round(tall * 0.58);
  if (n < 0 || v < 0 || v >= tall || u >= wide || n % 6 === 5) return null;               // every sixth is the room between two words
  return u < thick || (n % 3 === 0 ? v < thick || v >= tall - thick : n % 3 === 1 ? u >= wide - thick || v < thick : Math.abs(v - tall / 2) < thick) ? ink : null;
};

test('a band that runs over a cut runs, level or at a slant', () => {
  for (const slant of [0, 0.3, -0.8]) {
    const s = cut((x, y) => (Math.abs(y - 700 - x * slant) < 60 ? RED : PAPER));
    assert.deepEqual([s.runs, s.off, s.words], [true, null, null], `slant ${slant}`);
  }
  assert.equal(cut((x, y) => (y > 900 ? BLUE : PAPER)).runs, true, 'the edge of a ground is enough');
});

test('one that goes on lower or higher than it was is off by that much, and it is said how far down', () => {
  for (const by of [6, 14, -30]) {
    const { off, runs } = cut((x, y) => (Math.abs(y - 700) < 40 ? RED : y > 1200 ? BLUE : PAPER), by);
    assert.ok(runs && Math.abs(off.by - by) <= 1 && Math.abs(off.y - 0.49) < 0.03, `${by}: ${JSON.stringify(off)}`);
  }
  assert.equal(cut((x, y) => (Math.abs(y - 700) < 40 ? RED : PAPER), 1).off, null, 'one dot is nothing: it may be the file');
  assert.equal(cut((x, y) => ((x < 0 ? y > 300 && y < 400 : y > 900 && y < 1000) ? RED : PAPER)).runs, false, 'two that are far apart have nothing to do with each other');
});

test('nothing runs across where there is only the ground, or a ground of another colour', () => {
  assert.deepEqual(cut(() => PAPER), { runs: false, off: null, words: null });
  assert.equal(cut((x) => (x < 0 ? RED : BLUE)).runs, false);
  assert.equal(cut((x, y) => (Math.abs(x) > 40 && y > 500 && y < 600 ? RED : PAPER)).runs, false, 'what keeps away from the cut on both sides');
});

test('words that are cut through are seen in every size, and what only looks busy isn’t taken for them', () => {
  for (const tall of [14, 22, 34, 60]) for (const from of [-400, -407, -413]) {
    const at = line(500, tall, from), s = cut((x, y) => at(x, y) ?? PAPER);
    assert.ok(s.words == null || Math.abs(s.words - (500 + tall / 2) / H) < 0.02, `${tall} ${from}: ${s.words}`);
    if (from === -400) assert.ok(s.words != null, `${tall} high`);
  }
  const white = line(500, 24, -400, PAPER);
  assert.ok(cut((x, y) => white(x, y) ?? DARK).words != null, 'light on dark too');
  let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bits = Array.from({ length: 90 }, () => [chance() * 320 - 160, chance() * 700 + 300, 6 + chance() * 14, 6 + chance() * 14]);
  assert.equal(cut((x, y) => (bits.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h) ? DARK : PAPER)).words, null, 'crumbs');
  assert.equal(cut((x, y) => (y % 60 < 6 ? BLUE : PAPER)).words, null, 'a ruled page');
  const beside = line(500, 30, 12);
  assert.equal(cut((x, y) => beside(x, y) ?? PAPER).words, null, 'a line that begins after the cut');
});

test('and what is said of them is short, and only what helps', () => {
  const ok = { runs: true, off: null, words: null }, bare = { runs: false, off: null, words: null };
  assert.deepEqual(remarks([ok, ok, ok]), []);
  assert.deepEqual(remarks([bare, bare, ok, bare]), [], 'pictures that have nothing to do with each other');
  assert.deepEqual(remarks([ok, bare, ok, bare, ok]), [{ i: 1, says: 'Nothing runs across from 2 to 3 and 4 to 5.' }]);
  assert.deepEqual(remarks([ok, { runs: true, off: { by: -8, y: 0.4 }, words: 0.62 }, null]).map((r) => [r.i, r.says]), [[1, 'From 2 to 3 something goes on 8 pixels higher, 40 % of the way down.'], [1, 'From 2 to 3 the cut goes through something fine, 62 % of the way down. If those are words, they can’t be read on either.']]);
  assert.deepEqual([[1, 2, 3, 5], [4], [2, 3], [1, 3, 4, 5, 6, 9]].map(counted), ['1 to 3 and 5', '4', '2 and 3', '1, 3 to 6 and 9']);
});
