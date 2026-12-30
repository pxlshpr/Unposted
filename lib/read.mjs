// A folder of pictures and films, read as posts: what belongs together, what is a post, a story or a reel, and in which order.

import { readFile, readdir, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { aside, item, natural, post, slug, sort, title, uncut } from '../web/sort.js';
import { size } from './size.mjs';

const PICTURE = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg']);
const FILM = new Set(['.mp4', '.mov', '.m4v', '.webm']);
const OTHER = new Map([...['.heic', '.heif', '.tif', '.tiff', '.dng', '.bmp', '.jxl'].map((e) => [e, 'save it as JPG or PNG']), ...['.mkv', '.avi', '.wmv', '.mpg', '.mpeg', '.3gp', '.mts'].map((e) => [e, 'save it as MP4'])]);       // what no browser shows, or not every one
const json = async (f) => { try { return JSON.parse(await readFile(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw new Error(`${f} can't be read: ${e.message}`); } };
const text = async (f) => { try { return (await readFile(f, 'utf8')).trim(); } catch { return null; } };

/** `where`: a folder, or files. Gives { root, title, account, designs, pairs, … } with every address relative to `root`, and `left`: [{ name, why }], what was meant to be shown and can't be. */
export async function read(where) {
  const first = resolve(where[0] ?? '.'), one = (await stat(first)).isDirectory();
  const root = one ? first : dirname(first);
  const said = (one && (await json(join(root, 'unposted.json')))) || {};
  const src = (f) => relative(root, f).split(sep).join('/');

  const found = one ? await walk(root, root) : where.map((f) => resolve(f)).filter((f) => dirname(f).startsWith(root));
  const face = said.account?.picture && resolve(root, said.account.picture);
  const files = await Promise.all(found.filter((f) => f !== face && !aside(src(f))).map(async (f) => ({ path: src(f), ...(OTHER.has(extname(f).toLowerCase()) ? { why: OTHER.get(extname(f).toLowerCase()) } : await file(f, src)) })));
  const auto = new Map(sort(files.filter((f) => !f.why), basename(root)).map((d) => [d.id, d]));
  const left = said.designs?.length ? [] : files.filter((f) => !f.w && !f.own).map((f) => ({ name: f.path, why: f.why ?? 'can’t be read' }));       // with a list of its own nobody expects the rest

  const list = said.designs?.length ? [] : [...auto.values()];
  for (const s of said.designs ?? []) {
    const base = auto.get(slug(s.folder ?? s.id ?? s.name)) ?? { dir: '', post: null, story: null, reel: null };                 // `picture`, what isn't for Instagram, is only what is said to be one
    const d = { ...base, id: slug(s.id ?? base.id ?? s.name), name: s.name ?? base.name ?? title(s.id), note: s.note ?? '' };
    if (s.slides != null && !(Number.isInteger(s.slides) && s.slides > 0 && s.slides <= 20)) throw new Error(`"slides", in unposted.json, is how many pictures of a post one long picture is: a number from 1 to 20, and not ${JSON.stringify(s.slides)}`);
    if (s.slides && d.post) d.post = post(uncut(d.post), s.slides);
    for (const kind of ['post', 'story', 'reel', 'picture'])
      if (s[kind]) {
        const own = kind === 'picture' && s.picture.files ? s.picture : null, named = [own?.files ?? s[kind]].flat();       // it may have a note of its own: what goes for a post needn't go for the shirt
        if (!named.length) continue;
        const files = await Promise.all(named.map(async (f) => ({ f, ...(await file(f.endsWith('/') ? join(within(root, f), 'index.json') : within(root, f), src)) }))), no = files.find((f) => !f.w);
        if (no) throw new Error(`"${no.f}", in unposted.json, isn't there or is no picture or film`);
        d[kind] = kind === 'post' ? post(files, s.slides) : { ...item(files), ...(own?.note ? { note: own.note } : {}) };
      }
    if (s.caption) d.caption = s.caption;
    if (s.counts) d.counts = s.counts;
    d.sticker = sticker(s.sticker ?? said.sticker);
    if (d.post || d.story || d.reel || d.picture) list.push(d);
  }

  const shared = (await text(join(root, 'caption.txt'))) ?? '';
  for (const d of list) {
    const own = d.caption && /\.txt$/i.test(d.caption) ? await text(within(root, d.caption)) : d.caption;
    d.caption = own ?? (d.dir ? await text(join(root, d.dir, 'caption.txt')) : null) ?? (await text(join(root, `${d.id}.txt`))) ?? said.caption ?? shared;
    delete d.dir;
  }

  const account = { name: slug(basename(root)).replace(/-/g, '.'), title: title(basename(root)), ...said.account };
  if (!account.picture) for (const f of ['avatar.png', 'avatar.jpg', 'avatar.svg', 'avatar.webp']) if (await stat(join(root, f)).catch(() => null)) { account.picture = f; break; }
  const has = new Set(list.map((d) => d.id));
  return {
    root, left, title: said.title ?? title(basename(root)), account, designs: list,
    pairs: (said.pairs ?? []).filter((p) => has.has(p.a) && has.has(p.b)), picks: said.picks ?? [],
    counts: { likes: 214, comments: 18, reposts: 31, sends: 46, ...said.counts }, ago: said.ago ?? '2 hours ago',
    start: said.start ?? '', pictures: said.pictures ?? '', says: said.says ?? '', hello: said.hello ?? '', checks: said.checks !== false,
  };
}

/** A story's link sticker: its words, and where its middle stands (shares of the picture; low in the middle unless it says). */
const share = (n, or) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : or);
const sticker = (s) => { const o = typeof s === 'string' ? { text: s } : s; return o?.text ? { text: String(o.text), x: share(o.x, 0.5), y: share(o.y, 0.88) } : null; };

// When it was last changed: goes into its address, so a page that is open shows the new one.
const when = async (f) => Math.round((await stat(f).catch(() => ({ mtimeMs: 0 }))).mtimeMs).toString(36);

function within(root, f) {
  const p = resolve(root, f);
  if (p !== root && !p.startsWith(root + sep)) throw new Error(`"${f}" is outside the folder of unposted.json`);
  return p;
}

// One picture or film as the page gets it. A film that is a folder is known by the list in it, and its address ends in /.
async function file(f, src) {
  const folder = basename(f) === 'index.json';
  return { src: folder ? `${src(dirname(f))}/` : src(f), film: folder || FILM.has(extname(f).toLowerCase()), v: await when(f), ...(folder ? await flick(f) : await size(f).catch(() => null)) };
}

// A film turned into a folder by Flick: index.json says its shape.
async function flick(file) {
  const j = await json(file).catch(() => null);
  return j?.flick && j.w ? { w: j.w, h: j.h } : null;
}

async function walk(dir, root, deep = 0) {
  const out = [], all = await readdir(dir, { withFileTypes: true });
  if (deep && all.some((e) => e.name === 'written.js')) return [];                       // a page that Unposted has written there itself (--out)
  if (deep && all.some((e) => e.name === 'index.json') && (await flick(join(dir, 'index.json')))) return [join(dir, 'index.json')];
  for (const e of all.sort((a, b) => natural(a.name, b.name))) {
    if (e.name.startsWith('.') || e.name.startsWith('_') || e.name === 'node_modules') continue;
    const f = join(dir, e.name), ext = extname(e.name).toLowerCase();
    if (e.isDirectory()) { if (deep < 4) out.push(...(await walk(f, root, deep + 1))); }
    else if (PICTURE.has(ext) || FILM.has(ext) || OTHER.has(ext)) out.push(f);
  }
  return out;
}
