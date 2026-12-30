// A folder of pictures and films, read as posts: what belongs together, what is a post, a story or a reel, and in which order.

import { readFile, readdir, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { size } from './size.mjs';

const PICTURE = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg']);
const FILM = new Set(['.mp4', '.mov', '.m4v', '.webm']);
const KIND = /(^|[-_ .])(post|feed|square|carousel|story|stories|reel|reels)(?=$|[-_ .\d])/i;
const VERSION = /[-_ .]v(\d+)$/i;
const NOT_A_POST = /^(avatar|profile|icon|logo|favicon|cover|thumb)([-_ .]|$)/i;
const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare;

export const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'post';
const title = (s) => { const t = s.replace(/[-_]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
const json = async (f) => { try { return JSON.parse(await readFile(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw new Error(`${f} can't be read: ${e.message}`); } };
const text = async (f) => { try { return (await readFile(f, 'utf8')).trim(); } catch { return null; } };

/** `where`: a folder, or files. Gives { root, title, account, designs, pairs, … } with every address relative to `root`. */
export async function read(where) {
  const first = resolve(where[0] ?? '.'), one = (await stat(first)).isDirectory();
  const root = one ? first : dirname(first);
  const said = (one && (await json(join(root, 'unposted.json')))) || {};
  const src = (f) => relative(root, f).split(sep).join('/');

  const found = one ? await walk(root, root) : where.map((f) => resolve(f)).filter((f) => dirname(f).startsWith(root));
  const groups = new Map();                                                          // id → { name, dir, files: [{ file, stem, kind, v }] }
  for (const file of found) {
    const dir = dirname(file), ext = extname(file).toLowerCase(), film = FILM.has(ext) || basename(file) === 'index.json';
    let stem = film && basename(file) === 'index.json' ? basename(dir) : basename(file, extname(file));
    const home = basename(file) === 'index.json' ? dirname(dir) : dir;
    if (NOT_A_POST.test(stem) || (said.account?.picture && resolve(root, said.account.picture) === file)) continue;
    const v = Number(stem.match(VERSION)?.[1] ?? 0);
    stem = stem.replace(VERSION, '');
    const kind = stem.match(KIND)?.[2]?.toLowerCase();
    const rest = stem.replace(KIND, '$1').replace(/[-_ .]*\d{1,2}$/, (n) => (home === root && !kind ? n : '')).replace(/^[-_ .]+|[-_ .]+$/g, '').replace(/[-_ .]{2,}/g, '-');
    const id = home === root ? slug(rest || basename(root)) : slug(relative(root, home));
    if (!groups.has(id)) groups.set(id, { name: home === root ? title(rest || basename(root)) : title(basename(home)), dir: home, files: [] });
    const dim = basename(file) === 'index.json' ? await flick(file) : await size(file).catch(() => null);
    if (!dim || dim.w < 200) continue;
    groups.get(id).files.push({ file, film, v, stem, at: await when(file), order: basename(file), ...dim, kind: kind?.startsWith('stor') ? 'story' : kind?.startsWith('reel') ? 'reel' : kind ? 'post' : null });
  }

  const auto = new Map();
  for (const [id, g] of groups) {
    if (!g.files.length) continue;
    const d = { id, name: g.name, note: '', dir: g.dir, post: null, story: null, reel: null };
    for (const f of g.files) f.kind ??= f.w / f.h > 0.65 ? 'post' : f.film ? 'reel' : 'story';
    for (const kind of ['post', 'story', 'reel']) {
      let list = g.files.filter((f) => f.kind === kind);
      const newest = new Map();                                                      // of several versions of one picture only the newest is shown
      for (const f of list) if (!newest.has(f.stem) || newest.get(f.stem).v < f.v) newest.set(f.stem, f);
      list = [...newest.values()].sort((a, b) => natural(a.order, b.order));
      if (list.length) d[kind] = item(list, src);
    }
    if (!d.reel && d.story?.files[0].film) d.reel = d.story;
    if (!d.story && d.reel) d.story = d.reel;
    auto.set(id, d);
  }

  const list = said.designs?.length ? [] : [...auto.values()].sort((a, b) => natural(a.name, b.name));
  for (const s of said.designs ?? []) {
    const base = auto.get(slug(s.id ?? s.folder ?? s.name)) ?? { id: slug(s.id ?? s.name), dir: root, post: null, story: null, reel: null };
    const d = { ...base, name: s.name ?? base.name ?? title(s.id), note: s.note ?? '' };
    for (const kind of ['post', 'story', 'reel'])
      if (s[kind]) {
        const files = await Promise.all([s[kind]].flat().map(async (f) => ({ file: within(root, f), film: FILM.has(extname(f).toLowerCase()) || f.endsWith('/'), at: await when(within(root, f)), ...(f.endsWith('/') ? await flick(join(root, f, 'index.json')) : await size(within(root, f))) })));
        d[kind] = item(files, src);
      }
    if (s.caption) d.caption = s.caption;
    d.sticker = sticker(s.sticker ?? said.sticker);
    if (d.post || d.story || d.reel) list.push(d);
  }

  const shared = (await text(join(root, 'caption.txt'))) ?? '';
  for (const d of list) {
    const own = d.caption && /\.txt$/i.test(d.caption) ? await text(within(root, d.caption)) : d.caption;
    d.caption = own ?? (d.dir !== root ? await text(join(d.dir, 'caption.txt')) : null) ?? (await text(join(root, `${d.id}.txt`))) ?? said.caption ?? shared;
    delete d.dir;
  }

  const account = { name: slug(basename(root)).replace(/-/g, '.'), title: title(basename(root)), ...said.account };
  if (!account.picture) for (const f of ['avatar.png', 'avatar.jpg', 'avatar.svg', 'avatar.webp']) if (await stat(join(root, f)).catch(() => null)) { account.picture = f; break; }
  const has = new Set(list.map((d) => d.id));
  return {
    root, title: said.title ?? title(basename(root)), account, designs: list,
    pairs: (said.pairs ?? []).filter((p) => has.has(p.a) && has.has(p.b)), picks: said.picks ?? [],
    counts: { likes: 214, comments: 18, reposts: 31, sends: 46, ...said.counts }, ago: said.ago ?? '2 hours ago', link: said.link ?? '',
    start: said.start ?? '',
  };
}

/** A story's link sticker: its words, and where its middle stands (shares of the picture; low in the middle unless it says). */
const share = (n, or) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : or);
const sticker = (s) => { const o = typeof s === 'string' ? { text: s } : s; return o?.text ? { text: String(o.text), x: share(o.x, 0.5), y: share(o.y, 0.88) } : null; };
const item = (files, src) => ({ w: files[0].w, h: files[0].h, files: files.map((f) => ({ src: basename(f.file) === 'index.json' ? src(dirname(f.file)) + '/' : src(f.file), film: !!f.film, w: f.w, h: f.h, v: f.at })) });

// When it was last changed: goes into its address, so a page that is open shows the new one.
const when = async (f) => Math.round((await stat(f).catch(() => ({ mtimeMs: 0 }))).mtimeMs).toString(36);

function within(root, f) {
  const p = resolve(root, f);
  if (p !== root && !p.startsWith(root + sep)) throw new Error(`"${f}" is outside the folder of unposted.json`);
  return p;
}

// A film turned into a folder by Flick: index.json says its shape.
async function flick(file) {
  const j = await json(file).catch(() => null);
  return j?.flick && j.w ? { w: j.w, h: j.h } : null;
}

async function walk(dir, root, deep = 0) {
  const out = [], all = await readdir(dir, { withFileTypes: true });
  if (deep && all.some((e) => e.name === 'index.json') && (await flick(join(dir, 'index.json')))) return [join(dir, 'index.json')];
  for (const e of all.sort((a, b) => natural(a.name, b.name))) {
    if (e.name.startsWith('.') || e.name.startsWith('_') || e.name === 'node_modules') continue;
    const f = join(dir, e.name), ext = extname(e.name).toLowerCase();
    if (e.isDirectory()) { if (deep < 4) out.push(...(await walk(f, root, deep + 1))); }
    else if (PICTURE.has(ext) || FILM.has(ext)) out.push(f);
  }
  return out;
}
