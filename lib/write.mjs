// The page with its posts in it as plain files, to put on any website for somebody who isn't on your network (--out). No server of ours is needed for
// it: what is in the folder is all there is. An index.html, and beside it one folder with everything else, named after what is in it, so that a
// browser never mixes two versions and may keep each for good.

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { pictures } from './picture.mjs';
import { read } from './read.mjs';
import { GSAP, WEB } from './serve.mjs';
import { SCREENS } from '../web/instagram.js';
import { parse } from '../web/state.js';

const run = promisify(execFile), safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NOT_HERE = ['index.html', 'folder.js', 'own.js', 'picture.js'], LATER = ['flick.js', 'snap.js'];       // what only the other two ways need; what is asked for when it is needed
/** A design's list as a part of the page, so that nobody has to ask for it. */
export const within = (list) => `<script type="application/json" id="list">${JSON.stringify(list).replaceAll('<', '\\u003c')}</script>\n`;
/** The picture that the page begins with, so that it comes along with the code and not after it: its address, or '' for a film. */
export function begins(l) {
  const s = parse(l.start), d = l.designs.find((x) => x.id === s.a) ?? l.designs[0], [f] = (d[SCREENS.find((x) => x.id === s.screen).shows] ?? d.post ?? d.story ?? d.reel ?? d.picture).files;
  return f.film ? '' : f.src;
}
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`index.html has changed: ${a}`); return s.replace(a, () => b); };

/** A PNG as WebP where there is a tool for it (cwebp) and it comes out lighter; anything else as it is. */
async function light(f) {
  const own = await readFile(f);
  if (extname(f).toLowerCase() === '.png') try {
    const { stdout } = await run('cwebp', ['-quiet', '-q', '92', '-m', '6', '-sharp_yuv', f, '-o', '-'], { encoding: 'buffer', maxBuffer: 1e8 });
    if (stdout.length && stdout.length < own.length) return [stdout, '.webp'];
  } catch { /* there is none here */ }
  return [own, extname(f).toLowerCase()];
}

/** o: { where, out: the folder, address: where it will be seen } → { folder, bytes, designs, card: whether there is one } */
export async function write({ where, out, address = '' }) {
  const { root, left: _, ...l } = await read(where), to = resolve(out), at = address.replace(/\/+$/, ''), was = [];
  if (!l.designs.length) throw new Error(`There is nothing in ${root} to put on a page`);
  if (at && !/^https?:\/\/[^\s"<>]+$/.test(at)) throw new Error('--address is where the page will be, like https://example.com/posts');
  await mkdir(to, { recursive: true });
  for (const f of await readdir(to)) if (/^page-[0-9a-f]{8}$/.test(f) && (await stat(join(to, f, 'written.js')).catch(() => null))) was.push(f);
  if (!was.length && (await stat(join(to, 'index.html')).catch(() => null))) throw new Error(`${to} has a page of its own. Choose an empty folder`);

  const work = join(to, `.unposted-${process.pid}`);
  await rm(work, { recursive: true, force: true });
  await mkdir(join(work, 'files'), { recursive: true });
  try {
    for (const f of await readdir(WEB)) if (!NOT_HERE.includes(f)) await cp(join(WEB, f), join(work, f), { recursive: true });
    if (GSAP) await cp(GSAP, join(work, 'gsap.js')); else await writeFile(join(work, 'gsap.js'), '');

    /* ---- The posts, under names that say nothing of yours ---- */
    const names = new Map(), put = async (src, name) => {
      if (names.has(src)) return names.get(src);
      let as;
      if (src.endsWith('/')) { as = `${name}/`; await cp(join(root, src), join(work, 'files', name), { recursive: true }); }
      else { const [b, ext] = await light(join(root, src)); as = name + ext; await writeFile(join(work, 'files', as), b); }
      names.set(src, as);
      return as;
    };
    for (const d of l.designs) for (const kind of ['post', 'story', 'reel', 'picture']) if (d[kind]) {                    // a film can be both a story and a reel: the same files, so none is changed in its place
      const files = [];
      for (const [i, { v: _, ...f }] of d[kind].files.entries()) files.push({ ...f, src: await put(f.src, `${d.id}-${kind}${d[kind].files.length > 1 ? `-${i + 1}` : ''}`) });
      d[kind] = { ...d[kind], files };
    }
    if (l.account.picture) l.account.picture = await put(l.account.picture, 'account');
    const three = l.designs.slice(0, 3).map((d) => `a=${encodeURIComponent(d.id)}&s=${d.post ? 'home' : d.reel ? 'reel' : d.story ? 'story' : 'picture'}`), mark = createHash('sha256');
    for (const f of (await readdir(work, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort()) mark.update(relative(work, f)).update(await readFile(f));       // all of it: whoever keeps the folder for good must never have a part of an old one
    const page = `page-${mark.update(at).digest('hex').slice(0, 8)}`;

    /* ---- Its card, for when the address is sent to somebody ---- */
    let card = false;
    if (at) try { await writeFile(join(work, 'card.jpg'), (await pictures({ where, wants: [{ card: three, ground: '#F3EFFC', type: 'image/jpeg' }] }))[0]); card = true; } catch { /* no browser here to make one with: it does without */ }

    /* ---- The page ---- */
    const says = l.says || 'See each one on a phone, as it would look on Instagram.', first = (await readdir(work)).filter((f) => f.endsWith('.js') && !LATER.includes(f) && f !== 'gsap.js'), seen = begins(l);
    let html = await readFile(join(WEB, 'index.html'), 'utf8');
    html = swap(html, '<html lang="en">', '<html lang="en" data-posts="written">');
    html = swap(html, '<title>Unposted</title>', `<title>${safe(l.title)}</title>
<base href="${at ? new URL(`${at}/`).pathname : ''}${page}/">
<script>{ const b = document.querySelector('base'), at = location.pathname.replace(/\\/?([^/]*\\.html?)?$/, '/') + '${page}/'; if (new URL(b.href).pathname !== at) b.href = at; } // it is somewhere else, or a folder without the / behind it</script>
<meta name="description" content="${safe(says)}">
<meta property="og:type" content="website"><meta property="og:title" content="${safe(l.title)}"><meta property="og:description" content="${safe(says)}">${at ? `<meta property="og:url" content="${safe(at)}/">` : ''}${card ? `<meta property="og:image" content="${safe(at)}/${page}/card.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}
${seen ? `<link rel="preload" as="image" href="files/${seen}" fetchpriority="high">` : ''}${first.map((f) => `<link rel="modulepreload" href="${f}">`).join('')}`);
    html = swap(html, '<script src="gsap.js"></script>', `${within(l)}<script src="gsap.js"></script>`);
    for (const f of was) await rm(join(to, f), { recursive: true, force: true });
    await rename(work, join(to, page));
    await writeFile(join(to, 'index.html'), html);
    let bytes = Buffer.byteLength(html);
    for (const e of await readdir(join(to, page), { recursive: true, withFileTypes: true })) if (e.isFile()) bytes += (await stat(join(e.parentPath, e.name))).size;
    return { folder: to, bytes, designs: l.designs.length, card };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
