// What belongs together: pictures and films told apart by their shape, and put into designs by their names and folders. The same rules for a folder
// on a computer and for what somebody puts into the page in their browser.

const KIND = /(^|[-_ .])(post|feed|square|carousel|story|stories|reel|reels)(?=$|[-_ .\d])/gi;
const VERSION = /[-_ .]v(\d+)$/i;
const NOT_A_POST = /^(avatar|profile|icon|logo|favicon|cover|thumb)([-_ .]|$)/i;

export const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare;
export const slug = (s) => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-+|-+$/g, '').normalize('NFC') || 'post';
export const title = (s) => { const t = s.replace(/[-_]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
const last = (p) => p.slice(p.lastIndexOf('/') + 1), above = (p) => p.slice(0, Math.max(0, p.lastIndexOf('/')));

/** Several files that are one post, story or reel, in the order they are given. */
export const item = (files) => ({ w: files[0].w, h: files[0].h, files: files.map((f) => ({ src: f.src, film: !!f.film, w: f.w, h: f.h, v: f.v, ...(f.part ? { part: f.part } : {}) })) });

const SHAPES = [3 / 4, 4 / 5, 1], MOST = 20;                                            // the shapes of a post's pictures, the usual one first, and how many there can be
/** How many pictures of a post a long one is, by its shape alone: 1, unless it is wider than any single one can be (1.91 to 1) and so many of them stand in it side by side. */
export function slides({ w, h }) {
  if (!(w / h > 1.95)) return 1;
  const all = SHAPES.map((r) => ({ n: Math.round(w / h / r), r })).filter(({ n, r }) => n <= MOST && Math.abs(w / h / r / n - 1) < 0.004);
  return (all.find(({ n }) => (w / n) % 1080 === 0) ?? all[0])?.n ?? 1;
}
/** The pictures of a post. A long one is several: each gets the part of it that it is. said: how many the only one is, when somebody says so. */
export const post = (files, said) => item(files.flatMap((f) => { const n = (files.length === 1 && said) || (f.film ? 1 : slides(f)); return n < 2 ? [f] : Array.from({ length: n }, (_, i) => ({ ...f, w: f.w / n, part: [i, n] })); }));
/** And back: the files that a post was made of. */
export const uncut = ({ files }) => files.filter((f) => !f.part?.[0]).map(({ part, ...f }) => ({ ...f, w: f.w * (part?.[1] ?? 1) }));

/** What a picture or a film is, by its shape alone. */
export const kindOf = (f) => (f.w / f.h > 0.65 ? 'post' : f.film ? 'reel' : 'story');

/** Is it one of the account's own things (its face, a logo) and no post? */
export const aside = (path) => NOT_A_POST.test(last(path));

/**
 * files: [{ path, src, film, w, h, v }]. `path` is from the folder's top, with / between, and ends in / for a film that is a folder itself; `v` changes when
 * the file does. whole: the folder's own name. → [{ id, name, note, dir, post, story, reel }], in the order of their names.
 */
export function sort(files, whole = 'post') {
  const groups = new Map();                                                            // id → { name, dir, files }
  for (const f of files) {
    const p = f.path.replace(/\/$/, ''), home = above(p);
    let stem = f.path.endsWith('/') ? last(p) : last(p).replace(/\.[^.]*$/, '');
    if (NOT_A_POST.test(stem)) continue;
    const v = Number(stem.match(VERSION)?.[1] ?? 0);
    stem = stem.replace(VERSION, '');
    const word = [...stem.matchAll(KIND)].at(-1), said = word?.[2].toLowerCase();         // the last of them says it: "square-story" is a story
    const rest = (word ? stem.slice(0, word.index) + word[1] + stem.slice(word.index + word[0].length) : stem).replace(/[-_ .]*\d{1,2}$/, (n) => (!home && !said ? n : '')).replace(/^[-_ .]+|[-_ .]+$/g, '').replace(/[-_ .]{2,}/g, '-');
    const id = home ? slug(home) : slug(rest || whole);
    if (!groups.has(id)) groups.set(id, { name: title(home ? last(home) : rest || whole), dir: home, files: [] });
    if (!f.w || f.w < 200) continue;
    groups.get(id).files.push({ ...f, version: v, stem, order: last(p), kind: said?.startsWith('stor') ? 'story' : said?.startsWith('reel') ? 'reel' : said ? 'post' : kindOf(f) });
  }
  const all = [];
  for (const [id, g] of groups) {
    if (!g.files.length) continue;
    const d = { id, name: g.name, note: '', dir: g.dir, post: null, story: null, reel: null };
    for (const kind of ['post', 'story', 'reel']) {
      const newest = new Map();                                                        // of several versions of one picture only the newest is shown
      for (const f of g.files) if (f.kind === kind && (!newest.has(f.stem) || newest.get(f.stem).version < f.version)) newest.set(f.stem, f);
      if (newest.size) d[kind] = (kind === 'post' ? post : item)([...newest.values()].sort((a, b) => natural(a.order, b.order)));
    }
    if (!d.reel && d.story?.files[0].film) d.reel = d.story;
    if (!d.story && d.reel) d.story = d.reel;
    all.push(d);
  }
  return all.sort((a, b) => natural(a.name, b.name));
}
