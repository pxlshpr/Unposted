// What the tool draws by itself: icons in pixels, and the figure that keeps an eye on what gets covered.

const ROWS = {
  star: '......#......|.....#.#.....|.....#.#.....|....#...#....|#####...#####|#...........#|.#.........#.|..#.......#..|..#...#...#..|.#..##.##..#.|.#.##...##.#.|.###.....###.',
  starred: '......#......|.....###.....|.....###.....|....#####....|#############|#############|.###########.|..#########..|..#########..|.#####.#####.|.####...####.|.###.....###.',
  compare: '#####..#####|#...#..#...#|#...#..#...#|#...#..#...#|#...#..#...#|#...#..#...#|#...#..#...#|#...#..#...#|#...#..#...#|#####..#####',
  settings: '.......####.|########..##|.......####.|............|............|.####.......|##..########|.####.......',
  close: '##.......##|###.....###|.###...###.|..###.###..|...#####...|....###....|...#####...|..###.###..|.###...###.|###.....###|##.......##',
  full: '####....####|####....####|##........##|##........##|............|............|............|............|##........##|##........##|####....####|####....####',
  plus: '....##....|....##....|....##....|....##....|##########|##########|....##....|....##....|....##....|....##....',
  link: '.#####......|#.....#.....|#...#####...|#...#.#...#.|#...#.#...#.|.#####....#.|....#.....#.|.....#####..',
  apart: '.####...####|#....#.#....|#....#.#....|#....#.#....|#....#.#....|#....#.#....|#....#.#....|.####...####',
  before: '....##|...##.|..##..|.##...|##....|.##...|..##..|...##.|....##',
  after: '##....|.##...|..##..|...##.|....##|...##.|..##..|.##...|##....',
  sound: '....##.......|...###....#..|..####.....#.|######..#..#.|######...#..#|######...#..#|######..#..#.|..####.....#.|...###....#..|....##.......',
  silent: '....##.......|...###.......|..####.......|######..#...#|######...#.#.|######....#..|######...#.#.|..####..#...#|...###.......|....##.......',
  save: '.....##.....|.....##.....|.....##.....|.....##.....|.##..##..##.|..########..|...######...|....####....|.....##.....|............|############|############',
};

/** An icon in the colour of the words around it, each of its pixels k dots large. */
export function icon(name, k = 2) {
  const rows = ROWS[name].split('|'), w = rows[0].length, h = rows.length;
  const d = rows.map((r, y) => [...r.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w * k}" height="${h * k}" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
}

/** A device in outline, its fold marked. The one that is chosen is awake: look.css says how. `size`: 1 as in the settings. */
export function outline(d, size = 1) {
  const k = 0.05 * (d.kind === 'tablet' ? 0.95 : 1.12), [w, h] = (d.kind === 'desktop' ? [74, 48] : [Math.max(20, d.w * k), Math.max(28, d.h * k)]).map((n) => n * size);
  const line = d.fold && `background-image:linear-gradient(${d.fold === 'v' ? '90deg,' : ''}transparent calc(50% - .75px),currentColor calc(50% - .75px) calc(50% + .75px),transparent calc(50% + .75px))`;
  return `<span class="shape"><i style="width:${w}px;height:${h}px;${line ?? ''}"></i></span>`;
}

/** One of the crew: a square in its own colour, awake or asleep. */
export const crew = (colour, awake = true) => `<svg class="crew" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="6" fill="${colour}"/><path class="eyes" fill="#1F1235" d="${awake ? 'M8 8h4v9H8zM16 8h4v9h-4z' : 'M6 13h6v3H6zM16 13h6v3h-6z'}"/></svg>`;
